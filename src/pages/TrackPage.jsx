import { Link, useParams } from 'react-router-dom';
import { api } from '../api/index.js';
import { useAsync } from '../hooks/useAsync.js';
import { Badge, ErrorBox, Loading } from '../components/ui.jsx';
import { TYPE_META } from '../lib/meta.js';

export default function TrackPage() {
  const { slug } = useParams();
  const { data, error, loading, reload } = useAsync(() => api.track(slug), [slug]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const { track } = data;

  return (
    <div>
      <p>
        <Link to="/">&larr; Home</Link>
      </p>
      <h1>{track.title}</h1>
      <p className="muted">{track.description}</p>
      <div className="grid">
        {track.topics.map((topic) => (
          <Link key={topic.id} to={`/track/${track.slug}/${topic.slug}`} className="card link">
            <h3>{topic.title}</h3>
            <p className="muted">{topic.description}</p>
            <p>
              {Object.entries(topic.questions.byType)
                .filter(([, count]) => count > 0)
                .map(([type, count]) => (
                  <Badge key={type}>
                    {count} {TYPE_META[type].label.toLowerCase()}
                  </Badge>
                ))}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
