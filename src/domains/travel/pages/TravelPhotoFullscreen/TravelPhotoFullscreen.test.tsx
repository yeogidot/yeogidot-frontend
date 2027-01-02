import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import {
  MemoryRouter,
  Route,
  Routes,
  createMemoryRouter,
  RouterProvider,
  useLocation,
} from 'react-router-dom';

const {
  getTravel,
  getMe,
  writePhotoComment,
  updatePhotoComment,
  deletePhotoComment,
  deletePhoto,
  updatePhotoTakenTime,
  updatePhotoInfo,
  searchPlaces,
} = vi.hoisted(() => ({
  getTravel: vi.fn(),
  getMe: vi.fn(),
  writePhotoComment: vi.fn(),
  updatePhotoComment: vi.fn(),
  deletePhotoComment: vi.fn(),
  deletePhoto: vi.fn(),
  updatePhotoTakenTime: vi.fn(),
  updatePhotoInfo: vi.fn(),
  searchPlaces: vi.fn(),
}));

vi.mock('src/apis/services/travel', () => ({
  travelService: { getTravel },
}));

vi.mock('src/apis/services/location', () => ({
  LOCATION_QUERY_MAX_LENGTH: 100,
  locationService: { searchPlaces },
}));

vi.mock('src/apis/services/auth', () => ({
  authService: { getMe },
}));

vi.mock('src/apis/services/photo', () => ({
  photoService: {
    writePhotoComment,
    updatePhotoComment,
    deletePhotoComment,
    deletePhoto,
    updatePhotoTakenTime,
    updatePhotoInfo,
  },
}));

vi.mock('@assets/icons/arrow-back.svg?react', () => ({
  default: () => null,
}));
vi.mock('@assets/icons/location-on.svg?react', () => ({
  default: () => null,
}));
vi.mock('@assets/icons/send-rounded.svg?react', () => ({
  default: () => null,
}));
vi.mock('@assets/icons/trash-outline.svg?react', () => ({
  default: () => null,
}));

import TravelPhotoComment from '../TravelPhotoComment/TravelPhotoComment';
import TravelPhotoFullscreen from './TravelPhotoFullscreen';

const COMMENT_PATH = '/travel/1/photos/10/travel-photo-comment';
const FULLSCREEN_PATH = `${COMMENT_PATH}/fullscreen`;
const COMMENT_ROUTE = '/travel/:travelId/photos/:photoId/travel-photo-comment';
const FULLSCREEN_ROUTE = `${COMMENT_ROUTE}/fullscreen`;

const travelResponse = {
  data: {
    travelId: 1,
    title: '부산 여행',
    representativePhotoId: 10,
    trvRegion: '부산',
    shareUrl: null,
    startDate: '2026-10-11',
    endDate: '2026-10-11',
    days: [
      {
        dayId: 2,
        dayNumber: 1,
        date: '2026-10-11',
        dayRegion: '부산 광안리',
        diary: null,
        photos: [
          {
            photoId: 10,
            url: '/sample-photo.jpg',
            takenAt: '2026-10-11T17:42:00',
            createdDate: '2026-10-11T17:42:00',
            originalName: 'photo.jpg',
            region: '부산 광안리',
            latitude: 35.15,
            longitude: 129.12,
            comments: [
              {
                commentId: 21,
                content: '노을이 예쁘다!',
                createdAt: '2026-10-11T17:45:00',
                writerId: 7,
                nickname: '지수',
              },
            ],
          },
        ],
      },
    ],
  },
  status: 200,
};

function travelWithPhoto(overrides: Record<string, unknown>) {
  return {
    ...travelResponse,
    data: {
      ...travelResponse.data,
      days: travelResponse.data.days.map(day => ({
        ...day,
        photos: day.photos.map(photo => ({ ...photo, ...overrides })),
      })),
    },
  };
}

// 라우트가 어디로 수렴했는지 확인하는 탐색용 프루브.
function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

