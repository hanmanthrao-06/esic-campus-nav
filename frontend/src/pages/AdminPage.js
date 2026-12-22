import React, { useEffect, useState } from 'react';
import api from '../services/api';
import useIsMobile from '../hooks/useIsMobile';

const TABS = [
  { key:'fleet',    label:'Fleet Management' },
  { key:'bookings', label:'Bookings' },
  { key:'stops',    label:'Campus Stops' },
  { key:'users',    label:'User Accounts' },
];

const STATUS_STYLE = {
  idle:        { bg:'#DCFCE7', color:'#15803D', dot:'#16A34A' },
  en_route:    { bg:'#DBEAFE', color:'#1D4ED8', dot:'#2563EB' },
  charging:    { bg:'#FEF3C7', color:'#92400E', dot:'#D97706' },
  maintenance: { bg:'#FEE2E2', color:'#991B1B', dot:'#DC2626' },
  offline:     { bg:'#F3F4F6', color:'#6B7280', dot:'#9CA3AF' },
};

const ROLE_STYLE = {
  admin:   { bg:'#FEE2E2', color:'#991B1B' },
  driver:  { bg:'#FEF3C7', color:'#92400E' },
  staff:   { bg:'#DCFCE7', color:'#15803D' },
  patient: { bg:'#DBEAFE', color:'#1D4ED8' },
  visitor: { bg:'#F1F5F9', color:'#475569' },
};

const DEMO_USERS = [
  { name:'Admin User',       email:'admin@esic.in',    role:'admin',   pw:'admin123' },
  { name:'Raju Kumar',       email:'driver@esic.in',   role:'driver',  pw:'driver123' },
  { name:'Dr. Priya Sharma', email:'staff@esic.in',    role:'staff',   pw:'staff123' },
  { name:'Ramesh Kumar',     email:'patient@esic.in',  role:'patient', pw:'patient123' },
];

