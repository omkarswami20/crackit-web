import { Link } from 'react-router-dom';
import { useGetDailyPlanQuery } from '../api/apiSlice.js';
import { Badge, Empty, ErrorBox, Loading } from '../components/ui.jsx';

function Item({ q, i = 0 }) {
  return (
    <li style={{ '--i': i }}>
      <Link to={`/question/${q.id}`}>
        <span className="qtitle">{q.title}</span>
        <span className="qmeta">
          <Badge>{q.track}</Badge>
          <Badge tone={q.difficulty}>{q.difficulty}</Badge>
        </span>
      </Link>
    </li>
  );
}

// The daily plan: reviews that are due, then a few new questions.
export default function TodayPage() {
  // Always refetch on open: the plan changes through the day and after every review.
  const { data, error, isLoading, refetch } = useGetDailyPlanQuery(undefined, { refetchOnMountOrArgChange: true });
  if (isLoading) return <Loading label="Building your plan..." />;
  if (error) return <ErrorBox error={error} onRetry={refetch} />;

  const { reviews, newItems, streak } = data;
  return (
    <div>
      <section className="hero">
        <p className="eyebrow">Today</p>
        <h1>Your daily plan</h1>
        <p className="muted">
          Streak: <strong>{streak.current}</strong> day{streak.current === 1 ? '' : 's'} · longest {streak.longest}
          {streak.activeToday ? ' · done something today' : ' · practise once today to keep it going'}
        </p>
      </section>

      <h2 className="section-title">Review ({reviews.length})</h2>
      {reviews.length === 0 ? (
        <Empty>Nothing due. New cards you rate will come back here on schedule.</Empty>
      ) : (
        <ul className="qlist">{reviews.map((q, i) => <Item key={q.id} q={q} i={i} />)}</ul>
      )}

      <h2 className="section-title">New today ({newItems.length})</h2>
      {newItems.length === 0 ? (
        <Empty>You have opened every question. Great work.</Empty>
      ) : (
        <ul className="qlist">{newItems.map((q, i) => <Item key={q.id} q={q} i={i} />)}</ul>
      )}
    </div>
  );
}
