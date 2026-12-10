import { useRef, type ReactNode } from 'react';
import { Container as MapDiv, NaverMap } from 'react-naver-maps';
import classes from './Map.module.css';

type LatLng = { lat: number; lng: number };

export type MapBounds = {
  south: number;
  west: number;
  north: number;
  east: number;
};

type MapBoundsLike = {
  getSW: () => { lat: () => number; lng: () => number };
  getNE: () => { lat: () => number; lng: () => number };
};

type MapInstanceLike = {
  getBounds: () => MapBoundsLike;
};

type MapProps = {
  className?: string;
  position?: LatLng;
  /** 지정되면 center/zoom 대신 이 영역에 지도를 맞춘다. */
  bounds?: MapBounds;
  zoom?: number;
  draggable?: boolean;
  scrollWheelZoom?: boolean;
  onBoundsChanged?: (bounds: MapBounds) => void;
  children?: ReactNode;
};

const DEFAULT_CENTER: LatLng = { lat: 35.1796, lng: 129.0756 };
const DEFAULT_ZOOM = 15;

export default function Map({
  className,
  position = DEFAULT_CENTER,
  bounds,
  zoom = DEFAULT_ZOOM,
  draggable = true,
  scrollWheelZoom = false,
  onBoundsChanged,
  children,
}: MapProps) {
  const mapRef = useRef<MapInstanceLike | null>(null);
  const mapClassName = className
    ? `${classes.map} ${className}`.trim()
    : classes.map;

  const reportBounds = (currentBounds: MapBoundsLike) => {
    const southWest = currentBounds.getSW();
    const northEast = currentBounds.getNE();
    onBoundsChanged?.({
      south: southWest.lat(),
      west: southWest.lng(),
      north: northEast.lat(),
      east: northEast.lng(),
    });
  };

  return (
    <MapDiv className={mapClassName}>
      <NaverMap
        ref={instance => {
          mapRef.current = instance as MapInstanceLike | null;
        }}
        center={position}
        bounds={bounds}
        zoom={zoom}
        draggable={draggable}
        scrollWheel={scrollWheelZoom}
        zoomControl={false}
        onInit={() => {
          const initialBounds = mapRef.current?.getBounds();
          if (initialBounds) reportBounds(initialBounds);
        }}
        onBoundsChanged={reportBounds}
      >
        {children}
      </NaverMap>
    </MapDiv>
  );
}
