import { useEffect, useState } from 'react';
import BottomSheet from '@components/BottomSheet/BottomSheet';
import { locationService } from 'src/apis/services/location';
import type { PlaceSuggestion } from '../../../domains/travel/types/location.type';
import classes from './LocationSearchSheet.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (place: PlaceSuggestion) => void;
  /** 뒷 시트 위에 뜨므로 기본 시트보다 큰 zIndex가 필요하다. */
  zIndex?: number;
}

/**
 * 위치 검색 바텀시안(3414:258) 구현.
 * 장소 검색 API가 없어 후보는 locationService의 더미 데이터로 필터링한다.
 */
export default function LocationSearchSheet({
  isOpen,
  onClose,
  onSelect,
  zIndex = 1100,
}: Props) {
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<PlaceSuggestion[]>([]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setPlaces([]);
      return;
    }
    let cancelled = false;
    locationService.searchPlaces(query).then(result => {
      if (!cancelled) setPlaces(result);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, query]);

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
          onChange={event => setQuery(event.currentTarget.value)}
          aria-label="장소 검색"
        />
      </div>
      {places.length === 0 ? (
        <p className={classes.empty}>검색 결과가 없습니다.</p>
      ) : (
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
      )}
    </BottomSheet>
  );
}
