import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, session } from '../api/index.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (session.loggedIn ? session.user : null));

  useEffect(() => {
    // The API client clears the session when a refresh fails.
    const onExpired = () => setUser(null);
    // Keeps tabs in sync: logging out or in on one tab updates the others.
    const onStorage = (event) => {
      if (event.key === 'ip.access' || event.key === 'ip.user' || event.key === null) {
        setUser(session.loggedIn ? session.user : null);
      }
    };
    window.addEventListener('auth:expired', onExpired);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('auth:expired', onExpired);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await api.login(credentials);
    session.save(data);
    setUser(data.user);
  }, []);

  const register = useCallback(async (details) => {
    const data = await api.register(details);
    session.save(data);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* logging out locally is enough */
    }
    session.clear();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
