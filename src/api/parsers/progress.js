// Maps raw progress responses into the shape the pages use.

const streak = (value) => ({ current: 0, longest: 0, activeToday: false, ...value });

// GET /progress/summary
export const parseProgressSummary = (data) => ({
  ...data,
  streak: streak(data?.streak),
  totals: { done: 0, ...data?.totals },
  dueToday: data?.dueToday ?? 0,
  tracks: data?.tracks ?? [],
});

// GET /progress/daily-plan
export const parseDailyPlan = (data) => ({
  ...data,
  streak: streak(data?.streak),
  reviews: data?.reviews ?? [],
  newItems: data?.newItems ?? [],
});
