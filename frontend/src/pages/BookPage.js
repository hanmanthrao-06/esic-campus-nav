import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../services/api';
import { CAMPUS_STOPS } from '../components/map/CampusOverlay';
import useAuth from '../store/auth';

export default function BookPage() {
  const { user } = useAuth();
  const [pickup,  setPickup]  = useState('');
  const [dropoff, setDropoff] = useState('');
  const [pax,     setPax]     = useState(1);
  const [nearby,  setNearby]  = useState([]);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const qrRef = useRef(null);

  useEffect(() => {
    if (!pickup) { setNearby([]); return; }
    api.get(`/buggy/nearest/${pickup}`).then(r => setNearby(r.data)).catch(() => setNearby([]));
  }, [pickup]);

  async function book() {
    if (!pickup || !dropoff) { setError('Please select both pickup and drop-off stops.'); return; }
    if (pickup === dropoff)   { setError('Pickup and drop-off stop cannot be the same.'); return; }
    setLoading(true); setError('');
    try {
      const r = await api.post('/booking', { pickup_stop_code: pickup, dropoff_stop_code: dropoff, passenger_count: pax });
      setBooking(r.data);
    } catch (e) { setError(e.response?.data?.error || 'Booking failed. Please try again.'); }
    finally { setLoading(false); }
  }

  function reset() { setPickup(''); setDropoff(''); setPax(1); setBooking(null); setNearby([]); setError(''); }

  function downloadQR() {
    const svg = qrRef.current?.querySelector('svg');
    if (!svg) return;
    const data = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 320;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#fff'; ctx.fillRect(0,0,320,320);
      ctx.drawImage(img,0,0,320,320);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `ESIC-Ride-${booking.booking_id?.slice(0,8).toUpperCase()}.png`;
      a.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(data)));
  }

  const pStop = CAMPUS_STOPS.find(s => s.code === pickup);
  const dStop = CAMPUS_STOPS.find(s => s.code === dropoff);

  // ── CONFIRMATION ──────────────────────────────────────────────
  if (booking) {
    const qrData = JSON.stringify({
      booking_id:   booking.booking_id?.slice(0,8).toUpperCase(),
      pickup:       pStop?.name || booking.pickup_stop,
      pickup_code:  pStop?.code,
      dropoff:      dStop?.name || booking.dropoff_stop,
      dropoff_code: dStop?.code,
      passengers:   pax,
      status:       booking.status,
      issued_at:    new Date().toISOString(),
      campus:       'ESIC Hospital Kalaburagi',
    });

    return (
      <div style={{ maxWidth:600, margin:'2rem auto', padding:'0 1.25rem' }}>
        <PageTitle title="Ride Confirmation" sub="Your booking has been received" />

        {/* Status alert */}
        <div style={{ background: booking.status==='confirmed'?'#DCFCE7':'#FEF3C7', border:`1px solid ${booking.status==='confirmed'?'#86EFAC':'#FDE68A'}`, borderRadius:'var(--r-md)', padding:'14px 18px', marginBottom:'1.25rem', display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ fontSize:28 }}>{booking.status==='confirmed'?'✅':'⏳'}</span>
          <div>
            <div style={{ fontWeight:800, color: booking.status==='confirmed'?'#15803D':'#92400E', fontSize:'1rem' }}>
              Ride {booking.status==='confirmed'?'Confirmed':'Queued for Confirmation'}
            </div>
            <div style={{ fontSize:'0.78rem', color: booking.status==='confirmed'?'#166534':'#78350F', marginTop:2 }}>
              {booking.status==='confirmed'
                ? 'Present the QR code below to your e-buggy driver.'
                : 'A buggy will be assigned shortly. Keep this QR code ready.'}
            </div>
          </div>
        </div>

        {/* QR Card */}
        <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-lg)', overflow:'hidden', boxShadow:'var(--shadow-md)', marginBottom:'1rem' }}>
          <div style={{ background:'var(--esic-blue)', padding:'13px 20px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div>
              <div style={{ color:'#fff', fontWeight:800, fontSize:'0.95rem' }}>E-Buggy Ride QR Code</div>
              <div style={{ color:'rgba(255,255,255,.75)', fontSize:'0.72rem', marginTop:1 }}>Driver scans this to verify your booking and get drop-off location</div>
            </div>
            <span style={{ background:'rgba(255,255,255,.18)', color:'#fff', padding:'3px 10px', borderRadius:20, fontSize:'0.72rem', fontWeight:700, textTransform:'capitalize' }}>{booking.status}</span>
          </div>

          <div style={{ padding:'24px', display:'flex', gap:24, flexWrap:'wrap' }}>
            {/* QR code */}
            <div ref={qrRef} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:10 }}>
              <div style={{ padding:14, background:'#fff', border:'3px solid var(--esic-blue)', borderRadius:12, boxShadow:'0 0 0 6px var(--primary-pale)' }}>
                <QRCodeSVG value={qrData} size={180} level="H" fgColor="#0F1C2E" bgColor="#FFFFFF" />
              </div>
              <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', textAlign:'center', maxWidth:210 }}>
                Valid for single journey · ESIC Campus Kalaburagi
              </div>
            </div>

            {/* Booking details */}
            <div style={{ flex:1, minWidth:200 }}>
              <div style={{ fontWeight:800, fontSize:'1.1rem', color:'var(--esic-blue)', marginBottom:12, letterSpacing:'.04em' }}>
                #{booking.booking_id?.slice(0,8).toUpperCase()}
              </div>
              {[
                { icon:'📍', label:'Pickup Stop',    val: booking.pickup_stop  || pStop?.name },
                { icon:'🎯', label:'Drop-off Stop',  val: booking.dropoff_stop || dStop?.name },
                { icon:'👥', label:'Passengers',     val: `${pax} passenger${pax>1?'s':''}` },
                { icon:'⏱',  label:'Estimated Wait', val: booking.estimated_wait || '3–5 minutes' },
                { icon:'👤', label:'Booked By',      val: user?.name },
              ].map(({ icon, label, val }) => (
                <div key={label} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--border)', fontSize:'0.84rem' }}>
                  <span style={{ color:'var(--text-muted)' }}>{icon} {label}</span>
                  <strong style={{ color:'var(--text-primary)', maxWidth:160, textAlign:'right' }}>{val}</strong>
                </div>
              ))}
              {/* What driver sees */}
              <div style={{ marginTop:12, background:'#1E293B', borderRadius:8, padding:'10px 12px' }}>
                <div style={{ fontSize:'0.65rem', color:'#64748B', fontWeight:800, textTransform:'uppercase', letterSpacing:'.07em', marginBottom:5 }}>Driver will see</div>
                <div style={{ color:'#4ADE80', fontWeight:800, fontSize:'0.9rem' }}>🎯 DROP: {booking.dropoff_stop || dStop?.name}</div>
                <div style={{ color:'#94A3B8', fontSize:'0.72rem', marginTop:3 }}>Booking #{booking.booking_id?.slice(0,8).toUpperCase()} · {pax} pax</div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ padding:'0 24px 20px', display:'flex', gap:8 }}>
            <button onClick={downloadQR} style={{ flex:1, padding:'10px', background:'var(--esic-blue)', color:'#fff', border:'none', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.84rem', cursor:'pointer' }}>
              ⬇ Download QR
            </button>
            <button onClick={() => window.print()} style={{ flex:1, padding:'10px', background:'var(--esic-teal)', color:'#fff', border:'none', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.84rem', cursor:'pointer' }}>
              🖨 Print
            </button>
          </div>
        </div>

        <button onClick={reset} style={{ width:'100%', padding:'12px', background:'#fff', color:'var(--esic-blue)', border:'1.5px solid var(--esic-blue)', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.9rem', cursor:'pointer' }}>
          + Book Another Ride
        </button>
      </div>
    );
  }

  // ── BOOKING FORM ──────────────────────────────────────────────
  return (
    <div style={{ maxWidth:640, margin:'2rem auto', padding:'0 1.25rem' }}>
      <PageTitle title="Book an E-Buggy Ride" sub="ESIC Campus Kalaburagi · Instant booking with QR confirmation" />

      <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r-lg)', overflow:'hidden', boxShadow:'var(--shadow)' }}>
        <div style={{ background:'var(--esic-blue)', padding:'13px 20px' }}>
          <div style={{ color:'#fff', fontWeight:800, fontSize:'0.9rem' }}>Ride Booking Form</div>
          <div style={{ color:'rgba(255,255,255,.75)', fontSize:'0.72rem', marginTop:1 }}>Select stops and number of passengers below</div>
        </div>

        <div style={{ padding:'20px' }}>
          {/* Pickup */}
          <div style={{ marginBottom:18 }}>
            <label style={lbl}>📍 Pickup Stop <span style={{ color:'#B91C1C' }}>*</span></label>
            <div style={{ display:'flex', flexWrap:'wrap', gap:7 }}>
              {CAMPUS_STOPS.map(s => (
                <button key={s.code} onClick={() => setPickup(s.code===pickup?'':s.code)} style={{
                  padding:'7px 13px', borderRadius:20, fontSize:'0.78rem', fontWeight:600, cursor:'pointer',
                  border:`1.5px solid ${pickup===s.code?'var(--esic-blue)':'var(--border)'}`,
                  background: pickup===s.code?'var(--primary-pale)':'var(--surface-2)',
                  color: pickup===s.code?'var(--esic-blue)':'var(--text-muted)',
                }}>{s.name}</button>
              ))}
            </div>
          </div>

          {/* Drop-off */}
          <div style={{ marginBottom:18 }}>
            <label style={lbl}>🎯 Drop-off Stop <span style={{ color:'#B91C1C' }}>*</span></label>
            <div style={{ display:'flex', flexWrap:'wrap', gap:7 }}>
              {CAMPUS_STOPS.filter(s => s.code !== pickup).map(s => (
                <button key={s.code} onClick={() => setDropoff(s.code===dropoff?'':s.code)} style={{
                  padding:'7px 13px', borderRadius:20, fontSize:'0.78rem', fontWeight:600, cursor:'pointer',
                  border:`1.5px solid ${dropoff===s.code?'var(--esic-teal)':'var(--border)'}`,
                  background: dropoff===s.code?'#F0FDFA':'var(--surface-2)',
                  color: dropoff===s.code?'var(--esic-teal)':'var(--text-muted)',
                }}>{s.name}</button>
              ))}
            </div>
          </div>

          {/* Passengers */}
          <div style={{ marginBottom:18 }}>
            <label style={lbl}>👥 Number of Passengers</label>
            <div style={{ display:'flex', gap:8 }}>
              {[1,2,3,4,5,6].map(n => (
                <button key={n} onClick={() => setPax(n)} style={{
                  width:40, height:40, borderRadius:'var(--r-sm)', fontWeight:800, fontSize:'0.95rem', cursor:'pointer',
                  border:`1.5px solid ${pax===n?'var(--esic-blue)':'var(--border)'}`,
                  background: pax===n?'var(--esic-blue)':'var(--surface-2)',
                  color: pax===n?'#fff':'var(--text-muted)',
                }}>{n}</button>
              ))}
            </div>
          </div>

          {/* Nearby buggies */}
          {nearby.length > 0 && (
            <div style={{ background:'var(--primary-pale)', border:'1px solid #BFDBFE', borderRadius:'var(--r-sm)', padding:'10px 14px', marginBottom:16 }}>
              <div style={{ fontWeight:800, fontSize:'0.76rem', color:'var(--esic-blue)', marginBottom:7, textTransform:'uppercase', letterSpacing:'.05em' }}>Nearest Available Buggies</div>
              {nearby.map(b => (
                <div key={b.id} style={{ display:'flex', justifyContent:'space-between', fontSize:'0.8rem', padding:'4px 0', borderBottom:'1px solid #BFDBFE' }}>
                  <span style={{ color:'var(--text-secondary)', fontWeight:500 }}>{b.name} &nbsp;·&nbsp; 💺 {b.available_seats} seats</span>
                  <span style={{ color:'#15803D', fontWeight:700 }}>~{b.eta_minutes} min away</span>
                </div>
              ))}
            </div>
          )}

          {nearby.length===0 && pickup && (
            <div style={{ background:'#FEF3C7', border:'1px solid #FDE68A', borderRadius:'var(--r-sm)', padding:'9px 12px', marginBottom:14, fontSize:'0.8rem', color:'#92400E' }}>
              ⏳ No buggies currently near this stop. Your booking will be queued and confirmed as soon as one is available.
            </div>
          )}

          {/* Summary */}
          {pickup && dropoff && (
            <div style={{ background:'var(--surface-2)', border:'1px solid var(--border)', borderRadius:'var(--r-sm)', padding:'10px 14px', marginBottom:14, fontSize:'0.84rem', display:'flex', gap:8, alignItems:'center' }}>
              <span style={{ fontWeight:700, color:'var(--text-primary)' }}>Journey Summary:</span>
              <span>{pStop?.name}</span>
              <span style={{ color:'var(--text-muted)' }}>→</span>
              <span>{dStop?.name}</span>
              <span style={{ marginLeft:'auto', color:'var(--text-muted)' }}>👥 {pax}</span>
            </div>
          )}

          {error && (
            <div style={{ background:'var(--danger-pale)', border:'1px solid #FCA5A5', borderRadius:'var(--r-sm)', padding:'10px 12px', marginBottom:14, fontSize:'0.82rem', color:'var(--danger)', fontWeight:600 }}>
              ⚠ {error}
            </div>
          )}

          <button onClick={book} disabled={loading||!pickup||!dropoff} style={{
            width:'100%', padding:'13px', background: loading||!pickup||!dropoff?'#93C5FD':'var(--esic-blue)',
            color:'#fff', border:'none', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.95rem',
            cursor: loading||!pickup||!dropoff?'not-allowed':'pointer',
            boxShadow: !loading&&pickup&&dropoff?'0 3px 12px rgba(26,60,110,.22)':'none',
          }}>
            {loading ? 'Processing booking…' : '🚌 Confirm Booking & Get QR'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PageTitle({ title, sub }) {
  return (
    <div style={{ marginBottom:'1.25rem', paddingBottom:'0.9rem', borderBottom:'1px solid var(--border)' }}>
      <h1 style={{ fontWeight:800, fontSize:'1.35rem', color:'var(--text-primary)' }}>{title}</h1>
      <p style={{ color:'var(--text-muted)', fontSize:'0.82rem', marginTop:3 }}>{sub}</p>
    </div>
  );
}

const lbl = { display:'block', fontSize:'0.78rem', fontWeight:700, color:'var(--text-secondary)', marginBottom:7 };
