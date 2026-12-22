import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, ImageOverlay, Polyline, Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import useIsMobile from '../hooks/useIsMobile';
import {
  CAMPUS_CENTER, CAMPUS_BOUNDS, CAMPUS_DEPARTMENTS,
  CAMPUS_STOPS, CAMPUS_ROADS, CAMPUS_ROUTES, CAT_COLOR
} from '../components/map/CampusOverlay';

// ── Inject tooltip CSS once ───────────────────────────────────────
if (!document.getElementById('esic-tt-css')) {
  const s = document.createElement('style'); s.id = 'esic-tt-css';
  s.textContent = `
    .tt-normal,.tt-highlight,.tt-from,.tt-to { pointer-events:none!important; }
    .tt-normal::before,.tt-highlight::before,.tt-from::before,.tt-to::before { display:none!important; }
  `;
  document.head.appendChild(s);
}

// ── Icon factories ────────────────────────────────────────────────
function pinIcon(color, size=24, hl=false) {
  const s = hl ? size + 8 : size;
  return L.divIcon({
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s*1.45}" viewBox="0 0 28 40">
      <path d="M14 0C6.27 0 0 6.27 0 14c0 10.5 14 26 14 26s14-15.5 14-26C28 6.27 21.73 0 14 0z"
        fill="${color}" stroke="${hl?'#fff':'rgba(255,255,255,.5)'}" stroke-width="${hl?2.5:1.5}"/>
      <circle cx="14" cy="14" r="${hl?7:5}" fill="rgba(255,255,255,${hl?1:.85})"/>
      ${hl?`<circle cx="14" cy="14" r="3" fill="${color}"/>`:''}
    </svg>`,
    className: '', iconSize:[s,s*1.45], iconAnchor:[s/2,s*1.45],
  });
}

function numberedStopIcon(num) {
  return L.divIcon({
    html: `<div style="
      width:28px;height:28px;border-radius:50%;
      background:#0057B7;border:2.5px solid #fff;
      display:flex;align-items:center;justify-content:center;
      font-size:11px;font-weight:800;color:#fff;
      box-shadow:0 2px 8px rgba(0,0,80,.5);
      font-family:Inter,sans-serif;
    ">${num}</div>`,
    className: '', iconSize:[28,28], iconAnchor:[14,14],
  });
}

function userIcon() {
  return L.divIcon({
    html: `<div style="width:16px;height:16px;border-radius:50%;background:#1565C0;border:3px solid #fff;box-shadow:0 0 0 4px rgba(21,101,192,.35);"></div>`,
    className: '', iconSize:[16,16], iconAnchor:[8,8],
  });
}

function buggyIcon(color) {
  return L.divIcon({
    html: `<div style="width:32px;height:32px;border-radius:50%;background:${color};border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,.4);">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M18 18.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm-12 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM3 5h13l3 5 1 1v3h-2.5A2.5 2.5 0 0115 16.5h-6A2.5 2.5 0 016.5 14H4V8H3V5z"/></svg>
    </div>`,
    className: '', iconSize:[32,32], iconAnchor:[16,16],
  });
}

function FlyTo({ pos, zoom }) {
  const map = useMap();
  useEffect(() => { if (pos) map.flyTo(pos, zoom||19, { duration: 0.9 }); }, [pos]);
  return null;
}

function getRoute(from, to) {
  if (!from || !to) return [];
  const k1 = `${from.code}:${to.code}`, k2 = `${to.code}:${from.code}`;
  if (CAMPUS_ROUTES[k1]) return CAMPUS_ROUTES[k1];
  if (CAMPUS_ROUTES[k2]) return [...CAMPUS_ROUTES[k2]].reverse();
  return [[from.lat, from.lng],[to.lat, to.lng]];
}

function buildSteps(from, to) {
  if (!from || !to) return null;
  const dist = Math.round(Math.sqrt(
    Math.pow((to.lat - from.lat)*111000,2) + Math.pow((to.lng - from.lng)*101000,2)
  ));
  const mins = Math.max(1, Math.round(dist/80));
  const steps = [];
  if (from.floor && !['Ground','Campus'].includes(from.floor))
    steps.push(`Take the lift or staircase down to Ground Floor`);
  steps.push(`Exit ${from.name} and proceed to the nearest campus road`);
  steps.push(`Walk ${dist < 100 ? 'directly' : to.lng > from.lng ? 'east' : 'west'} along the internal pathway (~${dist}m)`);
  if (to.floor && !['Ground','Campus'].includes(to.floor))
    steps.push(`Take the lift or staircase to ${to.floor} Floor`);
  steps.push(`Arrive at ${to.name}`);
  return { steps, dist, mins };
}

