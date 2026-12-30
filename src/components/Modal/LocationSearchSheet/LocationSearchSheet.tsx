import { useEffect, useState } from 'react';
import BottomSheet from '@components/BottomSheet/BottomSheet';
import {
  LOCATION_QUERY_MAX_LENGTH,
  locationService,
} from 'src/apis/services/location';
import type { PlaceSuggestion } from '../../../domains/travel/types/location.type';
import classes from './LocationSearchSheet.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (place: PlaceSuggestion) => void;
  /** 뒷 시트 위에 뜨므로 기본 시트보다 큰 zIndex가 필요하다. */
  zIndex?: number;
}

/** 서버 검색이므로 키 입력마다 호출하지 않도록 짧게 묶는다. */
const DEBOUNCE_MS = 300;

type SearchStatus = 'idle' | 'loading' | 'done' | 'error';

/**
 * 위치 검색 바텀시안(3414:258) 구현.
 * 후보는 `GET /api/places/search`(정확도순 최대 15건)로 검색한다.
 */
export default function LocationSearchSheet({
  isOpen,
  onClose,
  onSelect,
  zIndex = 1100,
}: Props) {
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<PlaceSuggestion[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setPlaces([]);
      setStatus('idle');
      return;
    }
    const q = query.trim();
    if (!q) {
      setPlaces([]);
      setStatus('idle');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    const timer = setTimeout(() => {
      const token = localStorage.getItem('accessToken') ?? '';
      locationService
        .searchPlaces(q, token)
        .then(result => {
          if (cancelled) return;
          setPlaces(result);
          setStatus('done');
        })
        .catch(() => {
          // 401·503 등 서버 오류는 재시도 안내로 통일한다(검색어 수정으로 재발동).
          if (cancelled) return;
          setPlaces([]);
          setStatus('error');
        });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, query]);

  const renderBody = () => {
    if (status === 'loading') {
      return <p className={classes.empty}>검색 중...</p>;
    }
    if (status === 'error') {
      return (
        <p className={classes.empty}>
          검색에 실패했습니다. 잠시 후 다시 시도해 주세요.
        </p>
      );
    }
    if (status === 'idle') {
      return <p className={classes.empty}>검색어를 입력해 주세요.</p>;
    }
    if (places.length === 0) {
      return <p className={classes.empty}>검색 결과가 없습니다.</p>;
    }
    return (
      <ul className={classes.list}>
        {places.map(place => (
          <li key={`${place.name}-${place.latitude}-${place.longitude}`}>
            <button
              type="button"
              className={classes.item}
              onClick={() => onSelect(place)}
            >
              <span className={classes.name}>{place.name}</span>
              <span className={classes.address}>{place.address}</span>
            </button>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="위치 검색"
      /* 화면의 80% 크기로 고정. 더 커지지는 않고, 아래로 드래그/backdrop 탭으로
         닫을 수 있다. scroller 높이로 지정하는 이유: content detent에서
         컨테이너 height가 라이브러리에 의해 auto로 강제되기 때문. */
      detent="content"
      snapPoints={[0, 1]}
      initialSnap={1}
      contentHeight="calc(80dvh - 20px)"
      zIndex={zIndex}
    >
      <div className={classes.searchField}>
        <input
          className={classes.searchInput}
          type="search"
          inputMode="search"
          placeholder="장소를 입력하세요"
          value={query}
          maxLength={LOCATION_QUERY_MAX_LENGTH}
          onChange={event => setQuery(event.currentTarget.value)}
          aria-label="장소 검색"
        />
      </div>
      {renderBody()}
    </BottomSheet>
  );
}
