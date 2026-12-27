import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import useAuth from '../../store/auth';
import useIsMobile from '../../hooks/useIsMobile';

const NAV = [
  { to: '/',       label: 'Home',        roles: null },
  { to: '/map',    label: 'Campus Map',  roles: null },
  { to: '/book',   label: 'Book Ride',   roles: ['visitor','patient','staff','admin'] },
  { to: '/driver', label: 'My Rides',    roles: ['driver','admin'] },
  { to: '/admin',  label: 'Admin',       roles: ['admin'] },
];

const ROLE_COLOR = {
  admin:   '#C62828',
  driver:  '#B8860B',
  staff:   '#1565C0',
  patient: '#2E7D32',
  visitor: '#607D8B',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  const links = NAV.filter(n => !n.roles || (user && n.roles.includes(user.role)));
  const rc = ROLE_COLOR[user?.role] || '#607D8B';
  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() || 'U';

  function handleLogout() { logout(); navigate('/login'); }

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>

      {/* Government top bar */}
      {!isMobile && (
        <div style={{ background:'var(--navy)', borderBottom:'3px solid var(--gold)', padding:'5px 0' }}>
          <div style={{ maxWidth:1300, margin:'0 auto', padding:'0 1.5rem', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ fontSize:'0.68rem', color:'rgba(255,255,255,.8)', letterSpacing:'.02em' }}>
              Employees' State Insurance Corporation &nbsp;|&nbsp; Ministry of Labour & Employment, Government of India
            </span>
            <span style={{ fontSize:'0.65rem', color:'rgba(255,255,255,.55)' }}>
              ESIC Medical College & Hospital, Kalaburagi — 585 106
            </span>
          </div>
        </div>
      )}

      {/* Main header */}
      <header style={{ background:'#fff', borderBottom:'1px solid var(--border)', boxShadow:'0 1px 4px rgba(0,0,0,.07)', position:'sticky', top:0, zIndex:1000 }}>
        <div style={{ maxWidth:1300, margin:'0 auto', padding:`0 ${isMobile?'1rem':'1.5rem'}`, height: isMobile?52:60, display:'flex', alignItems:'center', gap:12 }}>

          {/* Brand */}
          <Link to="/" style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0, textDecoration:'none' }}>
            <div style={{ width:36, height:36, borderRadius:8, background:'var(--navy)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </div>
            <div>
              <div style={{ fontWeight:800, fontSize:'0.9rem', color:'var(--navy)', lineHeight:1.1 }}>ESIC Campus Navigator</div>
              {!isMobile && <div style={{ fontSize:'0.6rem', color:'var(--text-muted)', fontWeight:500 }}>Kalaburagi · E-Buggy Integration System</div>}
            </div>
          </Link>

          {/* Desktop nav */}
          {!isMobile && (
            <>
              <div style={{ width:1, height:28, background:'var(--border)', margin:'0 6px', flexShrink:0 }} />
              <nav style={{ display:'flex', gap:0, flex:1 }}>
                {links.map(({ to, label }) => (
                  <NavLink key={to} to={to} end={to==='/'} style={({ isActive }) => ({
                    padding:'8px 14px', fontSize:'0.83rem', fontWeight: isActive?700:500,
                    color: isActive?'var(--blue)':'var(--text-2)',
                    borderBottom: isActive?'2px solid var(--blue)':'2px solid transparent',
                    whiteSpace:'nowrap', transition:'color .15s',
                  })}>{label}</NavLink>
                ))}
              </nav>
            </>
          )}

          {/* User + Profile — desktop */}
          {!isMobile && (
            <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
              {!user && (
                <Link to="/login" style={{ padding:'7px 15px', background:'var(--navy)', border:'none', borderRadius:'var(--r-sm)', fontWeight:600, fontSize:'0.76rem', color:'#fff', cursor:'pointer', textDecoration:'none' }}>
                  Sign In
                </Link>
              )}
              {user && <Link to="/profile" style={{ display:'flex', alignItems:'center', gap:9, padding:'4px 12px 4px 4px', borderRadius:30, border:'1px solid var(--border)', background:'var(--surface-2)', textDecoration:'none', transition:'var(--transition)' }}>
                <div style={{ width:30, height:30, borderRadius:'50%', background:`linear-gradient(135deg,${rc},${rc}99)`, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:'0.75rem' }}>
                  {initials}
                </div>
                <div>
                  <div style={{ fontWeight:700, fontSize:'0.78rem', color:'var(--text)', maxWidth:110, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.name}</div>
                  <div style={{ fontSize:'0.62rem', color:rc, fontWeight:700, textTransform:'capitalize' }}>{user?.role}</div>
                </div>
              </Link>}
              {user && <button onClick={handleLogout} style={{ padding:'7px 15px', background:'transparent', border:'1.5px solid var(--border-dark)', borderRadius:'var(--r-sm)', fontWeight:600, fontSize:'0.76rem', color:'var(--text-2)', cursor:'pointer', whiteSpace:'nowrap', transition:'var(--transition)' }}>
                Sign Out
              </button>}
            </div>
          )}

          {/* Mobile right */}
          {isMobile && (
            <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:8 }}>
              <Link to="/profile" style={{ width:32, height:32, borderRadius:'50%', background:`linear-gradient(135deg,${rc},${rc}99)`, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:'0.78rem', textDecoration:'none' }}>
                {initials}
              </Link>
              <button onClick={() => setOpen(o => !o)} style={{ background:'none', border:'none', fontSize:22, color:'var(--text)', cursor:'pointer', lineHeight:1, padding:'4px' }}>
                {open ? '✕' : '☰'}
              </button>
            </div>
          )}
        </div>

        {/* Mobile drawer */}
        {isMobile && open && (
          <div className="anim-fade-up" style={{ background:'#fff', borderTop:'1px solid var(--border)', padding:'10px 1rem 14px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', paddingBottom:10, marginBottom:8, borderBottom:'1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight:700, fontSize:'0.9rem' }}>{user?.name}</div>
                <div style={{ fontSize:'0.68rem', color:rc, fontWeight:700, textTransform:'capitalize' }}>{user?.role}</div>
              </div>
              <button onClick={handleLogout} style={{ padding:'6px 14px', background:'#FFEBEE', border:'1px solid #FFCDD2', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.78rem', color:'var(--red)', cursor:'pointer' }}>
                Sign Out
              </button>
            </div>
            <nav style={{ display:'flex', flexDirection:'column', gap:2 }}>
              {[...links, { to:'/profile', label:'My Profile', roles:null }].map(({ to, label }) => (
                <NavLink key={to} to={to} end={to==='/'} onClick={() => setOpen(false)} style={({ isActive }) => ({
                  display:'block', padding:'11px 10px', borderRadius:'var(--r-sm)', fontSize:'0.9rem',
                  fontWeight: isActive?700:500, color: isActive?'var(--blue)':'var(--text-2)',
                  background: isActive?'var(--blue-light)':'transparent', textDecoration:'none',
                })}>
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

      <footer style={{ background:'var(--navy)', color:'rgba(255,255,255,.65)', padding:'14px 0' }}>
        <div style={{ maxWidth:1300, margin:'0 auto', padding:'0 1.5rem', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:6, fontSize:'0.7rem' }}>
          <span>© 2026 ESIC Medical College & Hospital, Kalaburagi. All rights reserved.</span>
          {!isMobile && <span style={{ color:'rgba(255,255,255,.4)' }}>Campus Navigation System v1.0 · PostGIS + pgRouting</span>}
        </div>
      </footer>
    </div>
  );
}
