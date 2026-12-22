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

// ── Inject tooltip CSS ───────────────────────────────────────────
if (!document.getElementById('esic-tt-css')) {
  const s = document.createElement('style'); s.id = 'esic-tt-css';
  s.textContent = `
    .tt-normal,.tt-hl,.tt-from,.tt-to { pointer-events:none!important; }
    .tt-normal::before,.tt-hl::before,.tt-from::before,.tt-to::before { display:none!important; }
    .tt-normal  { background:rgba(10,20,38,.82)!important;border:1px solid rgba(255,255,255,.12)!important;border-radius:5px!important;color:#E2E8F0!important;font-size:11px!important;font-weight:600!important;padding:3px 8px!important;white-space:nowrap!important;box-shadow:0 2px 8px rgba(0,0,0,.45)!important; }
    .tt-hl      { background:rgba(21,101,192,.95)!important;border:2px solid #90CAF9!important;border-radius:6px!important;color:#fff!important;font-size:12px!important;font-weight:800!important;padding:4px 11px!important;box-shadow:0 0 14px rgba(144,202,249,.5)!important; }
    .tt-from    { background:rgba(27,94,32,.95)!important;border:2px solid #81C784!important;border-radius:6px!important;color:#fff!important;font-size:12px!important;font-weight:800!important;padding:4px 11px!important; }
    .tt-to      { background:rgba(183,28,28,.95)!important;border:2px solid #EF9A9A!important;border-radius:6px!important;color:#fff!important;font-size:12px!important;font-weight:800!important;padding:4px 11px!important; }
  `;
  document.head.appendChild(s);
}

// ── Icons ────────────────────────────────────────────────────────
function buildingPin(color, num, hl = false) {
  const size = hl ? 36 : 28;
  return L.divIcon({
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${color};border:${hl ? 3 : 2}px solid #fff;
      display:flex;align-items:center;justify-content:center;
      font-size:${hl ? 13 : 11}px;font-weight:900;color:#fff;
      box-shadow:0 2px ${hl ? 12 : 6}px rgba(0,0,0,.${hl ? 5 : 35});
      font-family:Inter,sans-serif;
      ${hl ? 'outline:3px solid ' + color + ';outline-offset:2px;' : ''}
    ">${num}</div>`,
    className: '', iconSize: [size, size], iconAnchor: [size/2, size/2],
  });
}

function buggyMarker(color) {
  return L.divIcon({
    html: `<div style="width:30px;height:30px;border-radius:50%;background:${color};border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,.4);">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><rect x="1" y="3" width="22" height="11" rx="2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>
    </div>`,
    className: '', iconSize: [30, 30], iconAnchor: [15, 15],
  });
}

function userMarker() {
  return L.divIcon({
    html: `<div style="width:16px;height:16px;border-radius:50%;background:#1565C0;border:3px solid #fff;box-shadow:0 0 0 4px rgba(21,101,192,.3);"></div>`,
    className: '', iconSize: [16, 16], iconAnchor: [8, 8],
  });
}

// ── Fly to helper ────────────────────────────────────────────────
function FlyTo({ pos, zoom }) {
  const map = useMap();
  useEffect(() => { if (pos) map.flyTo(pos, zoom || 19, { duration: 0.8 }); }, [pos]);
  return null;
}

