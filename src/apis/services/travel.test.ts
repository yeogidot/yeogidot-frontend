import { describe, it, expect, vi, afterEach } from 'vitest';
import { travelService } from './travel';
import { photoService } from './photo';
import type { NewTravelInfo } from '../../domains/travel/types/travel.type';
import type { UploadedFullPhoto } from '../../domains/travel/types/photo.type';

interface RecordedRequest {
  url: string;
  method: string;
  body: string | null;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function recordFetch(handle: () => Response) {
  const requests: RecordedRequest[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push({
        url: String(input),
        method: (init?.method ?? 'GET').toUpperCase(),
        body: typeof init?.body === 'string' ? init.body : null,
      });
      return handle();
    })
  );
  return requests;
}

function makeUploadedPhotos(count: number, firstId = 1): UploadedFullPhoto[] {
  return Array.from({ length: count }, (_, index) => ({
    id: firstId + index,
    url: `https://example.com/photo-${firstId + index}.webp`,
    comments: [],
    originalName: `photo-${index + 1}.jpg`,
    takenAt: '2026-01-01T10:00:00',
    latitude: null,
    longitude: null,
  }));
}

function makeNewPhoto(index: number, file?: File) {
  const photoFile = file ?? new File(['x'], `photo-${index + 1}.jpg`);
  return {
    id: `local-${index + 1}`,
    url: `blob:https://example.com/${index + 1}`,
    file: photoFile,
    date: '2026-01-01T10:00:00',
    GPSCoordinates: null,
  };
}

