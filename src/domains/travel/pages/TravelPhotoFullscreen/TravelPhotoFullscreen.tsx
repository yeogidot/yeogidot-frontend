import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import ArrowBackIcon from '@assets/icons/arrow-back.svg?react';
import ErrorPage from '@components/ErrorPage/ErrorPage';
import FullPhotoLayout from '../../components/FullPhotoLayout/FullPhotoLayout';
import PhotoMetaSheet from '@components/Modal/PhotoMetaSheet/PhotoMetaSheet';
import type { PlaceSuggestion } from '../../types/location.type';
import type { DatedPhotoData, FullPhoto } from '../../types/photo.type';
import { photoService } from 'src/apis/services/photo';
import { travelService } from 'src/apis/services/travel';
import { buildPhotoMetaUpdatePayload } from '@utils/photoMeta';
import { useApi } from 'src/hooks/api';
import useModal from '@hooks/useModal';
import classes from './TravelPhotoFullscreen.module.css';

/**
 * 사진 전체화면을 사진 기록의 하위 경로로 분리한 페이지.
 * 진입 시 히스토리에 새 경로가 쌓여 브라우저·기기 뒤로가기가
 * 사진 기록을 건너뛰지 않고 전체화면만 닫는다. (JIH-65)
 */
export default function TravelPhotoFullscreen() {
  const { travelId, photoId } = useParams<{
    travelId: string;
    photoId: string;
  }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSavingMeta, setIsSavingMeta] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const { openModal, modalElement } = useModal();

  const {
    data: travel,
    loading: travelLoading,
    error: travelError,
    status: travelStatus,
    request: fetchTravel,
  } = useApi(travelService.getTravel);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      navigate('/login', { state: { forward: true }, viewTransition: true });
      return;
    }

    if (travelId) {
      setIsInitialLoading(true);
      void fetchTravel(Number(travelId), token).finally(() => {
        setIsInitialLoading(false);
      });
    } else {
      setIsInitialLoading(false);
    }
  }, [travelId, fetchTravel, navigate]);

  const photo = useMemo<Partial<FullPhoto> | undefined>(() => {
    if (!travel || !photoId) return undefined;
    return travel.days
      .flatMap(day => day.photos ?? [])
      .find(item => item.photoId === Number(photoId));
  }, [travel, photoId]);

  /**
   * 시트에 넘기는 초기 촬영 시각. 촬영 날짜가 없으면 생성일로 채워 표시한다.
   * 저장 판단도 이 초기값 기준으로 해야, 위치만 수정하고 적용했을 때
   * 표시만 했던 생성일이 촬영 날짜로 저장되지 않는다.
   */
  const metaSheetInitialTakenAt = photo?.takenAt ?? photo?.createdDate ?? null;

  // URL 직접 진입처럼 이전 히스토리가 없으면 히스토리를 거슬러
  // 나가지 않고 사진 기록 경로로 복귀한다.
  const handleBack = () => {
    if (location.key === 'default') {
      navigate(`/travel/${travelId}/photos/${photoId}/travel-photo-comment`, {
        replace: true,
      });
      return;
    }

    navigate(-1);
  };

  const handleMetaApply = async (changes: {
    takenAt: string | null;
    place: PlaceSuggestion | null;
  }) => {
    const token = localStorage.getItem('accessToken');
    if (!token || !photoId) return;

    const payload = buildPhotoMetaUpdatePayload(
      {
        takenAt: changes.takenAt,
        coordinates: changes.place
          ? {
              latitude: changes.place.latitude,
              longitude: changes.place.longitude,
            }
          : null,
      },
      {
        takenAt: metaSheetInitialTakenAt,
        coordinates:
          photo?.latitude != null && photo?.longitude != null
            ? { latitude: photo.latitude, longitude: photo.longitude }
            : null,
      }
    );
    // 날짜·위치 변경이 없으면 요청 없이 사진 기록으로 돌아간다.
    if (!payload) {
      handleBack();
      return;
    }

    setIsSavingMeta(true);
    try {
      // 촬영 날짜와 좌표를 PATCH 한 번으로 저장해 부분 저장 실패를 줄인다. (JIH-64)
      await photoService.updatePhotoInfo(Number(photoId), payload, token);
      // 사진 기록이 다시 마운트될 때 여행 상세를 읽어 갱신된 정보를
      // 표시하므로 여기서는 재조회 없이 복귀만 한다.
      handleBack();
    } catch (error) {
      console.error('사진 정보 저장 실패:', error);
      openModal({
        title: '저장 실패',
        message: '사진 정보를 저장하지 못했습니다.',
      });
    } finally {
      setIsSavingMeta(false);
    }
  };

  if (travelError) {
    return <ErrorPage status={travelStatus} message={travelError} />;
  }
  if ((isInitialLoading || travelLoading) && !travel) {
    return <div className={classes.state}>불러오는 중...</div>;
  }
  if (!travel) {
    return <div className={classes.state}>여행 데이터를 찾을 수 없습니다.</div>;
  }
  if (!photo) {
    return <div className={classes.state}>사진을 찾을 수 없습니다.</div>;
  }

  const datedPhotoData: DatedPhotoData = {
    id: photo.photoId ?? Number(photoId),
    url: photo.url ?? '',
    date: photo.createdDate ?? null,
    file: new File([], photo.originalName ?? 'photo'),
    isThumbnail: false,
  };

  return (
    <>
      {/* 검정 레터박스는 화면 가득 유지. 사진 이미지만 시트 실측 높이만큼
          뺀 위쪽 영역에 배치되고, 라운드 밖으로는 검정 레터박스가 보인다. */}
      <div className={classes.fullPhotoScreen}>
        <FullPhotoLayout
          photo={datedPhotoData}
          imageHeight="calc(100vh - var(--photo-meta-sheet-height, 340px))"
        >
          <div className={classes.fullPhotoBack}>
            <button
              type="button"
              className={classes.backButton}
              onClick={handleBack}
              aria-label="사진 기록으로 돌아가기"
            >
              <ArrowBackIcon aria-hidden="true" />
            </button>
          </div>
        </FullPhotoLayout>
      </div>
      <PhotoMetaSheet
        isOpen
        dismissible={false}
        heightVar="--photo-meta-sheet-height"
        onClose={handleBack}
        applying={isSavingMeta}
        initialTakenAt={metaSheetInitialTakenAt}
        initialPlace={
          photo.region && photo.latitude != null && photo.longitude != null
            ? {
                name: photo.region,
                address: '',
                latitude: photo.latitude,
                longitude: photo.longitude,
              }
            : null
        }
        onApply={handleMetaApply}
      />
      {modalElement}
    </>
  );
}
