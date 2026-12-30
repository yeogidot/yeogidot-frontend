import { useLocation, useNavigate } from 'react-router-dom';
import classes from './NewTravelPhotoPage.module.css';
import WarningIcon from '@assets/icons/warning.svg';
import FullPhotoLayout from 'src/domains/travel/components/FullPhotoLayout/FullPhotoLayout';
import GrayBackButton from '@components/Buttons/BackButton/GrayBackButton/GrayBackButton';
import { convertISOToKorean } from '@utils/date';
import CircularIconButton from '@components/CircularIconButton/CircularIconButton';
import CalendarIcon from '@assets/icons/datetime-white.svg';
import BinIcon from '@assets/icons/trash-can.svg';
import { useState } from 'react';
import PhotoMetaSheet from '@components/Modal/PhotoMetaSheet/PhotoMetaSheet';
import DeleteConfirmModal from '@components/Modal/DeleteConfirmModal';
import { useTravel } from 'src/domains/travel/hooks/travel';
import type { PlaceSuggestion } from 'src/domains/travel/types/location.type';

export default function FullPhotoPage() {
  const { travel, setTravel } = useTravel();
  const applyPhotoMeta = (
    photoId: number | string,
    changes: { takenAt: string | null; place: PlaceSuggestion | null }
  ) => {
    setTravel(travel => ({
      ...travel,
      photos: travel.photos.map(currentPhoto =>
        currentPhoto.id === photoId
          ? {
              ...currentPhoto,
              date: changes.takenAt ?? currentPhoto.date,
              GPSCoordinates: changes.place
                ? {
                    latitude: changes.place.latitude,
                    longitude: changes.place.longitude,
                  }
                : currentPhoto.GPSCoordinates,
              locationName: changes.place?.name ?? currentPhoto.locationName,
              warning: changes.place ? false : currentPhoto.warning,
            }
          : currentPhoto
      ),
    }));
  };
  const [metaSheetState, setMetaSheetState] = useState(false);
  const [deleteModalState, setDeleteModalState] = useState(false);
  const photoId = useLocation().state.photo.id;
  const photo = travel.photos.find(({ id }) => id === photoId);
  const navigate = useNavigate();
  return photo ? (
    <FullPhotoLayout photo={photo} imageWidthDefaultPercent={100}>
      <header className={classes.header}>
        <GrayBackButton
          onClick={() => navigate(-1)}
          className={classes.backButton}
        />
        <div className={classes.photoInfo}>
          {photo.date ? (
            <h2>{convertISOToKorean(photo.date)}</h2>
          ) : (
            <h2>날짜 정보 없음</h2>
          )}
          {photo.warning && !photo.locationName && (
            <h2 className={classes.warning}>
              <img src={WarningIcon} alt="경고 아이콘" /> 위치 정보 없음
            </h2>
          )}
          {photo.locationName && (
            <h2 className={classes.location}>{photo.locationName}</h2>
          )}
        </div>
      </header>
      <footer className={classes.footer}>
        <CircularIconButton
          icon={CalendarIcon}
          onClick={() => {
            setMetaSheetState(true);
          }}
        />
        <CircularIconButton
          icon={BinIcon}
          onClick={() => {
            setDeleteModalState(true);
          }}
        />
      </footer>
      {metaSheetState ? (
        <PhotoMetaSheet
          isOpen
          onClose={() => setMetaSheetState(false)}
          initialTakenAt={photo.date}
          initialPlace={
            photo.locationName && photo.GPSCoordinates
              ? {
                  name: photo.locationName,
                  address: '',
                  latitude: photo.GPSCoordinates.latitude,
                  longitude: photo.GPSCoordinates.longitude,
                }
              : null
          }
          onApply={changes => {
            applyPhotoMeta(photo.id, changes);
            setMetaSheetState(false);
          }}
        />
      ) : (
        <></>
      )}
      {deleteModalState ? (
        <DeleteConfirmModal
          message={'사진을 삭제하시겠습니까?'}
          onConfirm={() => {
            setTravel(travel => {
              return {
                ...travel,
                photos: travel.photos.filter(({ id }) => id !== photoId),
              };
            });
            navigate(-1);
          }}
          onCancel={() => setDeleteModalState(false)}
        />
      ) : (
        <></>
      )}
    </FullPhotoLayout>
  ) : (
    ''
  );
}
