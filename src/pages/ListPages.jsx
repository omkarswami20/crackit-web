import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useGetTrackQuery, useGetTracksQuery } from '../api/apiSlice.js';
import QuestionList from '../components/QuestionList.jsx';
import { Badge, ErrorBox, Loading } from '../components/ui.jsx';
import { TYPE_META } from '../lib/meta.js';
import NotFoundPage from './NotFoundPage.jsx';

// All questions of one topic, with filters.
export function TopicPage() {
  const { slug, topic } = useParams();
  // A link from a practice page can open the topic already filtered, e.g. ?type=concept.
  const [search] = useSearchParams();
  const { data, error, isLoading, refetch } = useGetTrackQuery(slug);

  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={refetch} />;
  const current = data.track.topics.find((t) => t.slug === topic);
  if (!current) return <NotFoundPage />;

  return (
    <div>
      <p>
        <Link to={`/track/${slug}`}>&larr; {data.track.title}</Link>
      </p>
      <h1>{current.title}</h1>
      <p className="muted">{current.description}</p>
      <QuestionList scope={{ track: slug, topic }} allowTypeFilter initialType={search.get('type') ?? ''} />
    </div>
  );
}

// The topics of one track that have questions of this type, as cards.
function TrackSection({ track, type }) {
  const { data, error } = useGetTrackQuery(track.slug);
  const topics = (data?.track.topics ?? []).filter((t) => (t.questions.byType[type] ?? 0) > 0);
  return (
    <section>
      <h2 className="section-title">
        {track.title} <span className="muted">{track.questions.byType[type]}</span>
      </h2>
      {error && <p className="muted">Could not load the topics of {track.title}.</p>}
      {!data && !error && <div className="skeleton" aria-hidden="true" />}
      <div className="grid">
        {topics.map((topic) => (
          <Link key={topic.id} to={`/track/${track.slug}/${topic.slug}?type=${type}`} className="card link">
            <h3>{topic.title}</h3>
            <p className="muted">{topic.description}</p>
            <p>
              <Badge>
                {topic.questions.byType[type]} {TYPE_META[type].label.toLowerCase()}
              </Badge>
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

// All questions of one type, grouped by track and topic. "Show all" gives the flat list.
export function PracticePage() {
  const { type } = useParams();
  const [flat, setFlat] = useState(false);
  const tracksQuery = useGetTracksQuery();
  const meta = TYPE_META[type];
  if (!meta) return <NotFoundPage />;

  const tracks = (tracksQuery.data?.tracks ?? []).filter((t) => (t.questions.byType[type] ?? 0) > 0);

  return (
    <div>
      <p>
        <Link to="/">&larr; Home</Link>
      </p>
      <h1>{meta.label}</h1>
      <p className="muted">{meta.blurb}</p>
      <div className="chips" role="group" aria-label="View">
        <button className={`chip ${!flat ? 'on' : ''}`} onClick={() => setFlat(false)}>
          By topic
        </button>
        <button className={`chip ${flat ? 'on' : ''}`} onClick={() => setFlat(true)}>
          All in one list
        </button>
      </div>
      {flat ? (
        <QuestionList scope={{ type }} />
      ) : tracksQuery.isLoading ? (
        <Loading />
      ) : tracksQuery.error ? (
        <ErrorBox error={tracksQuery.error} onRetry={tracksQuery.refetch} />
      ) : (
        tracks.map((track) => <TrackSection key={track.slug} track={track} type={type} />)
      )}
    </div>
  );
}
