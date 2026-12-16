import { Link } from 'react-router-dom';
import { useGetProgressSummaryQuery, useGetTracksQuery } from '../api/apiSlice.js';
import { useAuth } from '../context/AuthContext.jsx';
import { TYPE_META, TYPES } from '../lib/meta.js';
import { Badge, ErrorBox, Loading } from '../components/ui.jsx';

function lastVisited() {
  try {
    return JSON.parse(localStorage.getItem('ip.last'));
  } catch {
    return null;
  }
}

export default function DashboardPage() {
  const { user } = useAuth();
  const tracksQuery = useGetTracksQuery();
  // Progress is a bonus: if it fails the dashboard still shows the tracks.
  const progressQuery = useGetProgressSummaryQuery(undefined, { refetchOnMountOrArgChange: true });

  if (tracksQuery.isLoading) return <Loading label="Loading your tracks..." />;
  if (tracksQuery.error) return <ErrorBox error={tracksQuery.error} onRetry={tracksQuery.refetch} />;

  const { tracks } = tracksQuery.data;
  const progress = progressQuery.data ?? null;
  const doneBySlug = Object.fromEntries((progress?.tracks ?? []).map((t) => [t.slug, t.done]));
  const totals = TYPES.reduce(
    (sum, type) => ({ ...sum, [type]: tracks.reduce((n, t) => n + (t.questions.byType[type] ?? 0), 0) }),
    {}
  );
  const last = lastVisited();

  return (
    <div>
      <section className="hero">
        <p className="eyebrow">Hi {user?.name?.split(' ')[0]}</p>
        <h1>
          Practice <span className="gradient">by typing it yourself</span>
        </h1>
        <p className="muted">Pick a way to practice, or open a track below.</p>
        {progress && (
          <p>
            <Badge>Streak {progress.streak.current} days</Badge> <Badge>{progress.totals.done} solved or mastered</Badge>{' '}
            <Link to="/today">
              <Badge>{progress.dueToday} due today</Badge>
            </Link>
          </p>
        )}
        {last && (
          <Link className="btn primary" to={last.path}>
            Continue: {last.title}
          </Link>
        )}
      </section>

      <h2 className="section-title">Practice by type</h2>
      <div className="tiles">
        {TYPES.map((type, i) => (
          <Link key={type} to={`/practice/${type}`} className="tile" style={{ '--i': i }}>
            <span className="tile-icon" aria-hidden="true">
              {TYPE_META[type].icon}
            </span>
            <strong>{TYPE_META[type].label}</strong>
            <span className="muted">{TYPE_META[type].blurb}</span>
            <Badge>{totals[type]} questions</Badge>
          </Link>
        ))}
      </div>

      <h2 className="section-title">Study tracks</h2>
      <div className="grid">
        {tracks.map((track, i) => (
          <Link key={track.id} to={`/track/${track.slug}`} className="card link" style={{ '--i': i }}>
            <h3>{track.title}</h3>
            <p className="muted">{track.description}</p>
            <p>
              <Badge>{track.questions.total} questions</Badge> <Badge>{track.topicCount} topics</Badge>
            </p>
            <div className="bar" aria-label="Progress">
              <span style={{ width: `${Math.round(((doneBySlug[track.slug] ?? 0) / Math.max(track.questions.total, 1)) * 100)}%` }} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
