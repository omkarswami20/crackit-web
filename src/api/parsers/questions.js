// Maps raw question responses into the shape the pages use.

// GET /questions
export const parseQuestionList = (data) => ({
  ...data,
  items: data?.items ?? [],
  total: data?.total ?? data?.items?.length ?? 0,
});

// GET /questions/:id
export const parseQuestion = (data) => ({
  ...data,
  question: {
    ...data.question,
    hints: data.question.hints ?? [],
    hintCount: data.question.hintCount ?? 0,
    testCases: data.question.testCases ?? [],
    hiddenTestCaseCount: data.question.hiddenTestCaseCount ?? 0,
  },
});

// POST /questions/:id/submit
export const parseGrade = (data) => ({
  ...data,
  passed: Boolean(data?.passed),
  passedCount: data?.passedCount ?? 0,
  total: data?.total ?? 0,
});

// POST /questions/:id/review
export const parseReview = (data) => ({ ...data, intervalDays: data?.intervalDays ?? 0 });

// GET /questions/:id/answer. The interview block is optional: older content has none.
const list = (value) => (Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item.trim()) : []);
export const parseAnswer = (data) => {
  const raw = data?.interview;
  const hasInterview = raw && typeof raw.say === 'string' && raw.say.trim();
  return {
    ...data,
    interview: hasInterview
      ? {
          say: raw.say,
          hinglish: typeof raw.hinglish === 'string' ? raw.hinglish : '',
          basics: list(raw.basics),
          followUps: (Array.isArray(raw.followUps) ? raw.followUps : []).filter((f) => f?.q && f?.a),
          avoid: list(raw.avoid),
        }
      : null,
  };
};
