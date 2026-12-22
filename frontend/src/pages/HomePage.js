import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import useAuth from '../store/auth';
import useIsMobile from '../hooks/useIsMobile';

const DEPT_TILES = [
  { q:'Emergency', label:'Emergency',      icon:'🚨', color:'#B91C1C', bg:'#FEF2F2', border:'#FCA5A5', floor:'Ground' },
  { q:'OPD',       label:'OPD',            icon:'🏥', color:'#1D4ED8', bg:'#EFF6FF', border:'#BFDBFE', floor:'Ground & First' },
  { q:'Lab',       label:'Laboratory',     icon:'🔬', color:'#0D9488', bg:'#F0FDFA', border:'#99F6E4', floor:'Basement' },
  { q:'Blood',     label:'Blood Bank',     icon:'🩸', color:'#9D174D', bg:'#FFF1F2', border:'#FECDD3', floor:'Campus' },
  { q:'Surgery',   label:'Surgery',        icon:'⚕',  color:'#B45309', bg:'#FFFBEB', border:'#FDE68A', floor:'First' },
  { q:'NICU',      label:'NICU',           icon:'👶', color:'#6D28D9', bg:'#F5F3FF', border:'#DDD6FE', floor:'Ground' },
  { q:'Birthing',  label:'Birthing Suite', icon:'🤱', color:'#BE185D', bg:'#FDF2F8', border:'#FBCFE8', floor:'Ground' },
  { q:'College',   label:'Med. College',   icon:'🎓', color:'#1E40AF', bg:'#EFF6FF', border:'#BFDBFE', floor:'Campus' },
];

const BUGGY_STATUS = {
  idle:        { bg:'#DCFCE7', color:'#15803D', dot:'#16A34A', label:'Idle' },
  en_route:    { bg:'#DBEAFE', color:'#1D4ED8', dot:'#2563EB', label:'En Route' },
  charging:    { bg:'#FEF3C7', color:'#92400E', dot:'#D97706', label:'Charging' },
  maintenance: { bg:'#FEE2E2', color:'#991B1B', dot:'#DC2626', label:'Maintenance' },
  offline:     { bg:'#F3F4F6', color:'#6B7280', dot:'#9CA3AF', label:'Offline' },
};

