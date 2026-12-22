import React, { useEffect, useState, useRef } from 'react';
import api from '../services/api';
import useAuth from '../store/auth';
import useIsMobile from '../hooks/useIsMobile';

const STATUS_OPTS = ['idle','en_route','charging','maintenance','offline'];
const STATUS_STYLE = {
  idle:        { bg:'#DCFCE7', color:'#15803D', dot:'#16A34A' },
  en_route:    { bg:'#DBEAFE', color:'#1D4ED8', dot:'#2563EB' },
  charging:    { bg:'#FEF3C7', color:'#92400E', dot:'#D97706' },
  maintenance: { bg:'#FEE2E2', color:'#991B1B', dot:'#DC2626' },
  offline:     { bg:'#F3F4F6', color:'#6B7280', dot:'#9CA3AF' },
};

/* ── QR Camera Scanner ─────────────────────────────────────────── */
function QRScanner({ onResult, onClose }) {
  const videoRef  = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef    = useRef(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;

    async function loadJsQR() {
      if (window.jsQR) return window.jsQR;
      return new Promise(res => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
        s.onload = () => res(window.jsQR);
        document.head.appendChild(s);
      });
    }

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode:'environment' } });
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }

        const jsQR = await loadJsQR();
        const tick = () => {
          if (!alive) return;
          const v = videoRef.current, c = canvasRef.current;
          if (v && c && v.readyState === v.HAVE_ENOUGH_DATA) {
            c.width = v.videoWidth; c.height = v.videoHeight;
            const ctx = c.getContext('2d');
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, c.width, c.height);
            const code = jsQR(img.data, img.width, img.height);
            if (code) { try { onResult(JSON.parse(code.data)); return; } catch {} }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch { setErr('Camera access denied. Please allow camera permission.'); }
    }

    start();
    return () => {
      alive = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.87)', zIndex:9999, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'#fff', borderRadius:16, overflow:'hidden', width:340, maxWidth:'92vw', boxShadow:'0 20px 60px rgba(0,0,0,.5)' }}>
        <div style={{ background:'var(--esic-blue)', padding:'13px 18px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span style={{ color:'#fff', fontWeight:800, fontSize:'0.9rem' }}>📷 Scan Ride QR Code</span>
          <button onClick={onClose} style={{ background:'none', border:'none', color:'rgba(255,255,255,.8)', cursor:'pointer', fontSize:20, lineHeight:1 }}>✕</button>
        </div>
        {err ? (
          <div style={{ padding:'2rem', textAlign:'center', color:'var(--danger)', fontSize:'0.875rem', fontWeight:600 }}>{err}</div>
        ) : (
          <div style={{ position:'relative' }}>
            <video ref={videoRef} style={{ width:'100%', display:'block' }} muted playsInline />
            <canvas ref={canvasRef} style={{ display:'none' }} />
            <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', pointerEvents:'none' }}>
              <div style={{ width:190, height:190, border:'3px solid #60A5FA', borderRadius:14, boxShadow:'0 0 0 9999px rgba(0,0,0,.45)' }} />
            </div>
          </div>
        )}
        <div style={{ padding:'10px 16px 14px', textAlign:'center', fontSize:'0.76rem', color:'var(--text-muted)' }}>
          Point camera at passenger's QR code
        </div>
      </div>
    </div>
  );
}

