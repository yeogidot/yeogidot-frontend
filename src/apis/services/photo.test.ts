import { beforeEach, describe, expect, it, vi } from 'vitest';

const { get, post, put, deleteRequest, patch } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  deleteRequest: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('../http', () => ({
  http: {
    get,
    post,
    put,
    delete: deleteRequest,
    patch,
  },
}));

vi.mock('@utils/photo', () => ({
  photoFileToWebpSmart: vi.fn(),
}));

import { photoService } from './photo';

describe('photo comment API methods', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a comment and includes a share token only when provided', async () => {
    await photoService.writePhotoComment(10, '멋진 사진이에요', 'token');
    await photoService.writePhotoComment(
      11,
      '멋진 사진이에요',
      'token',
      'share-token'
    );

    expect(post).toHaveBeenNthCalledWith(
      1,
      '/api/photos/10/comments',
      { content: '멋진 사진이에요' },
      'token'
    );
    expect(post).toHaveBeenNthCalledWith(
      2,
      '/api/photos/11/comments',
      { content: '멋진 사진이에요', shareToken: 'share-token' },
      'token'
    );
  });

  it('updates and deletes comments using their comment IDs', async () => {
    await photoService.updatePhotoComment(10, 21, '수정된 내용', 'token');
    await photoService.deletePhotoComment(10, 21, 'token');

    expect(put).toHaveBeenCalledWith(
      '/api/photos/10/comments/21',
      { content: '수정된 내용' },
      'token'
    );
    expect(deleteRequest).toHaveBeenCalledWith(
      '/api/photos/10/comments/21',
      'token'
    );
  });
});
