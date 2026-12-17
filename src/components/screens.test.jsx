import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '../store.js';
import QuestionList from './QuestionList.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import { PracticePage } from '../pages/ListPages.jsx';
import { Route, Routes } from 'react-router-dom';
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

describe('Practice page grouped by topic', () => {
  const track = (slug, title, byType) => ({ id: slug, slug, title, description: '', topicCount: 2, questions: { total: 9, byType } });
  const detail = (slug, topics) => ({
    track: { id: slug, slug, title: slug, description: '', topics: topics.map(([s, n]) => ({ id: `${slug}--${s}`, slug: s, title: `Topic ${s}`, description: '', questions: { byType: n } })) },
  });


  it('shows one section per track and only the topics that have that type, linking with the type', async () => {
    fakeServer((p) => {
      if (p.pathname === '/api/v1/tracks') {
        return { body: { tracks: [track('node', 'Node.js', { concept: 5, coding: 1 }), track('dsa', 'DSA', { coding: 9 }), track('sql', 'SQL', { concept: 2 })] } };
      }
      if (p.pathname === '/api/v1/tracks/node') return { body: detail('node', [['core', { concept: 5 }], ['tools', { coding: 1 }]]) };
      if (p.pathname === '/api/v1/tracks/sql') return { body: detail('sql', [['basics', { concept: 2 }]]) };
      return { status: 404, body: { message: 'no' } };
    });
    await act(async () => {
      root.render(
        <Provider store={makeStore()}>
          <MemoryRouter initialEntries={['/practice/concept']}>
            <Routes>
              <Route path="/practice/:type" element={<PracticePage />} />
            </Routes>
          </MemoryRouter>
        </Provider>
      );
    });
    await settle();
    await settle();
    const text = container.textContent;
    expect(text).toContain('Node.js');
    expect(text).toContain('SQL');
    expect(text).not.toContain('DSA');
    expect(text).toContain('Topic core');
    expect(text).not.toContain('Topic tools');
    const hrefs = [...container.querySelectorAll('a.card')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/track/node/core?type=concept', '/track/sql/basics?type=concept']);
  });

  it('the flat view is still one click away', async () => {
    const calls = fakeServer((p) =>
      p.pathname === '/api/v1/questions' ? { body: { items: makeItems(0, 2), total: 2 } } : { body: { tracks: [] } }
    );
    await act(async () => {
      root.render(
        <Provider store={makeStore()}>
          <MemoryRouter initialEntries={['/practice/concept']}>
            <Routes>
              <Route path="/practice/:type" element={<PracticePage />} />
            </Routes>
          </MemoryRouter>
        </Provider>
      );
    });
    await settle();
    await click(button('All in one list'));
    await settle();
    expect(titles()).toEqual(['Question 0', 'Question 1']);
    expect(calls.some((c) => c.includes('/questions?') && c.includes('type=concept'))).toBe(true);
  });
});
