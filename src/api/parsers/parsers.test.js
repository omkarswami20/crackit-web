import { describe, expect, it } from 'vitest';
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
} from './index.js';

describe('track parsers', () => {
  it('fills defaults and keeps every field the API sent', () => {
    const { tracks } = parseTracks({ tracks: [{ id: 1, slug: 'dsa', title: 'DSA', extra: 'kept' }] });
    expect(tracks[0]).toMatchObject({ slug: 'dsa', extra: 'kept', description: '', topicCount: 0, questions: { total: 0, byType: {} } });
  });

  it('survives an empty or missing response', () => {
    expect(parseTracks({}).tracks).toEqual([]);
    expect(parseTracks(undefined).tracks).toEqual([]);
  });

  it('maps the topics of a track and counts them when topicCount is missing', () => {
    const { track } = parseTrackDetail({ track: { slug: 'dsa', title: 'DSA', topics: [{ id: 1, slug: 'arrays', title: 'Arrays' }] } });
    expect(track.topicCount).toBe(1);
    expect(track.topics[0]).toMatchObject({ description: '', questions: { total: 0, byType: {} } });
  });
});

describe('question parsers', () => {
  it('list: defaults items and total', () => {
    expect(parseQuestionList({})).toMatchObject({ items: [], total: 0 });
    expect(parseQuestionList({ items: [{ id: 'a' }] }).total).toBe(1);
    expect(parseQuestionList({ items: [{ id: 'a' }], total: 40 }).total).toBe(40);
  });

  it('question: defaults the coding fields so the page cannot crash', () => {
    const { question } = parseQuestion({ question: { id: 'a', title: 'T', type: 'coding' } });
    expect(question).toMatchObject({ hints: [], hintCount: 0, testCases: [], hiddenTestCaseCount: 0, title: 'T' });
  });

  it('grade and review: safe defaults', () => {
    expect(parseGrade({ passed: true, total: 5, passedCount: 5 })).toMatchObject({ passed: true, total: 5 });
    expect(parseGrade({ error: 'timeout' })).toMatchObject({ passed: false, passedCount: 0, total: 0, error: 'timeout' });
    expect(parseReview({}).intervalDays).toBe(0);
    expect(parseReview({ intervalDays: 3 }).intervalDays).toBe(3);
  });
});

describe('answer parser', () => {
  const interview = {
    say: 'REST is a style.',
    hinglish: 'REST ek tarika hai.',
    basics: ['Resource: a thing', '', 5],
    followUps: [{ q: 'Q?', a: 'A.' }, { q: 'no answer' }],
    avoid: ['Do not say X'],
  };

  it('keeps a complete interview block and drops malformed entries', () => {
    const { interview: out } = parseAnswer({ shortAnswer: 's', interview });
    expect(out.say).toBe('REST is a style.');
    expect(out.basics).toEqual(['Resource: a thing']);
    expect(out.followUps).toEqual([{ q: 'Q?', a: 'A.' }]);
    expect(out.avoid).toEqual(['Do not say X']);
  });

  it('older content without an interview block gives null, and keeps the old fields', () => {
    expect(parseAnswer({ shortAnswer: 's', answer: 'a' })).toMatchObject({ interview: null, shortAnswer: 's', answer: 'a' });
    expect(parseAnswer({ interview: { hinglish: 'x' } }).interview).toBeNull();
  });

  it('a flashcard block (say and hinglish only) gets empty lists', () => {
    expect(parseAnswer({ interview: { say: 'a', hinglish: 'b' } }).interview).toEqual({
      say: 'a',
      hinglish: 'b',
      basics: [],
      followUps: [],
      avoid: [],
    });
  });
});

describe('progress parsers', () => {
  it('summary: fills streak, totals, due count and tracks', () => {
    expect(parseProgressSummary({})).toEqual({
      streak: { current: 0, longest: 0, activeToday: false },
      totals: { done: 0 },
      dueToday: 0,
      tracks: [],
    });
  });

  it('summary: keeps real values', () => {
    const data = parseProgressSummary({ streak: { current: 4 }, totals: { done: 7 }, dueToday: 2, tracks: [{ slug: 'dsa', done: 1 }] });
    expect(data.streak).toEqual({ current: 4, longest: 0, activeToday: false });
    expect(data.dueToday).toBe(2);
  });

  it('daily plan: defaults lists and streak', () => {
    expect(parseDailyPlan({})).toMatchObject({ reviews: [], newItems: [], streak: { current: 0 } });
    expect(parseDailyPlan({ reviews: [{ id: 'a' }] }).reviews).toHaveLength(1);
  });
});
