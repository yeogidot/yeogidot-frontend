import type { DatedPhotoData } from 'src/domains/travel/types/photo.type';

export const convertISOToKorean = (ISOString: string) => {
  const koreanDate = new Date(ISOString);
  const year = koreanDate.getFullYear();
  const month = (koreanDate.getMonth() + 1).toString().padStart(2, '0');
  const date = koreanDate.getDate().toString().padStart(2, '0');
  const hours = koreanDate.getHours().toString().padStart(2, '0');
  const minutes = koreanDate.getMinutes().toString().padStart(2, '0');
  return `${year}-${month}-${date} ${hours}시 ${minutes}분`;
};

export const formatDateDot = (ISOString: string) => {
  const koreanDate = new Date(ISOString);
  const year = koreanDate.getFullYear();
  const month = (koreanDate.getMonth() + 1).toString().padStart(2, '0');
  const date = koreanDate.getDate().toString().padStart(2, '0');
  return `${year}.${month}.${date}`;
};

export const dateCompare = (a: DatedPhotoData, b: DatedPhotoData) => {
  return new Date(a.date ?? 0).getTime() - new Date(b.date ?? 0).getTime();
};

/** ISO(또는 naive local) 시각을 "2026.10.11 14:30" 형태로 바꾼다. */
export const formatDatetimeDot = (ISOString: string) => {
  const date = new Date(ISOString);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${year}.${month}.${day} ${hours}:${minutes}`;
};

/** ISO 시각을 datetime-local 입력값("YYYY-MM-DDTHH:mm", 로컬 기준)으로 바꾼다. */
export const isoToDatetimeLocal = (ISOString: string) => {
  const date = new Date(ISOString);
  const timezoneOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
};

/** datetime-local 입력값을 서버가 예시로 쓰는 "YYYY-MM-DDTHH:mm:ss" 형태로 바꾼다. */
export const datetimeLocalToIso = (local: string) => {
  return local.length === 16 ? `${local}:00` : local;
};

/**
 * 두 시각 문자열이 표기가 달라도 같은 순간이면 true.
 * 서버(`2026-01-01T10:00:00`)와 datetime-local 라운드트립(`2026-01-01T10:00`)처럼
 * 문자열은 달라도 변경으로 보지 않아야 할 비교에 쓴다.
 */
export const isSameInstant = (
  value: string,
  baseline: string | null | undefined
) => {
  if (baseline == null) return false;
  if (value === baseline) return true;
  const time = new Date(value).getTime();
  const baselineTime = new Date(baseline).getTime();
  if (Number.isNaN(time) || Number.isNaN(baselineTime)) return false;
  return time === baselineTime;
};
