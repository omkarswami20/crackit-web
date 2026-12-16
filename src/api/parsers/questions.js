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
