export interface PhotoData {
  id: string | number;
  url: string;
  file: File;
  warning?: boolean;
  isThumbnail?: boolean;
  link?: string;
}
export interface DatedPhotoData extends PhotoData {
  date: string | null;
  /**
   * 서버에서 불러온 원래 촬영 날짜.
   * 여행 수정 화면에서 date와 비교해 변경된 사진만 촬영 날짜를 갱신할 때 사용한다.
   * 새로 추가한 사진에는 없다.
   */
  originalDate?: string | null;
}

export interface FullPhotoData extends DatedPhotoData {
  GPSCoordinates: PhotoCoordinates | null;
  /**
   * 서버에서 불러온 원래 좌표.
   * 여행 수정 화면에서 GPSCoordinates와 비교해 변경된 사진만 위치를 갱신할 때 사용한다.
   * 새로 추가한 사진에는 없다.
   */
  originalGPSCoordinates?: PhotoCoordinates | null;
  /** 위치 검색 시트에서 선택한 장소 이름(서저장 전 화면 표시용) */
  locationName?: string;
}

export interface PhotoCoordinates {
  latitude: number;
  longitude: number;
}

export interface WebViewPhoto {
  photoBase64: string;
  GPSCoordinates: { latitude: number; longitude: number } | null;
  date: string | null;
}

export interface WebViewSelectImagesResultMessage {
  type: 'SELECT_IMAGES_RESULT';
  photos: WebViewPhoto[];
}

export interface WebViewSelectImagesErrorMessage {
  type: 'SELECT_IMAGES_ERROR';
  message: string;
}

export interface uploadedPhoto {
  id: number;
  url: string;
  createdDate?: string;
  modifiedDate?: string;
  comments: Comment[];
}

export interface Photo {
  photoId: number;
  url: string;
  createdDate?: string;
  modifiedDate?: string;
  comments: Comment[];
  region: string;
}

export interface PhotoGeoData {
  latitude: number | null;
  longitude: number | null;
}

/** PATCH /api/photos/{photoId}가 받는 수정 가능 필드. 서버는 비어 있지 않은 필드만 바꾼다. */
export interface PhotoUpdateFields {
  takenAt?: string;
  latitude?: number;
  longitude?: number;
}
export interface PhotoMarkerData extends PhotoGeoData {
  photoId: number;
  thumbnailUrl: string;
}
export interface PhotoMetadata extends PhotoGeoData {
  originalName: string;
  takenAt: string | null;
}

export interface DatedPhoto extends Photo {
  takenAt: string | null;
}

export type FullPhoto = Photo & PhotoMetadata;

export interface Comment {
  commentId: number;
  content: string;
  createdAt: string;
  writerId?: number;
  nickname?: string | null;
}

export type UploadedFullPhoto = uploadedPhoto & PhotoMetadata;
