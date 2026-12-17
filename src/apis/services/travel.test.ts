import { beforeEach, describe, expect, it, vi } from 'vitest';

const { patch, uploadPhoto, updatePhotoTakenTime } = vi.hoisted(() => ({
  patch: vi.fn(),
  uploadPhoto: vi.fn(),
  updatePhotoTakenTime: vi.fn(),
}));

vi.mock('../http', () => ({
  http: { patch },
}));

vi.mock('./photo', () => ({
  photoService: { uploadPhoto, updatePhotoTakenTime },
}));

import { travelService } from './travel';
import type { NewTravelInfo } from 'src/domains/travel/types/travel.type';

// blob: 프로토콜이 아니면 서버에 이미 저장된 사진으로 처리된다.
const existingPhoto = (
  id: number,
  overrides: Partial<{ date: string | null; originalDate: string | null }> = {}
) => ({
  id,
  url: `https://cdn.example.com/${id}.jpg`,
  file: new File([], ''),
  GPSCoordinates: null,
  link: 'photo',
  date: '2026-01-29T12:00:00',
  originalDate: '2026-01-29T12:00:00',
  ...overrides,
});

describe('travelService.updateTravelInfo photo taken-at sync', () => {
  beforeEach(() => {
    patch.mockReset().mockResolvedValue({ data: undefined, status: 200 });
    updatePhotoTakenTime.mockReset().mockResolvedValue({
      data: undefined,
      status: 200,
    });
  });

  it('서버에 저장된 사진의 촬영 날짜를 바꾸면 개별 사진 API를 호출한다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [existingPhoto(1, { date: '2026-02-01T09:30' })],
    };

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(updatePhotoTakenTime).toHaveBeenCalledWith(
      1,
      '2026-02-01T09:30',
      'token'
    );
    expect(patch).toHaveBeenCalledTimes(1);
  });

  it('변경하지 않은 날짜와 같은 시각의 다른 표기는 갱신하지 않는다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        existingPhoto(1),
        existingPhoto(2, {
          date: '2026-01-29T12:00',
          originalDate: '2026-01-29T12:00:00',
        }),
      ],
    };

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(updatePhotoTakenTime).not.toHaveBeenCalled();
    expect(patch).toHaveBeenCalledTimes(1);
  });

  it('날짜 정보가 없던 기존 사진에 날짜를 입력하면 갱신한다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        existingPhoto(1, { date: '2026-03-05T08:00', originalDate: null }),
      ],
    };

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(updatePhotoTakenTime).toHaveBeenCalledWith(
      1,
      '2026-03-05T08:00',
      'token'
    );
  });

  it('새로 추가한 사진은 개별 갱신 대상에서 제외하고 업로드 메타데이터로 보낸다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [
        existingPhoto(1, { date: '2026-02-01T09:30' }),
        {
          id: 'blob-id',
          url: 'blob:http://localhost/abc',
          file: new File(['x'], 'new.jpg', { type: 'image/jpeg' }),
          GPSCoordinates: null,
          link: 'photo',
          date: '2026-04-04T10:00',
        },
      ],
    };
    uploadPhoto.mockResolvedValue({
      data: {
        uploadedPhotos: [
          {
            id: 99,
            url: 'https://cdn.example.com/99.webp',
            originalName: 'new.jpg',
            takenAt: '2026-04-04T10:00',
            comments: [],
          },
        ],
      },
      status: 200,
    });

    await travelService.updateTravelInfo(10, travel, 'token');

    // 기존 사진(1)만 개별 API로 갱신하고, blob 사진은 호출 대상이 아니다.
    expect(updatePhotoTakenTime).toHaveBeenCalledTimes(1);
    expect(updatePhotoTakenTime).toHaveBeenCalledWith(
      1,
      '2026-02-01T09:30',
      'token'
    );
    // 새 사진의 날짜는 업로드 메타데이터로 전달된다.
    expect(uploadPhoto).toHaveBeenCalledTimes(1);
    const metadata = uploadPhoto.mock.calls[0][1];
    expect(metadata[0]).toMatchObject({ takenAt: '2026-04-04T10:00' });
  });

  it('촬영 날짜를 비우는 변경은 사진 API가 지원하지 않아 호출하지 않는다', async () => {
    const travel: NewTravelInfo = {
      title: '여행',
      thumbnailPhotoId: 1,
      photos: [existingPhoto(1, { date: null })],
    };

    await travelService.updateTravelInfo(10, travel, 'token');

    expect(updatePhotoTakenTime).not.toHaveBeenCalled();
    expect(patch).toHaveBeenCalledTimes(1);
  });
});
