import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { TYPE_META, TYPES } from '../lib/meta.js';

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const MoonIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

function SlowBanner() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const onSlow = (event) => setSlow(Boolean(event.detail));
    window.addEventListener('api:slow', onSlow);
    return () => window.removeEventListener('api:slow', onSlow);
  }, []);
  if (!slow) return null;
  return (
    <div className="banner" role="status">
      Waking up the server... this can take up to a minute on the free plan.
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <span className="logo" aria-hidden="true">
              {'</>'}
            </span>
            Crackit
          </Link>

          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/today">Today</NavLink>
            {TYPES.map((type) => (
              <NavLink key={type} to={`/practice/${type}`}>
                {TYPE_META[type].label}
              </NavLink>
            ))}
          </nav>

          <div className="actions">
            <button className="icon-btn" onClick={toggle} aria-label="Toggle light and dark theme" title="Toggle theme">
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            {user && (
              <>
                <span className="who">{user.name}</span>
                <button className="btn small ghost" onClick={logout}>
                  Log out
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <SlowBanner />
      <main className="page">
        {/* The key restarts the entrance animation on every route change. */}
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
    </>
  );
}
