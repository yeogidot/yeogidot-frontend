import type { Ref, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { MemoryRouter } from 'react-router-dom';

const { getPhoto, getPhotosForMap } = vi.hoisted(() => ({
  getPhoto: vi.fn(),
  getPhotosForMap: vi.fn(),
}));

vi.mock('src/apis/services/photo', () => ({
  photoService: { getPhoto, getPhotosForMap },
}));

vi.mock('@components/AppBar/AppBar', () => ({
  default: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

vi.mock('@components/NavigationBar/NavigationBar', () => ({
  default: () => null,
}));

vi.mock('../../components/Map/SelectedPhotoCard', () => ({
  default: ({
    region,
    onViewPhoto,
  }: {
    region: string | null;
    onViewPhoto: () => void;
  }) => (
    <div>
      <span>{region ?? '-'}</span>
      <button type="button" onClick={onViewPhoto}>
        사진 보기
      </button>
    </div>
  ),
}));

vi.mock('../../components/Map/MapPhotoMarker', () => ({
  default: ({
    onClick,
    selected,
  }: {
    onClick: () => void;
    selected: boolean;
  }) => (
    <button
      type="button"
      data-map-marker
      aria-pressed={selected}
      onClick={onClick}
    >
      Marker
    </button>
  ),
}));

vi.mock('react-naver-maps', () => {
  const initialBounds = {
    getSW: () => ({ lat: () => 32, lng: () => 125 }),
    getNE: () => ({ lat: () => 39, lng: () => 132 }),
  };
  const map = { getBounds: () => initialBounds };
  let initialized = false;

  return {
    Container: ({
      children,
      className,
    }: {
      children?: ReactNode;
      className?: string;
    }) => <div className={className}>{children}</div>,
    NaverMap: ({
      children,
      onInit,
      ref,
    }: {
      children?: ReactNode;
      onInit?: () => void;
      ref?: Ref<typeof map>;
    }) => {
      if (typeof ref === 'function') {
        ref(map);
      } else if (ref) {
        ref.current = map;
      }

      if (!initialized) {
        initialized = true;
        setTimeout(() => onInit?.(), 0);
      }

      return <div>{children}</div>;
    },
    CustomOverlay: ({ children }: { children?: ReactNode }) => <>{children}</>,
  };
});

import MapPage from './MapPage';

describe('MapPage initial photo information', () => {
  beforeEach(() => {
    localStorage.setItem('accessToken', 'test-token');
    getPhotosForMap.mockReset().mockResolvedValue({
      data: [
        {
          photoId: 42,
          thumbnailUrl: '/photo-thumbnail.jpg',
          latitude: 35.15,
          longitude: 129.12,
        },
      ],
    });
    getPhoto.mockReset().mockResolvedValue({
      data: {
        photoId: 42,
        takenAt: '2026-10-11T17:42:00',
        region: '부산 광안리',
      },
    });
  });

  it('loads visible photo information from the initial map bounds without a pan', async () => {
    const screen = await render(
      <MemoryRouter>
        <MapPage />
      </MemoryRouter>
    );

    await expect
      .element(screen.getByRole('button', { name: 'Marker' }))
      .toBeInTheDocument();
    await vi.waitFor(() => {
      expect(getPhoto).toHaveBeenCalledWith(42, 'test-token');
    });
    await screen.getByRole('button', { name: 'Marker' }).click();
    await expect.element(screen.getByText('부산 광안리')).toBeInTheDocument();
  });

  it('hides the bottom banner when focus leaves the marker', async () => {
    const screen = await render(
      <MemoryRouter>
        <MapPage />
      </MemoryRouter>
    );

    const marker = screen.getByRole('button', { name: 'Marker' });
    await expect.element(marker).toBeInTheDocument();
    await marker.click();
    await expect
      .element(screen.getByRole('button', { name: '사진 보기' }))
      .toBeInTheDocument();

    // 마커와 배너 바깥(앱바)을 누르면 focus out 되어 배너가 사라진다
    await screen.getByRole('heading', { name: '지도' }).click();

    await expect
      .element(screen.getByRole('button', { name: '사진 보기' }))
      .not.toBeInTheDocument();
    await expect.element(marker).toHaveAttribute('aria-pressed', 'false');
  });
});
