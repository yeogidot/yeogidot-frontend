import type {
  FullTravel,
  NewTravelInfo,
  SharedTravelUrl,
  TravelDay,
  TravelInfo,
} from 'src/domains/travel/types/travel.type';
import { http } from '../http';
import { photoService } from './photo';
import type { FullPhotoData } from 'src/domains/travel/types/photo.type';

/**
 * 로컬에서 새로 추가한 사진을 제외한 기존 사진 중,
 * 수정 화면에서 촬영 날짜를 바꾼 사진만 개별 사진 API로 갱신한다.
 */
async function syncChangedPhotoTakenAt(
  photos: FullPhotoData[],
  token: string
): Promise<void> {
  const updates = photos
    .filter((photo): photo is FullPhotoData & { date: string } =>
      isTakenAtChanged(photo.date, photo.originalDate)
    )
    .map(({ id, date }) =>
      photoService.updatePhotoTakenTime(Number(id), date, token)
    );
  await Promise.all(updates);
}

/**
 * 여행 수정 화면에서 촬영 날짜가 실제로 변경됐는지 판단한다.
 * DatetimeModal은 `2026-01-29T12:00`, 서버는 `2026-01-29T12:00:00` 처럼
 * 표기가 달라서 문자열이 달라도 같은 시각이면 변경으로 보지 않는다.
 */
function isTakenAtChanged(
  date: string | null,
  originalDate: string | null | undefined
): boolean {
  // 촬영 날짜를 비우는 요청은 사진 API가 지원하지 않아 무시한다.
  if (!date) return false;
  if (date === originalDate) return false;
  if (!originalDate) return true;
  return new Date(date).getTime() !== new Date(originalDate).getTime();
}

