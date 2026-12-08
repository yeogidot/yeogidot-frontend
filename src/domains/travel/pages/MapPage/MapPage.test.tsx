import type { ForwardedRef, ReactNode } from 'react';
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

vi.mock('react-naver-maps', async () => {
  const React = await vi.importActual<typeof import('react')>('react');
  const initialBounds = {
    getSW: () => ({ lat: () => 32, lng: () => 125 }),
    getNE: () => ({ lat: () => 39, lng: () => 132 }),
  };
  const map = { getBounds: () => initialBounds };

  const NaverMap = React.forwardRef(
    (
      { children, onInit }: { children?: ReactNode; onInit?: () => void },
      ref: ForwardedRef<typeof map>
    ) => {
      const initialized = React.useRef(false);

      React.useLayoutEffect(() => {
        if (initialized.current) return;
        initialized.current = true;
        if (typeof ref === 'function') {
          ref(map);
        } else if (ref) {
          ref.current = map;
        }
        onInit?.();
      }, [onInit, ref]);

      return React.createElement('div', null, children);
    }
  );

  return {
    Container: ({
      children,
      className,
    }: {
      children?: ReactNode;
      className?: string;
    }) => React.createElement('div', { className }, children),
    NaverMap,
    CustomOverlay: ({ children }: { children?: ReactNode }) =>
      React.createElement(React.Fragment, null, children),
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
      .element(screen.getByRole('button', { name: '사진 선택' }))
      .toBeInTheDocument();
    await vi.waitFor(() => {
      expect(getPhoto).toHaveBeenCalledWith(42, 'test-token');
    });
  });
});
