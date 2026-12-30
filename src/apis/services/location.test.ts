import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCATION_QUERY_MAX_LENGTH, locationService } from './location';
import { HttpError } from '../../types/error.type';

interface RecordedRequest {
  url: string;
  method: string;
  authorization?: string;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** fetch 호출을 기록하면서 응답을 돌려준다. */
function recordFetch(handle: () => Response) {
  const requests: RecordedRequest[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      requests.push({
        url: String(input),
        method: (init?.method ?? 'GET').toUpperCase(),
        authorization: headers.get('authorization') ?? undefined,
      });
      return handle();
    })
  );
  return requests;
}

function searchParam(url: string) {
  const raw = url.split('query=')[1] ?? '';
  return decodeURIComponent(raw);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('locationService.searchPlaces (GET /api/places/search)', () => {
  it('빈 검색어로는 서버를 호출하지 않고 빈 배열을 돌려준다', async () => {
    const requests = recordFetch(() => jsonResponse([]));

    const result = await locationService.searchPlaces('', 'token');

    expect(result).toEqual([]);
    expect(requests).toHaveLength(0);
  });

  it('공백만 있으면 무시하고 호출하지 않는다', async () => {
    const requests = recordFetch(() => jsonResponse([]));

    const result = await locationService.searchPlaces('   ', 'token');

    expect(result).toEqual([]);
    expect(requests).toHaveLength(0);
  });

  it('검색어를 URL 인코딩해 query 파라미터로 GET 호출한다', async () => {
    const places = [
      {
        name: '광안리해수욕장',
        address: '부산 수영구 광안해변로 219',
        latitude: 35.1531,
        longitude: 129.1187,
      },
    ];
    const requests = recordFetch(() => jsonResponse(places));

    const result = await locationService.searchPlaces('광안리', 'token');

    expect(result).toEqual(places);
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('GET');
    expect(requests[0].url).toContain('/api/places/search?query=');
    expect(searchParam(requests[0].url)).toBe('광안리');
  });

  it('검색어 앞뒤 공백을 제거해 전송하고 Bearer 토큰을 첨부한다', async () => {
    const requests = recordFetch(() => jsonResponse([]));

    await locationService.searchPlaces('  민락동  ', 'jwt-token');

    expect(searchParam(requests[0].url)).toBe('민락동');
    expect(requests[0].authorization).toBe('Bearer jwt-token');
  });

  it(`명세상 최대 길이(${LOCATION_QUERY_MAX_LENGTH}자)를 넘지 않게 잘라 전송한다`, async () => {
    const requests = recordFetch(() => jsonResponse([]));

    await locationService.searchPlaces('가'.repeat(150), 'token');

    expect(searchParam(requests[0].url)).toBe(
      '가'.repeat(LOCATION_QUERY_MAX_LENGTH)
    );
  });

  it('JSON이 아닌 응답(본문 누락)은 빈 배열로 처리한다', async () => {
    recordFetch(() => new Response('', { status: 200 }));

    const result = await locationService.searchPlaces('광안리', 'token');

    expect(result).toEqual([]);
  });

  it('서버 오류(503 등)는 HttpError로 전달한다', async () => {
    recordFetch(() =>
      jsonResponse(
        { status: 503, error: 'SERVICE_UNAVAILABLE', message: '검색 불가' },
        503
      )
    );

    await expect(
      locationService.searchPlaces('광안리', 'token')
    ).rejects.toBeInstanceOf(HttpError);
  });
});
