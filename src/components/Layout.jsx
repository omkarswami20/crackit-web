import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { TYPE_META, TYPES } from '../lib/meta.js';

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
              {theme === 'dark' ? 'Light' : 'Dark'}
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
        <Outlet />
      </main>
    </>
  );
}
