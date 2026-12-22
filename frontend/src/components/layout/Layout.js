import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import useAuth from '../../store/auth';
import useIsMobile from '../../hooks/useIsMobile';

const NAV_ITEMS = [
  { to: '/',       label: 'Home',       icon: '🏠', roles: null },
  { to: '/map',    label: 'Map',        icon: '🗺', roles: null },
  { to: '/book',   label: 'Book Ride',  icon: '🚌', roles: ['visitor','patient','staff','admin'] },
  { to: '/driver', label: 'My Rides',   icon: '🚗', roles: ['driver','admin'] },
  { to: '/admin',  label: 'Admin',      icon: '⚙️', roles: ['admin'] },
];

const ROLE_BADGE = {
  admin:   { bg:'#FEE2E2', color:'#991B1B' },
  driver:  { bg:'#FEF3C7', color:'#92400E' },
  staff:   { bg:'#D1FAE5', color:'#065F46' },
  patient: { bg:'#DBEAFE', color:'#1E40AF' },
  visitor: { bg:'#F1F5F9', color:'#475569' },
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate  = useNavigate();
  const { pathname } = useLocation();
  const isMobile  = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);

  const rb = ROLE_BADGE[user?.role] || ROLE_BADGE.visitor;
  const visibleNav = NAV_ITEMS.filter(n => !n.roles || n.roles.includes(user?.role));

  function handleLogout() { logout(); navigate('/login'); }

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>

      {/* Gov banner — desktop only */}
      {!isMobile && (
        <div style={{ background:'var(--esic-blue)', borderBottom:'3px solid var(--esic-gold)', padding:'5px 0' }}>
          <div style={{ maxWidth:1400, margin:'0 auto', padding:'0 1rem', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:4 }}>
            <span style={{ fontSize:'0.68rem', color:'rgba(255,255,255,.88)', fontWeight:500 }}>
              🇮🇳 &nbsp;Employees' State Insurance Corporation — Ministry of Labour & Employment, Govt. of India
            </span>
            <span style={{ fontSize:'0.65rem', color:'rgba(255,255,255,.65)' }}>
              ESIC Medical College & Hospital, Kalaburagi — 585 106
            </span>
          </div>
        </div>
      )}

      {/* Main header */}
      <header style={{
        background:'#fff', borderBottom:'1px solid var(--border)',
        boxShadow:'var(--shadow-sm)', position:'sticky', top:0, zIndex:1000,
      }}>
        <div style={{ maxWidth:1400, margin:'0 auto', padding:`0 ${isMobile?'0.75rem':'1.25rem'}`, height: isMobile ? 52 : 58, display:'flex', alignItems:'center', gap:10 }}>

          {/* Brand */}
          <NavLink to="/" style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
            <div style={{ width:34, height:34, borderRadius:8, background:'var(--esic-blue)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>🏥</div>
            {!isMobile && (
              <div>
                <div style={{ fontWeight:800, fontSize:'0.88rem', color:'var(--esic-blue)', lineHeight:1.1 }}>ESIC Campus Nav</div>
                <div style={{ fontSize:'0.6rem', color:'var(--text-muted)' }}>E-Buggy · Kalaburagi</div>
              </div>
            )}
            {isMobile && (
              <div style={{ fontWeight:800, fontSize:'0.85rem', color:'var(--esic-blue)' }}>ESIC Campus</div>
            )}
          </NavLink>

          {/* Desktop nav links */}
          {!isMobile && (
            <>
              <div style={{ width:1, height:30, background:'var(--border)', margin:'0 4px', flexShrink:0 }} />
              <nav style={{ display:'flex', gap:1, flex:1, overflowX:'auto' }}>
                {visibleNav.map(({ to, label }) => (
                  <NavLink key={to} to={to} end={to==='/'} style={({ isActive }) => ({
                    padding:'8px 12px', fontSize:'0.82rem', fontWeight:600, whiteSpace:'nowrap',
                    color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                    background: isActive ? 'var(--primary-pale)' : 'transparent',
                    borderBottom: isActive ? '2px solid var(--primary)' : '2px solid transparent',
                    borderRadius:0,
                  })}>{label}</NavLink>
                ))}
              </nav>
            </>
          )}

          {/* User + logout — desktop */}
          {!isMobile && (
            <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0, marginLeft:'auto' }}>
              <div style={{ textAlign:'right' }}>
                <div style={{ fontWeight:700, fontSize:'0.8rem', maxWidth:120, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.name}</div>
                <span style={{ fontSize:'0.62rem', fontWeight:700, padding:'1px 6px', borderRadius:20, background:rb.bg, color:rb.color, textTransform:'capitalize' }}>{user?.role}</span>
              </div>
              <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--esic-blue)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:'0.85rem', flexShrink:0 }}>
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <button onClick={handleLogout} style={{ padding:'6px 13px', background:'transparent', border:'1.5px solid var(--border-dark)', borderRadius:'var(--r-sm)', fontWeight:600, fontSize:'0.75rem', color:'var(--text-secondary)', whiteSpace:'nowrap' }}>
                Sign Out
              </button>
            </div>
          )}

          {/* Mobile right — avatar + hamburger */}
          {isMobile && (
            <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ width:30, height:30, borderRadius:'50%', background:'var(--esic-blue)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:'0.8rem' }}>
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <button onClick={() => setMenuOpen(o => !o)} style={{ background:'none', border:'none', fontSize:22, color:'var(--text-primary)', cursor:'pointer', lineHeight:1, padding:'4px' }}>
                {menuOpen ? '✕' : '☰'}
              </button>
            </div>
          )}
        </div>

        {/* Mobile drawer menu */}
        {isMobile && menuOpen && (
          <div style={{ background:'#fff', borderTop:'1px solid var(--border)', padding:'8px 0.75rem 12px' }}>
            {/* User info row */}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10, paddingBottom:10, borderBottom:'1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight:700, fontSize:'0.84rem' }}>{user?.name}</div>
                <span style={{ fontSize:'0.65rem', fontWeight:700, padding:'1px 7px', borderRadius:20, background:rb.bg, color:rb.color, textTransform:'capitalize' }}>{user?.role}</span>
              </div>
              <button onClick={handleLogout} style={{ padding:'6px 14px', background:'var(--danger-pale)', border:'1px solid #FCA5A5', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.78rem', color:'var(--danger)' }}>
                Sign Out
              </button>
            </div>
            {/* Nav items */}
            <nav style={{ display:'flex', flexDirection:'column', gap:2 }}>
              {visibleNav.map(({ to, label, icon }) => (
                <NavLink key={to} to={to} end={to==='/'} onClick={() => setMenuOpen(false)} style={({ isActive }) => ({
                  display:'flex', alignItems:'center', gap:10, padding:'10px 10px',
                  borderRadius:'var(--r-sm)', fontSize:'0.9rem', fontWeight: isActive ? 700 : 500,
                  color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                  background: isActive ? 'var(--primary-pale)' : 'transparent',
                  textDecoration:'none',
                })}>
                  <span style={{ fontSize:18, width:24, textAlign:'center' }}>{icon}</span>
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main style={{ flex:1 }}>
        <Outlet />
      </main>

      {/* Footer */}
      <footer style={{ background:'var(--esic-blue)', color:'rgba(255,255,255,.75)', padding:'12px 0' }}>
        <div style={{ maxWidth:1400, margin:'0 auto', padding:'0 1rem', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:4, fontSize:'0.68rem' }}>
          <span>© 2026 ESIC Medical College & Hospital, Kalaburagi.</span>
          {!isMobile && <span>Campus Navigation System v1.0</span>}
        </div>
      </footer>
    </div>
  );
}