export default function MapPage() {
  const [sp] = useSearchParams();
  const initQ = sp.get('q') || '';
  const isMobile = useIsMobile();
  const [panelOpen, setPanelOpen] = useState(false); // mobile bottom panel

  const [search, setSearch]     = useState('');
  const [results, setResults]   = useState([]);
  const [selected, setSelected] = useState(null);
  const [flyTo, setFlyTo]       = useState(null);
  const [flyZoom, setFlyZoom]   = useState(19);
  const [buggies, setBuggies]   = useState([]);
  const [userPos, setUserPos]   = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | loading | active | error
  const [showBuggies, setShowBuggies] = useState(true);
  const [showStops, setShowStops]     = useState(true);
  const [filterFloor, setFilterFloor] = useState('All');
  const [fromDept, setFromDept] = useState(null);
  const [toDept, setToDept]     = useState(null);
  const [routePath, setRoutePath] = useState([]);
  const [directions, setDirections] = useState(null);
  const [pickFor, setPickFor]   = useState(null); // 'from' | 'to' | null
  const wsRef = useRef(null);
  const watchRef = useRef(null);

  // Handle ?q= param — auto-select dept
  useEffect(() => {
    if (!initQ) return;
    const q = initQ.toLowerCase();
    const m = CAMPUS_DEPARTMENTS.find(d =>
      d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
    );
    if (m) { setSelected(m); setFlyTo([m.lat, m.lng]); setSearch(m.name); }
  }, [initQ]);

  // Load buggies + WS
  useEffect(() => {
    api.get('/buggy/live').then(r => setBuggies(r.data)).catch(() => {});

    // Safe WebSocket — works on both http (dev) and https (production)
    try {
      const wsProto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const wsHost  = process.env.REACT_APP_API_URL
        ? process.env.REACT_APP_API_URL.replace(/^https?:\/\//, '')
        : `${window.location.hostname}:4000`;
      const ws = new WebSocket(`${wsProto}://${wsHost}/ws`);
      wsRef.current = ws;
      ws.onmessage = e => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === 'BUGGY_UPDATE')
            setBuggies(p => p.map(b => b.id === msg.buggy_id ? { ...b, ...msg } : b));
        } catch {}
      };
      ws.onerror = () => {}; // silent — map still works without live updates
      return () => ws.close();
    } catch {}
  }, []);

  // GPS live tracking
  function startGPS() {
    if (!navigator.geolocation) { setGpsStatus('error'); return; }
    setGpsStatus('loading');
    watchRef.current = navigator.geolocation.watchPosition(
      pos => {
        setGpsStatus('active');
        setUserPos([pos.coords.latitude, pos.coords.longitude]);
        // Auto-fly to user on first fix
        if (!userPos) { setFlyTo([pos.coords.latitude, pos.coords.longitude]); setFlyZoom(18); }
      },
      () => setGpsStatus('error'),
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
  }
  function stopGPS() {
    if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    setGpsStatus('idle'); setUserPos(null);
  }
  useEffect(() => () => { if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current); }, []);

  // Local search
  useEffect(() => {
    if (search.length < 2) { setResults([]); return; }
    const q = search.toLowerCase();
    setResults(CAMPUS_DEPARTMENTS.filter(d =>
      d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q) || d.floor.toLowerCase().includes(q)
    ).slice(0,8));
  }, [search]);

  function selectDept(d) {
    if (pickFor === 'from') { setFromDept(d); setPickFor(null); setSearch(''); setResults([]); return; }
    if (pickFor === 'to')   { setToDept(d);   setPickFor(null); setSearch(''); setResults([]); return; }
    setSelected(d); setFlyTo([d.lat, d.lng]); setFlyZoom(19); setSearch(d.name); setResults([]);
  }

  function calcRoute() {
    if (!fromDept || !toDept) return;
    setRoutePath(getRoute(fromDept, toDept));
    setDirections(buildSteps(fromDept, toDept));
    setFlyTo([fromDept.lat, fromDept.lng]); setFlyZoom(18);
  }

  function clearRoute() { setFromDept(null); setToDept(null); setRoutePath([]); setDirections(null); }

  const floors = ['All','Ground','First','Basement','Campus'];
  const depts  = CAMPUS_DEPARTMENTS.filter(d => filterFloor === 'All' || d.floor === filterFloor);
  const buggyColor = { idle:'#15803D', en_route:'#1D4ED8', charging:'#B45309', maintenance:'#DC2626', offline:'#6B7280' };

  return (
    <div style={{ display:'flex', flexDirection: isMobile ? 'column' : 'row', height: isMobile ? 'auto' : 'calc(100vh - 115px)' }}>

      {/* ═══ SIDEBAR (desktop) / TOP BAR (mobile) ═══ */}
      <aside style={isMobile ? {
        width:'100%', background:'#fff', borderBottom:'1px solid var(--border)',
        display:'flex', flexDirection:'column', maxHeight: panelOpen ? '60vh' : 'auto',
        overflow: panelOpen ? 'hidden' : 'visible', position:'relative', zIndex:500,
      } : {
        width:286, background:'#fff', borderRight:'1px solid var(--border)',
        display:'flex', flexDirection:'column', flexShrink:0, overflow:'hidden',
      }}>

        {/* Sidebar header */}
        <div style={{ padding:'10px 14px', background:'var(--esic-blue)', color:'#fff', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div>
            <div style={{ fontWeight:800, fontSize:'0.88rem' }}>Campus Map</div>
            {!isMobile && <div style={{ fontSize:'0.65rem', opacity:.8, marginTop:1 }}>ESIC Medical College & Hospital, Kalaburagi</div>}
          </div>
          {isMobile && (
            <button onClick={() => setPanelOpen(o => !o)} style={{ background:'rgba(255,255,255,.2)', border:'none', color:'#fff', borderRadius:6, padding:'4px 10px', fontSize:'0.75rem', fontWeight:700, cursor:'pointer' }}>
              {panelOpen ? '▲ Less' : '▼ Search & Route'}
            </button>
          )}
        </div>

        {/* Mobile search bar always visible */}
        {isMobile && (
          <div style={{ padding:'8px 10px', borderBottom:'1px solid var(--border)', position:'relative' }}>
            <div style={{ position:'relative' }}>
              <span style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)', fontSize:13, color:'var(--text-muted)' }}>🔍</span>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search departments…"
                style={{ width:'100%', padding:'10px 28px', border:'1.5px solid var(--border)', borderRadius:7, fontSize:'16px', outline:'none', background:'var(--surface-2)' }}
              />
              {search && <button onClick={() => { setSearch(''); setResults([]); setSelected(null); }} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:16 }}>✕</button>}
            </div>
            {results.length > 0 && (
              <div style={{ position:'absolute', left:10, right:10, top:54, zIndex:9999, background:'#fff', border:'1px solid var(--border)', borderRadius:8, boxShadow:'var(--shadow-lg)', maxHeight:200, overflowY:'auto' }}>
                {results.map(r => (
                  <button key={r.code} onClick={() => selectDept(r)} style={{ display:'flex', alignItems:'center', gap:9, width:'100%', padding:'10px 12px', background:'none', border:'none', borderBottom:'1px solid var(--border)', cursor:'pointer', textAlign:'left' }}>
                    <span style={{ width:9, height:9, borderRadius:'50%', background:CAT_COLOR[r.category]||'#888', flexShrink:0 }} />
                    <div>
                      <div style={{ fontSize:'0.9rem', fontWeight:600 }}>{r.name}</div>
                      <div style={{ fontSize:'0.72rem', color:'var(--text-muted)' }}>{r.floor} · {r.category}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Collapsible panel content (mobile) or always-visible (desktop) */}
        {(!isMobile || panelOpen) && (
          <div style={isMobile ? { overflowY:'auto', flex:1 } : { display:'flex', flexDirection:'column', flex:1, overflow:'hidden' }}>

        {/* Desktop search */}
        {!isMobile && (
          <div style={{ padding:'10px', borderBottom:'1px solid var(--border)', position:'relative' }}>
            {pickFor && (
              <div style={{ background:'#FEF3C7', border:'1px solid #FDE68A', borderRadius:6, padding:'6px 10px', marginBottom:7, fontSize:'0.75rem', color:'#92400E', fontWeight:700, display:'flex', justifyContent:'space-between' }}>
                <span>🖱 Click dept to set as {pickFor==='from'?'FROM':'TO'}</span>
                <button onClick={() => setPickFor(null)} style={{ background:'none', border:'none', color:'#B45309', cursor:'pointer', fontWeight:800 }}>✕</button>
              </div>
            )}
            <div style={{ position:'relative' }}>
              <span style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)', fontSize:13, color:'var(--text-muted)' }}>🔍</span>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search departments, wards…"
                style={{ width:'100%', padding:'9px 28px', border:'1.5px solid var(--border)', borderRadius:7, fontSize:'16px', outline:'none', background:'var(--surface-2)' }}
              />
              {search && <button onClick={() => { setSearch(''); setResults([]); setSelected(null); }} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:16 }}>✕</button>}
            </div>
            {results.length > 0 && (
              <div style={{ position:'absolute', left:10, right:10, top: pickFor?102:56, zIndex:9999, background:'#fff', border:'1px solid var(--border)', borderRadius:8, boxShadow:'var(--shadow-lg)', maxHeight:220, overflowY:'auto' }}>
                {results.map(r => (
                  <button key={r.code} onClick={() => selectDept(r)} style={{ display:'flex', alignItems:'center', gap:9, width:'100%', padding:'9px 12px', background:'none', border:'none', borderBottom:'1px solid var(--border)', cursor:'pointer', textAlign:'left' }}>
                    <span style={{ width:9, height:9, borderRadius:'50%', background:CAT_COLOR[r.category]||'#888', flexShrink:0 }} />
                    <div>
                      <div style={{ fontSize:'0.84rem', fontWeight:600 }}>{r.name}</div>
                      <div style={{ fontSize:'0.7rem', color:'var(--text-muted)' }}>{r.floor} · {r.category}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Route Planner */}
        <div style={{ padding:'10px 12px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
            <span style={{ fontWeight:800, fontSize:'0.8rem' }}>Route Planner</span>
            {(fromDept||toDept) && <button onClick={clearRoute} style={{ background:'none', border:'none', color:'var(--danger)', fontSize:'0.72rem', fontWeight:700, cursor:'pointer' }}>Clear</button>}
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:8 }}>
            <button onClick={() => { setPickFor('from'); setSearch(''); setResults([]); if(isMobile) setPanelOpen(true); }} style={{ padding:'9px 10px', border:`1.5px solid ${fromDept?'#15803D':'var(--border)'}`, borderRadius:7, background: fromDept?'#F0FDF4':'#fff', textAlign:'left', fontSize:'0.82rem', cursor:'pointer', fontWeight: fromDept?700:400, color: fromDept?'#15803D':'var(--text-muted)' }}>
              {fromDept ? `📍 ${fromDept.name}` : '📍 Select start…'}
            </button>
            <button onClick={() => { setPickFor('to'); setSearch(''); setResults([]); if(isMobile) setPanelOpen(true); }} style={{ padding:'9px 10px', border:`1.5px solid ${toDept?'#B45309':'var(--border)'}`, borderRadius:7, background: toDept?'#FFFBEB':'#fff', textAlign:'left', fontSize:'0.82rem', cursor:'pointer', fontWeight: toDept?700:400, color: toDept?'#B45309':'var(--text-muted)' }}>
              {toDept ? `🎯 ${toDept.name}` : '🎯 Select destination…'}
            </button>
          </div>
          <button onClick={calcRoute} disabled={!fromDept||!toDept} style={{ width:'100%', padding:'10px', background: fromDept&&toDept?'var(--esic-blue)':'var(--border)', color: fromDept&&toDept?'#fff':'var(--text-muted)', border:'none', borderRadius:7, fontWeight:700, fontSize:'0.84rem', cursor: fromDept&&toDept?'pointer':'not-allowed' }}>
            Get Directions
          </button>
          {directions && (
            <div style={{ marginTop:10, background:'#fff', border:'1px solid var(--border)', borderRadius:8, overflow:'hidden' }}>
              <div style={{ background:'var(--esic-blue)', color:'#fff', padding:'7px 10px', fontSize:'0.74rem', fontWeight:700 }}>
                📏 {directions.dist}m &nbsp;·&nbsp; ⏱ ~{directions.mins} min walk
              </div>
              <div style={{ padding:'8px 10px' }}>
                {directions.steps.map((s,i) => (
                  <div key={i} style={{ display:'flex', gap:7, marginBottom:6, alignItems:'flex-start', fontSize:'0.76rem' }}>
                    <span style={{ width:18, height:18, borderRadius:'50%', background:'var(--primary-pale)', color:'var(--esic-blue)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.65rem', fontWeight:900, flexShrink:0, marginTop:1 }}>{i+1}</span>
                    <span style={{ color:'var(--text-secondary)', lineHeight:1.5 }}>{s}</span>
                  </div>
                ))}
                <div style={{ marginTop:6, padding:'6px 8px', background:'var(--success-pale)', borderRadius:5, fontSize:'0.74rem', color:'var(--success)', fontWeight:700 }}>
                  ✓ Destination: {toDept?.name}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* GPS Button */}
        <div style={{ padding:'8px 12px', borderBottom:'1px solid var(--border)' }}>
          <button onClick={gpsStatus==='active'?stopGPS:startGPS} style={{
            width:'100%', padding:'9px', border:`1.5px solid ${gpsStatus==='active'?'#15803D':gpsStatus==='error'?'var(--danger)':'var(--border)'}`,
            borderRadius:7, background: gpsStatus==='active'?'#F0FDF4':gpsStatus==='error'?'#FEF2F2':'#fff',
            color: gpsStatus==='active'?'#15803D':gpsStatus==='error'?'var(--danger)':'var(--text-secondary)',
            fontWeight:700, fontSize:'0.82rem', cursor:'pointer',
            display:'flex', alignItems:'center', justifyContent:'center', gap:7,
          }}>
            {gpsStatus==='loading'?'📡 Getting location…':
             gpsStatus==='active'  ?'🟢 GPS Active — Click to stop':
             gpsStatus==='error'   ?'⚠ GPS unavailable':'📍 Show My Location'}
          </button>
        </div>

        {/* Floor filter */}
        <div style={{ padding:'7px 12px', borderBottom:'1px solid var(--border)', display:'flex', gap:4, flexWrap:'wrap' }}>
          {floors.map(f => (
            <button key={f} onClick={() => setFilterFloor(f)} style={{ padding:'4px 10px', borderRadius:20, border:'1px solid var(--border)', fontSize:'0.72rem', background: filterFloor===f?'var(--esic-blue)':'var(--surface-2)', color: filterFloor===f?'#fff':'var(--text-muted)', fontWeight: filterFloor===f?700:400, cursor:'pointer' }}>{f}</button>
          ))}
        </div>

        {/* Layer toggles */}
        <div style={{ padding:'7px 12px', borderBottom:'1px solid var(--border)', display:'flex', gap:16 }}>
          {[['🚌 Buggies',showBuggies,setShowBuggies],['🛑 Stops',showStops,setShowStops]].map(([l,s,set]) => (
            <label key={l} style={{ display:'flex', alignItems:'center', gap:6, fontSize:'0.78rem', cursor:'pointer', userSelect:'none' }}>
              <input type="checkbox" checked={s} onChange={e=>set(e.target.checked)} style={{ accentColor:'var(--esic-blue)' }} />
              {l}
            </label>
          ))}
        </div>

        {/* Selected dept */}
        {selected && !pickFor && (
          <div style={{ margin:'8px 12px', background:'var(--primary-pale)', border:'1px solid #BFDBFE', borderRadius:8, padding:'10px 12px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div>
                <div style={{ fontWeight:800, fontSize:'0.88rem', color:'var(--esic-blue)' }}>{selected.name}</div>
                <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:2 }}>{selected.floor} · {selected.category}</div>
              </div>
              <button onClick={()=>setSelected(null)} style={{ background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:14 }}>✕</button>
            </div>
            <div style={{ display:'flex', gap:6, marginTop:8 }}>
              <button onClick={()=>{setFromDept(selected);setSelected(null);}} style={{ flex:1, padding:'6px', background:'#DCFCE7', border:'1px solid #BBF7D0', borderRadius:5, fontSize:'0.75rem', color:'#15803D', fontWeight:700, cursor:'pointer' }}>📍 Set Start</button>
              <button onClick={()=>{setToDept(selected);setSelected(null);}} style={{ flex:1, padding:'6px', background:'#FEF3C7', border:'1px solid #FDE68A', borderRadius:5, fontSize:'0.75rem', color:'#92400E', fontWeight:700, cursor:'pointer' }}>🎯 Set Dest</button>
            </div>
          </div>
        )}

        {/* Dept list — desktop only */}
        {!isMobile && (
          <div style={{ flex:1, overflowY:'auto' }}>
            <div style={{ padding:'5px 12px 2px', fontSize:'0.66rem', fontWeight:800, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'.07em' }}>
              {depts.length} locations
            </div>
            {depts.map(d => (
              <button key={d.code} onClick={() => selectDept(d)} style={{
                display:'flex', alignItems:'center', gap:8, width:'100%', padding:'7px 12px',
                background: selected?.code===d.code||fromDept?.code===d.code||toDept?.code===d.code?'var(--primary-pale)':'transparent',
                border:'none', borderBottom:'1px solid var(--border)',
                borderLeft: selected?.code===d.code?'3px solid var(--esic-blue)':fromDept?.code===d.code?'3px solid #15803D':toDept?.code===d.code?'3px solid #B45309':'3px solid transparent',
                cursor:'pointer', textAlign:'left',
              }}>
                <span style={{ width:8, height:8, borderRadius:'50%', background:CAT_COLOR[d.category]||'#888', flexShrink:0 }} />
                <div style={{ minWidth:0 }}>
                  <div style={{ fontSize:'0.8rem', fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{d.name}</div>
                  <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{d.floor} · {d.category}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Mobile dept list */}
        {isMobile && (
          <div style={{ padding:'8px 12px' }}>
            <div style={{ fontSize:'0.68rem', fontWeight:800, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:6 }}>{depts.length} Locations</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
              {depts.map(d => (
                <button key={d.code} onClick={() => { selectDept(d); setPanelOpen(false); }} style={{
                  padding:'5px 10px', borderRadius:20, border:`1px solid ${CAT_COLOR[d.category]||'#E2E8F0'}30`,
                  background: selected?.code===d.code?'var(--primary-pale)':'var(--surface-2)',
                  fontSize:'0.76rem', fontWeight:600, cursor:'pointer',
                  color: selected?.code===d.code?'var(--esic-blue)':'var(--text-secondary)',
                }}>
                  {d.name}
                </button>
              ))}
            </div>
          </div>
        )}

          </div>
        )}
      </aside>

      {/* ═══ MAP ══════════════════════════════════════════════════════════════ */}
      <div style={{ flex:1, position:'relative', height: isMobile ? '55vh' : '100%' }}>
        <MapContainer
          center={CAMPUS_CENTER} zoom={17} minZoom={16} maxZoom={20}
          maxBounds={[[17.3185,76.8680],[17.3265,76.8775]]}
          maxBoundsViscosity={1.0}
          style={{ height:'100%', width:'100%', background:'#1A2435' }}
        >
          <ImageOverlay url="/campus-map.jpg" bounds={CAMPUS_BOUNDS} opacity={1} zIndex={1} />
          {flyTo && <FlyTo pos={flyTo} zoom={flyZoom} />}

          {/* Roads */}
          {CAMPUS_ROADS.map((r,i) => (
            <Polyline key={i} positions={r} pathOptions={{ color:'rgba(255,220,80,.7)', weight:2.5, dashArray:'7 5', lineCap:'round' }} />
          ))}

          {/* Route */}
          {routePath.length > 0 && (
            <Polyline positions={routePath} pathOptions={{ color:'#3B82F6', weight:5, opacity:.95, dashArray:'10 6', lineCap:'round' }} />
          )}

          {/* Department pins */}
          {depts.map(d => {
            const isSel  = selected?.code  === d.code;
            const isFrom = fromDept?.code  === d.code;
            const isTo   = toDept?.code    === d.code;
            const hl     = isSel || isFrom || isTo;
            const col    = isFrom ? '#15803D' : isTo ? '#B45309' : isSel ? 'var(--esic-blue)' : CAT_COLOR[d.category]||'#888';
            const cls    = isFrom ? 'tt-from' : isTo ? 'tt-to' : hl ? 'tt-highlight' : 'tt-normal';
            const prefix = isFrom ? '📍 FROM: ' : isTo ? '🎯 TO: ' : '';
            return (
              <Marker key={d.code} position={[d.lat,d.lng]} icon={pinIcon(col,24,hl)}
                zIndexOffset={hl?1000:0} eventHandlers={{ click:()=>selectDept(d) }}>
                <Tooltip permanent direction="top" offset={[0,hl?-38:-30]} className={cls} opacity={1}>
                  {prefix}{d.name}
                </Tooltip>
              </Marker>
            );
          })}

          {/* Buggy stops — numbered matching campus map */}
          {showStops && CAMPUS_STOPS.map(s => (
            <Marker key={s.code} position={[s.lat,s.lng]} icon={numberedStopIcon(s.num)} zIndexOffset={500}>
              <Tooltip permanent direction="bottom" offset={[0,13]} className="tt-normal" opacity={1}>
                {s.num}. {s.name}
              </Tooltip>
            </Marker>
          ))}

          {/* Live buggies */}
          {showBuggies && buggies.map(b => {
            const stop = CAMPUS_STOPS.find(s => s.code === b.current_stop_code);
            if (!stop) return null;
            const col = buggyColor[b.status]||'#6B7280';
            return (
              <Marker key={b.id} position={[stop.lat,stop.lng]} icon={buggyIcon(col)} zIndexOffset={2000}>
                <Tooltip direction="top" offset={[0,-16]} className="tt-highlight" opacity={1}>
                  🚌 {b.name} · 🔋{b.battery_pct}% · 💺{b.available_seats} seats · {b.status}
                </Tooltip>
              </Marker>
            );
          })}

          {/* User GPS location */}
          {userPos && (
            <Marker position={userPos} icon={userIcon()} zIndexOffset={5000}>
              <Tooltip permanent direction="top" offset={[0,-14]} className="tt-highlight" opacity={1}>
                📍 You are here
              </Tooltip>
            </Marker>
          )}
        </MapContainer>

        {/* Map title overlay */}
        <div style={{ position:'absolute', top:10, left:'50%', transform:'translateX(-50%)', zIndex:900, background:'rgba(26,60,110,.9)', color:'#fff', borderRadius:20, padding:'5px 18px', fontSize:'0.75rem', fontWeight:700, whiteSpace:'nowrap', pointerEvents:'none', backdropFilter:'blur(4px)' }}>
          🏥 ESIC Medical College & Hospital Campus · Kalaburagi
        </div>

        {/* Legend */}
        <div style={{ position:'absolute', bottom:16, right:16, zIndex:900, background:'rgba(10,20,38,.88)', borderRadius:10, padding:'10px 14px', color:'#fff', fontSize:'0.69rem', backdropFilter:'blur(4px)', border:'1px solid rgba(255,255,255,.1)' }}>
          <div style={{ fontWeight:800, marginBottom:7, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.07em' }}>Map Legend</div>
          {Object.entries(CAT_COLOR).map(([cat,col]) => (
            <div key={cat} style={{ display:'flex', alignItems:'center', gap:6, marginBottom:3 }}>
              <span style={{ width:8, height:8, borderRadius:'50%', background:col, flexShrink:0 }} />
              <span style={{ color:'#CBD5E1', textTransform:'capitalize' }}>{cat}</span>
            </div>
          ))}
          <div style={{ marginTop:7, paddingTop:7, borderTop:'1px solid rgba(255,255,255,.12)', display:'flex', flexDirection:'column', gap:3 }}>
            <div style={{ display:'flex', gap:6 }}><span>🛑</span><span style={{ color:'#93C5FD' }}>Buggy Stop</span></div>
            <div style={{ display:'flex', gap:6 }}><span>🚌</span><span style={{ color:'#86EFAC' }}>Live Buggy</span></div>
            <div style={{ display:'flex', gap:6 }}><span>📍</span><span style={{ color:'#FDE68A' }}>Your Location</span></div>
            <div style={{ display:'flex', gap:6, alignItems:'center' }}>
              <div style={{ width:18, height:3, background:'rgba(255,220,80,.7)', borderRadius:2 }} />
              <span style={{ color:'#FDE68A' }}>Campus Road</span>
            </div>
            <div style={{ display:'flex', gap:6, alignItems:'center' }}>
              <div style={{ width:18, height:3, background:'#3B82F6', borderRadius:2 }} />
              <span style={{ color:'#93C5FD' }}>Your Route</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
