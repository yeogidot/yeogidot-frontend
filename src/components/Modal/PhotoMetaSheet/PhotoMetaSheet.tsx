import { useEffect, useRef, useState } from 'react';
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
import { formatPlaceAddress } from '@utils/region';
import type { PlaceSuggestion } from '../../../domains/travel/types/location.type';
import classes from './PhotoMetaSheet.module.css';

interface Props {
  isOpen: boolean;
  /** 시트의 닫힘(드래그·배경 탭)과 취소 버튼이 같은 동작을 하도록 한다. */
  onClose: () => void;
  onApply: (changes: {
    takenAt: string | null;
    place: PlaceSuggestion | null;
  }) => void;
  /** 서버/로컬에 저장된 ISO 촬영 시각 */
  initialTakenAt: string | null;
  /** 이미 선택된 위치가 있으면 표시용 초기값 */
  initialPlace?: PlaceSuggestion | null;
  /** 적용 중(서버 저장) 버튼 비용 처리 */
  applying?: boolean;
  /**
   * 드래그로 닫을 수 있는지.
   * 전체화면 진입 시 항상 떠 있는 기본 시트는 false로 둔다(취소 버튼으로만 닫힘).
   */
  dismissible?: boolean;
  /** 시트 실측 높이를 내보낼 CSS 변수(사진을 시트 위에만 배치할 때 사용) */
  heightVar?: string;
}

/**
 * 사진 전체화면의 날짜·위치 설정 바텀시안(3402:181) 구현.
 * - 날짜 행: 누르면 datetime-local 피커를 즉시 연다 (DatetimeModal과 같은 입력 방식)
 * - 위치 행: 누르면 위치 검색 시트(서버 검색)를 위에 띄운다
 * - 적용: 변경된 takenAt과 선택한 위치를 부모에게 전달 (저장은 부모 책임)
 * - 디밍은 하지 않는다(디밍은 위에 얹히는 검색 시트부터).
 */
export default function PhotoMetaSheet({
  isOpen,
  onClose,
  onApply,
  initialTakenAt,
  initialPlace = null,
  applying = false,
  dismissible = true,
  heightVar,
}: Props) {
  const [takenAt, setTakenAt] = useState<string | null>(initialTakenAt);
  const [place, setPlace] = useState<PlaceSuggestion | null>(initialPlace);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTakenAt(initialTakenAt);
      setPlace(initialPlace);
      setIsSearchOpen(false);
    }
    // initialPlace는 상위에서 새 객체로 들어와도 값이 같으면 재동기화 불필요 → key 대신 isOpen 기준
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const openDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      // showPicker 미지원/실패 시 네이티브 입력 클릭으로 폴백
      input.focus();
      input.click();
    }
  };

  return (
    <>
      <BottomSheet
        isOpen={isOpen}
        onClose={onClose}
        title="날짜 및 위치 설정"
        /* 내용 높이만큼만 차지해 시안처럼 하단 빈 공간이 없게 한다. */
        detent="content"
        snapPoints={[0, 1]}
        initialSnap={1}
        dimmed={false}
        dismissible={dismissible}
        heightVar={heightVar}
      >
        <div className={classes.selectors}>
          <button
            type="button"
            className={classes.selector}
            onClick={openDatePicker}
          >
            <span className={classes.selectorLeft}>
              <CalendarIcon className={classes.icon} />
              <span className={classes.selectorText}>
                <span className={classes.label}>날짜</span>
                <span
                  className={takenAt ? classes.value : classes.valuePlaceholder}
                >
                  {takenAt
                    ? formatDatetimeDot(takenAt)
                    : '날짜 정보 없음 — 눌러서 입력'}
                </span>
              </span>
            </span>
            <ChevronIcon className={classes.caret} />
            {/* 행 안의 숨은 입력: showPicker()의 앵커이자 값 변경 수신용 */}
            <input
              ref={dateInputRef}
              className={classes.hiddenDateInput}
              type="datetime-local"
              tabIndex={-1}
              aria-hidden="true"
              value={takenAt ? isoToDatetimeLocal(takenAt) : ''}
              onChange={event => {
                const next = event.currentTarget.value;
                if (next) setTakenAt(datetimeLocalToIso(next));
              }}
            />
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
                  className={place ? classes.value : classes.valuePlaceholder}
                >
                  {place
                    ? formatPlaceAddress(place.address) || place.name
                    : '위치 정보 없음 — 눌러서 추가'}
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
              // 날짜가 없어도 위치 선택만으로도 저장할 수 있게 한다. (JIH-64)
              if (takenAt || place) onApply({ takenAt, place });
            }}
            disabled={applying || (!takenAt && !place)}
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