export default function HomePage() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [buggies, setBuggies] = useState([]);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    api.get('/buggy/live').then(r => setBuggies(r.data)).catch(() => {});
    const t = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const available = buggies.filter(b => ['idle','en_route'].includes(b.status));
  const freeSeats = available.reduce((s,b) => s + b.available_seats, 0);
  const isDriver  = user?.role === 'driver';
  const isAdmin   = user?.role === 'admin';
  const isStaff   = ['staff','patient','visitor'].includes(user?.role);

  const pad = isMobile ? '1rem 0.75rem 1.5rem' : '1.5rem 1.5rem 2rem';

  return (
    <div style={{ maxWidth:1200, margin:'0 auto', padding:pad }}>

      {/* Title bar */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'1.25rem', paddingBottom:'0.9rem', borderBottom:'1px solid var(--border)', flexWrap:'wrap', gap:10 }}>
        <div>
          <div style={{ fontSize:'0.68rem', color:'var(--text-muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'.08em', marginBottom:3 }}>Dashboard</div>
          <h1 style={{ fontWeight:800, fontSize: isMobile?'1.25rem':'1.5rem', lineHeight:1.2 }}>Welcome, {user?.name}</h1>
          <p style={{ color:'var(--text-muted)', fontSize:'0.8rem', marginTop:2 }}>
            ESIC Campus · Kalaburagi &nbsp;·&nbsp; {time.toLocaleDateString('en-IN', { weekday:'short', month:'short', day:'numeric' })}
          </p>
        </div>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          {(isStaff||isAdmin) && <Link to="/book" style={btnPrimary}>+ Book Ride</Link>}
          <Link to="/map" style={btnOutline}>Campus Map</Link>
        </div>
      </div>

      {/* KPI cards */}
      <div style={{ display:'grid', gridTemplateColumns: isMobile?'repeat(2,1fr)':'repeat(4,1fr)', gap:10, marginBottom:'1.25rem' }}>
        {[
          { label:'Available Buggies', value:available.length,  sub:`of ${buggies.length} total`, icon:'🚌', color:'var(--esic-blue)' },
          { label:'Free Seats',        value:freeSeats,         sub:'across fleet',               icon:'💺', color:'var(--esic-teal)' },
          { label:'Departments',       value:'24+',             sub:'across all floors',          icon:'🏥', color:'var(--esic-blue-mid)' },
          { label:'Buggy Stops',       value:11,                sub:'on campus',                  icon:'🛑', color:'#7C3AED' },
        ].map(({ label, value, sub, icon, color }) => (
          <div key={label} style={{ background:'#fff', borderRadius:'var(--r-md)', padding:'0.9rem 1rem', border:'1px solid var(--border)', boxShadow:'var(--shadow-xs)' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div>
                <div style={{ fontSize:'0.68rem', fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:5 }}>{label}</div>
                <div style={{ fontSize: isMobile?'1.6rem':'1.9rem', fontWeight:900, color, lineHeight:1 }}>{value}</div>
                <div style={{ fontSize:'0.68rem', color:'var(--text-muted)', marginTop:3 }}>{sub}</div>
              </div>
              <div style={{ fontSize:20, opacity:.6 }}>{icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Main grid — single col on mobile, two col on desktop */}
      <div style={{ display:'grid', gridTemplateColumns: isMobile?'1fr':'1fr 360px', gap:'1.1rem' }}>

        {/* LEFT */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1.1rem' }}>

          {/* Quick access */}
          {!isDriver && (
            <Section title="Quick Access" sub="Navigate to key services">
              <div style={{ display:'grid', gridTemplateColumns: isMobile?'1fr':'repeat(2,1fr)', gap:10 }}>
                {[
                  (isAdmin||isStaff) ? { to:'/book',   icon:'🚌', title:'Book E-Buggy',       desc:'Instant booking + QR',         color:'var(--esic-blue)' } : null,
                  { to:'/map',    icon:'🗺', title:'Campus Map',         desc:'Find departments & directions',color:'var(--esic-teal)' },
                  isAdmin ? { to:'/admin', icon:'⚙️', title:'Admin Dashboard',  desc:'Fleet, bookings & users',     color:'#7C3AED' } : null,
                ].filter(Boolean).map(({ to, icon, title, desc, color }) => (
                  <Link key={to} to={to} style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 14px', background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-md)', borderLeft:`4px solid ${color}`, textDecoration:'none', boxShadow:'var(--shadow-xs)' }}>
                    <span style={{ fontSize:26, flexShrink:0 }}>{icon}</span>
                    <div>
                      <div style={{ fontWeight:700, fontSize:'0.88rem' }}>{title}</div>
                      <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:1 }}>{desc}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </Section>
          )}

          {isDriver && (
            <Section title="Driver Portal" sub="Manage rides and fleet status">
              <Link to="/driver" style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 14px', background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-md)', borderLeft:'4px solid var(--esic-blue)', textDecoration:'none', boxShadow:'var(--shadow-xs)' }}>
                <span style={{ fontSize:28 }}>🚗</span>
                <div>
                  <div style={{ fontWeight:700, fontSize:'0.9rem' }}>Driver Dashboard</div>
                  <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:1 }}>Bookings · Scan QR · Update status</div>
                </div>
              </Link>
            </Section>
          )}

          {/* Department tiles */}
          <Section title="Department Directory" sub="Tap to locate on campus map">
            <div style={{ display:'grid', gridTemplateColumns:`repeat(${isMobile?3:4},1fr)`, gap:8 }}>
              {DEPT_TILES.map(({ q, label, icon, color, bg, border, floor }) => (
                <Link key={q} to={`/map?q=${q}`} style={{ background:bg, border:`1px solid ${border}`, borderRadius:'var(--r)', padding: isMobile?'10px 4px':'12px 8px', textAlign:'center', textDecoration:'none', display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                  <div style={{ fontSize: isMobile?20:22 }}>{icon}</div>
                  <div style={{ fontWeight:700, fontSize: isMobile?'0.65rem':'0.72rem', color, lineHeight:1.3 }}>{label}</div>
                  {!isMobile && <div style={{ fontSize:'0.6rem', color:'var(--text-muted)' }}>{floor}</div>}
                </Link>
              ))}
            </div>
          </Section>

          {/* Emergency */}
          <div style={{ background:'#FEF2F2', border:'1px solid #FCA5A5', borderRadius:'var(--r-md)', padding:'12px 14px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, flexWrap:'wrap' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:38, height:38, borderRadius:9, background:'#B91C1C', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>🚨</div>
              <div>
                <div style={{ fontWeight:800, color:'#B91C1C', fontSize:'0.88rem' }}>Emergency Services — 24×7</div>
                <div style={{ fontSize:'0.72rem', color:'#7F1D1D', marginTop:1 }}>Ground Floor · Main Hospital Building</div>
              </div>
            </div>
            <Link to="/map?q=Emergency" style={{ background:'#B91C1C', color:'#fff', padding:'7px 16px', borderRadius:30, fontSize:'0.78rem', fontWeight:700, textDecoration:'none', flexShrink:0 }}>
              Navigate →
            </Link>
          </div>
        </div>

        {/* RIGHT — fleet */}
        <div>
          <Section title="Live E-Buggy Fleet" sub="Real-time status">
            <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
              {buggies.map(b => {
                const st = BUGGY_STATUS[b.status] || BUGGY_STATUS.offline;
                return (
                  <div key={b.id} style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r)', padding:'10px 12px', boxShadow:'var(--shadow-xs)' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:7 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                        <span style={{ fontSize:18 }}>🚌</span>
                        <div>
                          <div style={{ fontWeight:700, fontSize:'0.84rem' }}>{b.name}</div>
                          <div style={{ fontSize:'0.65rem', color:'var(--text-muted)' }}>{b.vehicle_no}</div>
                        </div>
                      </div>
                      <div style={{ display:'flex', alignItems:'center', gap:4, background:st.bg, padding:'2px 8px', borderRadius:20 }}>
                        <span style={{ width:6, height:6, borderRadius:'50%', background:st.dot, display:'inline-block' }} />
                        <span style={{ fontSize:'0.65rem', fontWeight:700, color:st.color }}>{st.label}</span>
                      </div>
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5, marginBottom:6 }}>
                      <Kv label="Battery"  val={`${b.battery_pct}%`} />
                      <Kv label="Seats"    val={`${b.available_seats}/${b.total_seats}`} />
                    </div>
                    <div style={{ fontSize:'0.68rem', color:'var(--text-muted)', background:'var(--bg)', padding:'4px 7px', borderRadius:5 }}>
                      👤 {b.driver_name}
                    </div>
                    <div style={{ marginTop:7, height:3, background:'var(--border)', borderRadius:2, overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${b.battery_pct}%`, background: b.battery_pct>50?'#16A34A':b.battery_pct>20?'#D97706':'#DC2626', borderRadius:2 }} />
                    </div>
                  </div>
                );
              })}
              {buggies.length === 0 && <div style={{ textAlign:'center', padding:'1.5rem', color:'var(--text-muted)', fontSize:'0.84rem' }}>Loading fleet…</div>}
              <Link to="/book" style={{ display:'block', textAlign:'center', padding:'10px', background:'var(--esic-blue)', color:'#fff', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.84rem', textDecoration:'none' }}>
                Book a Ride →
              </Link>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, sub, children }) {
  return (
    <div style={{ background:'#fff', borderRadius:'var(--r-lg)', border:'1px solid var(--border)', overflow:'hidden', boxShadow:'var(--shadow-xs)' }}>
      <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)' }}>
        <div style={{ fontWeight:800, fontSize:'0.86rem' }}>{title}</div>
        {sub && <div style={{ fontSize:'0.68rem', color:'var(--text-muted)', marginTop:1 }}>{sub}</div>}
      </div>
      <div style={{ padding:'12px 14px' }}>{children}</div>
    </div>
  );
}

function Kv({ label, val }) {
  return (
    <div style={{ background:'var(--bg)', borderRadius:5, padding:'4px 7px' }}>
      <div style={{ fontSize:'0.6rem', color:'var(--text-muted)', fontWeight:600, textTransform:'uppercase' }}>{label}</div>
      <div style={{ fontSize:'0.8rem', fontWeight:700, marginTop:1 }}>{val}</div>
    </div>
  );
}

const btnPrimary = { padding:'8px 16px', background:'var(--esic-blue)', color:'#fff', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.8rem', textDecoration:'none', boxShadow:'var(--shadow-sm)', whiteSpace:'nowrap' };
const btnOutline = { padding:'8px 16px', background:'#fff', color:'var(--esic-blue)', border:'1.5px solid var(--esic-blue)', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.8rem', textDecoration:'none', whiteSpace:'nowrap' };
