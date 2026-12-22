import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../store/auth';
import useIsMobile from '../hooks/useIsMobile';

const CAMPUS_PHOTO = '/campus-satellite.jpg';
const HOSPITAL_PHOTO = 'https://images.unsplash.com/photo-1587351021355-a479a299d2f9?w=1200&q=80';

const ROLE_INFO = {
  admin:   { label:'Administrator',      desc:'Full system access — fleet, bookings, user management', color:'#C62828', bg:'#FFEBEE' },
  driver:  { label:'E-Buggy Driver',     desc:'Manage rides, update fleet status, scan passenger QR codes', color:'#B8860B', bg:'#FFF8E1' },
  staff:   { label:'Hospital Staff',     desc:'Campus navigation, department lookup, ride booking', color:'#1565C0', bg:'#E3F2FD' },
  patient: { label:'Patient',            desc:'Find departments, book e-buggy rides, get directions', color:'#2E7D32', bg:'#E8F5E9' },
  visitor: { label:'Visitor / Guest',    desc:'Navigate the campus and locate hospital services', color:'#37474F', bg:'#ECEFF1' },
};

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const isMobile = useIsMobile();
  const ri = ROLE_INFO[user?.role] || ROLE_INFO.visitor;

  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U';

  return (
    <div style={{ minHeight:'calc(100vh - 120px)' }}>

      {/* Cover photo */}
      <div style={{ position:'relative', height: isMobile ? 180 : 260, overflow:'hidden' }}>
        <img src={HOSPITAL_PHOTO} alt="ESIC Campus" style={{ width:'100%', height:'100%', objectFit:'cover', filter:'brightness(.6)' }} />
        <div style={{ position:'absolute', inset:0, background:'linear-gradient(to bottom, transparent 50%, rgba(10,35,66,.7) 100%)' }} />
        <div style={{ position:'absolute', bottom:16, left: isMobile?'1rem':'2rem', color:'rgba(255,255,255,.8)', fontSize:'0.75rem', fontWeight:500 }}>
          ESIC Medical College & Hospital, Kalaburagi
        </div>
      </div>

      <div style={{ maxWidth:900, margin:'0 auto', padding: isMobile ? '0 1rem 2rem' : '0 1.5rem 3rem' }}>

        {/* Profile card */}
        <div className="anim-scale-in" style={{ background:'#fff', borderRadius:'var(--r-lg)', border:'1px solid var(--border)', boxShadow:'var(--shadow-md)', padding: isMobile ? '1.5rem' : '2rem', marginTop:-40, position:'relative', zIndex:10, marginBottom:'1.5rem' }}>
          <div style={{ display:'flex', alignItems:'flex-start', gap: isMobile ? 14 : 20, flexWrap:'wrap' }}>

            {/* Avatar */}
            <div style={{
              width: isMobile ? 72 : 88, height: isMobile ? 72 : 88, borderRadius:'50%',
              background:`linear-gradient(135deg, var(--navy), var(--blue))`,
              display:'flex', alignItems:'center', justifyContent:'center',
              color:'#fff', fontWeight:900, fontSize: isMobile ? '1.4rem' : '1.75rem',
              flexShrink:0, border:'4px solid #fff', boxShadow:'var(--shadow)',
              fontFamily:'Playfair Display, serif',
            }}>
              {initials}
            </div>

            {/* Name + role */}
            <div style={{ flex:1, minWidth:0 }}>
              <h1 style={{ fontWeight:800, fontSize: isMobile ? '1.2rem' : '1.5rem', color:'var(--navy)', marginBottom:5 }}>{user?.name}</h1>
              <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', marginBottom:8 }}>
                <span style={{ fontSize:'0.75rem', fontWeight:700, padding:'3px 11px', borderRadius:20, background:ri.bg, color:ri.color }}>
                  {ri.label}
                </span>
                <span style={{ fontSize:'0.78rem', color:'var(--text-muted)' }}>ESIC Campus Navigation System</span>
              </div>
              <p style={{ fontSize:'0.84rem', color:'var(--text-muted)', lineHeight:1.6, maxWidth:500 }}>{ri.desc}</p>
            </div>

            {/* Actions */}
            <div style={{ display:'flex', gap:8, flexShrink:0, flexWrap:'wrap' }}>
              {user?.role !== 'driver' && (
                <Link to="/map" style={{ padding:'8px 18px', background:'var(--navy)', color:'#fff', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.82rem' }}>
                  Open Map
                </Link>
              )}
              {user?.role === 'driver' && (
                <Link to="/driver" style={{ padding:'8px 18px', background:'var(--navy)', color:'#fff', borderRadius:'var(--r-sm)', fontWeight:700, fontSize:'0.82rem' }}>
                  My Dashboard
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Two-column grid */}
        <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:'1.25rem' }}>

          {/* Account details */}
          <div className="anim-fade-up" style={{ background:'#fff', borderRadius:'var(--r-lg)', border:'1px solid var(--border)', overflow:'hidden', boxShadow:'var(--shadow-xs)' }}>
            <div style={{ padding:'12px 18px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)', fontWeight:800, fontSize:'0.88rem', color:'var(--navy)' }}>
              Account Information
            </div>
            <div style={{ padding:'16px 18px' }}>
              {[
                { label:'Full Name',    val: user?.name },
                { label:'Email',        val: user?.email || '—' },
                { label:'Phone',        val: user?.phone || '—' },
                { label:'Role',         val: ri.label },
                { label:'Institution',  val: 'ESIC Medical College & Hospital, Kalaburagi' },
              ].map(({ label, val }) => (
                <div key={label} style={{ display:'flex', justifyContent:'space-between', padding:'9px 0', borderBottom:'1px solid var(--border)', fontSize:'0.84rem' }}>
                  <span style={{ color:'var(--text-muted)', fontWeight:500 }}>{label}</span>
                  <span style={{ fontWeight:600, color:'var(--text)', textAlign:'right', maxWidth:250, wordBreak:'break-word' }}>{val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div className="anim-fade-up delay-1" style={{ display:'flex', flexDirection:'column', gap:10 }}>
            <div style={{ background:'#fff', borderRadius:'var(--r-lg)', border:'1px solid var(--border)', overflow:'hidden', boxShadow:'var(--shadow-xs)' }}>
              <div style={{ padding:'12px 18px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)', fontWeight:800, fontSize:'0.88rem', color:'var(--navy)' }}>
                Quick Actions
              </div>
              <div style={{ padding:'8px 0' }}>
                {[
                  { to:'/map',    label:'Campus Map & Navigation',  desc:'Find departments, get directions' },
                  ...(['visitor','patient','staff','admin'].includes(user?.role) ? [{ to:'/book', label:'Book E-Buggy Ride', desc:'Instant booking with QR confirmation' }] : []),
                  ...(['driver','admin'].includes(user?.role) ? [{ to:'/driver', label:'Driver Dashboard', desc:'Manage rides, scan QR codes' }] : []),
                  ...(user?.role === 'admin' ? [{ to:'/admin', label:'Administration', desc:'Fleet, bookings, user management' }] : []),
                ].map(({ to, label, desc }) => (
                  <Link key={to} to={to} className="card-hover" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'11px 18px', borderBottom:'1px solid var(--border)', textDecoration:'none' }}>
                    <div>
                      <div style={{ fontWeight:600, fontSize:'0.86rem', color:'var(--navy)' }}>{label}</div>
                      <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:1 }}>{desc}</div>
                    </div>
                    <span style={{ color:'var(--text-light)', fontSize:16 }}>›</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Campus photo card */}
            <div style={{ borderRadius:'var(--r-lg)', overflow:'hidden', position:'relative', height:160, boxShadow:'var(--shadow)' }}>
              <img src={CAMPUS_PHOTO} alt="ESIC Campus" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
              <div style={{ position:'absolute', inset:0, background:'linear-gradient(to top, rgba(10,35,66,.85) 0%, transparent 60%)' }} />
              <div style={{ position:'absolute', bottom:14, left:16, color:'#fff' }}>
                <div style={{ fontWeight:800, fontSize:'0.9rem', marginBottom:2 }}>ESIC Campus, Kalaburagi</div>
                <div style={{ fontSize:'0.72rem', color:'rgba(255,255,255,.75)' }}>Sedam Road · 50.26 acres · Karnataka</div>
              </div>
            </div>
          </div>

        </div>

        {/* Sign out */}
        <div style={{ marginTop:'1.5rem', textAlign:'center' }}>
          <button onClick={logout} style={{ padding:'10px 28px', background:'#fff', border:'1.5px solid var(--border-dark)', borderRadius:'var(--r-sm)', fontWeight:600, fontSize:'0.84rem', color:'var(--text-2)', cursor:'pointer', transition:'var(--transition)' }}>
            Sign Out of ESIC Campus Navigator
          </button>
        </div>
      </div>
    </div>
  );
}
