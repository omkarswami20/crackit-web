import { ApiError } from '../api/index.js';

export function Badge({ children, tone = '' }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Loading({ label = 'Loading...' }) {
  return (
    <>
      <div className="loading" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        {label}
      </div>
      <div className="skeletons" aria-hidden="true">
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    </>
  );
}

export function ErrorBox({ error, onRetry }) {
  // Errors are an ApiError or the plain { status, message } object RTK Query returns.
  const known = error instanceof ApiError || typeof error?.status === 'number';
  const message = known && error.message ? error.message : 'Something went wrong.';
  return (
    <div className="card error" role="alert">
      <h2>Could not load this</h2>
      <p>{message}</p>
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
