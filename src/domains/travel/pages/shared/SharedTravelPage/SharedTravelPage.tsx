import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CustomOverlay } from 'react-naver-maps';
import classes from './SharedTravelPage.module.css';
import AppBar from '@components/AppBar/AppBar';
import AppLaunchBanner from '@components/AppLaunchBanner/AppLaunchBanner';
import BackgroundMap, { type MapBounds } from '../../../components/Map/Map';
import MiniMapMarker from '../../../components/Map/MiniMapMarker';
import ErrorPage from '@components/ErrorPage/ErrorPage';
import ChevronRightIcon from '@assets/icons/chevron-right.svg?react';
import { travelService } from 'src/apis/services/travel';
import { useApi } from 'src/hooks/api';
import { useAppScheme } from 'src/hooks/useAppScheme';
import { formatDateDot } from '@utils/date';
import { formatCardRegion } from '@utils/region';

const MINI_MAP_ZOOM = 13;

interface DayMapMarker {
  dayNumber: number;
  position: { lat: number; lng: number };
  photoUrl: string;
  label: string;
}

export default function SharedTravelPage() {
  const navigate = useNavigate();
  const { shareToken } = useParams<{ shareToken: string }>();
  const { isMobile, launchAppScheme } = useAppScheme(shareToken);

  // API Hooks
  const {
    data: travel,
    loading: travelLoading,
    error: travelError,
    status: travelStatus,
    request: fetchSharedTravel,
  } = useApi(travelService.getSharedTravel);

  useEffect(() => {
    if (shareToken) {
      fetchSharedTravel(shareToken);
    }
  }, [shareToken, fetchSharedTravel]);

  // 일차별로 좌표가 있는 첫 사진을 미니 지도 마커로 사용
  const dayMarkers = useMemo<DayMapMarker[]>(() => {
    if (!travel) return [];
    return travel.days
      .map(day => {
        const locatedPhoto = (day.photos || []).find(
          photo =>
            photo.url &&
            typeof photo.latitude === 'number' &&
            typeof photo.longitude === 'number'
        );
        if (!locatedPhoto) return null;
        return {
          dayNumber: day.dayNumber,
          position: {
            lat: locatedPhoto.latitude as number,
            lng: locatedPhoto.longitude as number,
          },
          photoUrl: locatedPhoto.url as string,
          label: day.dayRegion
            ? formatCardRegion(day.dayRegion)
            : `${day.dayNumber}일차`,
        };
      })
      .filter((marker): marker is DayMapMarker => marker !== null);
  }, [travel]);

  const mapCenter = useMemo(() => {
    if (dayMarkers.length === 0) return undefined;
    const latSum = dayMarkers.reduce(
      (sum, marker) => sum + marker.position.lat,
      0
    );
    const lngSum = dayMarkers.reduce(
      (sum, marker) => sum + marker.position.lng,
      0
    );
    return {
      lat: latSum / dayMarkers.length,
      lng: lngSum / dayMarkers.length,
    };
  }, [dayMarkers]);

  // 마커가 2개 이상이면 전체를 담도록 지도를 확대/축소
  const mapBounds = useMemo<MapBounds | undefined>(() => {
    if (dayMarkers.length < 2) return undefined;
    const latitudes = dayMarkers.map(marker => marker.position.lat);
    const longitudes = dayMarkers.map(marker => marker.position.lng);
    return {
      south: Math.min(...latitudes),
      north: Math.max(...latitudes),
      west: Math.min(...longitudes),
      east: Math.max(...longitudes),
    };
  }, [dayMarkers]);

  if (travelLoading)
    return (
      <div className={classes.page}>
        <p className={classes.stateText}>불러오는 중...</p>
      </div>
    );
  if (travelError)
    return <ErrorPage status={travelStatus} message={travelError} />;
  if (!travel)
    return (
      <div className={classes.page}>
        <p className={classes.stateText}>여행 데이터를 찾을 수 없습니다.</p>
      </div>
    );

  const handleDayClick = (dayNumber: number) => {
    navigate(`./${dayNumber}`, {
      viewTransition: true,
      state: { forward: true },
    });
  };

  const handleBackClick = () => navigate(-1);

  return (
    <div className={`${classes.page} ${isMobile ? classes.withBanner : ''}`}>
      <AppBar title="여행 상세" onBack={handleBackClick} />

      <main className={classes.content}>
        <section className={classes.miniMap} aria-label="여행지 지도">
          {dayMarkers.length > 0 ? (
            <BackgroundMap
              position={mapCenter}
              bounds={mapBounds}
              zoom={MINI_MAP_ZOOM}
              draggable={false}
            >
              {dayMarkers.map(marker => (
                <CustomOverlay
                  key={marker.dayNumber}
                  position={marker.position}
                >
                  <MiniMapMarker
                    photoUrl={marker.photoUrl}
                    label={marker.label}
                    onClick={() => handleDayClick(marker.dayNumber)}
                  />
                </CustomOverlay>
              ))}
            </BackgroundMap>
          ) : (
            <div className={classes.miniMapEmpty}>
              지도에 표시할 사진이 없습니다
            </div>
          )}
        </section>

        <section className={classes.tripMeta}>
          <h2 className={classes.title}>{travel.title}</h2>
          <div className={classes.metaRow}>
            <span>
              {formatDateDot(travel.startDate)} ~{' '}
              {formatDateDot(travel.endDate)}
            </span>
            {travel.trvRegion && (
              <>
                <span className={classes.metaDot} aria-hidden="true" />
                <span>{formatCardRegion(travel.trvRegion)}</span>
              </>
            )}
          </div>
        </section>

        <div className={classes.dayList}>
          {travel.days.map((day, dayIndex) => {
            const photos = (day.photos || []).filter(photo => photo.url);
            return (
              <div key={day.dayId} className={classes.daySection}>
                {dayIndex > 0 && <div className={classes.separator} />}
                <Link
                  to={`./${day.dayNumber}`}
                  className={classes.dayLink}
                  state={{ forward: true }}
                  viewTransition
                >
                  <div className={classes.dayInfo}>
                    <span className={classes.dayNumber}>
                      {day.dayNumber}일차
                    </span>
                    <span className={classes.dayDate}>
                      {formatDateDot(day.date)}
                    </span>
                    {day.dayRegion && (
                      <span className={classes.dayRegion}>
                        {formatCardRegion(day.dayRegion)}
                      </span>
                    )}
                  </div>
                  <span className={classes.chevron}>
                    <ChevronRightIcon
                      className={classes.chevronIcon}
                      aria-hidden="true"
                    />
                  </span>
                </Link>

                {photos.length > 0 && (
                  <div className={classes.photoStrip}>
                    {photos.map((photo, photoIndex) => {
                      const image = (
                        <img
                          src={photo.url}
                          alt={`${day.dayNumber}일차 사진 ${photoIndex + 1}`}
                          loading="lazy"
                          draggable={false}
                        />
                      );
                      return photo.photoId ? (
                        <Link
                          key={`${photo.photoId}-${photoIndex}`}
                          to={`/share/${shareToken}/photos/${photo.photoId}/comment`}
                          className={classes.photoCard}
                          state={{ forward: true }}
                          viewTransition
                        >
                          {image}
                        </Link>
                      ) : (
                        <div
                          key={`photo-${photoIndex}`}
                          className={classes.photoCard}
                        >
                          {image}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {isMobile && <AppLaunchBanner onAppLaunch={launchAppScheme} />}
    </div>
  );
}
