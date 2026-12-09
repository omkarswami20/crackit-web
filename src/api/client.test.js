import { describe, expect, it, vi } from 'vitest';
import { createClient, ApiError } from './client.js';

// A small in-memory storage and a fake fetch driven by a handler, so no network is used.
function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    removeItem: (k) => {
      delete data[k];
    },
    data,
  };
}

const reply = (status, body) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

function setup(handler, stored = { 'ip.access': 'old-access', 'ip.refresh': 'old-refresh' }) {
  const storage = memoryStorage(stored);
  const fetchFn = vi.fn((url, options) => handler(url.replace('http://api', ''), options));
  const events = new EventTarget();
  const client = createClient({ baseUrl: 'http://api', storage, fetchFn, events, slowAfterMs: 10_000 });
  return { client, storage, fetchFn, events };
}

describe('api client', () => {
  it('sends the bearer token and returns JSON', async () => {
    const { client, fetchFn } = setup(() => reply(200, { ok: true }));
    expect(await client.request('/api/v1/tracks')).toEqual({ ok: true });
    expect(fetchFn.mock.calls[0][1].headers.Authorization).toBe('Bearer old-access');
  });

  it('turns an error response into an ApiError with the server message', async () => {
    const { client } = setup(() => reply(404, { message: 'Question not found' }));
    await expect(client.request('/x')).rejects.toMatchObject({ status: 404, message: 'Question not found' });
  });

  it('reports a clear error when the server is unreachable', async () => {
    const { client } = setup(() => Promise.reject(new TypeError('failed')));
    await expect(client.request('/x')).rejects.toMatchObject({ status: 0 });
  });

  it('refreshes once on 401 and retries with the new token', async () => {
    let tracksCalls = 0;
    const { client, storage } = setup((url) => {
      if (url === '/api/v1/auth/refresh') return reply(200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
      tracksCalls += 1;
      return tracksCalls === 1 ? reply(401, { message: 'Access token expired' }) : reply(200, { tracks: [] });
    });
    expect(await client.request('/api/v1/tracks')).toEqual({ tracks: [] });
    expect(storage.getItem('ip.access')).toBe('new-access');
    expect(storage.getItem('ip.refresh')).toBe('new-refresh');
  });

  it('runs only ONE refresh when several requests fail with 401 together (mutex)', async () => {
    let refreshCalls = 0;
    const { client, storage } = setup((url, options) => {
      if (url === '/api/v1/auth/refresh') {
        refreshCalls += 1;
        return new Promise((resolve) =>
          setTimeout(() => resolve({ ok: true, status: 200, json: () => Promise.resolve({ accessToken: 'new-access', refreshToken: 'new-refresh' }) }), 20)
        );
      }
      const token = options.headers.Authorization;
      return token === 'Bearer new-access' ? reply(200, { url }) : reply(401, { message: 'Access token expired' });
    });

    const results = await Promise.all([
      client.request('/a'),
      client.request('/b'),
      client.request('/c'),
      client.request('/d'),
      client.request('/e'),
    ]);

    expect(results).toHaveLength(5);
    expect(refreshCalls).toBe(1); // a second refresh would hit reuse detection and log the user out
    expect(storage.getItem('ip.refresh')).toBe('new-refresh');
  });

  it('clears the session and announces expiry when the refresh fails', async () => {
    const { client, storage, events } = setup((url) =>
      url === '/api/v1/auth/refresh' ? reply(401, { message: 'reuse detected' }) : reply(401, { message: 'expired' })
    );
    const expired = vi.fn();
    events.addEventListener('auth:expired', expired);

    await expect(client.request('/api/v1/tracks')).rejects.toBeInstanceOf(ApiError);
    expect(storage.getItem('ip.access')).toBeNull();
    expect(storage.getItem('ip.refresh')).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('does not try to refresh for calls marked noRefresh (login)', async () => {
    const { client, fetchFn } = setup(() => reply(401, { message: 'Invalid email or password' }));
    await expect(client.request('/api/v1/auth/login', { method: 'POST', body: {}, noRefresh: true })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