// ── Road-following route builder ─────────────────────────────────
// Finds path between two buildings using road network waypoints
function buildRoadRoute(fromDept, toDept) {
  if (!fromDept || !toDept) return [];

  // Find nearest stops to from/to buildings
  function nearestStop(dept) {
    let best = null, bestDist = Infinity;
    CAMPUS_STOPS.forEach(s => {
      const d = Math.sqrt(
        Math.pow((s.lat - dept.lat) * 111000, 2) +
        Math.pow((s.lng - dept.lng) * 101000, 2)
      );
      if (d < bestDist) { bestDist = d; best = s; }
    });
    return best;
  }

  const fromStop = nearestStop(fromDept);
  const toStop   = nearestStop(toDept);
  if (!fromStop || !toStop) return [[fromDept.lat, fromDept.lng], [toDept.lat, toDept.lng]];

  // Find route in CAMPUS_ROUTES table
  const key1 = `${fromStop.code}:${toStop.code}`;
  const key2 = `${toStop.code}:${fromStop.code}`;

  let waypoints = CAMPUS_ROUTES[key1] ||
    (CAMPUS_ROUTES[key2] ? [...CAMPUS_ROUTES[key2]].reverse() : null);

  if (!waypoints) {
    // No direct route — route through road network via nearest spine road
    // Use central N-S spine as connecting road
    const fromLat = fromDept.lat, fromLng = fromDept.lng;
    const toLat   = toDept.lat,   toLng   = toDept.lng;
    // Snap to nearest N-S spine (76.8706, 76.8728, 76.8748)
    const spines = [76.8706, 76.8728, 76.8748];
    const fromSpine = spines.reduce((a, b) => Math.abs(a - fromLng) < Math.abs(b - fromLng) ? a : b);
    const toSpine   = spines.reduce((a, b) => Math.abs(a - toLng)   < Math.abs(b - toLng)   ? a : b);
    waypoints = [
      [fromLat, fromLng],
      [fromLat, fromSpine],       // go to nearest N-S road
      [toLat,   fromSpine],       // travel N or S along spine
      [toLat,   toSpine],         // move to destination spine
      [toLat,   toLng],
    ];
  }

  // Always start from fromDept and end at toDept
  return [
    [fromDept.lat, fromDept.lng],
    ...waypoints,
    [toDept.lat, toDept.lng],
  ];
}

function buildDirections(fromDept, toDept, path) {
  if (!fromDept || !toDept || !path.length) return null;
  let dist = 0;
  for (let i = 1; i < path.length; i++) {
    dist += Math.sqrt(
      Math.pow((path[i][0] - path[i-1][0]) * 111000, 2) +
      Math.pow((path[i][1] - path[i-1][1]) * 101000, 2)
    );
  }
  dist = Math.round(dist);
  const mins = Math.max(1, Math.round(dist / 80));

  const steps = [];
  if (!['Ground','Campus'].includes(fromDept.floor))
    steps.push(`Take the lift or staircase to Ground Floor from ${fromDept.floor} Floor`);
  steps.push(`Exit ${fromDept.name} and head to the nearest internal road`);
  if (dist > 300) steps.push(`Follow the main campus road heading ${toDept.lat > fromDept.lat ? 'north' : 'south'} (~${dist}m)`);
  else steps.push(`Walk along the internal pathway to ${toDept.name} (~${dist}m)`);
  if (!['Ground','Campus'].includes(toDept.floor))
    steps.push(`Take the lift or staircase to ${toDept.floor} Floor`);
  steps.push(`Arrive at ${toDept.name}`);

  return { steps, dist, mins };
}

