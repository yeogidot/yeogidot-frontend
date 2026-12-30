import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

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

import TravelPhotoComment from './TravelPhotoComment';
import type { Comment } from '../../types/photo.type';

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
              {
                commentId: 22,
                content: '바닷바람이 시원해.',
                createdAt: '2026-10-11T17:58:00',
                writerId: 8,
                nickname: '민수',
              },
            ],
          },
        ],
      },
    ],
  },
  status: 200,
};

const basePhoto = travelResponse.data.days[0].photos[0];
const baseComments: Comment[] = basePhoto.comments;

function travelWithComments(comments: Comment[]) {
  return {
    ...travelResponse,
    data: {
      ...travelResponse.data,
      days: travelResponse.data.days.map(day => ({
        ...day,
        photos: day.photos.map(photo => ({ ...photo, comments })),
      })),
    },
  };
}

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

async function renderPhotoCommentPage() {
  return render(
    <MemoryRouter initialEntries={['/travel/1/photos/10/travel-photo-comment']}>
      <Routes>
        <Route
          path="/travel/:travelId/photos/:photoId/travel-photo-comment"
          element={<TravelPhotoComment />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('TravelPhotoComment', () => {
  beforeEach(() => {
    localStorage.setItem('accessToken', 'test-token');
    getTravel.mockReset().mockResolvedValue(travelResponse);
    getMe.mockReset().mockResolvedValue({
      data: { userId: 7, email: 'test@example.com', nickname: '지수' },
      status: 200,
    });
    writePhotoComment.mockReset().mockResolvedValue({
      data: { commentId: 23, cmentId: 23, message: 'created' },
      status: 201,
    });
    updatePhotoComment.mockReset().mockResolvedValue({
      data: { content: '수정된 코멘트' },
      status: 200,
    });
    deletePhotoComment.mockReset().mockResolvedValue({ status: 200 });
    deletePhoto.mockReset().mockResolvedValue({ status: 200 });
    updatePhotoTakenTime.mockReset().mockResolvedValue({ status: 200 });
    updatePhotoInfo.mockReset().mockResolvedValue({ status: 200 });
    // 실제 서버 대신 이름·주소 포함 여부로 거르는 스텁 (JIH-64 더미 좌표 유지)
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

  it('shows all photo comments and only offers editing for the current user', async () => {
    const screen = await renderPhotoCommentPage();

    await expect.element(screen.getByText('코멘트 2')).toBeInTheDocument();
    await expect
      .element(screen.getByText('노을이 예쁘다!'))
      .toBeInTheDocument();
    await expect
      .element(screen.getByText('바닷바람이 시원해.'))
      .toBeInTheDocument();

    expect(
      await screen.getByRole('button', { name: '수정' }).query()
    ).not.toBeNull();
  });

  it('updates a selected comment through the comment-id endpoint', async () => {
    const screen = await renderPhotoCommentPage();

    await screen.getByRole('button', { name: '수정' }).click();
    await screen
      .getByRole('textbox', { name: '코멘트 입력' })
      .fill('  수정된 코멘트  ');
    await screen.getByRole('button', { name: '수정 내용 저장' }).click();

    await expect
      .element(screen.getByRole('textbox', { name: '코멘트 입력' }))
      .toHaveValue('');
    expect(updatePhotoComment).toHaveBeenCalledWith(
      10,
      21,
      '수정된 코멘트',
      'test-token'
    );
  });

  it('creates a new comment and refreshes the travel detail', async () => {
    const screen = await renderPhotoCommentPage();

    await screen
      .getByRole('textbox', { name: '코멘트 입력' })
      .fill('새 코멘트');
    await screen.getByRole('button', { name: '코멘트 전송' }).click();

    await expect
      .element(screen.getByRole('textbox', { name: '코멘트 입력' }))
      .toHaveValue('');
    expect(writePhotoComment).toHaveBeenCalledWith(
      10,
      '새 코멘트',
      'test-token'
    );
    expect(getTravel).toHaveBeenCalledTimes(2);
  });

  it('always renders the comment input regardless of comment count', async () => {
    getTravel.mockResolvedValue(travelWithComments([]));

    const screen = await renderPhotoCommentPage();

    await expect
      .element(screen.getByText('아직 코멘트가 없습니다.'))
      .toBeInTheDocument();
    await expect
      .element(screen.getByRole('textbox', { name: '코멘트 입력' }))
      .toBeInTheDocument();
  });

  it('keeps the same profile color for comments from the same writer', async () => {
    getTravel.mockResolvedValue(
      travelWithComments([
        ...baseComments,
        {
          commentId: 23,
          content: '또 남긴 코멘트',
          createdAt: '2026-10-11T18:10:00',
          writerId: 7,
          nickname: '지수',
        },
        {
          commentId: 24,
          content: '작성자 정보가 없는 코멘트',
          createdAt: '2026-10-11T18:20:00',
          nickname: '알 수 없음',
        },
      ])
    );

    const screen = await renderPhotoCommentPage();
    const avatars = await screen.getByTestId('comment-avatar').all();
    expect(avatars).toHaveLength(4);

    const colors = avatars.map(
      avatar => avatar.element().style.backgroundColor
    );

    // writerId 7 (first and third) share a color, writerId 8 differs,
    // and the comment without writerId falls back to the neutral color.
    expect(colors[0]).toBe(colors[2]);
    expect(colors[0]).not.toBe(colors[1]);
    expect(colors[3]).not.toBe(colors[0]);
    expect(colors[3]).not.toBe(colors[1]);
  });

  it('cancels comment editing when the composer loses focus', async () => {
    const screen = await renderPhotoCommentPage();

    await screen.getByRole('button', { name: '수정' }).click();
    const input = await screen.getByRole('textbox', { name: '코멘트 입력' });
    await expect.element(input).toHaveValue('노을이 예쁘다!');

    await screen.getByRole('heading', { name: '사진 기록' }).click();

    await expect.element(input).toHaveValue('');
    await expect
      .element(input)
      .toHaveAttribute('placeholder', '코멘트를 입력하세요');
  });

  it('deletes a comment after confirmation', async () => {
    getTravel
      .mockResolvedValueOnce(travelResponse)
      .mockResolvedValue(travelWithComments([baseComments[1]]));

    const screen = await renderPhotoCommentPage();

    await screen.getByRole('button', { name: '삭제' }).click();
    await expect
      .element(screen.getByText('코멘트를 정말로 삭제하시겠습니까?'))
      .toBeInTheDocument();

    await screen
      .getByRole('dialog')
      .getByRole('button', { name: '삭제' })
      .click();

    expect(deletePhotoComment).toHaveBeenCalledWith(10, 21, 'test-token');
    await expect
      .element(screen.getByText('바닷바람이 시원해.'))
      .toBeInTheDocument();
    await expect
      .element(screen.getByText('노을이 예쁘다!'))
      .not.toBeInTheDocument();
  });

  it('촬영 날짜가 없는 사진에서 생성일 표시 그대로 적용하면 촬영 날짜를 저장하지 않는다', async () => {
    getTravel.mockResolvedValue(
      travelWithPhoto({ takenAt: null, createdDate: '2026-10-11T17:42:00' })
    );

    const screen = await renderPhotoCommentPage();
    await screen.getByRole('button', { name: '전체화면 보기' }).click();
    await screen.getByRole('button', { name: '적용' }).click();

    expect(updatePhotoTakenTime).not.toHaveBeenCalled();
    expect(updatePhotoInfo).not.toHaveBeenCalled();
  });

  it('표기가 다를 뿐 같은 시각의 촬영 날짜는 변경으로 보지 않는다', async () => {
    // 시트는 datetime-local 왕복으로 "2026-10-11T17:42:00"을 그대로 유지하지만,
    // 서버 값과 초 단위 표기가 달라 같은 시각인 경우에도 저장하면 안 된다.
    getTravel.mockResolvedValue(
      travelWithPhoto({ takenAt: '2026-10-11T17:42:00.000Z' })
    );

    const screen = await renderPhotoCommentPage();
    await screen.getByRole('button', { name: '전체화면 보기' }).click();
    await screen.getByRole('button', { name: '적용' }).click();

    expect(updatePhotoTakenTime).not.toHaveBeenCalled();
    expect(updatePhotoInfo).not.toHaveBeenCalled();
  });

  it('위치를 바꾸면 사진 PATCH 한 번으로 좌표만 저장한다', async () => {
    const screen = await renderPhotoCommentPage();
    await screen.getByRole('button', { name: '전체화면 보기' }).click();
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
    // 저장 후 여행 상세를 다시 읽어 서버 기준 표시로 맞춘다.
    expect(getTravel).toHaveBeenCalledTimes(2);
  });
});
