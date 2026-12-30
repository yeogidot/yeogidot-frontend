import type { PhotoUpdateFields } from 'src/domains/travel/types/photo.type';
import { isSameInstant } from './date';

export interface PhotoCoordinates {
  latitude: number;
  longitude: number;
}

export interface PhotoMetaChanges {
  takenAt: string | null;
  coordinates: PhotoCoordinates | null;
}

export interface PhotoMetaBaseline {
  takenAt: string | null;
  coordinates: PhotoCoordinates | null;
}

/**
 * 변경값과 기준값(서버/시트 초기값)을 비교해 PATCH /api/photos/{id} 본문용
 * 페이로드를 만든다. 변경이 하나도 없으면 null을 돌려준다.
 *
 * 날짜 PUT과 좌표 PATCH를 따로 보내면 한쪽만 성공하는 부분 저장 실패가
 * 생기므로, 사진 한 장의 변경은 이 단일 페이로드(단일 요청)로 모은다.
 * API가 필드 비우기(null 전송)를 지원하지 않아 값을 지우는 변경은 담지 않는다.
 */
export function buildPhotoMetaUpdatePayload(
  changes: PhotoMetaChanges,
  baseline: PhotoMetaBaseline
): PhotoUpdateFields | null {
  const payload: PhotoUpdateFields = {};

  if (changes.takenAt && !isSameInstant(changes.takenAt, baseline.takenAt)) {
    payload.takenAt = changes.takenAt;
  }
  if (
    changes.coordinates &&
    !isSameCoordinates(changes.coordinates, baseline.coordinates)
  ) {
    payload.latitude = changes.coordinates.latitude;
    payload.longitude = changes.coordinates.longitude;
  }

  return Object.keys(payload).length > 0 ? payload : null;
}

function isSameCoordinates(
  current: PhotoCoordinates,
  baseline: PhotoCoordinates | null
) {
  if (!baseline) return false;
  return (
    current.latitude === baseline.latitude &&
    current.longitude === baseline.longitude
  );
}
