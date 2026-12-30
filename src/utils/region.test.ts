import { describe, it, expect } from 'vitest';
import { formatCardRegion, formatPlaceAddress } from './region';

describe('formatCardRegion', () => {
  it.each([
    ['경기도 수원시', '수원'],
    ['경기도 성남시 분당구', '성남 분당구'],
    ['제주특별자치도 서귀포시', '서귀포'],
    ['제주특별자치도', '제주'],
    ['부산광역시', '부산'],
    ['부산광역시 해운대구', '부산 해운대구'],
    ['서울특별시 강남구', '서울 강남구'],
    ['세종특별자치시', '세종'],
    ['수원시', '수원'],
    ['경상남도', '경남'],
    ['경상북도', '경북'],
    ['전라남도', '전남'],
    ['전라북도', '전북'],
    ['충청남도', '충남'],
    ['충청북도', '충북'],
    ['경상남도 창원시', '창원'],
    ['강원특별자치도', '강원'],
    ['영도', '영도'],
    ['해운대', '해운대'],
  ])('%s → %s', (input, expected) => {
    expect(formatCardRegion(input)).toBe(expected);
  });
});

describe('formatPlaceAddress', () => {
  it('주소에서 광역/기초 단위까지만 남긴다', () => {
    expect(formatPlaceAddress('부산 수영구 광안해변로 219')).toBe('부산 수영구');
  });

  it('광역시/도 접미사는 카드 지역 포맷과 동일하게 줄인다', () => {
    expect(formatPlaceAddress('서울특별시 강남구 테헤란로 123')).toBe(
      '서울 강남구'
    );
    // 기존 formatCardRegion 규칙대로 기초지자체의 '시' 접미사도 줄어든다
    expect(formatPlaceAddress('제주특별자치도 제주시 애월읍 1')).toBe('제주');
  });

  it('토큰이 하나면 그대로 둔다', () => {
    expect(formatPlaceAddress('광안리')).toBe('광안리');
    expect(formatPlaceAddress('')).toBe('');
  });
});