export default function DriverPage() {
  const { user }  = useAuth();
  const [buggy,   setBuggy]    = useState(null);
  const [bookings,setBookings] = useState([]);
  const [status,  setStatus]   = useState('idle');
  const [battery, setBattery]  = useState(100);
  const [seats,   setSeats]    = useState(6);
  const [wsOk,    setWsOk]     = useState(false);
  const [scanning,setScanning] = useState(false);
  const [scanned, setScanned]  = useState(null);
  const wsRef = useRef(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    api.get('/buggy/live').then(r => {
      const mine = r.data.find(b => b.driver_name === user?.name) || r.data[0];
      if (mine) {
        setBuggy(mine); setStatus(mine.status);
        setBattery(mine.battery_pct); setSeats(mine.available_seats);
        loadBookings(mine.id);
      }
    }).catch(() => {});

    try {
      const wsProto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const wsHost  = process.env.REACT_APP_API_URL
        ? process.env.REACT_APP_API_URL.replace(/^https?:\/\//, '')
        : `${window.location.hostname}:4000`;
      const ws = new WebSocket(`${wsProto}://${wsHost}/ws`);
      wsRef.current = ws;
      ws.onopen    = () => setWsOk(true);
      ws.onclose   = () => setWsOk(false);
      ws.onmessage = e => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === 'NEW_BOOKING') loadBookings(buggy?.id);
        } catch {}
      };
      ws.onerror = () => setWsOk(false);
      return () => ws.close();
    } catch { setWsOk(false); }
  }, []);

  function loadBookings(id) {
    if (!id) return;
    api.get(`/booking/driver/${id}`).then(r => setBookings(r.data)).catch(() => {});
  }

  async function updateStatus() {
    if (!buggy) return;
    await api.patch(`/buggy/${buggy.id}/telemetry`, { status, battery_pct: battery, available_seats: seats });
    setBuggy(p => ({ ...p, status, battery_pct: battery, available_seats: seats }));
  }

  async function updateBooking(id, newStatus) {
    await api.patch(`/booking/${id}/status`, { status: newStatus });
    loadBookings(buggy?.id);
  }

  const st = STATUS_STYLE[buggy?.status] || STATUS_STYLE.offline;

  return (
    <div style={{ maxWidth:1100, margin:'0 auto', padding: isMobile ? '1rem 0.75rem 2rem' : '1.5rem 1.5rem 2rem' }}>
      {scanning && <QRScanner onResult={d => { setScanning(false); setScanned(d); }} onClose={() => setScanning(false)} />}

      {/* Page header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'1.25rem', paddingBottom:'0.9rem', borderBottom:'1px solid var(--border)', flexWrap:'wrap', gap:10 }}>
        <div>
          <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'.08em', marginBottom:4 }}>Driver Portal</div>
          <h1 style={{ fontWeight:800, fontSize:'1.5rem' }}>Driver Dashboard</h1>
          <p style={{ color:'var(--text-muted)', fontSize:'0.84rem', marginTop:2 }}>Logged in as: <strong>{user?.name}</strong> &nbsp;·&nbsp; {buggy ? buggy.name : 'No buggy assigned'}</p>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, background:wsOk?'#DCFCE7':'#FEE2E2', border:`1px solid ${wsOk?'#86EFAC':'#FCA5A5'}`, borderRadius:20, padding:'5px 12px', fontSize:'0.75rem', fontWeight:700, color:wsOk?'#15803D':'#B91C1C' }}>
            <span style={{ width:7, height:7, borderRadius:'50%', background:wsOk?'#16A34A':'#DC2626', display:'inline-block' }} />
            {wsOk ? 'Live Connected' : 'Disconnected'}
          </div>
          <button onClick={() => setScanning(true)} style={{ padding:'9px 20px', background:'var(--esic-blue)', color:'#fff', border:'none', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.84rem', cursor:'pointer', display:'flex', alignItems:'center', gap:7 }}>
            📷 Scan Passenger QR
          </button>
        </div>
      </div>

      {/* Scanned result */}
      {scanned && (
        <div style={{ background:'#fff', border:'2px solid #4ADE80', borderRadius:'var(--r-md)', padding:'16px 20px', marginBottom:'1.25rem', boxShadow:'0 0 20px rgba(74,222,128,.25)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <div style={{ fontWeight:800, color:'#15803D', fontSize:'1rem' }}>✅ QR Code Scanned Successfully</div>
            <button onClick={() => setScanned(null)} style={{ background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:18 }}>✕</button>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
            <div style={{ background:'#F0FDF4', border:'1px solid #BBF7D0', borderRadius:'var(--r)', padding:'12px 14px', gridColumn:'1/-1' }}>
              <div style={{ fontSize:'0.68rem', color:'#64748B', fontWeight:800, textTransform:'uppercase', letterSpacing:'.06em', marginBottom:4 }}>Drop-off Destination</div>
              <div style={{ fontSize:'1.1rem', fontWeight:900, color:'#0F172A' }}>🎯 {scanned.dropoff}</div>
              <div style={{ fontSize:'0.75rem', color:'#64748B', marginTop:3 }}>Stop: {scanned.dropoff_code} &nbsp;·&nbsp; Booking #{scanned.booking_id} &nbsp;·&nbsp; {scanned.passengers} passenger{scanned.passengers>1?'s':''}</div>
            </div>
            {[['Pickup', scanned.pickup],['Issued', new Date(scanned.issued_at).toLocaleString('en-IN')]].map(([k,v]) => (
              <div key={k} style={{ background:'var(--surface-2)', border:'1px solid var(--border)', borderRadius:'var(--r-sm)', padding:'9px 12px' }}>
                <div style={{ fontSize:'0.65rem', color:'var(--text-muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em' }}>{k}</div>
                <div style={{ fontSize:'0.86rem', fontWeight:700, marginTop:2 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 400px', gap:'1.25rem' }}>

        {/* LEFT */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>

          {/* Buggy status card */}
          <Card title="My Buggy Status" sub={buggy ? `${buggy.name} · ${buggy.vehicle_no}` : 'No buggy assigned'}>
            {buggy && (
              <>
                <div style={{ display:'flex', gap:10, marginBottom:14, flexWrap:'wrap' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:6, background:st.bg, border:`1px solid ${st.dot}30`, borderRadius:20, padding:'5px 12px' }}>
                    <span style={{ width:7, height:7, borderRadius:'50%', background:st.dot, display:'inline-block' }} />
                    <span style={{ fontSize:'0.76rem', fontWeight:700, color:st.color, textTransform:'capitalize' }}>{buggy.status}</span>
                  </div>
                  <Kv label="Battery"  val={`${buggy.battery_pct}%`} />
                  <Kv label="Seats"    val={`${buggy.available_seats}/${buggy.total_seats}`} />
                </div>
                <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap:10, marginBottom:14 }}>
                  <div>
                    <label style={lbl}>Update Status</label>
                    <select value={status} onChange={e => setStatus(e.target.value)} style={sel}>
                      {STATUS_OPTS.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>Battery %</label>
                    <input type="number" min={0} max={100} value={battery} onChange={e => setBattery(+e.target.value)} style={sel} />
                  </div>
                  <div>
                    <label style={lbl}>Available Seats</label>
                    <input type="number" min={0} max={8} value={seats} onChange={e => setSeats(+e.target.value)} style={sel} />
                  </div>
                </div>
                <button onClick={updateStatus} style={{ padding:'9px 24px', background:'var(--esic-blue)', color:'#fff', border:'none', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.84rem', cursor:'pointer' }}>
                  📡 Update Status
                </button>
              </>
            )}
            {!buggy && <p style={{ color:'var(--text-muted)', fontSize:'0.84rem' }}>No buggy has been assigned to your account.</p>}
          </Card>

          {/* Active bookings */}
          <Card title="Active Ride Bookings" sub={`${bookings.length} booking${bookings.length!==1?'s':''} requiring attention`}>
            {bookings.length === 0 && <p style={{ color:'var(--text-muted)', fontSize:'0.84rem', padding:'8px 0' }}>No active bookings at this time.</p>}
            {bookings.map(b => (
              <div key={b.id} style={{ background:'var(--surface-2)', border:'1px solid var(--border)', borderRadius:'var(--r)', padding:'12px 14px', marginBottom:10, borderLeft:`4px solid ${b.status==='picked_up'?'#16A34A':'var(--esic-blue)'}` }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
                  <div style={{ fontWeight:700, fontSize:'0.88rem' }}>{b.pickup_stop} → {b.dropoff_stop}</div>
                  <span style={{ fontSize:'0.68rem', fontWeight:700, padding:'2px 8px', borderRadius:20, background: b.status==='picked_up'?'#DCFCE7':'#DBEAFE', color: b.status==='picked_up'?'#15803D':'#1D4ED8', textTransform:'capitalize' }}>{b.status.replace('_',' ')}</span>
                </div>
                <div style={{ fontSize:'0.76rem', color:'var(--text-muted)', marginBottom:10 }}>👥 {b.passenger_count} passenger{b.passenger_count>1?'s':''}</div>
                <div style={{ display:'flex', gap:8 }}>
                  {b.status === 'confirmed' && (
                    <button onClick={() => updateBooking(b.id,'picked_up')} style={btnSm('#15803D','#DCFCE7')}>✅ Mark Picked Up</button>
                  )}
                  {b.status === 'picked_up' && (
                    <button onClick={() => updateBooking(b.id,'completed')} style={btnSm('#1D4ED8','#DBEAFE')}>🏁 Mark Completed</button>
                  )}
                  <button onClick={() => updateBooking(b.id,'cancelled')} style={btnSm('#B91C1C','#FEE2E2')}>✕ Cancel</button>
                </div>
              </div>
            ))}
            <button onClick={() => loadBookings(buggy?.id)} style={{ background:'none', border:'none', color:'var(--esic-blue)', fontSize:'0.78rem', fontWeight:700, cursor:'pointer', padding:'4px 0' }}>
              🔄 Refresh bookings
            </button>
          </Card>
        </div>

        {/* RIGHT — Route info */}
        <div>
          <Card title="Campus Route Reference" sub="Major buggy stops on campus">
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {[
                { code:'BS01', name:'Main Gate (South)',  note:'Sedam Road entrance' },
                { code:'BS02', name:'Hospital Entrance',  note:'Ground Floor drop-off' },
                { code:'BS03', name:'Emergency',          note:'24×7 access' },
                { code:'BS04', name:'OPD Block',          note:'Outpatient area' },
                { code:'BS05', name:'Medical College',    note:'PGIMSR building' },
                { code:'BS06', name:'Auditorium',         note:'Events & conferences' },
                { code:'BS07', name:'Blood Bank',         note:'Transfusion services' },
                { code:'BS08', name:'Residential A',      note:'Staff quarters NW' },
                { code:'BS09', name:'Residential B',      note:'Staff quarters N' },
                { code:'BS10', name:'Residential C',      note:'Staff quarters NE' },
                { code:'BS11', name:'Sports Ground',      note:'Athletics area' },
              ].map(s => (
                <div key={s.code} style={{ display:'flex', alignItems:'center', gap:10, padding:'7px 10px', background:'var(--surface-2)', border:'1px solid var(--border)', borderRadius:'var(--r-sm)' }}>
                  <div style={{ width:28, height:28, borderRadius:7, background:'var(--primary-pale)', color:'var(--esic-blue)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, flexShrink:0 }}>🛑</div>
                  <div>
                    <div style={{ fontWeight:700, fontSize:'0.82rem' }}>{s.name}</div>
                    <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{s.code} · {s.note}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}

function Card({ title, sub, children }) {
  return (
    <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-lg)', overflow:'hidden', boxShadow:'var(--shadow-xs)' }}>
      <div style={{ padding:'11px 18px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)' }}>
        <div style={{ fontWeight:800, fontSize:'0.88rem', color:'var(--text-primary)' }}>{title}</div>
        {sub && <div style={{ fontSize:'0.71rem', color:'var(--text-muted)', marginTop:1 }}>{sub}</div>}
      </div>
      <div style={{ padding:'14px 18px' }}>{children}</div>
    </div>
  );
}

function Kv({ label, val }) {
  return (
    <div style={{ background:'var(--surface-2)', border:'1px solid var(--border)', borderRadius:'var(--r-sm)', padding:'5px 10px' }}>
      <div style={{ fontSize:'0.63rem', color:'var(--text-muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em' }}>{label}</div>
      <div style={{ fontSize:'0.84rem', fontWeight:700, color:'var(--text-primary)', marginTop:1 }}>{val}</div>
    </div>
  );
}

const lbl = { display:'block', fontSize:'0.74rem', fontWeight:700, color:'var(--text-secondary)', marginBottom:4 };
const sel = { width:'100%', padding:'8px 10px', border:'1.5px solid var(--border)', borderRadius:'var(--r-sm)', fontSize:'0.84rem', outline:'none', background:'var(--surface-2)' };
const btnSm = (color, bg) => ({ padding:'6px 13px', background:bg, border:`1px solid ${color}30`, borderRadius:'var(--r-sm)', fontSize:'0.75rem', fontWeight:700, color, cursor:'pointer' });
