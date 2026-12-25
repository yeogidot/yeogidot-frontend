import { useEffect, useState } from 'react';
import BottomSheet from '@components/BottomSheet/BottomSheet';
import LocationSearchSheet from '../LocationSearchSheet/LocationSearchSheet';
import CalendarIcon from '@assets/icons/calendar-month.svg?react';
import LocationIcon from '@assets/icons/location-on.svg?react';
import ChevronIcon from '@assets/icons/chevron-right.svg?react';
import {
  formatDatetimeDot,
  isoToDatetimeLocal,
  datetimeLocalToIso,
} from '@utils/date';
import type { PlaceSuggestion } from '../../../domains/travel/types/location.type';
import classes from './PhotoMetaSheet.module.css';

interface Props {
  isOpen: boolean;
  /** 시트의 닫힘(드래그·배경 탭)과 취소 버튼이 같은 동작을 하도록 한다. */
  onClose: () => void;
  onApply: (changes: { takenAt: string; place: PlaceSuggestion | null }) => void;
  /** 서버/로컬에 저장된 ISO 촬영 시각 */
  initialTakenAt: string | null;
  /** 이미 선택된 위치가 있으면 표시용 초기값 */
  initialPlace?: PlaceSuggestion | null;
  /** 적용 중(서버 저장) 버튼 비용 처리 */
  applying?: boolean;
}

/**
 * 사진 전체화면의 날짜·위치 설정 바텀시안(3402:181) 구현.
 * - 날짜 행: 누르면 datetime-local 입력으로 전환 (DatetimeModal과 같은 방식, 시트는 유지)
 * - 위치 행: 누르면 위치 검색 시트(더미 후보)를 위에 띄움
 * - 적용: 변경된 takenAt과 선택한 위치를 부모에게 전달 (저장은 부모 책임)
 */
export default function PhotoMetaSheet({
  isOpen,
  onClose,
  onApply,
  initialTakenAt,
  initialPlace = null,
  applying = false,
}: Props) {
  const [takenAt, setTakenAt] = useState<string | null>(initialTakenAt);
  const [place, setPlace] = useState<PlaceSuggestion | null>(initialPlace);
  const [isEditingDate, setIsEditingDate] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTakenAt(initialTakenAt);
      setPlace(initialPlace);
      setIsEditingDate(false);
      setIsSearchOpen(false);
    }
    // initialPlace는 상위에서 새 객체로 들어와도 값이 같으면 재동기화 불필요 → key 대신 isOpen 기준
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <>
      <BottomSheet
        isOpen={isOpen}
        onClose={onClose}
        title="날짜 및 위치 설정"
        snapPoints={[0, 0.5, 1]}
        initialSnap={1}
      >
        <div className={classes.selectors}>
          <button
            type="button"
            className={classes.selector}
            onClick={() => setIsEditingDate(prev => !prev)}
            aria-expanded={isEditingDate}
          >
            <span className={classes.selectorLeft}>
              <CalendarIcon className={classes.icon} />
              <span className={classes.selectorText}>
                <span className={classes.label}>날짜</span>
                {isEditingDate ? (
                  <input
                    className={classes.dateInput}
                    type="datetime-local"
                    value={takenAt ? isoToDatetimeLocal(takenAt) : ''}
                    onChange={event => {
                      const next = event.currentTarget.value;
                      if (next) setTakenAt(datetimeLocalToIso(next));
                    }}
                    onClick={event => event.stopPropagation()}
                    aria-label="촬영 날짜 및 시간"
                  />
                ) : (
                  <span className={classes.value}>
                    {takenAt
                      ? formatDatetimeDot(takenAt)
                      : '날짜 정보 없음 — 눌러서 입력'}
                  </span>
                )}
              </span>
            </span>
            <ChevronIcon className={classes.caret} />
          </button>

          <button
            type="button"
            className={classes.selector}
            onClick={() => setIsSearchOpen(true)}
          >
            <span className={classes.selectorLeft}>
              <LocationIcon className={classes.icon} />
              <span className={classes.selectorText}>
                <span className={classes.label}>위치</span>
                <span
                  className={
                    place ? classes.value : classes.valuePlaceholder
                  }
                >
                  {place ? place.name : '위치 정보 없음 — 눌러서 추가'}
                </span>
              </span>
            </span>
            <ChevronIcon className={classes.caret} />
          </button>
        </div>

        <div className={classes.buttonGroup}>
          <button
            type="button"
            className={`${classes.button} ${classes.cancelButton}`}
            onClick={onClose}
            disabled={applying}
          >
            취소
          </button>
          <button
            type="button"
            className={`${classes.button} ${classes.applyButton}`}
            onClick={() => {
              if (takenAt) onApply({ takenAt, place });
            }}
            disabled={applying || !takenAt}
          >
            {applying ? '적용 중…' : '적용'}
          </button>
        </div>
      </BottomSheet>

      <LocationSearchSheet
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelect={selected => {
          setPlace(selected);
          setIsSearchOpen(false);
        }}
      />
    </>
  );
}
