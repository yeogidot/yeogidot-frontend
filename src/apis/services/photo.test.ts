import { describe, it, expect, vi, afterEach } from 'vitest';
import { photoService } from './photo';
import type { PhotoMetadata } from '../../domains/travel/types/photo.type';
import { HttpError } from '../../types/error.type';

// 업로드 묶음 로직만 확인하면 되므로 WebP 변환은 파일 그대로 돌려주도록 막는다.
vi.mock('@utils/photo', () => ({
  photoFileToWebpSmart: async (file: File) => file,
}));

interface RecordedRequest {
  url: string;
  method: string;
  files: File[];
  metadata: PhotoMetadata[] | null;
}

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function uploadResponse(ids: number[]) {
  return jsonResponse(
    {
      status: 201,
      message: '사진 업로드 성공',
      uploadedPhotos: ids.map(id => ({
        id,
        url: `https://example.com/photo-${id}.webp`,
        comments: [],
        originalName: `photo-${id}.jpg`,
        takenAt: '2026-01-01T10:00:00',
        latitude: null,
        longitude: null,
      })),
    },
    201
  );
}

/** fetch 호출을 기록하고, 호출 순서에 맞는 응답을 돌려준다. */
function recordFetch(
  handle: (request: RecordedRequest, call: number) => Response
) {
  const requests: RecordedRequest[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const body = init?.body;
      const formData = body instanceof FormData ? body : null;
      const rawMetadata = formData?.get('metadata');
      const request: RecordedRequest = {
        url: String(input),
        method: (init?.method ?? 'GET').toUpperCase(),
        files: formData ? (formData.getAll('files') as File[]) : [],
        metadata:
          typeof rawMetadata === 'string'
            ? (JSON.parse(rawMetadata) as PhotoMetadata[])
            : null,
      };
      requests.push(request);
      return handle(request, requests.length);
    })
  );
  return requests;
}

function makeFiles(count: number, offset = 0) {
  return Array.from(
    { length: count },
    (_, index) =>
      new File([`image-${index}`], `photo-${offset + index + 1}.jpg`, {
        type: 'image/jpeg',
      })
  );
}

function makeMetadata(count: number, offset = 0): PhotoMetadata[] {
  return Array.from({ length: count }, (_, index) => ({
    originalName: `photo-${offset + index + 1}.jpg`,
    takenAt: '2026-01-01T10:00:00',
    latitude: 37.5,
    longitude: 127,
  }));
}

