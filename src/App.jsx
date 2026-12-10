import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import TrackPage from './pages/TrackPage.jsx';
import { PracticePage, TopicPage } from './pages/ListPages.jsx';
import QuestionPage from './pages/QuestionPage.jsx';
import TodayPage from './pages/TodayPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// Sends logged-out visitors to the login page.
function Protected({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <Protected>
                  <Layout />
                </Protected>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="today" element={<TodayPage />} />
              <Route path="track/:slug" element={<TrackPage />} />
              <Route path="track/:slug/:topic" element={<TopicPage />} />
              <Route path="practice/:type" element={<PracticePage />} />
              <Route path="question/:id" element={<QuestionPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
