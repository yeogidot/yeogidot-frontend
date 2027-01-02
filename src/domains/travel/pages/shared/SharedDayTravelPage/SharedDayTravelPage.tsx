import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppScheme } from 'src/hooks/useAppScheme';
import AppBar from '@components/AppBar/AppBar';
import AppLaunchBanner from '@components/AppLaunchBanner/AppLaunchBanner';
import ErrorPage from '@components/ErrorPage/ErrorPage';
import LocationIcon from '@assets/icons/location-on.svg?react';
import { travelService } from 'src/apis/services/travel';
import { useApi } from 'src/hooks/api';
import { formatDateDot } from '@utils/date';
import { formatCardRegion } from '@utils/region';
import classes from './SharedDayTravelPage.module.css';

export default function SharedDayTravelPage() {
  const navigate = useNavigate();
  const { shareToken, day } = useParams<{ shareToken: string; day: string }>();
  const { isMobile, launchAppScheme } = useAppScheme(shareToken, day);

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

  const dayTravel = travel.days.find(item => item.dayNumber === Number(day));
  if (!dayTravel)
    return (
      <div className={classes.page}>
        <p className={classes.stateText}>해당 일차의 여행 데이터가 없습니다.</p>
      </div>
    );

  const photos = [...(dayTravel.photos ?? [])].sort((first, second) => {
    if (!first.takenAt && !second.takenAt) return 0;
    if (!first.takenAt) return 1;
    if (!second.takenAt) return -1;
    return (
      new Date(first.takenAt).getTime() - new Date(second.takenAt).getTime()
    );
  });

  // 기존 공유 API 응답의 일기 필드 변형(diaryContent/문자열)을 안전하게 처리한다.
  const diaryData = dayTravel.diary as
    | { content?: string | null; diaryContent?: string | null }
    | string
    | null;
  const dailyComment =
    typeof diaryData === 'string'
      ? diaryData.trim()
      : diaryData?.content?.trim() || diaryData?.diaryContent?.trim() || '';

  const handleBackClick = () => navigate(-1);

  const handlePhotoClick = (photoId: number) => {
    navigate(`/share/${shareToken}/photos/${photoId}/comment`, {
      viewTransition: true,
      state: { forward: true },
    });
  };

  return (
    <div className={`${classes.page} ${isMobile ? classes.withBanner : ''}`}>
      <AppBar title="일차별 기록" onBack={handleBackClick} />

      <main className={classes.content}>
        <section className={classes.dayHeading} aria-label="일차 정보">
          <h2>
            {dayTravel.dayNumber}일차 · {formatDateDot(dayTravel.date)}
          </h2>
          {dayTravel.dayRegion && (
            <div className={classes.region}>
              <LocationIcon className={classes.regionIcon} aria-hidden="true" />
              <span>{formatCardRegion(dayTravel.dayRegion)}</span>
            </div>
          )}
        </section>

        <section className={classes.diarySection} aria-label="여행일기">
          <div className={classes.diaryBody}>
            {dailyComment ? (
              <p className={classes.diaryText}>{dailyComment}</p>
            ) : (
              <p className={classes.emptyDiary}>아직 여행일기가 없습니다.</p>
            )}
          </div>
        </section>

        <section className={classes.timeline} aria-labelledby="timeline-title">
          <h2 id="timeline-title" className={classes.timelineTitle}>
            타임라인 사진
          </h2>
          {photos.length > 0 ? (
            <div className={classes.photoGrid}>
              {photos.map((photo, index) => {
                const image = (
                  <img
                    src={photo.url}
                    alt={`${dayTravel.dayNumber}일차 사진 ${index + 1}`}
                    loading="lazy"
                    draggable={false}
                  />
                );

                return (
                  <article
                    className={classes.photoCard}
                    key={photo.photoId ?? `${dayTravel.dayId}-${index}`}
                  >
                    {photo.photoId ? (
                      <button
                        type="button"
                        className={classes.photoButton}
                        onClick={() => handlePhotoClick(photo.photoId!)}
                        aria-label={`${dayTravel.dayNumber}일차 사진 ${index + 1} 보기`}
                      >
                        {image}
                      </button>
                    ) : (
                      <div className={classes.photoImage}>{image}</div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className={classes.emptyPhotos}>등록된 사진이 없습니다.</p>
          )}
        </section>
      </main>

      {isMobile && <AppLaunchBanner onAppLaunch={launchAppScheme} />}
    </div>
  );
}
