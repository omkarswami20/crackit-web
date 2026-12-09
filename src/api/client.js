// All network access lives here. Components never call fetch directly.
// Built as a factory so it can be tested with a fake fetch and a fake storage.

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const KEYS = { access: 'ip.access', refresh: 'ip.refresh', user: 'ip.user' };

export function createClient({
  baseUrl,
  storage = globalThis.localStorage,
  fetchFn = (...args) => globalThis.fetch(...args),
  events = globalThis.window,
  slowAfterMs = 2500,
} = {}) {
  const emit = (name, detail) => events?.dispatchEvent?.(new CustomEvent(name, { detail }));

  const session = {
    get user() {
      try {
        return JSON.parse(storage.getItem(KEYS.user));
      } catch {
        return null;
      }
    },
    get loggedIn() {
      return Boolean(storage.getItem(KEYS.access) && storage.getItem(KEYS.refresh));
    },
    save(data) {
      storage.setItem(KEYS.access, data.accessToken);
      storage.setItem(KEYS.refresh, data.refreshToken);
      if (data.user) storage.setItem(KEYS.user, JSON.stringify(data.user));
    },
    clear() {
      Object.values(KEYS).forEach((key) => storage.removeItem(key));
    },
  };

  async function send(path, { method = 'GET', body, token } = {}) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await fetchFn(baseUrl + path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError('Cannot reach the server. Is the API running?', 0);
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new ApiError(data.message || 'Request failed', response.status, data.errors);
    return data;
  }

  // Only one refresh runs at a time. If five requests get a 401 together,
  // they all wait for the same refresh instead of each using (and burning) the token.
  let refreshing = null;
  function refreshTokens() {
    if (!refreshing) {
      refreshing = send('/api/v1/auth/refresh', {
        method: 'POST',
        body: { refreshToken: storage.getItem(KEYS.refresh) },
      })
        .then((data) => session.save(data))
        .finally(() => {
          refreshing = null;
        });
    }
    return refreshing;
  }

  // Tells the UI the server is slow (Render's free tier needs up to a minute to wake up).
  function withSlowNotice(promise) {
    const timer = setTimeout(() => emit('api:slow', true), slowAfterMs);
    return promise.finally(() => {
      clearTimeout(timer);
      emit('api:slow', false);
    });
  }

  function request(path, options = {}) {
    return withSlowNotice(
      (async () => {
        try {
          return await send(path, { ...options, token: storage.getItem(KEYS.access) });
        } catch (error) {
          const canRefresh = error.status === 401 && storage.getItem(KEYS.refresh) && !options.noRefresh;
          if (!canRefresh) throw error;
          try {
            await refreshTokens();
          } catch {
            session.clear();
            emit('auth:expired');
            throw new ApiError('Your session expired. Please log in again.', 401);
          }
          return send(path, { ...options, token: storage.getItem(KEYS.access) });
        }
      })()
    );
  }

  return { request, session, refreshTokens };
}
