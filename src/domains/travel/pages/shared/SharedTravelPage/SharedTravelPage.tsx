import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppScheme } from 'src/hooks/useAppScheme';
import AppBar from '@components/AppBar/AppBar';
import AppLaunchBanner from '@components/AppLaunchBanner/AppLaunchBanner';
import classes from './SharedTravelPage.module.css';
import BackgroundMap, { type MapBounds } from '../../../components/Map/Map';
import PhotoMarker from '../../../components/Map/PhotoMarker';
import ChevronRightIcon from '@assets/icons/chevron-right.svg?react';
import { travelService } from 'src/apis/services/travel';
import { useApi } from 'src/hooks/api';
import ErrorPage from '@components/ErrorPage/ErrorPage';
import { formatDateDot } from '@utils/date';
import { formatCardRegion } from '@utils/region';

const MAP_ZOOM = 13;

export default function SharedTravelPage() {
  const navigate = useNavigate();
  const { shareToken } = useParams<{ shareToken: string }>();
  const { isMobile, launchAppScheme } = useAppScheme(shareToken);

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

  // 좌표가 있는 사진 전부를 공유 지도 마커로 사용
  const locatedPhotos = useMemo(() => {
    if (!travel) return [];
    return travel.days.flatMap(day =>
      (day.photos || []).filter(
        photo =>
          photo.url &&
          typeof photo.latitude === 'number' &&
          typeof photo.longitude === 'number'
      )
    );
  }, [travel]);

  const mapCenter = useMemo(() => {
    if (locatedPhotos.length === 0) return undefined;
    const latSum = locatedPhotos.reduce(
      (sum, photo) => sum + (photo.latitude as number),
      0
    );
    const lngSum = locatedPhotos.reduce(
      (sum, photo) => sum + (photo.longitude as number),
      0
    );
    return {
      lat: latSum / locatedPhotos.length,
      lng: lngSum / locatedPhotos.length,
    };
  }, [locatedPhotos]);

  // 마커가 2개 이상이면 전체를 담도록 지도를 확대/축소
  const mapBounds = useMemo<MapBounds | undefined>(() => {
    if (locatedPhotos.length < 2) return undefined;
    const latitudes = locatedPhotos.map(photo => photo.latitude as number);
    const longitudes = locatedPhotos.map(photo => photo.longitude as number);
    return {
      south: Math.min(...latitudes),
      north: Math.max(...latitudes),
      west: Math.min(...longitudes),
      east: Math.max(...longitudes),
    };
  }, [locatedPhotos]);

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

  const handlePhotoClick = (photoId: number) => {
    navigate(`/share/${shareToken}/photos/${photoId}/comment`, {
      viewTransition: true,
      state: { forward: true },
    });
  };

  return (
    <div className={`${classes.page} ${isMobile ? classes.withBanner : ''}`}>
      <AppBar title="여행 공유" />

      <main className={classes.content}>
        <section className={classes.mapArea} aria-label="여행지 지도">
          {locatedPhotos.length > 0 ? (
            <BackgroundMap
              position={mapCenter}
              bounds={mapBounds}
              zoom={MAP_ZOOM}
            >
              {locatedPhotos.map((photo, index) => (
                <PhotoMarker
                  key={`${photo.photoId ?? 'photo'}-${index}`}
                  position={{
                    lat: photo.latitude as number,
                    lng: photo.longitude as number,
                  }}
                  photoUrl={photo.url as string}
                  onClick={() =>
                    photo.photoId && handlePhotoClick(photo.photoId)
                  }
                />
              ))}
            </BackgroundMap>
          ) : (
            <div className={classes.mapEmpty}>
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