// URL 직접 진입을 흉내 낸 초기 진입(key = 'default') 렌더.
async function renderFullscreenPage(initialEntry = FULLSCREEN_PATH) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path={COMMENT_ROUTE} element={<LocationDisplay />} />
        <Route
          path={FULLSCREEN_ROUTE}
          element={
            <>
              <LocationDisplay />
              <TravelPhotoFullscreen />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('TravelPhotoFullscreen', () => {
  beforeEach(() => {
    localStorage.setItem('accessToken', 'test-token');
    getTravel.mockReset().mockResolvedValue(travelResponse);
    getMe.mockReset().mockResolvedValue({
      data: { userId: 7, email: 'test@example.com', nickname: '지수' },
      status: 200,
    });
    writePhotoComment.mockReset().mockResolvedValue({ status: 201 });
    updatePhotoComment.mockReset().mockResolvedValue({ status: 200 });
    deletePhotoComment.mockReset().mockResolvedValue({ status: 200 });
    deletePhoto.mockReset().mockResolvedValue({ status: 200 });
    updatePhotoTakenTime.mockReset().mockResolvedValue({ status: 200 });
    updatePhotoInfo.mockReset().mockResolvedValue({ status: 200 });
    searchPlaces.mockReset().mockImplementation(async (query: string) =>
      [
        {
          name: '광안리해수욕장',
          address: '부산 수영구 광안해변로 219',
          latitude: 35.1583,
          longitude: 129.119,
        },
      ].filter(
        place => place.name.includes(query) || place.address.includes(query)
      )
    );
  });

  it('사진 기록에서 진입한 뒤 화면 뒤로가기 버튼을 누르면 사진 기록으로 돌아간다', async () => {
    const router = createMemoryRouter(
      [
        {
          path: '/travel/:travelId/photos/:photoId/travel-photo-comment',
          element: <TravelPhotoComment />,
        },
        {
          path: '/travel/:travelId/photos/:photoId/travel-photo-comment/fullscreen',
          element: <TravelPhotoFullscreen />,
        },
      ],
      { initialEntries: [COMMENT_PATH] }
    );
    const screen = await render(<RouterProvider router={router} />);

    await expect
      .element(screen.getByRole('button', { name: '전체화면 보기' }))
      .toBeInTheDocument();
    await screen.getByRole('button', { name: '전체화면 보기' }).click();
    await expect
      .element(screen.getByRole('img', { name: '현재 사진' }))
      .toBeInTheDocument();
    // 진입 시 열리는 view transition이 끝나기 전에 뒤로가기가
    // 인터럽트되면 AbortError가 미해결 거부로 남는다.
    await new Promise(resolve => setTimeout(resolve, 600));

    await screen
      .getByRole('button', { name: '사진 기록으로 돌아가기' })
      .click();

    await expect
      .element(screen.getByRole('heading', { name: '사진 기록' }))
      .toBeInTheDocument();
  });

  it('브라우저 뒤로가기는 사진 기록을 건너뛰지 않는다 (JIH-65)', async () => {
    const router = createMemoryRouter(
      [
        {
          path: '/travel/:travelId/photos/:photoId/travel-photo-comment',
          element: <TravelPhotoComment />,
        },
        {
          path: '/travel/:travelId/photos/:photoId/travel-photo-comment/fullscreen',
          element: <TravelPhotoFullscreen />,
        },
      ],
      { initialEntries: [COMMENT_PATH] }
    );
    const screen = await render(<RouterProvider router={router} />);

    await screen.getByRole('button', { name: '전체화면 보기' }).click();
    await expect
      .element(screen.getByRole('img', { name: '현재 사진' }))
      .toBeInTheDocument();
    // 진입 시 열리는 view transition이 끝나기 전에 뒤로가기가
    // 인터럽트되면 AbortError가 미해결 거부로 남는다.
    await new Promise(resolve => setTimeout(resolve, 600));

    router.navigate(-1);

    await expect
      .element(screen.getByRole('heading', { name: '사진 기록' }))
      .toBeInTheDocument();
    await expect
      .element(screen.getByRole('img', { name: '현재 사진' }))
      .not.toBeInTheDocument();
  });

  it('URL로 직접 진입해도 뒤로가면 사진 기록 경로로 복귀한다', async () => {
    const screen = await renderFullscreenPage();

    await expect
      .element(screen.getByRole('button', { name: '적용' }))
      .toBeInTheDocument();
    await screen
      .getByRole('button', { name: '사진 기록으로 돌아가기' })
      .click();

    await expect
      .element(screen.getByTestId('location'))
      .toHaveTextContent(COMMENT_PATH);
  });

  it('촬영 날짜가 없는 사진에서 생성일 표시 그대로 적용하면 촬영 날짜를 저장하지 않는다', async () => {
    getTravel.mockResolvedValue(
      travelWithPhoto({ takenAt: null, createdDate: '2026-10-11T17:42:00' })
    );

    const screen = await renderFullscreenPage();
    await screen.getByRole('button', { name: '적용' }).click();

    expect(updatePhotoTakenTime).not.toHaveBeenCalled();
    expect(updatePhotoInfo).not.toHaveBeenCalled();
    await expect
      .element(screen.getByTestId('location'))
      .toHaveTextContent(COMMENT_PATH);
  });

  it('표기가 다를 뿐 같은 시각의 촬영 날짜는 변경으로 보지 않는다', async () => {
    // 시트는 datetime-local 왕복으로 "2026-10-11T17:42:00"을 그대로 유지하지만,
    // 서버 값과 초 단위 표기가 달라 같은 시각인 경우에도 저장하면 안 된다.
    getTravel.mockResolvedValue(
      travelWithPhoto({ takenAt: '2026-10-11T17:42:00.000Z' })
    );

    const screen = await renderFullscreenPage();
    await screen.getByRole('button', { name: '적용' }).click();

    expect(updatePhotoTakenTime).not.toHaveBeenCalled();
    expect(updatePhotoInfo).not.toHaveBeenCalled();
  });

  it('위치를 바꾸면 사진 PATCH 한 번으로 좌표만 저장하고 사진 기록으로 돌아간다', async () => {
    const screen = await renderFullscreenPage();

    await screen.getByRole('button', { name: /부산 광안리/ }).click();
    // 서버 검색 시트는 검색어를 입력해야 후보가 뜬다 (JIH-68)
    await screen.getByLabelText('장소 검색').fill('광안리');
    await screen.getByRole('button', { name: /광안리해수욕장/ }).click();
    await screen.getByRole('button', { name: '적용' }).click();

    expect(updatePhotoInfo).toHaveBeenCalledWith(
      10,
      { latitude: 35.1583, longitude: 129.119 },
      'test-token'
    );
    expect(updatePhotoTakenTime).not.toHaveBeenCalled();
    await expect
      .element(screen.getByTestId('location'))
      .toHaveTextContent(COMMENT_PATH);
  });
});
