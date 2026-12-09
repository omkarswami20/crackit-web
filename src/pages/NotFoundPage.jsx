import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="card center">
      <h1>Page not found</h1>
      <p className="muted">That page does not exist.</p>
      <Link className="btn primary" to="/">
        Go home
      </Link>
    </div>
  );
}
