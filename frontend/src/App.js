import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useAuth from './store/auth';

import LoginPage    from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage     from './pages/HomePage';
import MapPage      from './pages/MapPage';
import BookPage     from './pages/BookPage';
import DriverPage   from './pages/DriverPage';
import AdminPage    from './pages/AdminPage';
import ProfilePage  from './pages/ProfilePage';
import Layout       from './components/layout/Layout';

// ── Error boundary — shows error instead of blank page ────────────
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(e) { return { error: e }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40, fontFamily: 'monospace', background: '#fff' }}>
          <h2 style={{ color: '#C62828' }}>Something went wrong</h2>
          <pre style={{ background: '#f5f5f5', padding: 16, borderRadius: 6, whiteSpace: 'pre-wrap', fontSize: 13 }}>
            {this.state.error.message}
            {'\n\n'}
            {this.state.error.stack}
          </pre>
          <button onClick={() => window.location.href = '/map'}
            style={{ marginTop: 16, padding: '10px 20px', background: '#1565C0', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 15 }}>
            Reload Map
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Route guard ───────────────────────────────────────────────────
function Guard({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/map" replace />;
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        {/* Public auth pages */}
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Campus Map — PUBLIC, no login required */}
        <Route path="/map" element={<Layout />}>
          <Route index element={<MapPage />} />
        </Route>

        {/* Protected pages — require login */}
        <Route path="/" element={<Guard><Layout /></Guard>}>
          <Route index         element={<HomePage />} />
          <Route path="book"   element={<BookPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="driver"
            element={<Guard roles={['driver','admin']}><DriverPage /></Guard>} />
          <Route path="admin"
            element={<Guard roles={['admin']}><AdminPage /></Guard>} />
        </Route>

        {/* Fallback → map */}
        <Route path="*" element={<Navigate to="/map" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}
