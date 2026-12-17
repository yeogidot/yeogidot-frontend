import { http } from '../http';
import type {
  FullPhoto,
  PhotoMarkerData,
  PhotoMetadata,
  UploadedFullPhoto,
} from '../../domains/travel/types/photo.type';
import { photoFileToWebpSmart } from '@utils/photo';
export const photoService = {
  uploadPhoto: async (
    photoFileArray: File[],
    metadataArray: PhotoMetadata[],
    token: string
  ) => {
    const formData = new FormData();
    const webpFiles = await Promise.all<File>(
      photoFileArray.map(async file => photoFileToWebpSmart(file))
    );

    webpFiles.forEach(file => {
      formData.append('files', file);
    });

    const encodedMetadata = encodeURIComponent(JSON.stringify(metadataArray));
    return http.post<{ uploadedPhotos: UploadedFullPhoto[] }>(
      `/api/photos/upload?metadata=${encodedMetadata}`,
      formData,
      token,
      {}
    );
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
      { content: newTakenTime },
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
    newPhotoInfo: Partial<FullPhoto>,
    token: string
  ) => {
    return http.patch<{ status: number; message: string }>(
      `/api/photos/${photoId}`,
      newPhotoInfo,
      token
    );
  },
};
