import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import useAuth from '../store/auth';
import useIsMobile from '../hooks/useIsMobile';

// Real photos sourced from public URLs
// Attribution: Unsplash (free to use), Wikipedia Commons
const PHOTOS = {
  hero:       'https://images.unsplash.com/photo-1587351021355-a479a299d2f9?w=1400&q=80', // Hospital exterior
  building:   'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&q=80',  // Hospital building
  reception:  'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&q=80',  // Hospital reception
  campus:     '/campus-satellite.jpg',                                                       // Actual ESIC campus satellite
  doctors:    'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80',  // Doctors
  ambulance:  'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=800&q=80',  // Emergency
};

const SERVICES = [
  { label: 'Outpatient Department',   img: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=400&q=70', desc: 'General medicine, specialist consultations across multiple disciplines' },
  { label: 'Emergency Services',      img: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400&q=70', desc: '24-hour emergency and trauma care with fully equipped resuscitation units' },
  { label: 'Surgical Services',       img: 'https://images.unsplash.com/photo-1551190822-a9333d879b1f?w=400&q=70', desc: 'Modern operation theatres for elective and emergency surgical procedures' },
  { label: 'Diagnostic Imaging',      img: 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=400&q=70', desc: 'Digital X-ray, CT scan, MRI, ultrasound and nuclear medicine facilities' },
];

const STATS = [
  { value: '500+',  label: 'Bed Capacity',      desc: 'Fully equipped inpatient beds' },
  { value: '50+',   label: 'Acre Campus',        desc: 'Within Gulbarga University' },
  { value: '24×7',  label: 'Emergency Care',     desc: 'Round-the-clock services' },
  { value: '150',   label: 'MBBS Intake/Year',   desc: 'Medical college admissions' },
];

const BUGGY_STATUS_STYLE = {
  idle:        { color: '#2E7D32', bg: '#E8F5E9', label: 'Available' },
  en_route:    { color: '#1565C0', bg: '#E3F2FD', label: 'En Route' },
  charging:    { color: '#B8860B', bg: '#FFF8E1', label: 'Charging' },
  maintenance: { color: '#C62828', bg: '#FFEBEE', label: 'Maintenance' },
  offline:     { color: '#607D8B', bg: '#ECEFF1', label: 'Offline' },
};

function useCountUp(target, duration = 1500) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const num = parseInt(target.replace(/\D/g, ''));
    if (!num) { setCount(target); return; }
    let start = 0;
    const step = Math.ceil(num / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= num) { setCount(target); clearInterval(timer); }
      else setCount(start + target.replace(/\d+/, ''));
    }, 16);
    return () => clearInterval(timer);
  }, [target]);
  return count;
}

