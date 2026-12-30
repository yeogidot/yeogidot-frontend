import { describe, expect, it } from 'vitest';
import { buildPhotoMetaUpdatePayload } from './photoMeta';

const baseline = {
  takenAt: '2026-01-01T10:00:00',
  coordinates: { latitude: 35.15, longitude: 129.12 },
};

describe('buildPhotoMetaUpdatePayload', () => {
  it('변경이 없으면 null을 돌려준다', () => {
    expect(
      buildPhotoMetaUpdatePayload(
        { takenAt: '2026-01-01T10:00:00', coordinates: baseline.coordinates },
        baseline
      )
    ).toBeNull();
  });

  it('초 단위 표기가 다른 같은 시각은 변경으로 보지 않는다', () => {
    expect(
      buildPhotoMetaUpdatePayload(
        { takenAt: '2026-01-01T10:00', coordinates: null },
        baseline
      )
    ).toBeNull();
  });

  it('날짜만 바꾸면 takenAt만 담는다', () => {
    expect(
      buildPhotoMetaUpdatePayload(
        { takenAt: '2026-02-02T09:00:00', coordinates: baseline.coordinates },
        baseline
      )
    ).toEqual({ takenAt: '2026-02-02T09:00:00' });
  });

  it('위치만 바꾸면 좌표만 담는다', () => {
    expect(
      buildPhotoMetaUpdatePayload(
        {
          takenAt: '2026-01-01T10:00:00',
          coordinates: { latitude: 1, longitude: 2 },
        },
        baseline
      )
    ).toEqual({ latitude: 1, longitude: 2 });
  });

  it('둘 다 바꾸면 하나의 페이로드에 함께 담는다', () => {
    expect(
      buildPhotoMetaUpdatePayload(
        {
          takenAt: '2026-02-02T09:00:00',
          coordinates: { latitude: 1, longitude: 2 },
        },
        baseline
      )
    ).toEqual({
      takenAt: '2026-02-02T09:00:00',
      latitude: 1,
      longitude: 2,
    });
  });

  it('기준 날짜가 없던 사진에 날짜를 입력하면 담는다', () => {
    expect(
      buildPhotoMetaUpdatePayload(
        { takenAt: '2026-03-03T08:00:00', coordinates: null },
        { takenAt: null, coordinates: null }
      )
    ).toEqual({ takenAt: '2026-03-03T08:00:00' });
  });

  it('기준 좌표가 없던 사진에 위치를 고르면 담는다', () => {
    expect(
      buildPhotoMetaUpdatePayload(
        { takenAt: null, coordinates: { latitude: 3, longitude: 4 } },
        { takenAt: null, coordinates: null }
      )
    ).toEqual({ latitude: 3, longitude: 4 });
  });

  it('값을 지우는 변경은 API가 지원하지 않아 담지 않는다', () => {
    expect(
      buildPhotoMetaUpdatePayload(
        { takenAt: null, coordinates: null },
        baseline
      )
    ).toBeNull();
  });
});
