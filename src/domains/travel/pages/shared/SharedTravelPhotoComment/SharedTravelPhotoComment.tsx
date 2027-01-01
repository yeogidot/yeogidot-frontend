import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppScheme } from 'src/hooks/useAppScheme';
import AppBar from '@components/AppBar/AppBar';
import AppLaunchBanner from '@components/AppLaunchBanner/AppLaunchBanner';
import BackButton from '@components/Buttons/BackButton/GrayBackButton/GrayBackButton';
import FullPhotoLayout from '../../../components/FullPhotoLayout/FullPhotoLayout';
import ErrorPage from '@components/ErrorPage/ErrorPage';
import LocationIcon from '@assets/icons/location-on.svg?react';
import classes from './SharedTravelPhotoComment.module.css';
import type { DatedPhotoData, FullPhoto } from '../../../types/photo.type';
import { travelService } from 'src/apis/services/travel';
import { useApi } from 'src/hooks/api';
import { formatDateDot } from '@utils/date';
import { formatCardRegion } from '@utils/region';

export default function SharedTravelPhotoComment() {
  const { shareToken, photoId } = useParams<{
    shareToken: string;
    photoId: string;
  }>();
  const [isFullPhoto, setIsFullPhoto] = useState(false);
  const navigate = useNavigate();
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

  // 사진과 최신 코멘트 찾기
  let photo: FullPhoto | undefined;
  if (travel && photoId) {
    const allPhotos = travel.days.flatMap(day => day.photos as FullPhoto[]);
    photo = allPhotos.find(p => p.photoId === Number(photoId));
  }

  if (travelLoading)
    return (
      <div className={classes.page}>
        <p className={classes.stateText}>불러오는 중...</p>
      </div>
    );
  if (travelError)
    return <ErrorPage status={travelStatus} message={travelError} />;
  if (!photo)
    return (
      <div className={classes.page}>
        <p className={classes.stateText}>사진 데이터를 찾을 수 없습니다.</p>
      </div>
    );

  const latestComment =
    photo.comments && photo.comments.length > 0
      ? [...photo.comments].sort((a, b) => b.commentId - a.commentId)[0]
      : null;

  const photoRegion = photo.region
    ? formatCardRegion(photo.region)
    : photo.latitude != null && photo.longitude != null
      ? `${photo.latitude}, ${photo.longitude}`
      : '';

  const datedPhotoData: DatedPhotoData = {
    id: photo.photoId ?? Number(photoId),
    url: photo.url || '',
    date: photo.createdDate || new Date().toISOString(),
    file: new File([], photo.originalName ?? 'photo'),
    isThumbnail: false,
  };

  if (isFullPhoto) {
    return (
      <FullPhotoLayout photo={datedPhotoData}>
        <div className={classes.fullPhotoBack} style={{ zIndex: 10 }}>
          <BackButton onClick={() => setIsFullPhoto(false)} />
        </div>
      </FullPhotoLayout>
    );
  }

  return (
    <div className={`${classes.page} ${isMobile ? classes.withBanner : ''}`}>
      <AppBar title="코멘트" onBack={() => navigate(-1)} />

      <main className={classes.content}>
        <button
          type="button"
          className={classes.photoCard}
          onClick={() => setIsFullPhoto(true)}
          aria-label="사진 크게 보기"
        >
          <img src={photo.url} alt={`여행 사진 ${photoId}`} draggable={false} />
        </button>

        <section className={classes.photoMeta} aria-label="사진 정보">
          {photo.takenAt && (
            <div className={classes.metaDate}>
              {formatDateDot(photo.takenAt)}
            </div>
          )}
          {photoRegion && (
            <div className={classes.region}>
              <LocationIcon className={classes.regionIcon} aria-hidden="true" />
              <span>{photoRegion}</span>
            </div>
          )}
        </section>

        <section className={classes.commentSection} aria-label="사진 코멘트">
          <div className={classes.commentBody}>
            {latestComment ? (
              <p className={classes.commentText}>{latestComment.content}</p>
            ) : (
              <p className={classes.emptyComment}>작성된 코멘트가 없습니다.</p>
            )}
          </div>
        </section>
      </main>

      {isMobile && <AppLaunchBanner onAppLaunch={launchAppScheme} />}
    </div>
  );
}