export default function HomePage() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [buggies, setBuggies] = useState([]);
  const [heroLoaded, setHeroLoaded] = useState(false);

  useEffect(() => {
    api.get('/buggy/live').then(r => setBuggies(r.data)).catch(() => {});
  }, []);

  const available = buggies.filter(b => ['idle','en_route'].includes(b.status));
  const isAdmin   = user?.role === 'admin';
  const isDriver  = user?.role === 'driver';
  const canBook   = ['visitor','patient','staff','admin'].includes(user?.role);

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>

      {/* ─── HERO ─────────────────────────────────────────────── */}
      <section style={{ position: 'relative', height: isMobile ? 320 : 480, overflow: 'hidden' }}>
        <img
          src={PHOTOS.hero}
          alt="ESIC Hospital Kalaburagi Campus"
          onLoad={() => setHeroLoaded(true)}
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            filter: 'brightness(.55)',
            transition: 'opacity .6s',
            opacity: heroLoaded ? 1 : 0,
          }}
        />
        {!heroLoaded && <div style={{ position:'absolute', inset:0, background:'#0A2342' }} />}
        {/* Gradient overlay */}
        <div style={{ position:'absolute', inset:0, background:'linear-gradient(to bottom, rgba(10,35,66,.2) 0%, rgba(10,35,66,.75) 100%)' }} />

        {/* Hero content */}
        <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', justifyContent:'center', padding: isMobile ? '0 1.25rem' : '0 4rem', maxWidth:1200, margin:'0 auto', left:0, right:0 }}>
          <div className="anim-fade-up" style={{ color:'rgba(255,255,255,.8)', fontSize:'0.8rem', fontWeight:600, letterSpacing:'.12em', textTransform:'uppercase', marginBottom:10 }}>
            Government of India — Ministry of Labour & Employment
          </div>
          <h1 className="anim-fade-up delay-1" style={{ color:'#fff', fontSize: isMobile ? '1.6rem' : '2.6rem', fontWeight:900, lineHeight:1.15, marginBottom:12, maxWidth:620, fontFamily:'Playfair Display, serif' }}>
            ESIC Medical College<br/>& Hospital, Kalaburagi
          </h1>
          <p className="anim-fade-up delay-2" style={{ color:'rgba(255,255,255,.85)', fontSize: isMobile ? '0.85rem' : '1rem', maxWidth:480, lineHeight:1.7, marginBottom:28 }}>
            A 500-bed teaching hospital on a 50-acre campus, providing comprehensive healthcare to workers and their families across the region.
          </p>
          <div className="anim-fade-up delay-3" style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
            <Link to="/map" style={{ background:'#fff', color:'var(--navy)', padding: isMobile?'10px 20px':'12px 28px', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.9rem', boxShadow:'0 4px 16px rgba(0,0,0,.2)', transition:'var(--transition)' }}>
              Navigate Campus
            </Link>
            {canBook && (
              <Link to="/book" style={{ background:'transparent', color:'#fff', padding: isMobile?'10px 20px':'12px 28px', border:'2px solid rgba(255,255,255,.7)', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.9rem', transition:'var(--transition)' }}>
                Book E-Buggy
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ─── STATS STRIP ──────────────────────────────────────── */}
      <div style={{ background:'var(--navy)', padding:'0' }}>
        <div style={{ maxWidth:1200, margin:'0 auto', display:'grid', gridTemplateColumns:`repeat(${isMobile?2:4},1fr)` }}>
          {STATS.map(({ value, label, desc }, i) => (
            <StatCard key={label} value={value} label={label} desc={desc} delay={i} isMobile={isMobile} />
          ))}
        </div>
      </div>

      {/* ─── LIVE FLEET BANNER ────────────────────────────────── */}
      <div style={{ background:'var(--blue)', padding:'10px 0' }}>
        <div style={{ maxWidth:1200, margin:'0 auto', padding:'0 1.5rem', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <span style={{ width:8, height:8, borderRadius:'50%', background:'#69F0AE', display:'inline-block', animation:'pulse-dot 1.5s infinite' }} />
            <span style={{ color:'#fff', fontWeight:700, fontSize:'0.84rem' }}>
              Live Fleet: {available.length} buggy{available.length !== 1 ? 'ies' : ''} available across campus
            </span>
          </div>
          <Link to="/book" style={{ color:'rgba(255,255,255,.85)', fontSize:'0.78rem', fontWeight:600, borderBottom:'1px solid rgba(255,255,255,.4)' }}>
            Book a ride now
          </Link>
        </div>
      </div>

      <div style={{ maxWidth:1200, margin:'0 auto', padding: isMobile ? '2rem 1rem' : '3rem 1.5rem' }}>

        {/* ─── WELCOME SECTION ────────────────────────────────── */}
        <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:'2.5rem', alignItems:'center', marginBottom: isMobile ? '2.5rem' : '4rem' }}>
          <div className="anim-slide-right">
            <div style={{ fontSize:'0.72rem', fontWeight:700, color:'var(--blue)', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:10 }}>
              ESIC Campus Navigation System
            </div>
            <h2 style={{ fontFamily:'Playfair Display, serif', fontSize: isMobile ? '1.6rem' : '2rem', fontWeight:800, color:'var(--navy)', lineHeight:1.25, marginBottom:16 }}>
              Navigate the Campus with Confidence
            </h2>
            <p style={{ color:'var(--text-2)', fontSize:'0.95rem', lineHeight:1.8, marginBottom:14 }}>
              Welcome, <strong>{user?.name}</strong>. The ESIC Campus Navigator helps you find any department, building, or service across the 50-acre Kalaburagi campus — with turn-by-turn directions and live e-buggy transport.
            </p>
            <p style={{ color:'var(--text-muted)', fontSize:'0.88rem', lineHeight:1.8, marginBottom:24 }}>
              Whether you are visiting for outpatient consultation, attending the medical college, or residing in the staff quarters, the system guides you to your destination and connects you with the e-buggy fleet for accessible transport.
            </p>
            <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
              <Link to="/map" style={btnPrimary}>Open Campus Map</Link>
              {canBook && <Link to="/book" style={btnOutline}>Book E-Buggy Ride</Link>}
              {isAdmin  && <Link to="/admin" style={btnOutline}>Admin Dashboard</Link>}
              {isDriver && <Link to="/driver" style={btnOutline}>Driver Portal</Link>}
            </div>
          </div>
          <div className="anim-fade-in delay-2" style={{ borderRadius:'var(--r-lg)', overflow:'hidden', boxShadow:'var(--shadow-lg)', aspectRatio:'4/3' }}>
            <img
              src={PHOTOS.campus}
              alt="ESIC Campus Kalaburagi aerial view"
              style={{ width:'100%', height:'100%', objectFit:'cover', display:'block', transition:'transform .4s ease' }}
              onMouseEnter={e => e.target.style.transform='scale(1.03)'}
              onMouseLeave={e => e.target.style.transform='scale(1)'}
            />
          </div>
        </div>

        {/* ─── SERVICES ───────────────────────────────────────── */}
        <div style={{ marginBottom: isMobile ? '2.5rem' : '4rem' }}>
          <SectionHeader
            tag="Clinical Services"
            title="Comprehensive Healthcare Across All Specialities"
            sub="ESIC Hospital Kalaburagi provides tertiary-level care with over 30 clinical departments"
          />
          <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(4,1fr)', gap:16 }}>
            {SERVICES.map(({ label, img, desc }, i) => (
              <div key={label} className={`card-hover anim-fade-up delay-${i+1}`} style={{ background:'#fff', borderRadius:'var(--r-md)', overflow:'hidden', border:'1px solid var(--border)', boxShadow:'var(--shadow-xs)' }}>
                <div style={{ height:160, overflow:'hidden' }}>
                  <img src={img} alt={label} style={{ width:'100%', height:'100%', objectFit:'cover', transition:'transform .4s' }}
                    onMouseEnter={e => e.target.style.transform='scale(1.08)'}
                    onMouseLeave={e => e.target.style.transform='scale(1)'} />
                </div>
                <div style={{ padding:'14px 16px' }}>
                  <div style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--navy)', marginBottom:6 }}>{label}</div>
                  <div style={{ fontSize:'0.78rem', color:'var(--text-muted)', lineHeight:1.6 }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ─── CAMPUS MAP PREVIEW ─────────────────────────────── */}
        <div style={{ marginBottom: isMobile ? '2.5rem' : '4rem', background:'var(--navy)', borderRadius:'var(--r-xl)', overflow:'hidden', display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr' }}>
          <div style={{ padding: isMobile ? '2rem 1.5rem' : '3rem' }}>
            <div style={{ fontSize:'0.72rem', fontWeight:700, color:'rgba(255,255,255,.6)', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:12 }}>E-Buggy Transport</div>
            <h3 style={{ fontFamily:'Playfair Display, serif', color:'#fff', fontSize: isMobile ? '1.4rem' : '1.75rem', fontWeight:800, marginBottom:14, lineHeight:1.3 }}>
              Accessible Transport Across the Entire Campus
            </h3>
            <p style={{ color:'rgba(255,255,255,.75)', fontSize:'0.88rem', lineHeight:1.8, marginBottom:24 }}>
              A fleet of four electric buggies operates across three service routes, connecting the main gate, hospital entrance, emergency block, OPD, blood bank, medical college, auditorium, and residential quarters.
            </p>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:24 }}>
              {buggies.map(b => {
                const st = BUGGY_STATUS_STYLE[b.status] || BUGGY_STATUS_STYLE.offline;
                return (
                  <div key={b.id} style={{ background:'rgba(255,255,255,.08)', border:'1px solid rgba(255,255,255,.12)', borderRadius:'var(--r)', padding:'10px 12px', backdropFilter:'blur(4px)' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:5 }}>
                      <div style={{ fontWeight:700, fontSize:'0.84rem', color:'#fff' }}>{b.name}</div>
                      <span style={{ fontSize:'0.65rem', fontWeight:700, padding:'2px 7px', borderRadius:20, background:st.bg, color:st.color }}>{st.label}</span>
                    </div>
                    <div style={{ fontSize:'0.72rem', color:'rgba(255,255,255,.6)' }}>
                      {b.battery_pct}% battery &nbsp;·&nbsp; {b.available_seats}/{b.total_seats} seats
                    </div>
                  </div>
                );
              })}
            </div>
            {canBook && <Link to="/book" style={{ display:'inline-block', background:'#fff', color:'var(--navy)', padding:'11px 24px', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.88rem' }}>
              Book a Ride
            </Link>}
          </div>
          <div style={{ position:'relative', minHeight:isMobile?240:320, overflow:'hidden' }}>
            <img src={PHOTOS.campus} alt="ESIC Campus" style={{ width:'100%', height:'100%', objectFit:'cover', opacity:.7 }} />
            <div style={{ position:'absolute', inset:0, background:'linear-gradient(to right, var(--navy) 0%, transparent 40%)' }} />
          </div>
        </div>

        {/* ─── ABOUT + PHOTO ──────────────────────────────────── */}
        <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:'2.5rem', alignItems:'center', marginBottom: isMobile ? '2.5rem' : '4rem' }}>
          <div style={{ borderRadius:'var(--r-lg)', overflow:'hidden', boxShadow:'var(--shadow-lg)', aspectRatio:'4/3' }}>
            <img src={PHOTOS.doctors} alt="ESIC medical team" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
          </div>
          <div>
            <div style={{ fontSize:'0.72rem', fontWeight:700, color:'var(--blue)', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:10 }}>About the Institution</div>
            <h3 style={{ fontFamily:'Playfair Display, serif', fontSize: isMobile ? '1.5rem' : '1.8rem', fontWeight:800, color:'var(--navy)', lineHeight:1.25, marginBottom:16 }}>
              A Centre of Excellence in Medical Education and Healthcare
            </h3>
            <p style={{ color:'var(--text-2)', fontSize:'0.9rem', lineHeight:1.8, marginBottom:12 }}>
              Established in 2013, ESIC Medical College and PGIMSR Kalaburagi is a central government institution affiliated to Rajiv Gandhi University of Health Sciences. The college admits 150 MBBS students annually and runs postgraduate programmes across major specialities.
            </p>
            <p style={{ color:'var(--text-muted)', fontSize:'0.86rem', lineHeight:1.8 }}>
              The attached 500-bed hospital provides free medical care to Employees' State Insurance Scheme beneficiaries and their dependants, serving the workforce of northern Karnataka.
            </p>
          </div>
        </div>

        {/* ─── QUICK DEPARTMENTS ──────────────────────────────── */}
        <div style={{ marginBottom: isMobile ? '2rem' : '3rem' }}>
          <SectionHeader
            tag="Department Directory"
            title="Find Any Department on Campus"
            sub="Click to view the exact location on the interactive campus map"
          />
          <div style={{ display:'grid', gridTemplateColumns:`repeat(${isMobile?2:4},1fr)`, gap:10 }}>
            {[
              { label:'Emergency Services',  floor:'Ground Floor',  color:'var(--red)',   q:'Emergency' },
              { label:'OPD Clinics 1, 2, 3', floor:'Ground & First', color:'var(--blue)',  q:'OPD' },
              { label:'Surgery / OT',         floor:'First Floor',   color:'#B45309',      q:'Surgery' },
              { label:'Surgical ICU',         floor:'First Floor',   color:'#6A1B9A',      q:'ICU' },
              { label:'Blood Bank',           floor:'Campus Block',  color:'var(--red)',   q:'Blood' },
              { label:'OPD Laboratory',       floor:'Basement -1',   color:'var(--teal)',  q:'Lab' },
              { label:'Medical College',      floor:'Campus',        color:'var(--navy)',  q:'College' },
              { label:'Auditorium',           floor:'Campus',        color:'#37474F',      q:'Auditorium' },
            ].map(({ label, floor, color, q }) => (
              <Link key={q} to={`/map?q=${q}`} className="card-hover" style={{
                background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--r)',
                padding:'14px 16px', textDecoration:'none', borderLeft:`4px solid ${color}`,
                boxShadow:'var(--shadow-xs)',
              }}>
                <div style={{ fontWeight:700, fontSize:'0.84rem', color:'var(--text)', marginBottom:3 }}>{label}</div>
                <div style={{ fontSize:'0.72rem', color:'var(--text-muted)' }}>{floor}</div>
              </Link>
            ))}
          </div>
        </div>

        {/* ─── EMERGENCY NOTICE ───────────────────────────────── */}
        <div style={{ background:'var(--red-light)', border:'1px solid #FFCDD2', borderLeft:'5px solid var(--red)', borderRadius:'var(--r-md)', padding:'18px 22px', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
          <div>
            <div style={{ fontWeight:800, color:'var(--red)', fontSize:'0.95rem', marginBottom:3 }}>Emergency Services — 24 Hours</div>
            <div style={{ fontSize:'0.8rem', color:'#B71C1C' }}>Ground Floor · Main Hospital Building · Immediate Attention</div>
          </div>
          <Link to="/map?q=Emergency" style={{ background:'var(--red)', color:'#fff', padding:'9px 20px', borderRadius:'var(--r-sm)', fontSize:'0.82rem', fontWeight:700 }}>
            Get Directions
          </Link>
        </div>

      </div>
    </div>
  );
}

function StatCard({ value, label, desc, delay, isMobile }) {
  const count = useCountUp(value, 1200);
  return (
    <div className={`anim-fade-up delay-${delay+1}`} style={{ padding: isMobile ? '1.2rem' : '1.5rem 2rem', borderRight: '1px solid rgba(255,255,255,.1)', textAlign:'center' }}>
      <div style={{ fontFamily:'Playfair Display, serif', fontSize: isMobile ? '1.6rem' : '2rem', fontWeight:900, color:'#fff', lineHeight:1 }}>{count}</div>
      <div style={{ fontWeight:700, fontSize:'0.84rem', color:'rgba(255,255,255,.85)', marginTop:5 }}>{label}</div>
      <div style={{ fontSize:'0.72rem', color:'rgba(255,255,255,.5)', marginTop:3 }}>{desc}</div>
    </div>
  );
}

function SectionHeader({ tag, title, sub }) {
  return (
    <div style={{ marginBottom:'1.75rem' }}>
      <div style={{ fontSize:'0.72rem', fontWeight:700, color:'var(--blue)', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:8 }}>{tag}</div>
      <h2 style={{ fontFamily:'Playfair Display, serif', fontSize:'clamp(1.4rem,3vw,1.9rem)', fontWeight:800, color:'var(--navy)', marginBottom:8 }}>{title}</h2>
      <p style={{ color:'var(--text-muted)', fontSize:'0.9rem', maxWidth:600 }}>{sub}</p>
    </div>
  );
}

const btnPrimary = { padding:'11px 24px', background:'var(--navy)', color:'#fff', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.88rem', boxShadow:'var(--shadow-sm)', transition:'var(--transition)', display:'inline-block' };
const btnOutline = { padding:'11px 24px', background:'#fff', color:'var(--navy)', border:'2px solid var(--navy)', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.88rem', transition:'var(--transition)', display:'inline-block' };
