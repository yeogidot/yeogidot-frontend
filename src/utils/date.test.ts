import { describe, expect, it } from 'vitest';
import {
  convertISOToKorean,
  datetimeLocalToIso,
  formatDatetimeDot,
  isoToDatetimeLocal,
} from './date';

describe('formatDatetimeDot', () => {
  it('바텀시안 규격(2026.10.11 14:30)으로 포맷한다', () => {
    expect(formatDatetimeDot('2026-10-11T14:30:00')).toBe('2026.10.11 14:30');
  });

  it('한 자리 월·시·분은 0으로 채운다', () => {
    expect(formatDatetimeDot('2026-01-02T03:04:00')).toBe('2026.01.02 03:04');
  });
});

describe('datetime-local 변환', () => {
  it('naive local ISO는 입력값과 같은 형태로 되돌아온다', () => {
    const local = '2026-10-11T14:30';
    expect(isoToDatetimeLocal(datetimeLocalToIso(local))).toBe(local);
  });

  it('datetime-local 입력값에 초를 붙여 서버 예시 형태로 만든다', () => {
    expect(datetimeLocalToIso('2026-10-11T14:30')).toBe('2026-10-11T14:30:00');
  });

  it('convertISOToKorean과 동일하게 로컬 시각으로 표시한다', () => {
    const value = '2026-10-11T14:30:00';
    expect(formatDatetimeDot(value)).toBe('2026.10.11 14:30');
    expect(convertISOToKorean(value)).toContain('14시 30분');
  });
});
