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

function makeStoredPhoto(id: number) {
  return {
    id,
    url: `https://example.com/stored-${id}.webp`,
    file: new File(['x'], `stored-${id}.jpg`),
    date: '2026-01-01T10:00:00',
    GPSCoordinates: null,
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
