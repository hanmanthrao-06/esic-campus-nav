import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../store/auth';

const NAV_ITEMS = [
  { to: '/',       label: 'Home',        icon: '⌂',  roles: null },
  { to: '/map',    label: 'Campus Map',  icon: '◎',  roles: null },
  { to: '/book',   label: 'Book Ride',   icon: '⊕',  roles: ['visitor','patient','staff','admin'] },
  { to: '/driver', label: 'My Rides',    icon: '⊛',  roles: ['driver','admin'] },
  { to: '/admin',  label: 'Admin',       icon: '⚙',  roles: ['admin'] },
];

const ROLE_BADGE = {
  admin:   { bg: '#FEE2E2', color: '#991B1B', label: 'Administrator' },
  driver:  { bg: '#FEF3C7', color: '#92400E', label: 'Driver' },
  staff:   { bg: '#D1FAE5', color: '#065F46', label: 'Staff' },
  patient: { bg: '#DBEAFE', color: '#1E40AF', label: 'Patient' },
  visitor: { bg: '#F1F5F9', color: '#475569', label: 'Visitor' },
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const rb = ROLE_BADGE[user?.role] || ROLE_BADGE.visitor;
  const visibleNav = NAV_ITEMS.filter(n => !n.roles || n.roles.includes(user?.role));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

      {/* ── Government Header Banner ── */}
      <div style={{
        background: 'var(--esic-blue)', color: '#fff',
        padding: '6px 0', borderBottom: '3px solid var(--esic-gold)',
      }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 500, opacity: .9, letterSpacing: '.02em' }}>
            🇮🇳 &nbsp; Employees' State Insurance Corporation — Ministry of Labour & Employment, Government of India
          </span>
          <span style={{ fontSize: '0.68rem', opacity: .75 }}>
            ESIC Medical College & Hospital, Kalaburagi, Karnataka — 585 106
          </span>
        </div>
      </div>

      {/* ── Main Navigation ── */}
      <header style={{
        background: '#fff', borderBottom: '1px solid var(--border)',
        boxShadow: 'var(--shadow-sm)', position: 'sticky', top: 0, zIndex: 1000,
      }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 1.5rem', height: 62, display: 'flex', alignItems: 'center', gap: 16 }}>

          {/* Logo + Brand */}
          <NavLink to="/" style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <div style={{
              width: 42, height: 42, borderRadius: 10,
              background: 'var(--esic-blue)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontSize: 22,
            }}>🏥</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--esic-blue)', lineHeight: 1.1 }}>
                ESIC Campus Navigator
              </div>
              <div style={{ fontSize: '0.63rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                E-Buggy Integration System · Kalaburagi
              </div>
            </div>
          </NavLink>

          {/* Divider */}
          <div style={{ width: 1, height: 36, background: 'var(--border)', flexShrink: 0 }} />

          {/* Nav Links */}
          <nav style={{ display: 'flex', gap: 2, flex: 1 }}>
            {visibleNav.map(({ to, label }) => (
              <NavLink key={to} to={to} end={to === '/'} style={({ isActive }) => ({
                padding: '8px 15px', borderRadius: 'var(--r-sm)',
                fontSize: '0.84rem', fontWeight: 600,
                color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                background: isActive ? 'var(--primary-pale)' : 'transparent',
                borderBottom: isActive ? '2px solid var(--primary)' : '2px solid transparent',
                borderRadius: '0',
                transition: 'all .15s',
              })}>
                {label}
              </NavLink>
            ))}
          </nav>

          {/* User Info + Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)' }}>{user?.name}</div>
              <span style={{
                fontSize: '0.65rem', fontWeight: 700, padding: '1px 7px', borderRadius: 20,
                background: rb.bg, color: rb.color,
              }}>{rb.label}</span>
            </div>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--esic-blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem' }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <button onClick={() => { logout(); navigate('/login'); }} style={{
              padding: '7px 16px', background: 'transparent', border: '1.5px solid var(--border-dark)',
              borderRadius: 'var(--r-sm)', fontWeight: 600, fontSize: '0.78rem',
              color: 'var(--text-secondary)', transition: 'all .15s',
            }}>Sign Out</button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      {/* ── Footer ── */}
      <footer style={{ background: 'var(--esic-blue)', color: 'rgba(255,255,255,.75)', padding: '14px 0', marginTop: 'auto' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.72rem' }}>
          <span>© 2026 ESIC Medical College & Hospital, Kalaburagi. All rights reserved.</span>
          <span>Campus Navigation System v1.0 · Powered by PostGIS + pgRouting</span>
        </div>
      </footer>
    </div>
  );
}
