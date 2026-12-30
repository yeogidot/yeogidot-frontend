import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import PhotoMetaSheet from './PhotoMetaSheet';

/** 장소 검색은 실제 서버 대신 이름·주소 포함 여부로 거르는 스텁을 쓴다. */
const PLACES = [
  {
    name: '광안리해수욕장',
    address: '부산 수영구 광안해변로 219',
    latitude: 35.1583,
    longitude: 129.119,
  },
  {
    name: '광안대교',
    address: '부산 수영구 동수영로 380',
    latitude: 35.1396,
    longitude: 129.1128,
  },
  {
    name: '민락수변공원',
    address: '부산 수영구 민락동 891',
    latitude: 35.1616,
    longitude: 129.1249,
  },
];

vi.mock('src/apis/services/location', () => ({
  LOCATION_QUERY_MAX_LENGTH: 100,
  locationService: {
    searchPlaces: vi.fn(async (query: string) =>
      PLACES.filter(
        place => place.name.includes(query) || place.address.includes(query)
      )
    ),
  },
}));

async function openLocationSearch(screen: Awaited<ReturnType<typeof render>>) {
  await screen.getByRole('button', { name: /위치 정보 없음/ }).click();
  await expect
    .element(screen.getByRole('heading', { name: '위치 검색' }))
    .toBeInTheDocument();
}

describe('PhotoMetaSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('날짜·위치 셀렉터와 취소/적용 버튼을 그린다', async () => {
    const screen = await render(
      <PhotoMetaSheet
        isOpen
        onClose={vi.fn()}
        onApply={vi.fn()}
        initialTakenAt="2026-10-11T14:30:00"
      />
    );

    await expect
      .element(screen.getByRole('heading', { name: '날짜 및 위치 설정' }))
      .toBeInTheDocument();
    await expect
      .element(screen.getByRole('button', { name: /날짜/ }))
      .toBeInTheDocument();
    await expect
      .element(screen.getByRole('button', { name: /위치/ }))
      .toBeInTheDocument();
    await expect
      .element(screen.getByText('2026.10.11 14:30'))
      .toBeInTheDocument();
  });

  it('날짜도 위치도 없으면 적용 버튼이 비활성화된다', async () => {
    const screen = await render(
      <PhotoMetaSheet
        isOpen
        onClose={vi.fn()}
        onApply={vi.fn()}
        initialTakenAt={null}
      />
    );

    await expect
      .element(screen.getByRole('button', { name: '적용' }))
      .toBeDisabled();
  });

  it('날짜가 없어도 위치만 선택하면 적용할 수 있다', async () => {
    const onApply = vi.fn();
    const screen = await render(
      <PhotoMetaSheet
        isOpen
        onClose={vi.fn()}
        onApply={onApply}
        initialTakenAt={null}
      />
    );

    await openLocationSearch(screen);
    await screen.getByLabelText('장소 검색').fill('광안리');
    await screen.getByRole('button', { name: /광안리해수욕장/ }).click();

    const applyButton = screen.getByRole('button', { name: '적용' });
    await expect.element(applyButton).toBeEnabled();
    await applyButton.click();

    expect(onApply).toHaveBeenCalledWith({
      takenAt: null,
      place: PLACES[0],
    });
  });

  it('위치 행을 누르면 검색 시트가 뜨고, 후보 선택 후 적용하면 좌표가 전달된다', async () => {
    const onApply = vi.fn();
    const screen = await render(
      <PhotoMetaSheet
        isOpen
        onClose={vi.fn()}
        onApply={onApply}
        initialTakenAt="2026-10-11T14:30:00"
      />
    );

    await openLocationSearch(screen);
    // 서버 검색으로 바뀌어 검색어 없이 후보가 뜨지 않는다
    await expect
      .element(screen.getByText('검색어를 입력해 주세요.'))
      .toBeInTheDocument();

    await screen.getByLabelText('장소 검색').fill('광안리');
    await screen.getByRole('button', { name: /광안리해수욕장/ }).click();

    // 첫 시트에는 장소명이 아니라 광역/기초 주소만 표시된다
    await expect.element(screen.getByText('부산 수영구')).toBeVisible();

    await screen.getByRole('button', { name: '적용' }).click();

    expect(onApply).toHaveBeenCalledWith({
      takenAt: '2026-10-11T14:30:00',
      place: PLACES[0],
    });
  });

  it('검색어로 서버 후보를 필터링한다', async () => {
    const screen = await render(
      <PhotoMetaSheet
        isOpen
        onClose={vi.fn()}
        onApply={vi.fn()}
        initialTakenAt="2026-10-11T14:30:00"
      />
    );

    await openLocationSearch(screen);
    await screen.getByLabelText('장소 검색').fill('민락');

    await expect
      .element(screen.getByRole('button', { name: /민락수변공원/ }))
      .toBeVisible();
    await expect
      .element(screen.getByRole('button', { name: /광안대교/ }))
      .not.toBeInTheDocument();
  });

  it('검색 결과가 없으면 빈 상태를, 서버 오류면 재시도 안내를 보여준다', async () => {
    const { locationService } = await import('src/apis/services/location');
    const screen = await render(
      <PhotoMetaSheet
        isOpen
        onClose={vi.fn()}
        onApply={vi.fn()}
        initialTakenAt="2026-10-11T14:30:00"
      />
    );

    // 스텁 필터에 없는 검색어 → 빈 배열 → 결과 없음 안내
    await openLocationSearch(screen);
    await screen.getByLabelText('장소 검색').fill('없는장소');
    await expect
      .element(screen.getByText('검색 결과가 없습니다.'))
      .toBeInTheDocument();

    // 서버 오류(503 등) → 재시도 안내
    vi.mocked(locationService.searchPlaces).mockRejectedValueOnce(
      new Error('search failed')
    );
    await screen.getByLabelText('장소 검색').fill('광안대교');
    await expect
      .element(screen.getByText(/검색에 실패했습니다/))
      .toBeInTheDocument();
  });
});
