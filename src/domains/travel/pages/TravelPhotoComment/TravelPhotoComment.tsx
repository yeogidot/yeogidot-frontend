import { useEffect, useMemo, useRef, useState } from 'react';
import type { FocusEvent, FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ArrowBackIcon from '@assets/icons/arrow-back.svg?react';
import LocationIcon from '@assets/icons/location-on.svg?react';
import SendIcon from '@assets/icons/send-rounded.svg?react';
import TrashIcon from '@assets/icons/trash-outline.svg?react';
import DeleteConfirmModal from '@components/Modal/DeleteConfirmModal';
import ErrorPage from '@components/ErrorPage/ErrorPage';
import FullPhotoLayout from '../../components/FullPhotoLayout/FullPhotoLayout';
import PhotoMetaSheet from '@components/Modal/PhotoMetaSheet/PhotoMetaSheet';
import type { PlaceSuggestion } from '../../types/location.type';
import type { DatedPhotoData, FullPhoto } from '../../types/photo.type';
import { authService } from 'src/apis/services/auth';
import { photoService } from 'src/apis/services/photo';
import { travelService } from 'src/apis/services/travel';
import { buildPhotoMetaUpdatePayload } from '@utils/photoMeta';
import { useApi } from 'src/hooks/api';
import useModal from '@hooks/useModal';
import classes from './TravelPhotoComment.module.css';

const avatarColors = ['#ffd8e4', '#d7e7ff', '#dff3e4', '#ffe9cc'];
const neutralAvatarColor = '#e8eaf0';

const getAvatarColor = (writerId: number | undefined) =>
  writerId === undefined
    ? neutralAvatarColor
    : avatarColors[Math.abs(writerId) % avatarColors.length];

const getDateTimeParts = (value?: string | null) => {
  if (!value) return null;

  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  if (hasTimezone) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;

    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const values = Object.fromEntries(
      parts.map(part => [part.type, part.value])
    );
    return {
      date: `${values.year}.${values.month}.${values.day}`,
      time: `${values.hour}:${values.minute}`,
    };
  }

  const [date, time] = value.split('T');
  const [year, month, day] = (date ?? '').split('-');
  if (!year || !month || !day) return null;

  return {
    date: `${year}.${month}.${day}`,
    time: time?.slice(0, 5) ?? '',
  };
};

const formatPhotoDateTime = (value?: string | null) => {
  const parts = getDateTimeParts(value);
  if (!parts) return '';
  return parts.time ? `${parts.date} ${parts.time}` : parts.date;
};