// blob: 프로토콜이 아니면 서버에 이미 저장된 사진으로 처리된다.
// originalDate/originalGPSCoordinates를 현재 값과 같은 기본값으로 두면
// 변경으로 취급되지 않는다.
function makeStoredPhoto(
  id: number,
  overrides: Partial<{
    date: string | null;
    originalDate: string | null;
    GPSCoordinates: { latitude: number; longitude: number } | null;
    originalGPSCoordinates: { latitude: number; longitude: number } | null;
  }> = {}
) {
  return {
    id,
    url: `https://example.com/stored-${id}.webp`,
    file: new File(['x'], `stored-${id}.jpg`),
    date: '2026-01-01T10:00:00',
    GPSCoordinates: null,
    originalDate: '2026-01-01T10:00:00',
    originalGPSCoordinates: null,
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('travelService.createTravel', () => {
  it('전체 사진을 한 번에 넘겨 묶음 업로드에 맡기고, 여행 생성은 한 번만 보낸다', async () => {
    const travel: NewTravelInfo = {
      title: '제주 여행',
      photos: Array.from({ length: 45 }, (_, index) => makeNewPhoto(index)),
      thumbnailPhotoId: 'local-1',
    };
    const uploadSpy = vi
      .spyOn(photoService, 'uploadPhotos')
      .mockResolvedValue(makeUploadedPhotos(45));
    const requests = recordFetch(() => jsonResponse(123));

    await travelService.createTravel(travel, 'token');

    expect(uploadSpy).toHaveBeenCalledTimes(1);
    expect(uploadSpy.mock.calls[0][0]).toHaveLength(45);
    expect(requests).toHaveLength(1);
    expect(requests[0].url.endsWith('/api/travels')).toBe(true);
    const payload = JSON.parse(requests[0].body ?? '{}') as {
      photoIds: number[];
      representativePhotoId: number;
    };
    expect(payload.photoIds).toEqual(
      Array.from({ length: 45 }, (_, index) => index + 1)
    );
    expect(payload.representativePhotoId).toBe(1);
  });
});

describe('travelService.updateTravelInfo', () => {
  it('새로 올린 사진 ID를 기존 사진 ID와 합쳐 수정 요청을 한 번만 보낸다', async () => {
    const storedPhotos = [makeStoredPhoto(901), makeStoredPhoto(902)];
    const travel: NewTravelInfo = {
      title: '수정한 제주 여행',
      photos: [
        ...storedPhotos,
        ...Array.from({ length: 45 }, (_, index) => makeNewPhoto(index)),
      ],
      thumbnailPhotoId: 901,
    };
    const uploadSpy = vi
      .spyOn(photoService, 'uploadPhotos')
      .mockResolvedValue(makeUploadedPhotos(45, 101));
    const requests = recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(1, travel, 'token');

    expect(uploadSpy).toHaveBeenCalledTimes(1);
    expect(uploadSpy.mock.calls[0][0]).toHaveLength(45);
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('PATCH');
    expect(requests[0].url.endsWith('/api/travels/1')).toBe(true);
    const payload = JSON.parse(requests[0].body ?? '{}') as {
      photoIds: number[];
      representativePhotoId: number;
    };
    expect(payload.photoIds).toEqual([
      901,
      902,
      ...Array.from({ length: 45 }, (_, index) => 101 + index),
    ]);
    expect(payload.representativePhotoId).toBe(901);
  });
});

describe('travelService.updateTravelInfo photo sync', () => {
  it('서버에 저장된 사진의 촬영 날짜를 바꾸면 사진 PATCH를 호출한다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [makeStoredPhoto(1, { date: '2026-02-01T09:30' })],
    };
    const infoSpy = vi
      .spyOn(photoService, 'updatePhotoInfo')
      .mockResolvedValue({ data: undefined, status: 200 });
    recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(infoSpy).toHaveBeenCalledWith(
      1,
      { takenAt: '2026-02-01T09:30' },
      'token'
    );
  });

  it('변경하지 않은 날짜와 같은 시각의 다른 표기는 갱신하지 않는다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        makeStoredPhoto(1),
        makeStoredPhoto(2, {
          date: '2026-01-01T10:00',
          originalDate: '2026-01-01T10:00:00',
        }),
      ],
    };
    const infoSpy = vi
      .spyOn(photoService, 'updatePhotoInfo')
      .mockResolvedValue({ data: undefined, status: 200 });
    const requests = recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(infoSpy).not.toHaveBeenCalled();
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('PATCH');
  });

  it('날짜 정보가 없던 기존 사진에 날짜를 입력하면 갱신한다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        makeStoredPhoto(1, { date: '2026-03-05T08:00', originalDate: null }),
      ],
    };
    const infoSpy = vi
      .spyOn(photoService, 'updatePhotoInfo')
      .mockResolvedValue({ data: undefined, status: 200 });
    recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(infoSpy).toHaveBeenCalledWith(
      1,
      { takenAt: '2026-03-05T08:00' },
      'token'
    );
  });

  it('촬영 날짜를 비우는 변경은 사진 API가 지원하지 않아 호출하지 않는다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [makeStoredPhoto(1, { date: null })],
    };
    const infoSpy = vi
      .spyOn(photoService, 'updatePhotoInfo')
      .mockResolvedValue({ data: undefined, status: 200 });
    const requests = recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(infoSpy).not.toHaveBeenCalled();
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('PATCH');
  });

  it('기존 사진의 위치를 바꾸면 좌표만 사진 PATCH로 저장한다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        makeStoredPhoto(1, {
          GPSCoordinates: { latitude: 35.1583, longitude: 129.119 },
          originalGPSCoordinates: null,
        }),
      ],
    };
    const infoSpy = vi
      .spyOn(photoService, 'updatePhotoInfo')
      .mockResolvedValue({ data: undefined, status: 200 });
    recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(infoSpy).toHaveBeenCalledWith(
      1,
      { latitude: 35.1583, longitude: 129.119 },
      'token'
    );
  });

  it('날짜와 위치를 모두 바꾸면 사진 PATCH 한 번에 함께 담는다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        makeStoredPhoto(1, {
          date: '2026-02-01T09:30',
          GPSCoordinates: { latitude: 35.1, longitude: 129.1 },
          originalGPSCoordinates: { latitude: 35.15, longitude: 129.12 },
        }),
      ],
    };
    const infoSpy = vi
      .spyOn(photoService, 'updatePhotoInfo')
      .mockResolvedValue({ data: undefined, status: 200 });
    recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(infoSpy).toHaveBeenCalledTimes(1);
    expect(infoSpy).toHaveBeenCalledWith(
      1,
      { takenAt: '2026-02-01T09:30', latitude: 35.1, longitude: 129.1 },
      'token'
    );
  });

  it('위치를 원본 그대로 두면 갱신하지 않는다', async () => {
    const coordinates = { latitude: 35.15, longitude: 129.12 };
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        makeStoredPhoto(1, {
          GPSCoordinates: coordinates,
          originalGPSCoordinates: { ...coordinates },
        }),
      ],
    };
    const infoSpy = vi
      .spyOn(photoService, 'updatePhotoInfo')
      .mockResolvedValue({ data: undefined, status: 200 });
    recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(infoSpy).not.toHaveBeenCalled();
  });

  it('새로 추가한 사진은 개별 갱신 대상에서 제외하고 업로드 메타데이터로 보낸다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        makeStoredPhoto(1, { date: '2026-02-01T09:30' }),
        {
          id: 'blob-1',
          url: 'blob:http://localhost/abc',
          file: new File(['x'], 'new.jpg', { type: 'image/jpeg' }),
          date: '2026-04-04T10:00',
          GPSCoordinates: null,
        },
      ],
    };
    const infoSpy = vi
      .spyOn(photoService, 'updatePhotoInfo')
      .mockResolvedValue({ data: undefined, status: 200 });
    const uploadSpy = vi
      .spyOn(photoService, 'uploadPhotos')
      .mockResolvedValue(makeUploadedPhotos(1, 99));
    recordFetch(() =>
      jsonResponse({ status: 200, message: '여행이 수정되었습니다.' })
    );

    await travelService.updateTravelInfo(10, travel, 'token');

    // 기존 사진(1)만 개별 PATCH로 갱신하고, blob 사진은 호출 대상이 아니다.
    expect(infoSpy).toHaveBeenCalledTimes(1);
    expect(infoSpy).toHaveBeenCalledWith(
      1,
      { takenAt: '2026-02-01T09:30' },
      'token'
    );
    // 새 사진의 날짜·좌표는 업로드 메타데이터로 전달된다.
    expect(uploadSpy).toHaveBeenCalledTimes(1);
    const metadata = uploadSpy.mock.calls[0][1];
    expect(metadata[0]).toMatchObject({ takenAt: '2026-04-04T10:00' });
  });
});