// ── Main Component ───────────────────────────────────────────────
export default function MapPage() {
  const [sp] = useSearchParams();
  const initQ  = sp.get('q') || '';
  const isMobile = useIsMobile();

  const [search, setSearch]     = useState('');
  const [results, setResults]   = useState([]);
  const [selected, setSelected] = useState(null);
  const [flyTo, setFlyTo]       = useState(null);
  const [flyZoom, setFlyZoom]   = useState(18);
  const [buggies, setBuggies]   = useState([]);
  const [userPos, setUserPos]   = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle');
  const [showBuggies, setShowBuggies] = useState(true);
  const [showStops,   setShowStops]   = useState(true);
  const [filterFloor, setFilterFloor] = useState('All');
  const [fromDept, setFromDept] = useState(null);
  const [toDept,   setToDept]   = useState(null);
  const [routePath, setRoutePath]   = useState([]);
  const [directions, setDirections] = useState(null);
  const [pickFor, setPickFor]   = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const wsRef   = useRef(null);
  const watchRef = useRef(null);

  // Auto-select from ?q= param
  useEffect(() => {
    if (!initQ) return;
    const q = initQ.toLowerCase();
    const m = CAMPUS_DEPARTMENTS.find(d =>
      d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
    );
    if (m) { setSelected(m); setFlyTo([m.lat, m.lng]); setFlyZoom(18); setSearch(m.name); }
  }, [initQ]);

  // Load buggies + WS
  useEffect(() => {
    api.get('/buggy/live').then(r => setBuggies(r.data)).catch(() => {});
    try {
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const host  = process.env.REACT_APP_API_URL
        ? process.env.REACT_APP_API_URL.replace(/^https?:\/\//, '')
        : `${window.location.hostname}:4000`;
      const ws = new WebSocket(`${proto}://${host}/ws`);
      wsRef.current = ws;
      ws.onmessage = e => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === 'BUGGY_UPDATE')
            setBuggies(p => p.map(b => b.id === msg.buggy_id ? { ...b, ...msg } : b));
        } catch {}
      };
      ws.onerror = () => {};
      return () => ws.close();
    } catch {}
  }, []);

  // GPS
  function startGPS() {
    if (!navigator.geolocation) { setGpsStatus('error'); return; }
    setGpsStatus('loading');
    watchRef.current = navigator.geolocation.watchPosition(
      pos => { setGpsStatus('active'); setUserPos([pos.coords.latitude, pos.coords.longitude]); },
      ()  => setGpsStatus('error'),
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
  }
  function stopGPS() {
    if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    setGpsStatus('idle'); setUserPos(null);
  }
  useEffect(() => () => { if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current); }, []);

  // Search
  useEffect(() => {
    if (search.length < 2) { setResults([]); return; }
    const q = search.toLowerCase();
    setResults(CAMPUS_DEPARTMENTS.filter(d =>
      d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
    ).slice(0, 8));
  }, [search]);

  function selectDept(d) {
    if (pickFor === 'from') { setFromDept(d); setPickFor(null); setSearch(''); setResults([]); return; }
    if (pickFor === 'to')   { setToDept(d);   setPickFor(null); setSearch(''); setResults([]); return; }
    setSelected(d); setFlyTo([d.lat, d.lng]); setFlyZoom(18);
    setSearch(d.name); setResults([]);
    if (isMobile) setPanelOpen(false);
  }

  function calcRoute() {
    if (!fromDept || !toDept) return;
    const path = buildRoadRoute(fromDept, toDept);
    setRoutePath(path);
    setDirections(buildDirections(fromDept, toDept, path));
    setFlyTo([fromDept.lat, fromDept.lng]); setFlyZoom(17);
  }

  function clearRoute() { setFromDept(null); setToDept(null); setRoutePath([]); setDirections(null); }

  const floors  = ['All', 'Ground', 'Campus'];
  const depts   = CAMPUS_DEPARTMENTS.filter(d => filterFloor === 'All' || d.floor === filterFloor);
  const buggyColor = { idle:'#2E7D32', en_route:'#1565C0', charging:'#B8860B', maintenance:'#C62828', offline:'#607D8B' };

  // ── SIDEBAR CONTENT ──────────────────────────────────────────
  const sidebarContent = (
    <>
      {/* Search */}
      <div style={{ padding:'10px', borderBottom:'1px solid var(--border)', position:'relative' }}>
        {pickFor && (
          <div style={{ background:'#FFF8E1', border:'1px solid #FFE082', borderRadius:6, padding:'6px 10px', marginBottom:7, fontSize:'0.76rem', color:'#B8860B', fontWeight:700, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span>Select {pickFor === 'from' ? 'start' : 'destination'} from map or list</span>
            <button onClick={() => setPickFor(null)} style={{ background:'none', border:'none', color:'#B8860B', cursor:'pointer', fontWeight:900, fontSize:16, lineHeight:1 }}>×</button>
          </div>
        )}
        <div style={{ position:'relative' }}>
          <svg style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)', pointerEvents:'none' }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search buildings, departments..."
            style={{ width:'100%', padding:'9px 28px 9px 30px', border:'1.5px solid var(--border)', borderRadius:7, fontSize:'16px', outline:'none', background:'var(--surface-2)', color:'var(--text)' }}
          />
          {search && <button onClick={() => { setSearch(''); setResults([]); setSelected(null); }} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:18, lineHeight:1 }}>×</button>}
        </div>
        {results.length > 0 && (
          <div style={{ position:'absolute', left:10, right:10, top:pickFor?90:54, zIndex:9999, background:'#fff', border:'1px solid var(--border)', borderRadius:8, boxShadow:'var(--shadow-lg)', maxHeight:220, overflowY:'auto' }}>
            {results.map(r => (
              <button key={r.code} onClick={() => selectDept(r)} style={{ display:'flex', alignItems:'center', gap:9, width:'100%', padding:'9px 12px', background:'none', border:'none', borderBottom:'1px solid var(--border)', cursor:'pointer', textAlign:'left' }}>
                <div style={{ width:20, height:20, borderRadius:'50%', background:CAT_COLOR[r.category]||'#888', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:800, flexShrink:0 }}>{r.num}</div>
                <div>
                  <div style={{ fontSize:'0.86rem', fontWeight:600, color:'var(--text)' }}>{r.name}</div>
                  <div style={{ fontSize:'0.72rem', color:'var(--text-muted)' }}>{r.category}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Route Planner */}
      <div style={{ padding:'10px 12px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
          <span style={{ fontWeight:800, fontSize:'0.82rem', color:'var(--text)' }}>Route Planner</span>
          {(fromDept||toDept) && <button onClick={clearRoute} style={{ background:'none', border:'none', color:'var(--red)', fontSize:'0.74rem', fontWeight:700, cursor:'pointer' }}>Clear</button>}
        </div>
        <button onClick={() => { setPickFor('from'); setSearch(''); setResults([]); }} style={{
          display:'block', width:'100%', padding:'9px 10px', marginBottom:6,
          border:`1.5px solid ${fromDept ? '#2E7D32' : 'var(--border)'}`,
          borderRadius:7, background: fromDept ? '#E8F5E9' : '#fff',
          textAlign:'left', fontSize:'0.84rem', cursor:'pointer',
          fontWeight: fromDept ? 700 : 400, color: fromDept ? '#1B5E20' : 'var(--text-muted)'
        }}>
          {fromDept ? `From: ${fromDept.name}` : 'Select start location...'}
        </button>
        <button onClick={() => { setPickFor('to'); setSearch(''); setResults([]); }} style={{
          display:'block', width:'100%', padding:'9px 10px', marginBottom:8,
          border:`1.5px solid ${toDept ? '#C62828' : 'var(--border)'}`,
          borderRadius:7, background: toDept ? '#FFEBEE' : '#fff',
          textAlign:'left', fontSize:'0.84rem', cursor:'pointer',
          fontWeight: toDept ? 700 : 400, color: toDept ? '#B71C1C' : 'var(--text-muted)'
        }}>
          {toDept ? `To: ${toDept.name}` : 'Select destination...'}
        </button>
        <button onClick={calcRoute} disabled={!fromDept || !toDept} style={{
          width:'100%', padding:'10px', background: fromDept&&toDept ? 'var(--navy)' : 'var(--border)',
          color: fromDept&&toDept ? '#fff' : 'var(--text-muted)',
          border:'none', borderRadius:7, fontWeight:700, fontSize:'0.86rem',
          cursor: fromDept&&toDept ? 'pointer' : 'not-allowed',
        }}>
          Get Directions
        </button>

        {/* Directions panel */}
        {directions && (
          <div style={{ marginTop:10, background:'#fff', border:'1px solid var(--border)', borderRadius:8, overflow:'hidden' }}>
            <div style={{ background:'var(--navy)', color:'#fff', padding:'8px 11px', fontSize:'0.78rem', fontWeight:700, display:'flex', gap:12 }}>
              <span>{directions.dist}m</span>
              <span>~{directions.mins} min walk</span>
            </div>
            <div style={{ padding:'8px 10px' }}>
              {directions.steps.map((step, i) => (
                <div key={i} style={{ display:'flex', gap:7, marginBottom:7, alignItems:'flex-start' }}>
                  <div style={{ width:20, height:20, borderRadius:'50%', background:'var(--blue-light)', color:'var(--blue)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.68rem', fontWeight:900, flexShrink:0, marginTop:1 }}>{i+1}</div>
                  <span style={{ fontSize:'0.78rem', color:'var(--text-2)', lineHeight:1.5 }}>{step}</span>
                </div>
              ))}
              <div style={{ marginTop:6, padding:'6px 8px', background:'#E8F5E9', borderRadius:5, fontSize:'0.76rem', color:'#1B5E20', fontWeight:700 }}>
                Destination: {toDept?.name}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* GPS */}
      <div style={{ padding:'8px 12px', borderBottom:'1px solid var(--border)' }}>
        <button onClick={gpsStatus==='active' ? stopGPS : startGPS} style={{
          width:'100%', padding:'9px',
          border:`1.5px solid ${gpsStatus==='active'?'#2E7D32':gpsStatus==='error'?'var(--red)':'var(--border)'}`,
          borderRadius:7,
          background: gpsStatus==='active' ? '#E8F5E9' : gpsStatus==='error' ? '#FFEBEE' : '#fff',
          color: gpsStatus==='active' ? '#1B5E20' : gpsStatus==='error' ? 'var(--red)' : 'var(--text-2)',
          fontWeight:700, fontSize:'0.82rem', cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center', gap:7,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
          {gpsStatus==='loading' ? 'Getting location...' :
           gpsStatus==='active'  ? 'GPS Active — click to stop' :
           gpsStatus==='error'   ? 'GPS unavailable' : 'Show My Location'}
        </button>
      </div>

      {/* Floor filter */}
      <div style={{ padding:'7px 12px', borderBottom:'1px solid var(--border)', display:'flex', gap:6, flexWrap:'wrap' }}>
        {floors.map(f => (
          <button key={f} onClick={() => setFilterFloor(f)} style={{
            padding:'4px 11px', borderRadius:20, border:'1px solid var(--border)', fontSize:'0.74rem',
            background: filterFloor===f ? 'var(--navy)' : 'var(--surface-2)',
            color: filterFloor===f ? '#fff' : 'var(--text-muted)',
            fontWeight: filterFloor===f ? 700 : 400, cursor:'pointer'
          }}>{f}</button>
        ))}
        <label style={{ display:'flex', alignItems:'center', gap:5, fontSize:'0.76rem', cursor:'pointer', marginLeft:'auto' }}>
          <input type="checkbox" checked={showStops} onChange={e => setShowStops(e.target.checked)} style={{ accentColor:'var(--navy)' }} />
          <span style={{ color:'var(--text-2)', fontWeight:500 }}>Stops</span>
        </label>
        <label style={{ display:'flex', alignItems:'center', gap:5, fontSize:'0.76rem', cursor:'pointer' }}>
          <input type="checkbox" checked={showBuggies} onChange={e => setShowBuggies(e.target.checked)} style={{ accentColor:'var(--navy)' }} />
          <span style={{ color:'var(--text-2)', fontWeight:500 }}>Buggies</span>
        </label>
      </div>

      {/* Selected building */}
      {selected && !pickFor && (
        <div style={{ margin:'8px 12px', background:'var(--blue-light)', border:'1px solid #90CAF9', borderRadius:8, padding:'10px 12px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
            <div>
              <div style={{ fontWeight:800, fontSize:'0.9rem', color:'var(--navy)' }}>{selected.name}</div>
              <div style={{ fontSize:'0.74rem', color:'var(--text-muted)', marginTop:2 }}>{selected.desc}</div>
            </div>
            <button onClick={() => setSelected(null)} style={{ background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:16, lineHeight:1, flexShrink:0, marginLeft:8 }}>×</button>
          </div>
          <div style={{ display:'flex', gap:7, marginTop:9 }}>
            <button onClick={() => { setFromDept(selected); setSelected(null); }} style={{ flex:1, padding:'6px', background:'#E8F5E9', border:'1px solid #A5D6A7', borderRadius:5, fontSize:'0.76rem', color:'#1B5E20', fontWeight:700, cursor:'pointer' }}>
              Set as Start
            </button>
            <button onClick={() => { setToDept(selected); setSelected(null); }} style={{ flex:1, padding:'6px', background:'#FFEBEE', border:'1px solid #EF9A9A', borderRadius:5, fontSize:'0.76rem', color:'#B71C1C', fontWeight:700, cursor:'pointer' }}>
              Set as Destination
            </button>
          </div>
        </div>
      )}

      {/* Building list */}
      <div style={{ flex:1, overflowY:'auto' }}>
        <div style={{ padding:'5px 12px 3px', fontSize:'0.66rem', fontWeight:800, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'.07em' }}>
          {depts.length} Locations
        </div>
        {depts.map(d => (
          <button key={d.code} onClick={() => selectDept(d)} style={{
            display:'flex', alignItems:'center', gap:9, width:'100%', padding:'8px 12px',
            background: selected?.code===d.code || fromDept?.code===d.code || toDept?.code===d.code ? 'var(--blue-light)' : 'transparent',
            border:'none', borderBottom:'1px solid var(--border)',
            borderLeft: selected?.code===d.code ? `3px solid var(--navy)` :
                        fromDept?.code===d.code  ? `3px solid #2E7D32` :
                        toDept?.code===d.code    ? `3px solid #C62828` : '3px solid transparent',
            cursor:'pointer', textAlign:'left',
          }}>
            <div style={{ width:22, height:22, borderRadius:'50%', background:CAT_COLOR[d.category]||'#888', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:800, flexShrink:0 }}>{d.num}</div>
            <div style={{ minWidth:0 }}>
              <div style={{ fontSize:'0.82rem', fontWeight:600, color:'var(--text)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{d.name}</div>
              <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{d.category}</div>
            </div>
          </button>
        ))}
      </div>
    </>
  );

  // ── RENDER ───────────────────────────────────────────────────
  return (
    <div style={{ display:'flex', flexDirection: isMobile ? 'column' : 'row', height: isMobile ? 'auto' : 'calc(100vh - 115px)' }}>

      {/* ── SIDEBAR ── */}
      {!isMobile && (
        <aside style={{ width:290, background:'#fff', borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', flexShrink:0, overflow:'hidden' }}>
          <div style={{ padding:'11px 14px', background:'var(--navy)', color:'#fff' }}>
            <div style={{ fontWeight:800, fontSize:'0.9rem' }}>Campus Map</div>
            <div style={{ fontSize:'0.65rem', opacity:.8, marginTop:1 }}>ESIC Medical College & Hospital, Kalaburagi</div>
          </div>
          {sidebarContent}
        </aside>
      )}

      {/* ── MAP ── */}
      <div style={{ flex:1, position:'relative', height: isMobile ? '60vh' : '100%', minHeight: isMobile ? 320 : 'auto' }}>
        <MapContainer
          center={CAMPUS_CENTER} zoom={17} minZoom={16} maxZoom={20}
          maxBounds={[[17.3185, 76.8680], [17.3265, 76.8775]]}
          maxBoundsViscosity={1.0}
          style={{ height:'100%', width:'100%', background:'#f0f0f0' }}
        >
          {/* Official 2D Campus Directory Map as base layer */}
          <ImageOverlay url="/campus-map.jpg" bounds={CAMPUS_BOUNDS} opacity={1} zIndex={1} />

          {flyTo && <FlyTo pos={flyTo} zoom={flyZoom} />}

          {/* Campus roads — semi-transparent, follow map roads */}
          {CAMPUS_ROADS.map((road, i) => (
            <Polyline key={`r${i}`} positions={road}
              pathOptions={{ color:'rgba(255,255,255,0)', weight:0 }} />
          ))}

          {/* Route — follows road network, bright blue */}
          {routePath.length > 1 && (
            <Polyline positions={routePath}
              pathOptions={{ color:'#1565C0', weight:5, opacity:.95, dashArray:'10 6', lineCap:'round', lineJoin:'round' }} />
          )}

          {/* Building markers — numbered circles */}
          {depts.map(d => {
            const isSel  = selected?.code === d.code;
            const isFrom = fromDept?.code === d.code;
            const isTo   = toDept?.code   === d.code;
            const hl     = isSel || isFrom || isTo;
            const color  = isFrom ? '#1B5E20' : isTo ? '#B71C1C' : CAT_COLOR[d.category] || '#607D8B';
            const ttCls  = isFrom ? 'tt-from' : isTo ? 'tt-to' : hl ? 'tt-hl' : 'tt-normal';
            return (
              <Marker key={d.code} position={[d.lat, d.lng]}
                icon={buildingPin(color, d.num, hl)}
                zIndexOffset={hl ? 1000 : 0}
                eventHandlers={{ click: () => selectDept(d) }}
              >
                <Tooltip permanent direction="top" offset={[0, hl ? -22 : -16]} className={ttCls} opacity={1}>
                  {isFrom ? 'FROM: ' : isTo ? 'TO: ' : ''}{d.name}
                </Tooltip>
              </Marker>
            );
          })}

          {/* E-Buggy stops — numbered blue circles */}
          {showStops && CAMPUS_STOPS.map(s => (
            <Marker key={s.code} position={[s.lat, s.lng]}
              icon={buildingPin('#0057B7', s.num, false)}
              zIndexOffset={200}
            >
              <Tooltip direction="bottom" offset={[0, 13]} className="tt-normal" opacity={1}>
                Stop {s.num}: {s.name}
              </Tooltip>
            </Marker>
          ))}

          {/* Live buggies */}
          {showBuggies && buggies.map(b => {
            const stop = CAMPUS_STOPS.find(s => s.code === b.current_stop_code);
            if (!stop) return null;
            const c = buggyColor[b.status] || '#607D8B';
            return (
              <Marker key={b.id} position={[stop.lat, stop.lng]}
                icon={buggyMarker(c)} zIndexOffset={2000}
              >
                <Tooltip direction="top" offset={[0, -16]} className="tt-hl" opacity={1}>
                  {b.name} · {b.battery_pct}% · {b.available_seats} seats · {b.status}
                </Tooltip>
              </Marker>
            );
          })}

          {/* User GPS */}
          {userPos && (
            <Marker position={userPos} icon={userMarker()} zIndexOffset={5000}>
              <Tooltip permanent direction="top" offset={[0,-10]} className="tt-hl" opacity={1}>
                You are here
              </Tooltip>
            </Marker>
          )}
        </MapContainer>

        {/* Campus label */}
        <div style={{ position:'absolute', top:10, left:'50%', transform:'translateX(-50%)', zIndex:900, background:'rgba(10,35,66,.88)', color:'#fff', borderRadius:20, padding:'5px 16px', fontSize:'0.74rem', fontWeight:700, whiteSpace:'nowrap', pointerEvents:'none', backdropFilter:'blur(4px)' }}>
          ESIC Medical College & Hospital Campus · Kalaburagi
        </div>

        {/* Legend — desktop only */}
        {!isMobile && (
          <div style={{ position:'absolute', bottom:16, right:16, zIndex:900, background:'rgba(10,20,38,.9)', borderRadius:10, padding:'10px 14px', color:'#fff', fontSize:'0.69rem', backdropFilter:'blur(4px)', border:'1px solid rgba(255,255,255,.1)', maxHeight:'50vh', overflowY:'auto' }}>
            <div style={{ fontWeight:800, marginBottom:7, color:'#90A4AE', textTransform:'uppercase', letterSpacing:'.07em' }}>Map Legend</div>
            {Object.entries(CAT_COLOR).map(([cat, col]) => (
              <div key={cat} style={{ display:'flex', alignItems:'center', gap:6, marginBottom:3 }}>
                <span style={{ width:9, height:9, borderRadius:'50%', background:col, flexShrink:0 }} />
                <span style={{ color:'#CFD8DC', textTransform:'capitalize' }}>{cat.replace('_',' ')}</span>
              </div>
            ))}
            <div style={{ marginTop:7, paddingTop:7, borderTop:'1px solid rgba(255,255,255,.12)' }}>
              <div style={{ display:'flex', gap:6, alignItems:'center', marginBottom:3 }}>
                <div style={{ width:16, height:16, borderRadius:'50%', background:'#0057B7', border:'2px solid #fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:8, color:'#fff', fontWeight:800, flexShrink:0 }}>1</div>
                <span style={{ color:'#90CAF9' }}>E-Buggy Stop</span>
              </div>
              <div style={{ display:'flex', gap:6, alignItems:'center', marginBottom:3 }}>
                <div style={{ width:14, height:14, borderRadius:'50%', background:'#2E7D32', border:'2px solid #fff', flexShrink:0 }} />
                <span style={{ color:'#A5D6A7' }}>Live Buggy</span>
              </div>
              <div style={{ display:'flex', gap:6, alignItems:'center', marginBottom:3 }}>
                <div style={{ width:14, height:14, borderRadius:'50%', background:'#1565C0', border:'3px solid #fff', flexShrink:0 }} />
                <span style={{ color:'#90CAF9' }}>Your Location</span>
              </div>
              <div style={{ display:'flex', gap:6, alignItems:'center', marginTop:4 }}>
                <div style={{ width:18, height:3, background:'#1565C0', borderRadius:2, flexShrink:0 }} />
                <span style={{ color:'#90CAF9' }}>Route</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── MOBILE BOTTOM PANEL ── */}
      {isMobile && (
        <div style={{ background:'#fff', borderTop:'1px solid var(--border)' }}>
          {/* Toggle header */}
          <button onClick={() => setPanelOpen(o => !o)} style={{
            width:'100%', padding:'11px 14px', background:'var(--navy)', color:'#fff',
            border:'none', cursor:'pointer', display:'flex', justifyContent:'space-between', alignItems:'center',
          }}>
            <span style={{ fontWeight:700, fontSize:'0.88rem' }}>
              {selected ? selected.name : fromDept && toDept ? `${fromDept.short || fromDept.name} → ${toDept.short || toDept.name}` : 'Campus Map'}
            </span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
              {panelOpen ? <path d="M18 15l-6-6-6 6"/> : <path d="M6 9l6 6 6-6"/>}
            </svg>
          </button>
          {panelOpen && (
            <div style={{ maxHeight:'50vh', overflowY:'auto', display:'flex', flexDirection:'column' }}>
              {sidebarContent}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
