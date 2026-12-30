import { http } from '../http';
import type { PlaceSuggestion } from '../../domains/travel/types/location.type';

/** 명세상 query 최대 길이. 검색 입력의 maxLength로도 함께 제한한다. */
export const LOCATION_QUERY_MAX_LENGTH = 100;

/**
 * 장소 검색 서비스. 응답 `PlaceDto`(name/address/latitude/longitude)는
 * 프론트가 쓰는 `PlaceSuggestion`과 동일해 별도 매핑이 필요 없다.
 */
export const locationService = {
  /**
   * `GET /api/places/search`로 국내 장소를 검색한다.
   * 정확도순 최대 15건이며, 결과가 없으면 빈 배열이다.
   * 검색어(공백 포함)가 비어 있으면 서버를 호출하지 않고 빈 배열을 돌려준다.
   */
  searchPlaces: async (
    query: string,
    token: string
  ): Promise<PlaceSuggestion[]> => {
    const q = query.trim().slice(0, LOCATION_QUERY_MAX_LENGTH);
    if (!q) return [];
    const response = await http.get<PlaceSuggestion[]>(
      `/api/places/search?query=${encodeURIComponent(q)}`,
      token
    );
    return response.data ?? [];
  },
};