function successfulUpload(request: RecordedRequest, nextId: { value: number }) {
  const ids = request.files.map(() => nextId.value++);
  return uploadResponse(ids);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('photoService.uploadPhotos', () => {
  it('metadata를 URL이 아닌 FormData 필드로 보낸다', async () => {
    const nextId = { value: 1 };
    const requests = recordFetch(request => successfulUpload(request, nextId));

    await photoService.uploadPhotos(makeFiles(2), makeMetadata(2), 'token');

    expect(requests).toHaveLength(1);
    expect(requests[0].url.endsWith('/api/photos/upload')).toBe(true);
    expect(requests[0].url).not.toContain('?metadata=');
    expect(requests[0].metadata).toEqual(makeMetadata(2));
    expect(requests[0].files.map(file => file.name)).toEqual([
      'photo-1.jpg',
      'photo-2.jpg',
    ]);
  });

  it('Content-Type을 직접 지정하지 않아 브라우저가 boundary를 넣을 수 있다', async () => {
    let contentType: string | null = 'initial';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        contentType = new Headers(init?.headers).get('content-type');
        return uploadResponse([1]);
      })
    );

    await photoService.uploadPhotos(makeFiles(1), makeMetadata(1), 'token');

    expect(contentType).toBeNull();
  });

  it('45장은 20·20·5 묶음으로 순서대로 올리고 사진 ID를 모두 모은다', async () => {
    const nextId = { value: 1 };
    const requests = recordFetch(request => successfulUpload(request, nextId));

    const uploadedPhotos = await photoService.uploadPhotos(
      makeFiles(45),
      makeMetadata(45),
      'token'
    );

    expect(requests.map(request => request.files.length)).toEqual([20, 20, 5]);
    expect(requests[1].metadata?.[0].originalName).toBe('photo-21.jpg');
    expect(
      requests[2].metadata?.map(({ originalName }) => originalName)
    ).toEqual(makeMetadata(5, 40).map(({ originalName }) => originalName));
    expect(uploadedPhotos.map(({ id }) => id)).toEqual(
      Array.from({ length: 45 }, (_, index) => index + 1)
    );
  });

  it('묶음이 실패하면 그 묶음만 다시 시도한다', async () => {
    const nextId = { value: 1 };
    const requests = recordFetch((request, call) => {
      if (call === 2) {
        return jsonResponse({ status: 500, message: '업로드 실패' }, 500);
      }
      return successfulUpload(request, nextId);
    });

    await expect(
      photoService.uploadPhotos(makeFiles(45), makeMetadata(45), 'token')
    ).resolves.toHaveLength(45);

    // 첫 묶음(20) → 실패한 둘째 묶음(20) → 재시도한 둘째 묶음(20) → 셋째 묶음(5)
    expect(requests.map(request => request.files.length)).toEqual([
      20, 20, 20, 5,
    ]);
    expect(requests[1].metadata).toEqual(requests[2].metadata);
    expect(nextId.value).toBe(46);
  });

  it('계속 실패하면 이미 올린 사진만 삭제하고 실패를 알린다', async () => {
    const nextId = { value: 1 };
    const requests = recordFetch((request, call) => {
      if (request.method === 'DELETE') {
        return jsonResponse({ status: 200, message: '삭제 완료' }, 200);
      }
      if (call > 1) {
        return jsonResponse({ status: 500, message: '업로드 실패' }, 500);
      }
      return successfulUpload(request, nextId);
    });

    await expect(
      photoService.uploadPhotos(makeFiles(25), makeMetadata(25), 'token')
    ).rejects.toBeInstanceOf(HttpError);

    const uploads = requests.filter(request => request.method === 'POST');
    expect(uploads).toHaveLength(3);
    expect(
      requests
        .filter(request => request.method === 'DELETE')
        .map(request => request.url.split('/').pop())
    ).toEqual(Array.from({ length: 20 }, (_, index) => String(index + 1)));
  });

  it('파일과 메타데이터 수가 다르면 요청을 보내지 않는다', async () => {
    const requests = recordFetch(() => uploadResponse([1]));

    await expect(
      photoService.uploadPhotos(makeFiles(2), makeMetadata(1), 'token')
    ).rejects.toThrow('파일 개수와 메타데이터 개수가 일치하지 않습니다.');
    expect(requests).toHaveLength(0);
  });
});

describe('photoService.updatePhotoInfo', () => {
  it('사진 PATCH는 날짜·좌표 등 받은 필드만 본문에 담아 보낸다', async () => {
    const requests: { url: string; method: string; body: unknown }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        requests.push({
          url: String(input),
          method: (init?.method ?? 'GET').toUpperCase(),
          body: init?.body ? JSON.parse(String(init.body)) : null,
        });
        return jsonResponse({ status: 200, message: '수정 성공' }, 200);
      })
    );

    await photoService.updatePhotoInfo(
      7,
      { takenAt: '2026-10-11T14:30:00', latitude: 35.15, longitude: 129.12 },
      'token'
    );

    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('PATCH');
    expect(requests[0].url).toContain('/api/photos/7');
    expect(requests[0].body).toEqual({
      takenAt: '2026-10-11T14:30:00',
      latitude: 35.15,
      longitude: 129.12,
    });
  });

  it('본문에 넣지 않은 필드는 요청에 포함되지 않는다', async () => {
    const requests: { body: Record<string, unknown> | null }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        requests.push({
          body: init?.body
            ? (JSON.parse(String(init.body)) as Record<string, unknown>)
            : null,
        });
        return jsonResponse({ status: 200, message: '수정 성공' }, 200);
      })
    );

    await photoService.updatePhotoInfo(
      7,
      { latitude: 1, longitude: 2 },
      'token'
    );

    expect(requests[0].body).not.toHaveProperty('takenAt');
  });
});
