import { Link, useParams } from 'react-router-dom';
import { api } from '../api/index.js';
import { useAsync } from '../hooks/useAsync.js';
import QuestionList from '../components/QuestionList.jsx';
import { ErrorBox, Loading } from '../components/ui.jsx';
import { TYPE_META } from '../lib/meta.js';
import NotFoundPage from './NotFoundPage.jsx';

// All questions of one topic, with filters.
export function TopicPage() {
  const { slug, topic } = useParams();
  const { data, error, loading, reload } = useAsync(() => api.track(slug), [slug]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const current = data.track.topics.find((t) => t.slug === topic);
  if (!current) return <NotFoundPage />;

  return (
    <div>
      <p>
        <Link to={`/track/${slug}`}>&larr; {data.track.title}</Link>
      </p>
      <h1>{current.title}</h1>
      <p className="muted">{current.description}</p>
      <QuestionList scope={{ track: slug, topic }} allowTypeFilter />
    </div>
  );
}

// All questions of one type across every track.
export function PracticePage() {
  const { type } = useParams();
  const meta = TYPE_META[type];
  if (!meta) return <NotFoundPage />;

  return (
    <div>
      <p>
        <Link to="/">&larr; Home</Link>
      </p>
      <h1>{meta.label}</h1>
      <p className="muted">{meta.blurb}</p>
      <QuestionList scope={{ type }} />
    </div>
  );
}
