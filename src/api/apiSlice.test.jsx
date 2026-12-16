import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { apiSlice } from './apiSlice.js';
import { makeStore } from '../store.js';
import { ErrorBox } from '../components/ui.jsx';

// A fake fetch that answers by path and records every call. No network is used.
function fakeServer(routes) {
  const calls = [];
  const fetchMock = vi.fn(async (url, options = {}) => {
    // Ignore the origin so the tests do not depend on VITE_API_BASE from a local .env file.
    const parsed = new URL(String(url));
    const path = parsed.pathname + parsed.search;
    calls.push({ path, method: options.method ?? 'GET', headers: options.headers });
    const handler = routes[path.split('?')[0]];
    const { status = 200, body = {} } = handler ? handler(calls) : { status: 404, body: { message: 'No route' } };
    return { ok: status < 400, status, json: async () => body };
  });
  vi.stubGlobal('fetch', fetchMock);
  return calls;
}

const count = (calls, path) => calls.filter((c) => c.path.split('?')[0] === path).length;

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('ip.access', 'access-1');
  localStorage.setItem('ip.refresh', 'refresh-1');
});
afterEach(() => vi.unstubAllGlobals());

describe('RTK Query API slice', () => {
  it('sends the bearer token and returns the data', async () => {
    const calls = fakeServer({ '/api/v1/tracks': () => ({ body: { tracks: [{ slug: 'dsa' }] } }) });
    const store = makeStore();
    const result = await store.dispatch(apiSlice.endpoints.getTracks.initiate());
    // The response goes through the tracks parser, which keeps the data and adds safe defaults.
    expect(result.data.tracks[0]).toMatchObject({ slug: 'dsa', topicCount: 0, questions: { total: 0, byType: {} } });
    expect(calls[0].headers.Authorization).toBe('Bearer access-1');
  });

  it('returns a plain serialisable error with the server message', async () => {
    fakeServer({ '/api/v1/questions/nope': () => ({ status: 404, body: { message: 'Question not found' } }) });
    const store = makeStore();
    const result = await store.dispatch(apiSlice.endpoints.getQuestion.initiate('nope'));
    expect(result.error).toMatchObject({ status: 404, message: 'Question not found' });
    expect(JSON.parse(JSON.stringify(result.error))).toEqual(result.error);
  });

  it('reports an unreachable server with status 0', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('failed'))));
    const store = makeStore();
    const result = await store.dispatch(apiSlice.endpoints.getTracks.initiate());
    expect(result.error).toMatchObject({ status: 0 });
  });

  it('caches: asking for the same data twice calls the server once', async () => {
    const calls = fakeServer({ '/api/v1/tracks/dsa': () => ({ body: { track: { slug: 'dsa' } } }) });
    const store = makeStore();
    await store.dispatch(apiSlice.endpoints.getTrack.initiate('dsa'));
    await store.dispatch(apiSlice.endpoints.getTrack.initiate('dsa'));
    expect(count(calls, '/api/v1/tracks/dsa')).toBe(1);
  });

  it('rating a card refetches the daily plan and the progress summary (tag invalidation)', async () => {
    const calls = fakeServer({
      '/api/v1/progress/daily-plan': () => ({ body: { reviews: [], newItems: [] } }),
      '/api/v1/progress/summary': () => ({ body: { dueToday: 0 } }),
      '/api/v1/questions/q1/review': () => ({ body: { intervalDays: 1 } }),
    });
    const store = makeStore();
    // Subscriptions keep the queries "in use", like mounted components would.
    const plan = store.dispatch(apiSlice.endpoints.getDailyPlan.initiate());
    const summary = store.dispatch(apiSlice.endpoints.getProgressSummary.initiate());
    await Promise.all([plan, summary]);
    expect(count(calls, '/api/v1/progress/daily-plan')).toBe(1);

    await store.dispatch(apiSlice.endpoints.review.initiate({ id: 'q1', rating: 'good' }));
    await vi.waitFor(() => {
      expect(count(calls, '/api/v1/progress/daily-plan')).toBe(2);
      expect(count(calls, '/api/v1/progress/summary')).toBe(2);
    });
    expect(calls.find((c) => c.path.endsWith('/review')).method).toBe('POST');
    plan.unsubscribe();
    summary.unsubscribe();
  });

  it('a graded submit also invalidates progress', async () => {
    const calls = fakeServer({
      '/api/v1/progress/summary': () => ({ body: {} }),
      '/api/v1/questions/q1/submit': () => ({ body: { passed: true } }),
    });
    const store = makeStore();
    const summary = store.dispatch(apiSlice.endpoints.getProgressSummary.initiate());
    await summary;
    await store.dispatch(apiSlice.endpoints.submit.initiate({ id: 'q1', code: 'x' }));
    await vi.waitFor(() => expect(count(calls, '/api/v1/progress/summary')).toBe(2));
    summary.unsubscribe();
  });

  it('on a 401 it refreshes the token once and retries (existing client behaviour is kept)', async () => {
    let tracksCalls = 0;
    const calls = fakeServer({
      '/api/v1/tracks': () => (++tracksCalls === 1 ? { status: 401, body: { message: 'expired' } } : { body: { tracks: [] } }),
      '/api/v1/auth/refresh': () => ({ body: { accessToken: 'access-2', refreshToken: 'refresh-2' } }),
    });
    const store = makeStore();
    const result = await store.dispatch(apiSlice.endpoints.getTracks.initiate());
    expect(result.data).toEqual({ tracks: [] });
    expect(count(calls, '/api/v1/auth/refresh')).toBe(1);
    expect(localStorage.getItem('ip.access')).toBe('access-2');
  });

  it('login does not try to refresh on a 401 (wrong password shows the real message)', async () => {
    const calls = fakeServer({ '/api/v1/auth/login': () => ({ status: 401, body: { message: 'Invalid email or password' } }) });
    const store = makeStore();
    const result = await store.dispatch(apiSlice.endpoints.login.initiate({ email: 'a@b.c', password: 'x' }));
    expect(result.error).toMatchObject({ status: 401, message: 'Invalid email or password' });
    expect(count(calls, '/api/v1/auth/refresh')).toBe(0);
  });

  it('resetApiState wipes the cache (used on logout so users never see each other\'s data)', async () => {
    fakeServer({ '/api/v1/tracks': () => ({ body: { tracks: [] } }) });
    const store = makeStore();
    await store.dispatch(apiSlice.endpoints.getTracks.initiate());
    expect(Object.keys(store.getState().api.queries)).toHaveLength(1);
    store.dispatch(apiSlice.util.resetApiState());
    expect(Object.keys(store.getState().api.queries)).toHaveLength(0);
  });
});

describe('ErrorBox with RTK Query errors', () => {
  it('shows the server message from a plain { status, message } error', () => {
    const html = renderToStaticMarkup(<ErrorBox error={{ status: 404, message: 'Track not found' }} />);
    expect(html).toContain('Track not found');
  });

  it('hides unknown error details behind a generic message', () => {
    const html = renderToStaticMarkup(<ErrorBox error={new Error('secret internals')} />);
    expect(html).not.toContain('secret internals');
    expect(html).toContain('Something went wrong.');
  });
});