export const travelService = {
  getTravel: (id: number, token: string) => {
    return http.get<FullTravel>(`/api/travels/${id}`, token);
  },
  getTravels: (token: string) => {
    return http.get<TravelInfo[]>(`/api/travels`, token);
  },
  getTravelDay: (travelId: number, dayNumber: number, token: string) => {
    return http.get<TravelDay>(
      `/api/travels/${travelId}/days/${dayNumber}`,
      token
    );
  },
  getSharedUrl: (travelId: number, token: string) => {
    return http.get<SharedTravelUrl>(`/api/travels/${travelId}/share`, token);
  },
  getSharedTravel: (shareToken: string) => {
    return http.get<FullTravel>(`/api/travels/share/${shareToken}`);
  },

  createTravel: async (travel: NewTravelInfo, token: string) => {
    const metadataArray = travel.photos.map(
      ({ date, GPSCoordinates, file }) => {
        return {
          takenAt: date,
          longitude: GPSCoordinates?.longitude ?? null,
          latitude: GPSCoordinates?.latitude ?? null,
          originalName: file.name,
        };
      }
    );
    // 현재는 브라우저에서 만든 ID로 대표 이미지를 지정하고 있음, 근데 여행을 생성할 때는 업로드한 사진의 ID 필요
    // 사진 파일의 이름과 찍은 시간이 같으면 같은 대표 이미지로 취급하여 ID 선택
    if (travel.thumbnailPhotoId === null) {
      throw new Error('대표 이미지 정보가 없습니다.');
    }
    const uploadedData = await photoService.uploadPhoto(
      travel.photos.map(({ file }) => file),
      metadataArray,
      token
    );
    if (uploadedData.data === undefined) {
      throw new Error('업로드한 사진 데이터를 불러올 수 없습니다.');
    }
    const localRepresentativePhoto = travel.photos.find(
      photo => photo.id === travel.thumbnailPhotoId
    );
    const uploadedRepresentativePhoto = uploadedData.data.uploadedPhotos.find(
      photo => photo.originalName === localRepresentativePhoto?.file.name
    );

    if (uploadedRepresentativePhoto === undefined) {
      throw new Error('업로드 된 대표 이미지를 알 수 없습니다.');
    }
    const photoIdArray = uploadedData.data.uploadedPhotos.map(({ id }) => id);
    return http.post<number>(
      `/api/travels`,
      {
        title: travel.title,
        photoIds: photoIdArray,
        representativePhotoId: uploadedRepresentativePhoto.id,
      },
      token
    );
  },
  addNewTravelDay: (travelId: string, date: string, token: string) => {
    return http.post(`/api/travels/${travelId}/days`, { date }, token);
  },
  addNewPhotoIds: (dayId: number, photoIds: number[], token: string) => {
    return http.post(`/api/travels/days/${dayId}/photos`, { photoIds }, token);
  },
  createNewTravelLog: (dayId: number, content: string, token: string) => {
    return http.post(`/api/travels/days/${dayId}/logs`, { content }, token);
  },
  deleteTravel: (id: number, token: string) => {
    return http.delete(`/api/travels/${id}`, token);
  },
  updateTravelInfo: async (
    travelId: number,
    travel: NewTravelInfo,
    token: string
  ) => {
    const newPhotos = travel.photos.filter(
      ({ url }) => new URL(url).protocol === 'blob:'
    );
    const oldPhotos = travel.photos.filter(
      ({ url }) => new URL(url).protocol !== 'blob:'
    );
    // 수정 화면에서 바꾼 기존 사진의 촬영 날짜를 여행 저장 요청과 별개 사진 API로 반영한다.
    // 여행 PATCH에는 사진 날짜를 담는 필드가 없어서 여기서 갱신해야 서버에 저장된다. (JIH-57)
    await syncChangedPhotoTakenAt(oldPhotos, token);
    if (newPhotos.length === 0) {
      return http.patch<{ status: number; message: string }>(
        `/api/travels/${travelId}`,
        {
          title: travel.title,
          photoIds: travel.photos.map(({ id }) => id),
          representativePhotoId: travel.thumbnailPhotoId,
        },
        token
      );
    }
    const metadataArray = newPhotos.map(({ date, GPSCoordinates, file }) => {
      return {
        takenAt: date,
        longitude: GPSCoordinates?.longitude ?? null,
        latitude: GPSCoordinates?.latitude ?? null,
        originalName: file.name,
      };
    });
    // 현재는 브라우저에서 만든 ID로 대표 이미지를 지정하고 있음, 근데 여행을 수정할 때는 업로드한 사진의 ID 필요
    // 사진 파일의 이름과 찍은 시간이 같으면 같은 대표 이미지로 취급하여 ID 선택
    if (travel.thumbnailPhotoId === null) {
      throw new Error('대표 이미지 정보가 없습니다.');
    }
    const uploadedData = await photoService.uploadPhoto(
      newPhotos.map(({ file }) => file),
      metadataArray,
      token
    );
    if (uploadedData.data === undefined) {
      throw new Error('업로드한 사진 데이터를 불러올 수 없습니다.');
    }
    const localRepresentativePhoto = travel.photos.find(
      photo => photo.id === travel.thumbnailPhotoId
    );
    const uploadedRepresentativePhoto = uploadedData.data.uploadedPhotos.find(
      photo =>
        photo.takenAt === localRepresentativePhoto?.date &&
        photo.originalName === localRepresentativePhoto?.file.name
    );

    if (
      uploadedRepresentativePhoto === undefined &&
      newPhotos.some(
        ({ id }) => id == (localRepresentativePhoto as FullPhotoData).id
      )
    ) {
      throw new Error('업로드 된 대표 이미지를 알 수 없습니다.');
    }
    const photoIdArray = [
      ...oldPhotos.map(({ id }) => id),
      ...uploadedData.data.uploadedPhotos.map(({ id }) => id),
    ];
    return http.patch<{ status: number; message: string }>(
      `/api/travels/${travelId}`,
      {
        title: travel.title,
        photoIds: photoIdArray,
        representativePhotoId: uploadedRepresentativePhoto
          ? uploadedRepresentativePhoto.id
          : localRepresentativePhoto?.id,
      },
      token
    );
  },
  deleteTravelDay: (dayId: number, token: string) => {
    return http.delete(`/api/travels/days/${dayId}`, token);
  },
  updateTravelLog: (logId: number, content: string, token: string) => {
    return http.put(`/api/travels/logs/${logId}`, { content }, token);
  },
  deleteTravelLog: (logId: number, token: string) => {
    return http.delete(`/api/travels/logs/${logId}`, token);
  },
};
