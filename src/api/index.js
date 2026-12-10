import { createClient, ApiError } from './client.js';

const baseUrl = import.meta.env.VITE_API_BASE ?? 'http://localhost:7777';
const client = createClient({ baseUrl });

export { ApiError };
export const session = client.session;

// One place that lists every endpoint the app uses.
export const api = {
  login: (body) => client.request('/api/v1/auth/login', { method: 'POST', body, noRefresh: true }),
  register: (body) => client.request('/api/v1/auth/register', { method: 'POST', body, noRefresh: true }),
  logout: () =>
    client.request('/api/v1/auth/logout', {
      method: 'POST',
      body: { refreshToken: localStorage.getItem('ip.refresh') },
      noRefresh: true,
    }),
  tracks: () => client.request('/api/v1/tracks'),
  track: (slug) => client.request(`/api/v1/tracks/${slug}`),
  questions: (params) => client.request(`/api/v1/questions?${new URLSearchParams(params)}`),
  question: (id) => client.request(`/api/v1/questions/${id}`),
  hint: (id, n) => client.request(`/api/v1/questions/${id}/hints/${n}`),
  answer: (id) => client.request(`/api/v1/questions/${id}/answer`),
  review: (id, rating) => client.request(`/api/v1/questions/${id}/review`, { method: 'POST', body: { rating } }),
  submit: (id, code) => client.request(`/api/v1/questions/${id}/submit`, { method: 'POST', body: { code } }),
  progressSummary: () => client.request('/api/v1/progress/summary'),
  progressStatuses: () => client.request('/api/v1/progress/statuses'),
  dailyPlan: () => client.request('/api/v1/progress/daily-plan'),
};
