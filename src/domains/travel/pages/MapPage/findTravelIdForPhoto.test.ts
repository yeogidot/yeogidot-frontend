import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getTravel, getTravels } = vi.hoisted(() => ({
  getTravel: vi.fn(),
  getTravels: vi.fn(),
}));

vi.mock('src/apis/services/travel', () => ({
  travelService: { getTravel, getTravels },
}));

import { findTravelIdForPhoto } from './findTravelIdForPhoto';

describe('findTravelIdForPhoto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('finds a photo in concurrently fetched travel details', async () => {
    getTravels.mockResolvedValue({
      data: [{ travelId: 1 }, { travelId: 2 }],
    });
    getTravel.mockImplementation(async (travelId: number) => ({
      data: {
        days: [
          {
            photos: travelId === 2 ? [{ photoId: 42 }] : [{ photoId: 7 }],
          },
        ],
      },
    }));

    await expect(findTravelIdForPhoto(42, 'test-token')).resolves.toBe(2);
    expect(getTravel).toHaveBeenCalledTimes(2);
    expect(getTravel).toHaveBeenCalledWith(1, 'test-token');
    expect(getTravel).toHaveBeenCalledWith(2, 'test-token');
  });

  it('does not wait for one travel detail before requesting the next', async () => {
    let resolveFirstRequest: ((value: unknown) => void) | undefined;
    getTravels.mockResolvedValue({
      data: [{ travelId: 1 }, { travelId: 2 }],
    });
    getTravel.mockImplementation((travelId: number) => {
      if (travelId === 1) {
        return new Promise(resolve => {
          resolveFirstRequest = resolve;
        });
      }
      return Promise.resolve({
        data: { days: [{ photos: [{ photoId: 42 }] }] },
      });
    });

    const result = findTravelIdForPhoto(42, 'test-token');
    await Promise.resolve();

    expect(getTravel).toHaveBeenCalledTimes(2);
    resolveFirstRequest?.({ data: { days: [{ photos: [] }] } });
    await expect(result).resolves.toBe(2);
  });

  it('returns null when no travel contains the photo', async () => {
    getTravels.mockResolvedValue({ data: [{ travelId: 1 }] });
    getTravel.mockResolvedValue({ data: { days: [{ photos: [] }] } });

    await expect(findTravelIdForPhoto(42, 'test-token')).resolves.toBeNull();
  });

  it('returns a matching travel even if another travel detail request fails', async () => {
    getTravels.mockResolvedValue({
      data: [{ travelId: 1 }, { travelId: 2 }],
    });
    getTravel.mockImplementation(async (travelId: number) => {
      if (travelId === 1) {
        return { data: { days: [{ photos: [{ photoId: 42 }] }] } };
      }
      throw new Error('Travel detail request failed');
    });

    await expect(findTravelIdForPhoto(42, 'test-token')).resolves.toBe(1);
    expect(getTravel).toHaveBeenCalledTimes(2);
  });

  it('throws when no travel matches and at least one detail request fails', async () => {
    getTravels.mockResolvedValue({
      data: [{ travelId: 1 }, { travelId: 2 }],
    });
    getTravel.mockImplementation(async (travelId: number) => {
      if (travelId === 1) {
        return { data: { days: [{ photos: [] }] } };
      }
      throw new Error('Travel detail request failed');
    });

    await expect(findTravelIdForPhoto(42, 'test-token')).rejects.toThrow(
      'Travel detail request failed'
    );
  });

  it('returns null when the travel list has no data', async () => {
    getTravels.mockResolvedValue({ data: undefined });

    await expect(findTravelIdForPhoto(42, 'test-token')).resolves.toBeNull();
    expect(getTravel).not.toHaveBeenCalled();
  });
});
