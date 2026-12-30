import type { PlaceSuggestion } from '../../domains/travel/types/location.type';

/**
 * TODO(JIH-64): 백엔드 OpenAPI 명세(v3/api-docs)에 장소 검색 API가 없다.
 * 검색 API가 생기는 날 `locationService.searchPlaces`만 http.get으로 교체하면 되고
 * 호출부(LocationSearchSheet)는 그대로 둔다.
 */
export const DUMMY_PLACES: PlaceSuggestion[] = [
  {
    name: '광안리해수욕장',
    address: '부산 수영구 광안해변로 219',
    latitude: 35.1583,
    longitude: 129.119,
  },
  {
    name: '광안대교',
    address: '부산 수영구 동수영로 380',
    latitude: 35.1396,
    longitude: 129.1128,
  },
  {
    name: '민락수변공원',
    address: '부산 수영구 민락동 891',
    latitude: 35.1616,
    longitude: 129.1249,
  },
  {
    name: '카페 광안보기',
    address: '부산 수영구 광안해변로 158',
    latitude: 35.1573,
    longitude: 129.1178,
  },
  {
    name: '수영시장',
    address: '부산 수영구 수영로 700',
    latitude: 35.1606,
    longitude: 129.1138,
  },
];

export const locationService = {
  /** 검색어(공백이면 전체)로 장소 후보를 거른다. 명세상 서버 검색이 없어 당분간 로컬 더미 필터. */
  searchPlaces: async (query: string): Promise<PlaceSuggestion[]> => {
    const q = query.trim();
    if (!q) return DUMMY_PLACES;
    return DUMMY_PLACES.filter(
      place => place.name.includes(q) || place.address.includes(q)
    );
  },
};