export default function AdminPage() {
  const [tab,     setTab]     = useState('fleet');
  const [buggies, setBuggies] = useState([]);
  const [stops,   setStops]   = useState([]);
  const [loading, setLoading] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const [b, s] = await Promise.all([api.get('/buggy/live'), api.get('/buggy/stops')]);
      setBuggies(b.data); setStops(s.data);
    } catch {} finally { setLoading(false); }
  }

  async function changeBuggyStatus(id, status) {
    await api.patch(`/buggy/${id}/telemetry`, { status });
    setBuggies(p => p.map(b => b.id === id ? { ...b, status } : b));
  }

  const avail     = buggies.filter(b => ['idle','en_route'].includes(b.status)).length;
  const charging  = buggies.filter(b => b.status === 'charging').length;
  const freeSeats = buggies.reduce((s, b) => s + b.available_seats, 0);

  return (
    <div style={{ maxWidth:1200, margin:'0 auto', padding: isMobile ? '1rem 0.75rem 2rem' : '1.5rem 1.5rem 2.5rem' }}>

      {/* Page header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'1.25rem', paddingBottom:'0.9rem', borderBottom:'1px solid var(--border)', flexWrap:'wrap', gap:10 }}>
        <div>
          <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'.08em', marginBottom:4 }}>Administration</div>
          <h1 style={{ fontWeight:800, fontSize:'1.5rem' }}>Admin Dashboard</h1>
          <p style={{ color:'var(--text-muted)', fontSize:'0.84rem', marginTop:3 }}>ESIC Campus Navigation System · Fleet & Booking Management</p>
        </div>
        <button onClick={load} disabled={loading} style={{ padding:'9px 20px', background:'var(--esic-blue)', color:'#fff', border:'none', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.84rem', cursor:'pointer' }}>
          {loading ? '…' : '🔄 Refresh'}
        </button>
      </div>

      {/* KPI strip */}
      <div style={{ display:'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap:10, marginBottom:'1.25rem' }}>
        {[
          { label:'Total Buggies',    val:buggies.length, color:'var(--esic-blue)',  icon:'🚌' },
          { label:'Available Now',    val:avail,          color:'#15803D',           icon:'✅' },
          { label:'Total Free Seats', val:freeSeats,      color:'var(--esic-teal)',  icon:'💺' },
          { label:'Charging',         val:charging,       color:'#B45309',           icon:'🔌' },
        ].map(({ label, val, color, icon }) => (
          <div key={label} style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-md)', padding:'1rem 1.2rem', boxShadow:'var(--shadow-xs)' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div>
                <div style={{ fontSize:'0.72rem', fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:5 }}>{label}</div>
                <div style={{ fontSize:'2rem', fontWeight:900, color, lineHeight:1 }}>{val}</div>
              </div>
              <div style={{ width:38, height:38, borderRadius:9, background:'var(--bg)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>{icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:0, borderBottom:'2px solid var(--border)', marginBottom:'1.1rem', overflowX:'auto' }}>
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            padding: isMobile ? '8px 12px' : '10px 20px', border:'none', background:'none', cursor:'pointer',
            fontWeight: tab===t.key?800:500, fontSize: isMobile ? '0.78rem' : '0.84rem', whiteSpace:'nowrap',
            color: tab===t.key?'var(--esic-blue)':'var(--text-muted)',
            borderBottom: tab===t.key?'2px solid var(--esic-blue)':'2px solid transparent',
            marginBottom:-2, transition:'all .15s',
          }}>{t.label}</button>
        ))}
      </div>

      {/* ── FLEET ── */}
      {tab === 'fleet' && (
        <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-lg)', overflow:'hidden', boxShadow:'var(--shadow-xs)' }}>
          <div style={{ padding:'11px 18px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)' }}>
            <div style={{ fontWeight:800, fontSize:'0.88rem' }}>E-Buggy Fleet</div>
            <div style={{ fontSize:'0.71rem', color:'var(--text-muted)', marginTop:1 }}>{buggies.length} vehicles registered on campus</div>
          </div>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.84rem' }}>
              <thead>
                <tr style={{ background:'var(--surface-2)', borderBottom:'1px solid var(--border)' }}>
                  {['Vehicle','Driver','Phone','Current Status','Battery','Seats','Change Status'].map(h => (
                    <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:700, color:'var(--text-muted)', fontSize:'0.72rem', textTransform:'uppercase', letterSpacing:'.05em', whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {buggies.map((b,i) => {
                  const ss = STATUS_STYLE[b.status] || STATUS_STYLE.offline;
                  return (
                    <tr key={b.id} style={{ borderBottom:'1px solid var(--border)', background: i%2===0?'#fff':'var(--surface-2)' }}>
                      <td style={{ padding:'11px 14px' }}>
                        <div style={{ fontWeight:700 }}>{b.name}</div>
                        <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:1 }}>{b.vehicle_no}</div>
                      </td>
                      <td style={{ padding:'11px 14px', fontWeight:500 }}>{b.driver_name}</td>
                      <td style={{ padding:'11px 14px', color:'var(--text-muted)', fontSize:'0.8rem' }}>{b.driver_phone}</td>
                      <td style={{ padding:'11px 14px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:5, background:ss.bg, border:`1px solid ${ss.dot}25`, borderRadius:20, padding:'3px 10px', width:'fit-content' }}>
                          <span style={{ width:6, height:6, borderRadius:'50%', background:ss.dot, display:'inline-block' }} />
                          <span style={{ fontSize:'0.72rem', fontWeight:700, color:ss.color, textTransform:'capitalize' }}>{b.status.replace('_',' ')}</span>
                        </div>
                      </td>
                      <td style={{ padding:'11px 14px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                          <div style={{ width:52, height:5, background:'var(--border)', borderRadius:3, overflow:'hidden' }}>
                            <div style={{ height:'100%', width:`${b.battery_pct}%`, background: b.battery_pct>50?'#16A34A':b.battery_pct>20?'#D97706':'#DC2626', borderRadius:3 }} />
                          </div>
                          <span style={{ fontSize:'0.78rem', fontWeight:600 }}>{b.battery_pct}%</span>
                        </div>
                      </td>
                      <td style={{ padding:'11px 14px', fontWeight:600, fontSize:'0.84rem' }}>{b.available_seats}/{b.total_seats}</td>
                      <td style={{ padding:'11px 14px' }}>
                        <select value={b.status} onChange={e => changeBuggyStatus(b.id, e.target.value)} style={{ padding:'5px 8px', border:'1px solid var(--border)', borderRadius:'var(--r-sm)', fontSize:'0.78rem', background:'var(--surface-2)', cursor:'pointer' }}>
                          {['idle','en_route','charging','maintenance','offline'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── BOOKINGS ── */}
      {tab === 'bookings' && (
        <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-lg)', padding:'24px', boxShadow:'var(--shadow-xs)' }}>
          <div style={{ fontWeight:800, fontSize:'0.95rem', marginBottom:10 }}>Booking Records</div>
          <div style={{ background:'var(--primary-pale)', border:'1px solid #BFDBFE', borderRadius:'var(--r-sm)', padding:'12px 16px', marginBottom:16, fontSize:'0.82rem', color:'var(--esic-blue)' }}>
            ℹ Booking records are stored in PostgreSQL. Query the database directly for full booking history.
          </div>
          <div style={{ background:'var(--surface-2)', borderRadius:'var(--r-sm)', padding:'12px 14px', fontFamily:'monospace', fontSize:'0.8rem', color:'var(--text-secondary)', border:'1px solid var(--border)' }}>
            <div style={{ color:'var(--text-muted)', marginBottom:6, fontSize:'0.72rem', fontWeight:700 }}>SQL Query</div>
            SELECT * FROM ride_bookings ORDER BY created_at DESC LIMIT 50;
          </div>
          <div style={{ marginTop:12, fontSize:'0.78rem', color:'var(--text-muted)' }}>
            Endpoint: <code style={{ background:'var(--bg)', padding:'2px 7px', borderRadius:4, fontSize:'0.78rem' }}>GET /api/booking/driver/:buggyId</code>
          </div>
        </div>
      )}

      {/* ── STOPS ── */}
      {tab === 'stops' && (
        <div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:10 }}>
            {stops.map(s => (
              <div key={s.id} style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-md)', padding:'12px 14px', boxShadow:'var(--shadow-xs)', display:'flex', gap:11, alignItems:'flex-start' }}>
                <div style={{ width:36, height:36, borderRadius:9, background:'var(--primary-pale)', color:'var(--esic-blue)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>🛑</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:700, fontSize:'0.86rem', color:'var(--text-primary)' }}>{s.name}</div>
                  <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:2 }}>{s.code}</div>
                  {s.description && <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:1 }}>{s.description}</div>}
                  <div style={{ marginTop:6 }}>
                    <span style={{ fontSize:'0.68rem', padding:'2px 9px', borderRadius:20, background: s.is_active?'#DCFCE7':'#FEE2E2', color: s.is_active?'#15803D':'#B91C1C', fontWeight:700 }}>
                      {s.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── USERS ── */}
      {tab === 'users' && (
        <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-lg)', overflow:'hidden', boxShadow:'var(--shadow-xs)' }}>
          <div style={{ padding:'11px 18px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)' }}>
            <div style={{ fontWeight:800, fontSize:'0.88rem' }}>System User Accounts</div>
            <div style={{ fontSize:'0.71rem', color:'var(--text-muted)', marginTop:1 }}>Pre-seeded demo accounts for testing each role</div>
          </div>
          <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.84rem' }}>
            <thead>
              <tr style={{ background:'var(--surface-2)', borderBottom:'1px solid var(--border)' }}>
                {['Full Name','Email Address','Role','Demo Password','Access Level'].map(h => (
                  <th key={h} style={{ padding:'10px 16px', textAlign:'left', fontWeight:700, color:'var(--text-muted)', fontSize:'0.72rem', textTransform:'uppercase', letterSpacing:'.05em', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DEMO_USERS.map((u,i) => {
                const rs = ROLE_STYLE[u.role] || ROLE_STYLE.visitor;
                const access = { admin:'Full system access', driver:'Fleet & ride management', staff:'Map, booking', patient:'Map, booking' };
                return (
                  <tr key={u.email} style={{ borderBottom:'1px solid var(--border)', background: i%2===0?'#fff':'var(--surface-2)' }}>
                    <td style={{ padding:'11px 16px', fontWeight:700 }}>{u.name}</td>
                    <td style={{ padding:'11px 16px', color:'var(--text-muted)', fontFamily:'monospace', fontSize:'0.8rem' }}>{u.email}</td>
                    <td style={{ padding:'11px 16px' }}>
                      <span style={{ padding:'3px 10px', borderRadius:20, fontSize:'0.72rem', fontWeight:700, background:rs.bg, color:rs.color, textTransform:'capitalize' }}>{u.role}</span>
                    </td>
                    <td style={{ padding:'11px 16px', fontFamily:'monospace', fontSize:'0.8rem', color:'var(--text-muted)' }}>{u.pw}</td>
                    <td style={{ padding:'11px 16px', fontSize:'0.78rem', color:'var(--text-secondary)' }}>{access[u.role]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          <div style={{ padding:'12px 18px', background:'var(--surface-2)', borderTop:'1px solid var(--border)', fontSize:'0.74rem', color:'var(--text-muted)' }}>
            Note: These are demo credentials. In production, use strong unique passwords and enforce multi-factor authentication.
          </div>
        </div>
      )}

    </div>
  );
}
