import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import useAuth from '../store/auth';
import useIsMobile from '../hooks/useIsMobile';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '', role: 'visitor' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();
  const isMobile  = useIsMobile();

  function f(k) { return e => setForm(p => ({ ...p, [k]: e.target.value })); }

  async function submit(e) {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    if (form.password.length < 6)       { setError('Password must be at least 6 characters.'); return; }
    setError(''); setLoading(true);
    try {
      const r = await api.post('/auth/register', { name: form.name, email: form.email, phone: form.phone, password: form.password, role: form.role });
      login(r.data.user, r.data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: 'var(--esic-blue)', borderBottom: '3px solid var(--esic-gold)', padding: '7px 2rem' }}>
        <span style={{ color: 'rgba(255,255,255,.9)', fontSize: '0.72rem' }}>🇮🇳 &nbsp; ESIC — Ministry of Labour & Employment, Government of India</span>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
        <div style={{ width: '100%', maxWidth: 500 }}>

          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ width: 60, height: 60, borderRadius: 14, background: 'var(--esic-blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, margin: '0 auto 12px' }}>🏥</div>
            <h1 style={{ fontWeight: 900, fontSize: '1.3rem', color: 'var(--esic-blue)' }}>Create Account</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: 4 }}>ESIC Campus Navigator · Kalaburagi</p>
          </div>

          <div style={{ background: '#fff', borderRadius: 'var(--r-lg)', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)', overflow: 'hidden' }}>
            <div style={{ background: 'var(--esic-blue)', padding: '14px 24px' }}>
              <h2 style={{ color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>New User Registration</h2>
              <p style={{ color: 'rgba(255,255,255,.7)', fontSize: '0.73rem', marginTop: 2 }}>All fields marked * are mandatory</p>
            </div>

            <form onSubmit={submit} style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div style={{ gridColumn: '1/-1' }}>
                  <label style={lbl}>Full Name <Req /></label>
                  <input value={form.name} onChange={f('name')} placeholder="As per official records" required style={inp} />
                </div>
                <div>
                  <label style={lbl}>Email Address <Req /></label>
                  <input type="email" value={form.email} onChange={f('email')} placeholder="email@example.com" required style={inp} />
                </div>
                <div>
                  <label style={lbl}>Mobile Number</label>
                  <input type="tel" value={form.phone} onChange={f('phone')} placeholder="+91 XXXXXXXXXX" style={inp} />
                </div>
                <div>
                  <label style={lbl}>Password <Req /></label>
                  <input type="password" value={form.password} onChange={f('password')} placeholder="Min 6 characters" required style={inp} />
                </div>
                <div>
                  <label style={lbl}>Confirm Password <Req /></label>
                  <input type="password" value={form.confirm} onChange={f('confirm')} placeholder="Re-enter password" required style={inp} />
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={lbl}>Registering as <Req /></label>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 8 }}>
                  {[['visitor','Visitor / Guest'],['patient','Patient']].map(([val, label]) => (
                    <label key={val} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 12px', border: `1.5px solid ${form.role === val ? 'var(--esic-blue)' : 'var(--border)'}`, borderRadius: 'var(--r-sm)', cursor: 'pointer', background: form.role === val ? 'var(--primary-pale)' : '#fff' }}>
                      <input type="radio" value={val} checked={form.role === val} onChange={f('role')} style={{ accentColor: 'var(--esic-blue)' }} />
                      <span style={{ fontWeight: 600, fontSize: '0.85rem', color: form.role === val ? 'var(--esic-blue)' : 'var(--text-secondary)' }}>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {error && (
                <div style={{ marginBottom: 14, padding: '10px 12px', background: 'var(--danger-pale)', border: '1px solid #FCA5A5', borderRadius: 'var(--r-sm)', color: 'var(--danger)', fontSize: '0.82rem', fontWeight: 600 }}>⚠ {error}</div>
              )}

              <button type="submit" disabled={loading} style={{ width: '100%', padding: '12px', background: loading ? '#93C5FD' : 'var(--esic-blue)', color: '#fff', border: 'none', borderRadius: 'var(--r-sm)', fontWeight: 700, fontSize: '0.95rem', cursor: loading ? 'not-allowed' : 'pointer', boxShadow: '0 3px 12px rgba(26,60,110,.22)' }}>
                {loading ? 'Creating account…' : 'Register →'}
              </button>
              <p style={{ textAlign: 'center', marginTop: 12, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Already registered? <Link to="/login" style={{ color: 'var(--esic-blue)', fontWeight: 700 }}>Sign in</Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function Req() { return <span style={{ color: '#B91C1C' }}>*</span>; }
const lbl = { display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 5 };
const inp = { width: '100%', padding: '10px 12px', border: '1.5px solid var(--border)', borderRadius: 'var(--r-sm)', fontSize: '16px', outline: 'none', background: 'var(--surface-2)' };

