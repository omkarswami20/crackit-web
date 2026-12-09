import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/index.js';
import { DIFFICULTIES, TYPE_META, TYPES } from '../lib/meta.js';
import { Badge, Empty, ErrorBox, Loading } from './ui.jsx';

const PAGE = 30;

// Lists questions for a fixed scope (track/topic/type) with difficulty and type filters
// and "load more" paging. Every filter change starts a fresh request.
export default function QuestionList({ scope, allowTypeFilter = false }) {
  const [type, setType] = useState(scope.type ?? '');
  const [difficulty, setDifficulty] = useState('');
  const [state, setState] = useState({ items: [], total: 0, loading: true, error: null });
  const requestId = useRef(0);

  const filters = { ...scope, ...(type && { type }), ...(difficulty && { difficulty }) };
  const key = JSON.stringify(filters);

  function load(offset) {
    const id = ++requestId.current; // ignore responses that arrive after a newer request started
    setState((s) => ({ ...s, loading: true, error: null, ...(offset === 0 && { items: [] }) }));
    api
      .questions({ ...filters, limit: PAGE, offset })
      .then((data) => {
        if (id !== requestId.current) return;
        setState((s) => ({
          items: offset === 0 ? data.items : [...s.items, ...data.items],
          total: data.total,
          loading: false,
          error: null,
        }));
      })
      .catch((error) => {
        if (id === requestId.current) setState((s) => ({ ...s, loading: false, error }));
      });
  }

  useEffect(() => {
    load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const context = new URLSearchParams(filters).toString();
  const { items, total, loading, error } = state;

  return (
    <div>
      <div className="filters">
        {allowTypeFilter && (
          <div className="chips" role="group" aria-label="Filter by type">
            {['', ...TYPES].map((t) => (
              <button key={t} className={`chip ${t === type ? 'on' : ''}`} onClick={() => setType(t)}>
                {t ? TYPE_META[t].label : 'All types'}
              </button>
            ))}
          </div>
        )}
        <div className="chips" role="group" aria-label="Filter by difficulty">
          {['', ...DIFFICULTIES].map((d) => (
            <button key={d} className={`chip ${d === difficulty ? 'on' : ''}`} onClick={() => setDifficulty(d)}>
              {d || 'Any difficulty'}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBox error={error} onRetry={() => load(0)} />}
      {!error && !loading && items.length === 0 && <Empty>No questions match these filters.</Empty>}

      {items.length > 0 && (
        <>
          <p className="muted">
            Showing {items.length} of {total}
          </p>
          <ul className="qlist">
            {items.map((q) => (
              <li key={q.id}>
                <Link to={`/question/${q.id}?${context}`}>
                  <span className="qtitle">{q.title}</span>
                  <span className="qmeta">
                    <Badge>{TYPE_META[q.type]?.label ?? q.type}</Badge>
                    <Badge tone={q.difficulty}>{q.difficulty}</Badge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {loading && <Loading />}
      {!loading && !error && items.length < total && (
        <button className="btn block" onClick={() => load(items.length)}>
          Load more
        </button>
      )}
    </div>
  );
}
