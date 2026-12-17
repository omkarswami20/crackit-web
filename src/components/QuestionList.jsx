import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetQuestionsQuery } from '../api/apiSlice.js';
import { DIFFICULTIES, TYPE_META, TYPES } from '../lib/meta.js';
import { Badge, Empty, ErrorBox, Loading } from './ui.jsx';

const PAGE = 30;

// Lists questions for a fixed scope (track/topic/type) with difficulty and type filters
// and "load more" paging. Every filter change starts a fresh request.
export default function QuestionList({ scope, allowTypeFilter = false, initialType = '' }) {
  const [type, setType] = useState(scope.type ?? initialType);
  const [difficulty, setDifficulty] = useState('');
  const filters = { ...scope, ...(type && { type }), ...(difficulty && { difficulty }) };
  const key = JSON.stringify(filters);

  // "Load more" pages. The offset belongs to one filter set: a new filter set starts again at 0.
  const [pager, setPager] = useState({ key, offset: 0 });
  const offset = pager.key === key ? pager.offset : 0;

  // currentData is the response for THESE filters and offset only, so a slow old response never shows up.
  const { currentData, isFetching, error, refetch } = useGetQuestionsQuery({ ...filters, limit: PAGE, offset });

  // The loaded pages, tagged with the filters they belong to.
  const [loaded, setLoaded] = useState({ key, items: [], total: 0 });
  useEffect(() => {
    if (!currentData) return;
    setLoaded((prev) => {
      const base = offset === 0 || prev.key !== key ? [] : prev.items;
      const seen = new Set(base.map((q) => q.id));
      return { key, total: currentData.total, items: [...base, ...currentData.items.filter((q) => !seen.has(q.id))] };
    });
  }, [currentData, offset, key]);

  const context = new URLSearchParams(filters).toString();
  // The first page comes straight from the response (no empty flash on a cache hit); later pages come from `loaded`.
  const firstPage = offset === 0 ? currentData : undefined;
  const items = firstPage ? firstPage.items : loaded.key === key ? loaded.items : [];
  const total = firstPage ? firstPage.total : loaded.key === key ? loaded.total : 0;
  const loading = isFetching;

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

      {error && <ErrorBox error={error} onRetry={refetch} />}
      {!error && !loading && items.length === 0 && <Empty>No questions match these filters.</Empty>}

      {items.length > 0 && (
        <>
          <p className="muted">
            Showing {items.length} of {total}
          </p>
          <ul className="qlist">
            {items.map((q, i) => (
              <li key={q.id} style={{ '--i': i % PAGE }}>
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
        <button className="btn block" onClick={() => setPager({ key, offset: items.length })}>
          Load more
        </button>
      )}
    </div>
  );
}
