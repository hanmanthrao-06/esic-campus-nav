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

function Guard({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Public map — no login required */}
      <Route path="/map" element={<Layout />}>
        <Route index element={<MapPage />} />
      </Route>

      <Route path="/" element={<Guard><Layout /></Guard>}>
        <Route index          element={<HomePage />} />
        <Route path="book"    element={<BookPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="driver"  element={<Guard roles={['driver','admin']}><DriverPage /></Guard>} />
        <Route path="admin"   element={<Guard roles={['admin']}><AdminPage /></Guard>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
