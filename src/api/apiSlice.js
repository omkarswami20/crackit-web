import { createApi } from '@reduxjs/toolkit/query/react';
import { client } from './index.js';
import {
  parseAnswer,
  parseDailyPlan,
  parseGrade,
  parseProgressSummary,
  parseQuestion,
  parseQuestionList,
  parseReview,
  parseTrackDetail,
  parseTracks,
} from './parsers/index.js';

// Bridges RTK Query to the existing client. The client adds the bearer token, runs the one shared
// token refresh on a 401, and announces slow responses. RTK Query only gets plain, serialisable
// errors back: { status, message, details }.
export async function apiBaseQuery({ url, method, body, noRefresh }) {
  try {
    return { data: await client.request(url, { method, body, noRefresh }) };
  } catch (e) {
    return { error: { status: e.status ?? 0, message: e.message, details: e.details } };
  }
}

// "Progress" covers everything that changes when the user rates or submits an answer.
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: apiBaseQuery,
  tagTypes: ['Progress'],
  endpoints: (build) => ({
    // ---- auth ----
    login: build.mutation({
      query: (body) => ({ url: '/api/v1/auth/login', method: 'POST', body, noRefresh: true }),
    }),
    register: build.mutation({
      query: (body) => ({ url: '/api/v1/auth/register', method: 'POST', body, noRefresh: true }),
    }),
    logout: build.mutation({
      query: () => ({
        url: '/api/v1/auth/logout',
        method: 'POST',
        body: { refreshToken: localStorage.getItem('ip.refresh') },
        noRefresh: true,
      }),
    }),

    // ---- content ----
    getTracks: build.query({ query: () => ({ url: '/api/v1/tracks' }), transformResponse: parseTracks }),
    getTrack: build.query({ query: (slug) => ({ url: `/api/v1/tracks/${slug}` }), transformResponse: parseTrackDetail }),
    getQuestions: build.query({
      query: (params) => ({ url: `/api/v1/questions?${new URLSearchParams(params)}` }),
      transformResponse: parseQuestionList,
    }),
    getQuestion: build.query({ query: (id) => ({ url: `/api/v1/questions/${id}` }), transformResponse: parseQuestion }),
    getHint: build.query({ query: ({ id, n }) => ({ url: `/api/v1/questions/${id}/hints/${n}` }) }),
    getAnswer: build.query({
      query: (id) => ({ url: `/api/v1/questions/${id}/answer` }),
      transformResponse: parseAnswer,
    }),

    // ---- progress ----
    getProgressSummary: build.query({
      query: () => ({ url: '/api/v1/progress/summary' }),
      transformResponse: parseProgressSummary,
      providesTags: ['Progress'],
    }),
    getDailyPlan: build.query({
      query: () => ({ url: '/api/v1/progress/daily-plan' }),
      transformResponse: parseDailyPlan,
      providesTags: ['Progress'],
    }),
    review: build.mutation({
      query: ({ id, rating }) => ({ url: `/api/v1/questions/${id}/review`, method: 'POST', body: { rating } }),
      transformResponse: parseReview,
      invalidatesTags: ['Progress'],
    }),
    submit: build.mutation({
      query: ({ id, code }) => ({ url: `/api/v1/questions/${id}/submit`, method: 'POST', body: { code } }),
      transformResponse: parseGrade,
      invalidatesTags: ['Progress'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useGetTracksQuery,
  useGetTrackQuery,
  useGetQuestionsQuery,
  useGetQuestionQuery,
  useLazyGetHintQuery,
  useLazyGetAnswerQuery,
  useGetProgressSummaryQuery,
  useGetDailyPlanQuery,
  useReviewMutation,
  useSubmitMutation,
} = apiSlice;
