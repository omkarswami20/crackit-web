import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Confetti from './Confetti.jsx';
import { Loading } from './ui.jsx';
import TestResults from './TestResults.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('confetti', () => {
  it('renders the pieces, hidden from screen readers', () => {
    const html = renderToStaticMarkup(<Confetti count={12} />);
    expect(html).toContain('aria-hidden="true"');
    expect(html.match(/<i /g)).toHaveLength(12);
  });

  it('looks the same on every render (no random values)', () => {
    expect(renderToStaticMarkup(<Confetti count={8} />)).toBe(renderToStaticMarkup(<Confetti count={8} />));
  });

  it('removes itself after the animation', () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => root.render(<Confetti count={5} />));
    expect(container.querySelector('.confetti')).not.toBeNull();
    act(() => vi.advanceTimersByTime(4000));
    expect(container.querySelector('.confetti')).toBeNull();
    act(() => root.unmount());
    vi.useRealTimers();
  });
});

describe('loading and results', () => {
  it('Loading keeps its status text and adds skeleton placeholders hidden from screen readers', () => {
    const html = renderToStaticMarkup(<Loading label="Loading your tracks..." />);
    expect(html).toContain('role="status"');
    expect(html).toContain('Loading your tracks...');
    expect(html.match(/class="skeleton"/g)).toHaveLength(2);
    expect(html).toContain('class="skeletons" aria-hidden="true"');
  });

  it('test results get a staggered index for the entrance animation', () => {
    const outcome = { results: [{ passed: true, input: [1] }, { passed: false, input: [2], expected: 3, actual: 4 }] };
    const html = renderToStaticMarkup(<TestResults outcome={outcome} functionName="f" />);
    expect(html).toContain('style="--i:0"');
    expect(html).toContain('style="--i:1"');
  });
});
