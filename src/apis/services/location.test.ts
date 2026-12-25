import { describe, expect, it } from 'vitest';
import { DUMMY_PLACES, locationService } from './location';

describe('locationService.searchPlaces (장소 검색 API 없어 더미 필터)', () => {
  it('빈 검색어는 전체 후보를 돌려준다', async () => {
    const result = await locationService.searchPlaces('');
    expect(result).toEqual(DUMMY_PLACES);
  });

  it('공백만 있으면 무시하고 전체를 돌려준다', async () => {
    const result = await locationService.searchPlaces('   ');
    expect(result).toEqual(DUMMY_PLACES);
  });

  it('이름으로 필터링한다', async () => {
    const result = await locationService.searchPlaces('광안');
    expect(result.map(place => place.name)).toEqual([
      '광안리해수욕장',
      '광안대교',
      '카페 광안보기',
    ]);
  });

  it('주소로도 필터링한다', async () => {
    const result = await locationService.searchPlaces('민락동');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('민락수변공원');
  });

  it('후보가 없으면 빈 배열을 돌려준다', async () => {
    const result = await locationService.searchPlaces('없는장소');
    expect(result).toEqual([]);
  });
});
