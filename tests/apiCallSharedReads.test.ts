import { afterEach, describe, expect, mock, test } from 'bun:test';
import { apiClient } from '../src/services/api/client';
import { apiCallApi, clearSharedApiReads } from '../src/services/api/apiCall';

const USAGE = 'https://api.anthropic.com/api/oauth/usage';
const originalPost = apiClient.post.bind(apiClient);

const stubPost = (statuses: number[]) => {
  const post = mock(async () => ({ status_code: statuses.shift() ?? 200, header: {}, body: '{}' }));
  (apiClient as unknown as { post: unknown }).post = post;
  return post;
};

afterEach(() => {
  (apiClient as unknown as { post: unknown }).post = originalPost;
  clearSharedApiReads();
});

describe('shared Anthropic OAuth reads', () => {
  test('concurrent and recent reads of one account send a single request', async () => {
    const post = stubPost([200]);
    const read = () => apiCallApi.request({ authIndex: 'a', method: 'GET', url: USAGE });
    const results = await Promise.all([read(), read()]);
    await read();
    expect(results.map((r) => r.statusCode)).toEqual([200, 200]);
    expect(post).toHaveBeenCalledTimes(1);
  });

  test('a 429 blocks further reads instead of extending the limit', async () => {
    const post = stubPost([429, 200]);
    const read = () => apiCallApi.request({ authIndex: 'a', method: 'GET', url: USAGE });
    expect((await read()).statusCode).toBe(429);
    expect((await read()).statusCode).toBe(429);
    expect(post).toHaveBeenCalledTimes(1);
  });

  test('other accounts, errors and non-Anthropic calls are not shared', async () => {
    const post = stubPost([200, 200, 500, 200, 200, 200]);
    await apiCallApi.request({ authIndex: 'a', method: 'GET', url: USAGE });
    await apiCallApi.request({ authIndex: 'b', method: 'GET', url: USAGE });
    await apiCallApi.request({ authIndex: 'c', method: 'GET', url: USAGE });
    await apiCallApi.request({ authIndex: 'c', method: 'GET', url: USAGE });
    await apiCallApi.request({ authIndex: 'a', method: 'GET', url: 'https://chatgpt.com/x' });
    await apiCallApi.request({ authIndex: 'a', method: 'GET', url: 'https://chatgpt.com/x' });
    expect(post).toHaveBeenCalledTimes(6);
  });
});
