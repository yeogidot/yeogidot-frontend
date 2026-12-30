import { http } from '../http';
import type {
  FullPhoto,
  PhotoMarkerData,
  PhotoMetadata,
  PhotoUpdateFields,
  UploadedFullPhoto,
} from '../../domains/travel/types/photo.type';
import { photoFileToWebpSmart } from '@utils/photo';

/**
 * 업로드 묶음 크기.
 * 한 요청은 최대 100장·50MB이고 앞단 프록시는 60초까지만 기다린다.
 * URL 길이 문제와 요청 크기·시간 제한을 함께 피하려고 20장씩 순서대로 올린다.
 */
const UPLOAD_BATCH_SIZE = 20;

/** 한 묶음의 최대 시도 횟수 (최초 1회 + 재시도 1회) */
const UPLOAD_BATCH_MAX_ATTEMPTS = 2;

/**
 * 사진 한 묶음을 업로드한다.
 * metadata를 URL 쿼리로 보내면 사진이 많아질수록 URL이 길어져 Nginx가 414로 거부한다.
 * 그래서 metadata를 FormData 필드로 보내고, Content-Type은 직접 지정하지 않아
 * 브라우저가 boundary를 포함해 설정하도록 둔다.
 */
async function uploadPhotoBatch(
  photoFileArray: File[],
  metadataArray: PhotoMetadata[],
  token: string
) {
  const formData = new FormData();
  const webpFiles = await Promise.all<File>(
    photoFileArray.map(async file => photoFileToWebpSmart(file))
  );

  webpFiles.forEach(file => {
    formData.append('files', file);
  });
  formData.append('metadata', JSON.stringify(metadataArray));

  return http.post<{ uploadedPhotos: UploadedFullPhoto[] }>(
    '/api/photos/upload',
    formData,
    token,
    {}
  );
}

/** 여행 생성·수정을 포기할 경우를 대비해 이미 올라간 사진만 정리한다. */
async function deleteUploadedPhotos(
  uploadedPhotos: UploadedFullPhoto[],
  token: string
) {
  // 실패한 묶음의 파일은 서버가 보상 삭제하므로, 성공한 묶음의 사진만 대상이다.
  await Promise.all(
    uploadedPhotos.map(async ({ id }) => {
      try {
        await photoService.deletePhoto(id, token);
      } catch {
        // 정리가 실패해도 본래 실패 원인을 가리지 않는다.
      }
    })
  );
}

export const photoService = {
  /**
   * 사진을 묶음 단위로 순서대로 업로드해 업로드된 사진 목록을 돌려준다.
   *
   * 한 묶음이 실패하면 그 묶음만 다시 시도하고, 계속 실패하면 이미 올린 사진을
   * 정리한 뒤 실패를 그대로 알린다. 업로드 요청은 전부 성공하거나 전부 실패한다.
   */
  uploadPhotos: async (
    photoFileArray: File[],
    metadataArray: PhotoMetadata[],
    token: string
  ): Promise<UploadedFullPhoto[]> => {
    if (photoFileArray.length !== metadataArray.length) {
      throw new Error('파일 개수와 메타데이터 개수가 일치하지 않습니다.');
    }

    const uploadedPhotos: UploadedFullPhoto[] = [];

    for (
      let start = 0;
      start < photoFileArray.length;
      start += UPLOAD_BATCH_SIZE
    ) {
      const end = Math.min(start + UPLOAD_BATCH_SIZE, photoFileArray.length);
      const batchFiles = photoFileArray.slice(start, end);
      const batchMetadata = metadataArray.slice(start, end);
      let lastError: unknown;
      let succeeded = false;

      for (let attempt = 1; attempt <= UPLOAD_BATCH_MAX_ATTEMPTS; attempt++) {
        try {
          const response = await uploadPhotoBatch(
            batchFiles,
            batchMetadata,
            token
          );
          if (response.data === undefined) {
            throw new Error('업로드한 사진 데이터를 불러올 수 없습니다.');
          }
          uploadedPhotos.push(...response.data.uploadedPhotos);
          succeeded = true;
          break;
        } catch (error) {
          lastError = error;
        }
      }

      if (!succeeded) {
        await deleteUploadedPhotos(uploadedPhotos, token);
        throw lastError;
      }
    }

    return uploadedPhotos;
  },
  getPhotos: (token: string) => {
    return http.get<FullPhoto[]>('/api/photos', token);
  },
  getPhoto: (id: number, token: string) => {
    return http.get<FullPhoto>(`/api/photos/${id}`, token);
  },
  getPhotosForMap: (token: string) => {
    return http.get<PhotoMarkerData[]>(`/api/photos/map-markers`, token);
  },
  updatePhotoTakenTime: (id: number, newTakenTime: string, token: string) => {
    return http.put(
      `/api/photos/${id}/taken-at`,
      { takenAt: newTakenTime },
      token
    );
  },
  updatePhotoTravelDay: (photoId: number, dayId: string, token: string) => {
    return http.post(`/api/photos/${photoId}/comments`, { dayId }, token);
  },
  deletePhoto: (id: number, token: string) => {
    return http.delete<{
      message: string;
      status: number;
      deletedPhotoId: number;
    }>(`/api/photos/${id}`, token);
  },
  writePhotoComment: (
    photoId: number,
    content: string,
    token: string,
    shareToken?: string
  ) => {
    return http.post<{ commentId: number; cmentId: number; message: string }>(
      `/api/photos/${photoId}/comments`,
      { content, ...(shareToken ? { shareToken } : {}) },
      token
    );
  },
  updatePhotoComment: (
    photoId: number,
    commentId: number,
    content: string,
    token: string
  ) => {
    return http.put<{ content: string }>(
      `/api/photos/${photoId}/comments/${commentId}`,
      { content },
      token
    );
  },
  deletePhotoComment: (photoId: number, commentId: number, token: string) => {
    return http.delete<void>(
      `/api/photos/${photoId}/comments/${commentId}`,
      token
    );
  },
  updatePhotoInfo: (
    photoId: number,
    newPhotoInfo: PhotoUpdateFields,
    token: string
  ) => {
    return http.patch<{ status: number; message: string }>(
      `/api/photos/${photoId}`,
      newPhotoInfo,
      token
    );
  },
};
