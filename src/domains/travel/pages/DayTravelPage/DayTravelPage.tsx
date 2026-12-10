import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ArrowBackIcon from '@assets/icons/arrow-back.svg?react';
import LocationIcon from '@assets/icons/location-on.svg?react';
import TrashIcon from '@assets/icons/trash-outline.svg?react';
import DeleteConfirmModal from '@components/Modal/DeleteConfirmModal';
import ErrorPage from '@components/ErrorPage/ErrorPage';
import { travelService } from 'src/apis/services/travel';
import { useApi } from 'src/hooks/api';
import { formatDateDot } from '@utils/date';
import { formatCardRegion } from '@utils/region';
import classes from './DayTravelPage.module.css';

const formatPhotoTime = (takenAt?: string | null) => {
  if (!takenAt) return '--:--';

  const date = new Date(takenAt);
  if (Number.isNaN(date.getTime())) return '--:--';

  return new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Seoul',
  }).format(date);
};

export default function DayTravelPage() {
  const navigate = useNavigate();
  const { travelId, day } = useParams<{ travelId: string; day: string }>();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isEditingDiary, setIsEditingDiary] = useState(false);
  const [diaryDraft, setDiaryDraft] = useState('');
  const [diarySaving, setDiarySaving] = useState(false);
  const [diaryError, setDiaryError] = useState<string | null>(null);
  const diaryInputRef = useRef<HTMLTextAreaElement>(null);

  const {
    data: travel,
    loading: travelLoading,
    error: travelError,
    status: travelStatus,
    request: fetchTravel,
  } = useApi(travelService.getTravel);

  const { request: deleteTravelDay } = useApi(travelService.deleteTravelDay);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (travelId && token) {
      fetchTravel(Number(travelId), token);
    }
  }, [travelId, fetchTravel]);

  useEffect(() => {
    if (!isEditingDiary) return;
    const textarea = diaryInputRef.current;
    if (!textarea) return;
    textarea.focus();
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [isEditingDiary, diaryDraft]);

  if (travelLoading) {
    return <div className={classes.state}>불러오는 중...</div>;
  }
  if (travelError) {
    return <ErrorPage status={travelStatus} message={travelError} />;
  }
  if (!travel) {
    return <div className={classes.state}>여행 데이터를 찾을 수 없습니다.</div>;
  }

  const dayTravel = travel.days.find(item => item.dayNumber === Number(day));
  if (!dayTravel) {
    return (
      <div className={classes.state}>해당 일차의 여행 데이터가 없습니다.</div>
    );
  }

  const photos = [...(dayTravel.photos ?? [])].sort((first, second) => {
    if (!first.takenAt && !second.takenAt) return 0;
    if (!first.takenAt) return 1;
    if (!second.takenAt) return -1;
    return (
      new Date(first.takenAt).getTime() - new Date(second.takenAt).getTime()
    );
  });
  const diaryContent = dayTravel.diary?.content?.trim() ?? '';

  const handleBackClick = () => navigate(-1);

  const handleDiaryEditClick = () => {
    setDiaryDraft(diaryContent);
    setDiaryError(null);
    setIsEditingDiary(true);
  };

  const handleDiaryCancelClick = () => {
    setIsEditingDiary(false);
    setDiaryDraft('');
    setDiaryError(null);
  };

  const handleDiarySaveClick = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const content = diaryDraft.trim();

    // 새 일기 작성 중 내용이 비어 있으면 저장 요청 없이 편집만 종료
    if (!content && !dayTravel.diary?.logId) {
      handleDiaryCancelClick();
      return;
    }

    setDiarySaving(true);
    setDiaryError(null);
    try {
      if (!content && dayTravel.diary?.logId) {
        // 내용을 모두 지웠으면 기존 일기 기록 삭제
        await travelService.deleteTravelLog(dayTravel.diary.logId, token);
      } else if (dayTravel.diary?.logId) {
        await travelService.updateTravelLog(
          dayTravel.diary.logId,
          content,
          token
        );
      } else {
        await travelService.createNewTravelLog(dayTravel.dayId, content, token);
      }
      setIsEditingDiary(false);
      setDiaryDraft('');
      await fetchTravel(Number(travelId), token);
    } catch (error) {
      console.error('여행일기 저장 실패:', error);
      setDiaryError('저장에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setDiarySaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    const token = localStorage.getItem('accessToken');
    if (dayTravel.dayId && token) {
      await deleteTravelDay(dayTravel.dayId, token);
      navigate(-1);
    }
    setShowDeleteModal(false);
  };

  const handlePhotoClick = (photoId: number) => {
    navigate(`/travel/${travelId}/photos/${photoId}/travel-photo-comment`, {
      viewTransition: true,
      state: { forward: true },
    });
  };

  return (
    <div className={classes.page}>
      <header className={classes.appBar}>
        <button
          type="button"
          className={classes.backButton}
          onClick={handleBackClick}
          aria-label="뒤로가기"
        >
          <ArrowBackIcon className={classes.backIcon} aria-hidden="true" />
        </button>
        <h1 className={classes.appBarTitle}>일차별 기록</h1>
        <div className={classes.headerAction}>
          <button
            type="button"
            className={classes.deleteButton}
            onClick={() => setShowDeleteModal(true)}
            aria-label="일차 삭제"
          >
            <TrashIcon className={classes.deleteIcon} aria-hidden="true" />
          </button>
        </div>
      </header>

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

        <section className={classes.diaryCard} aria-label="여행일기">
          <div className={classes.diaryActions}>
            {isEditingDiary ? (
              <>
                <button
                  type="button"
                  className={classes.cancelButton}
                  onClick={handleDiaryCancelClick}
                  disabled={diarySaving}
                >
                  취소
                </button>
                <button
                  type="button"
                  className={classes.saveButton}
                  onClick={handleDiarySaveClick}
                  disabled={diarySaving}
                >
                  {diarySaving ? '저장 중...' : '저장'}
                </button>
              </>
            ) : (
              <button
                type="button"
                className={classes.editButton}
                onClick={handleDiaryEditClick}
              >
                {diaryContent ? '수정' : '작성'}
              </button>
            )}
          </div>
          {isEditingDiary ? (
            <>
              <span className={classes.quoteMark} aria-hidden="true">
                “
              </span>
              <textarea
                ref={diaryInputRef}
                className={classes.diaryInput}
                value={diaryDraft}
                onChange={event => setDiaryDraft(event.target.value)}
                placeholder="이날의 기록을 작성해 보세요."
                rows={3}
              />
              {diaryError && <p className={classes.diaryError}>{diaryError}</p>}
            </>
          ) : (
            <>
              <span className={classes.quoteMark} aria-hidden="true">
                “
              </span>
              {diaryContent ? (
                <p className={classes.diaryText}>{diaryContent}</p>
              ) : (
                <p className={classes.emptyDiary}>아직 여행일기가 없습니다.</p>
              )}
            </>
          )}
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
                const region = photo.region
                  ? formatCardRegion(photo.region)
                  : dayTravel.dayRegion
                    ? formatCardRegion(dayTravel.dayRegion)
                    : '지역 정보 없음';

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
                    <div className={classes.photoCaption}>
                      <span className={classes.timeIcon} aria-hidden="true" />
                      <span className={classes.photoTime}>
                        {formatPhotoTime(photo.takenAt)}
                      </span>
                      <span className={classes.photoRegion}>{region}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className={classes.emptyPhotos}>등록된 사진이 없습니다.</p>
          )}
        </section>
      </main>

      {showDeleteModal && (
        <DeleteConfirmModal
          message="해당 일차 여행을 정말로 삭제하시겠습니까?"
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
