import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '../store.js';
import QuestionList from './QuestionList.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const makeItems = (from, to) =>
  Array.from({ length: to - from }, (_, i) => ({ id: `q${from + i}`, title: `Question ${from + i}`, type: 'coding', difficulty: 'easy' }));

// Answers by path and records every call.
function fakeServer(handler) {
  const calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) => {
      const parsed = new URL(String(url));
      calls.push(parsed.pathname + parsed.search);
      const { status = 200, body } = handler(parsed);
      return { ok: status < 400, status, json: async () => body };
    })
  );
  return calls;
}

let container;
let root;
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('ip.access', 'a');
  localStorage.setItem('ip.refresh', 'r');
  localStorage.setItem('ip.user', JSON.stringify({ name: 'Omkar Test', email: 'o@t.c' }));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const render = (ui) =>
  act(async () => {
    root.render(
      <Provider store={makeStore()}>
        <MemoryRouter>{ui}</MemoryRouter>
      </Provider>
    );
  });
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });
const titles = () => [...container.querySelectorAll('.qtitle')].map((n) => n.textContent);
const click = (el) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const button = (text) => [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === text);

describe('QuestionList with RTK Query', () => {
  const server = (parsed) => {
    const offset = Number(parsed.searchParams.get('offset') ?? 0);
    const difficulty = parsed.searchParams.get('difficulty');
    if (difficulty === 'hard') return { body: { items: makeItems(900, 902), total: 2 } };
    return { body: { items: makeItems(offset, Math.min(offset + 30, 35)), total: 35 } };
  };

  it('shows the first page, then appends the next page on "Load more"', async () => {
    const calls = fakeServer(server);
    await render(<QuestionList scope={{ track: 'dsa' }} />);
    await settle();
    expect(titles()).toHaveLength(30);
    expect(container.textContent).toContain('Showing 30 of 35');

    await click(button('Load more'));
    await settle();
    expect(titles()).toHaveLength(35);
    expect(titles()[34]).toBe('Question 34');
    expect(button('Load more')).toBeUndefined();
    expect(calls.some((c) => c.includes('offset=30'))).toBe(true);
  });

  it('a filter change starts again from page one with only the new results', async () => {
    fakeServer(server);
    await render(<QuestionList scope={{ track: 'dsa' }} />);
    await settle();
    await click(button('Load more'));
    await settle();
    expect(titles()).toHaveLength(35);

    await click(button('hard'));
    await settle();
    expect(titles()).toEqual(['Question 900', 'Question 901']);
    expect(container.textContent).toContain('Showing 2 of 2');
  });

  it('shows a retry box when the API fails', async () => {
    fakeServer(() => ({ status: 500, body: { message: 'Database is down' } }));
    await render(<QuestionList scope={{ track: 'dsa' }} />);
    await settle();
    expect(container.textContent).toContain('Database is down');
    expect(button('Try again')).toBeDefined();
  });
});

describe('Dashboard with RTK Query', () => {
  const track = { id: 1, slug: 'dsa', title: 'DSA', description: 'd', topicCount: 3, questions: { total: 5, byType: { coding: 5 } } };

  it('draws the tracks and the progress badges', async () => {
    fakeServer((p) =>
      p.pathname === '/api/v1/tracks'
        ? { body: { tracks: [track] } }
        : { body: { streak: { current: 4 }, totals: { done: 7 }, dueToday: 2, tracks: [{ slug: 'dsa', done: 1 }] } }
    );
    await render(
      <AuthProvider>
        <DashboardPage />
      </AuthProvider>
    );
    await settle();
    expect(container.textContent).toContain('Hi Omkar');
    expect(container.textContent).toContain('DSA');
    expect(container.textContent).toContain('Streak 4 days');
    expect(container.textContent).toContain('2 due today');
  });

  it('still shows the tracks when the progress request fails', async () => {
    fakeServer((p) => (p.pathname === '/api/v1/tracks' ? { body: { tracks: [track] } } : { status: 500, body: { message: 'boom' } }));
    await render(
      <AuthProvider>
        <DashboardPage />
      </AuthProvider>
    );
    await settle();
    expect(container.textContent).toContain('DSA');
    expect(container.textContent).not.toContain('Streak');
    expect(container.querySelector('.error')).toBeNull();
  });
});