export default function TravelPhotoComment() {
  const { travelId, photoId } = useParams<{
    travelId: string;
    photoId: string;
  }>();
  const navigate = useNavigate();
  const commentInputRef = useRef<HTMLInputElement>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isFullPhoto, setIsFullPhoto] = useState(false);
  const [isSavingMeta, setIsSavingMeta] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [commentToDelete, setCommentToDelete] = useState<number | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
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

    authService
      .getMe(token)
      .then(response => setCurrentUserId(response.data?.userId ?? null))
      .catch(error => {
        console.error('Failed to fetch current user:', error);
      });
  }, [travelId, fetchTravel, navigate]);

  const photo = useMemo<Partial<FullPhoto> | undefined>(() => {
    if (!travel || !photoId) return undefined;
    return travel.days
      .flatMap(day => day.photos ?? [])
      .find(item => item.photoId === Number(photoId));
  }, [travel, photoId]);

  const comments = useMemo(
    () =>
      [...(photo?.comments ?? [])].sort(
        (first, second) =>
          new Date(first.createdAt).getTime() -
          new Date(second.createdAt).getTime()
      ),
    [photo?.comments]
  );

  const handleBackClick = () => navigate(-1);

  /**
   * 시트에 넘기는 초기 촬영 시각. 촬영 날짜가 없으면 생성일로 채워 표시한다.
   * 저장 판단도 이 초기값 기준으로 해야, 위치만 수정하고 적용했을 때
   * 표시만 했던 생성일이 촬영 날짜로 저장되지 않는다.
   */
  const metaSheetInitialTakenAt = photo?.takenAt ?? photo?.createdDate ?? null;

  const handleDeletePhoto = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token || !photoId) return;

    try {
      await photoService.deletePhoto(Number(photoId), token);
      setShowDeleteModal(false);
      navigate(-1);
    } catch (error) {
      console.error('Failed to delete photo:', error);
      setShowDeleteModal(false);
      openModal({
        title: '사진 삭제 실패',
        message: '사진을 삭제하지 못했습니다. 다시 시도해주세요.',
      });
    }
  };

  const handleEditComment = (commentId: number, content: string) => {
    setEditingCommentId(commentId);
    setCommentText(content);
    requestAnimationFrame(() => commentInputRef.current?.focus());
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setCommentText('');
  };

  const handleMetaApply = async (changes: {
    takenAt: string | null;
    place: PlaceSuggestion | null;
  }) => {
    const token = localStorage.getItem('accessToken');
    if (!token || !travelId || !photoId) return;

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
    // 날짜·위치 변경이 없으면 요청 없이 시트만 닫는다.
    if (!payload) {
      setIsFullPhoto(false);
      return;
    }

    setIsSavingMeta(true);
    try {
      // 촬영 날짜와 좌표를 PATCH 한 번으로 저장해 부분 저장 실패를 줄인다. (JIH-64)
      await photoService.updatePhotoInfo(Number(photoId), payload, token);
      await fetchTravel(Number(travelId), token);
      setIsFullPhoto(false);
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

  const handleComposerBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (editingCommentId === null) return;

    const nextFocused = event.relatedTarget;
    if (
      nextFocused instanceof Node &&
      event.currentTarget.contains(nextFocused)
    ) {
      return;
    }

    handleCancelEdit();
  };

  const handleDeleteComment = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token || !photoId || commentToDelete === null) return;

    try {
      await photoService.deletePhotoComment(
        Number(photoId),
        commentToDelete,
        token
      );
      if (editingCommentId === commentToDelete) {
        handleCancelEdit();
      }
      setCommentToDelete(null);
      if (travelId) {
        await fetchTravel(Number(travelId), token);
      }
    } catch (error) {
      console.error('Failed to delete photo comment:', error);
      setCommentToDelete(null);
      openModal({
        title: '코멘트 삭제 실패',
        message: '코멘트를 삭제하지 못했습니다. 다시 시도해주세요.',
      });
    }
  };

  const handleSubmitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = localStorage.getItem('accessToken');
    const content = commentText.trim();
    if (!token || !travelId || !photoId || !content || isSubmitting) return;

    setIsSubmitting(true);
    try {
      if (editingCommentId !== null) {
        await photoService.updatePhotoComment(
          Number(photoId),
          editingCommentId,
          content,
          token
        );
      } else {
        await photoService.writePhotoComment(Number(photoId), content, token);
      }

      setCommentText('');
      setEditingCommentId(null);
      await fetchTravel(Number(travelId), token);
    } catch (error) {
      console.error('Failed to save photo comment:', error);
      openModal({
        title: '코멘트 저장 실패',
        message: '코멘트를 저장하지 못했습니다. 다시 시도해주세요.',
      });
    } finally {
      setIsSubmitting(false);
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

  if (isFullPhoto) {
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
                onClick={() => setIsFullPhoto(false)}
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
          onClose={() => setIsFullPhoto(false)}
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

  const location = photo.region
    ? photo.region
    : typeof photo.latitude === 'number' && typeof photo.longitude === 'number'
      ? `${photo.latitude}, ${photo.longitude}`
      : '';

  return (
    <div className={classes.page}>
      <header className={classes.header}>
        <div className={classes.headerLeft}>
          <button
            type="button"
            className={classes.backButton}
            onClick={handleBackClick}
            aria-label="뒤로가기"
          >
            <ArrowBackIcon aria-hidden="true" />
          </button>
          <h1>사진 기록</h1>
        </div>
        <button
          type="button"
          className={classes.deletePhotoButton}
          onClick={() => setShowDeleteModal(true)}
          aria-label="사진 삭제"
        >
          <TrashIcon aria-hidden="true" />
        </button>
      </header>

      <main className={classes.content}>
        <section className={classes.photoSection} aria-label="사진">
          <div className={classes.photoFrame}>
            <img
              src={photo.url}
              alt="여행 사진"
              className={classes.photo}
              onClick={() => setIsFullPhoto(true)}
            />
            <div className={classes.photoGradient} aria-hidden="true" />
            <button
              type="button"
              className={classes.fullscreenButton}
              onClick={() => setIsFullPhoto(true)}
            >
              전체화면 보기
            </button>
          </div>
          <div className={classes.photoMetadata}>
            <div className={classes.metadataItem}>
              <span className={classes.clockIcon} aria-hidden="true" />
              <time dateTime={photo.takenAt ?? undefined}>
                {formatPhotoDateTime(photo.takenAt)}
              </time>
            </div>
            {location && (
              <>
                <span className={classes.metadataDivider} aria-hidden="true">
                  ·
                </span>
                <div className={classes.metadataItem}>
                  <LocationIcon
                    className={classes.locationIcon}
                    aria-hidden="true"
                  />
                  <span>{location}</span>
                </div>
              </>
            )}
          </div>
        </section>

        <section
          className={classes.commentSection}
          aria-labelledby="comments-title"
        >
          <h2 className={classes.commentsTitle} id="comments-title">
            코멘트 {comments.length}
          </h2>

          {comments.length > 0 ? (
            <ul className={classes.commentList}>
              {comments.map(comment => {
                const nickname = comment.nickname?.trim() || '사용자';
                const isOwnComment =
                  currentUserId !== null && comment.writerId === currentUserId;

                return (
                  <li className={classes.commentCard} key={comment.commentId}>
                    <div
                      className={classes.avatar}
                      style={{
                        backgroundColor: getAvatarColor(comment.writerId),
                      }}
                      data-testid="comment-avatar"
                      aria-hidden="true"
                    >
                      {nickname.slice(0, 1)}
                    </div>
                    <div className={classes.commentBody}>
                      <div className={classes.commentMeta}>
                        <span className={classes.nickname}>{nickname}</span>
                        {isOwnComment && (
                          <div className={classes.commentActions}>
                            <button
                              type="button"
                              className={classes.editCommentButton}
                              onClick={() =>
                                handleEditComment(
                                  comment.commentId,
                                  comment.content
                                )
                              }
                            >
                              수정
                            </button>
                            <button
                              type="button"
                              className={classes.deleteCommentButton}
                              onClick={() =>
                                setCommentToDelete(comment.commentId)
                              }
                            >
                              삭제
                            </button>
                          </div>
                        )}
                      </div>
                      <p className={classes.commentContent}>
                        {comment.content}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={classes.emptyComments}>아직 코멘트가 없습니다.</p>
          )}
        </section>
      </main>

      <form
        className={classes.commentComposer}
        onBlur={handleComposerBlur}
        onSubmit={handleSubmitComment}
      >
        <input
          ref={commentInputRef}
          className={classes.commentInput}
          type="text"
          value={commentText}
          onChange={event => setCommentText(event.target.value)}
          placeholder={
            editingCommentId === null
              ? '코멘트를 입력하세요'
              : '코멘트를 수정하세요'
          }
          aria-label="코멘트 입력"
        />
        <button
          type="submit"
          // Safari/iOS는 버튼 탭 시 포커스를 옮기지 않아 blur가 먼저 발생하고,
          // blur 핸들러가 저장 전에 편집을 취소한다. 탭으로도 포커스를 빼지 않는다.
          onMouseDown={event => event.preventDefault()}
          className={classes.sendButton}
          disabled={isSubmitting || !commentText.trim()}
          aria-label={
            editingCommentId === null ? '코멘트 전송' : '수정 내용 저장'
          }
        >
          {isSubmitting ? (
            <span className={classes.savingDot} />
          ) : (
            <SendIcon aria-hidden="true" />
          )}
        </button>
      </form>

      {showDeleteModal && (
        <DeleteConfirmModal
          message="사진과 코멘트를 정말로 삭제하시겠습니까?"
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={handleDeletePhoto}
        />
      )}
      {commentToDelete !== null && (
        <DeleteConfirmModal
          message="코멘트를 정말로 삭제하시겠습니까?"
          onCancel={() => setCommentToDelete(null)}
          onConfirm={handleDeleteComment}
        />
      )}
      {modalElement}
    </div>
  );
}
