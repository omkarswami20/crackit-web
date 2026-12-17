import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import InterviewAnswer from './InterviewAnswer.jsx';
import { parseAnswer } from '../api/parsers/index.js';

const concept = parseAnswer({
  shortAnswer: 'One line.',
  answer: 'Long deep dive.',
  example: 'GET /users',
  useCase: 'Mobile app.',
  interview: {
    say: 'Say this `out loud`.',
    hinglish: 'Ye Hinglish hai.',
    basics: ['Resource: a thing'],
    followUps: [{ q: 'Why stateless?', a: 'Scaling.' }],
    avoid: ['Saying "REST is a protocol"'],
  },
});

describe('InterviewAnswer', () => {
  it('shows every section for a concept answer, in reading order', () => {
    const html = renderToStaticMarkup(<InterviewAnswer type="concept" answer={concept} />);
    const order = ['Say this in the interview', 'Samjho (Hinglish)', 'Basics you should know', 'Example', 'They will ask next', 'Avoid saying', 'Deep dive'];
    const positions = order.map((t) => html.indexOf(t));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(html).toContain('<code>out loud</code>');
    expect(html).toContain('In one line');
    expect(html).toContain('Why stateless?');
  });

  it('a flashcard shows just the spoken answer and the Hinglish', () => {
    const card = parseAnswer({ shortAnswer: 'Representational State Transfer', interview: { say: 'REST stands for X.', hinglish: 'REST ka matlab.' } });
    const html = renderToStaticMarkup(<InterviewAnswer type="flashcard" answer={card} />);
    expect(html).toContain('REST stands for X.');
    expect(html).toContain('REST ka matlab.');
    expect(html).not.toContain('Basics you should know');
    expect(html).not.toContain('They will ask next');
    expect(html).not.toContain('Avoid saying');
  });
});
