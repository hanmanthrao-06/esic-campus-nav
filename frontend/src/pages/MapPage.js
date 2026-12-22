import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import useIsMobile from '../hooks/useIsMobile';

// ================================================================
// ESIC Campus Map — Image-based with Zoom & Pan
//
// The official 2D campus directory map already has numbered markers
// (1-17) printed on it, so we DON'T add extra numbered pins.
//
// Instead we show INVISIBLE clickable hotspots at each building
// and only show highlight borders when selected.
//
// Routes follow the actual grey road network visible in the map.
// ================================================================

// Building positions (px centres in 1040×585 campus area)
const BUILDINGS = [
  { num:1,  code:'MED_COL',    name:'ESIC Medical College & PGIMSR',      short:'Medical College',   px:388, py:437, color:'#1565C0', category:'college' },
  { num:2,  code:'HOSP_OPD',   name:'Main Hospital & OPD',                short:'Main Hospital',     px:598, py:437, color:'#E53935', category:'hospital' },
  { num:3,  code:'BLOOD_BANK', name:'ESIC Blood Bank Gulbarga',           short:'Blood Bank',        px:588, py:325, color:'#B71C1C', category:'blood_bank' },
  { num:4,  code:'DENTAL',     name:'Dental & Nursing College',           short:'Dental College',    px:878, py:265, color:'#AD1457', category:'dental' },
  { num:5,  code:'AUDITORIUM', name:'ESIC International Auditorium',      short:'Auditorium',        px:383, py:275, color:'#00838F', category:'amenity' },
  { num:6,  code:'ADMIN',      name:'Academic Administration Block',      short:'Admin Block',       px:128, py:452, color:'#6A1B9A', category:'admin' },
  { num:7,  code:'GIRLS_HST',  name:'Girls Hostel',                       short:'Girls Hostel',      px:878, py:183, color:'#EF8C00', category:'hostel' },
  { num:8,  code:'STAFF_PG',   name:'Staff Quarters / PG Resident Blocks',short:'PG Quarters',       px:128, py:118, color:'#EF8C00', category:'hostel' },
  { num:9,  code:'RESEARCH',   name:'Research Block',                     short:'Research Block',    px:567, py:265, color:'#1565C0', category:'college' },
  { num:10, code:'BOYS_HST',   name:'Boys Hostel',                        short:'Boys Hostel',       px:128, py:183, color:'#EF8C00', category:'hostel' },
  { num:11, code:'STAFF_QTR',  name:'Staff Quarters / Boys Hostel',       short:'Staff Quarters',    px:128, py:268, color:'#EF8C00', category:'hostel' },
  { num:12, code:'ACAD_RES',   name:'Academic Research Block',            short:'Academic Research', px:383, py:183, color:'#1565C0', category:'college' },
  { num:13, code:'DENTAL_2',   name:'Dental & Nursing College (Block 2)', short:'Dental Block 2',    px:815, py:350, color:'#AD1457', category:'dental' },
  { num:14, code:'DENTAL_3',   name:'Dental & Nursing College (Block 3)', short:'Dental Block 3',    px:878, py:350, color:'#AD1457', category:'dental' },
  { num:15, code:'SPORTS',     name:'Sports Ground & Court',              short:'Sports Ground',     px:618, py:183, color:'#2E7D32', category:'sports' },
  { num:16, code:'REHAB',      name:'Physiotherapy & Rehab Centre',       short:'Physio Centre',     px:128, py:350, color:'#00695C', category:'rehab' },
  { num:17, code:'SKILLS_LAB', name:'Clinical Skills & Simulation Lab',   short:'Skills Lab',        px:878, py:452, color:'#455A64', category:'skills_lab' },
];

// E-Buggy stops (small blue circles already on the map image)
const STOPS = [
  { num:1,  code:'BS01', name:'Main Gate South',    px:538, py:565 },
  { num:2,  code:'BS02', name:'Medical College',    px:388, py:487 },
  { num:3,  code:'BS03', name:'Main Hospital',      px:598, py:487 },
  { num:4,  code:'BS04', name:'Blood Bank',         px:588, py:375 },
  { num:5,  code:'BS05', name:'Auditorium',         px:383, py:365 },
  { num:6,  code:'BS06', name:'Admin / West Road',  px:230, py:487 },
  { num:7,  code:'BS07', name:'Girls Hostel',       px:878, py:233 },
  { num:8,  code:'BS08', name:'PG Staff Quarters',  px:128, py:150 },
  { num:9,  code:'BS09', name:'Boys Hostel North',  px:230, py:150 },
  { num:10, code:'BS10', name:'Staff Quarters',     px:128, py:233 },
  { num:11, code:'BS11', name:'Sports Junction',    px:618, py:233 },
  { num:12, code:'BS12', name:'Dental Area',        px:878, py:315 },
  { num:13, code:'BS13', name:'Clinical Skills',    px:878, py:487 },
  { num:14, code:'BS14', name:'Physio & Rehab',     px:230, py:375 },
];

// Road network — grey paths visible on the campus map
// Each segment defined as [x1,y1, x2,y2, ...]
const ROADS = [
  // Outer perimeter ring
  { id:'ring_south', pts:[18,565, 270,565, 538,565, 700,565, 990,565] },
  { id:'ring_north', pts:[18,100, 270,100, 538,100, 700,100, 990,100] },
  { id:'ring_west',  pts:[18,100, 18,220, 18,375, 18,490, 18,565] },
  { id:'ring_east',  pts:[990,100, 990,220, 990,375, 990,490, 990,565] },
  // Main N-S spines
  { id:'west_spine',   pts:[270,100, 270,150, 270,220, 270,375, 270,490, 270,565] },
  { id:'center_spine', pts:[538,100, 538,150, 538,220, 538,375, 538,490, 538,565] },
  { id:'east_spine',   pts:[760,100, 760,220, 760,315, 760,375, 760,490, 760,565] },
  // E-W crossroads
  { id:'ew_top',    pts:[18,150, 128,150, 230,150, 383,150, 538,150, 618,150, 760,150, 878,150, 990,150] },
  { id:'ew_upper',  pts:[18,220, 128,220, 230,220, 383,220, 538,220, 618,220, 760,220, 878,220, 990,220] },
  { id:'ew_middle', pts:[18,375, 128,375, 230,375, 383,375, 538,375, 588,375, 760,375, 815,375, 878,375, 990,375] },
  { id:'ew_lower',  pts:[18,490, 128,490, 230,490, 388,490, 538,490, 598,490, 760,490, 878,490, 990,490] },
  // Connectors / spurs
  { id:'blood_spur',  pts:[588,375, 588,340, 588,310] },
  { id:'research_sp', pts:[567,265, 567,220] },
  { id:'dental_sp',   pts:[815,375, 815,350, 815,315] },
];

// Build graph — nodes are road intersections / endpoints
function buildGraph() {
  const nodes = new Map();
  const edges = [];

  // Helper: get/create node
  function node(x, y) {
    const key = `${x},${y}`;
    if (!nodes.has(key)) nodes.set(key, { x, y, edges: [] });
    return nodes.get(key);
  }

  // Add road segments as edges
  ROADS.forEach(road => {
    const pts = road.pts;
    for (let i = 0; i < pts.length - 2; i += 2) {
      const x1 = pts[i], y1 = pts[i+1];
      const x2 = pts[i+2], y2 = pts[i+3];
      const n1 = node(x1, y1);
      const n2 = node(x2, y2);
      const dist = Math.hypot(x2-x1, y2-y1);
      n1.edges.push({ to: n2, dist });
      n2.edges.push({ to: n1, dist });
    }
  });

  return nodes;
}

const GRAPH = buildGraph();

// Dijkstra shortest path on road network
function findPath(fromPx, toPx) {
  // Snap from/to points to nearest road node
  function nearest(px, py) {
    let best = null, bestDist = Infinity;
    GRAPH.forEach(n => {
      const d = Math.hypot(n.x - px, n.y - py);
      if (d < bestDist) { bestDist = d; best = n; }
    });
    return best;
  }

  const start = nearest(fromPx.px, fromPx.py);
  const end   = nearest(toPx.px,   toPx.py);
  if (!start || !end) return [[fromPx.px, fromPx.py], [toPx.px, toPx.py]];

  // Dijkstra
  const dist = new Map();
  const prev = new Map();
  const q = [];
  GRAPH.forEach(n => {
    dist.set(n, Infinity);
    q.push(n);
  });
  dist.set(start, 0);

  while (q.length) {
    q.sort((a, b) => dist.get(a) - dist.get(b));
    const u = q.shift();
    if (u === end) break;
    u.edges.forEach(({ to, dist: d }) => {
      const alt = dist.get(u) + d;
      if (alt < dist.get(to)) {
        dist.set(to, alt);
        prev.set(to, u);
      }
    });
  }

  // Reconstruct path
  const path = [];
  let curr = end;
  while (curr) {
    path.unshift([curr.x, curr.y]);
    curr = prev.get(curr);
  }

  // Prepend building start, append building end
  if (path.length) {
    path.unshift([fromPx.px, fromPx.py]);
    path.push([toPx.px, toPx.py]);
  }

  return path.length ? path : [[fromPx.px, fromPx.py], [toPx.px, toPx.py]];
}

function getSteps(fromB, toB, path) {
  const dist = path.reduce((sum, pt, i) => {
    if (i === 0) return 0;
    return sum + Math.hypot(pt[0] - path[i-1][0], pt[1] - path[i-1][1]);
  }, 0);
  const meters = Math.round(dist * 0.67); // 1px ≈ 0.67m
  const mins   = Math.max(1, Math.round(meters / 80));
  return {
    dist: meters, mins,
    steps: [
      `Exit ${fromB.name}`,
      `Walk along the campus road network to ${toB.name} (~${meters}m)`,
      `Arrive at ${toB.name}`,
    ]
  };
}

export default function MapPage() {
  const [sp] = useSearchParams();
  const isMobile = useIsMobile();

  const [selected,   setSelected]   = useState(null);
  const [fromB,      setFromB]      = useState(null);
  const [toB,        setToB]        = useState(null);
  const [routePts,   setRoutePts]   = useState([]);
  const [directions, setDirections] = useState(null);
  const [pickFor,    setPickFor]    = useState(null);
  const [search,     setSearch]     = useState('');
  const [results,    setResults]    = useState([]);
  const [showStops,  setShowStops]  = useState(true);
  const [panelOpen,  setPanelOpen]  = useState(false);
  const [scale,      setScale]      = useState(1);
  const [offset,     setOffset]     = useState({ x: 0, y: 0 });
  const [dragging,   setDragging]   = useState(false);
  const [dragStart,  setDragStart]  = useState({ x: 0, y: 0 });

  const containerRef = useRef(null);
  const imgRef = useRef(null);

  // Auto-select from ?q=
  useEffect(() => {
    if (!sp.get('q')) return;
    const q = sp.get('q').toLowerCase();
    const m = BUILDINGS.find(b => b.name.toLowerCase().includes(q));
    if (m) setSelected(m);
  }, [sp]);

  // Search
  useEffect(() => {
    if (search.length < 2) { setResults([]); return; }
    const q = search.toLowerCase();
    setResults(BUILDINGS.filter(b => b.name.toLowerCase().includes(q) || b.category.includes(q)).slice(0, 8));
  }, [search]);

  function selectBuilding(b) {
    if (pickFor === 'from') { setFromB(b); setPickFor(null); setSearch(''); setResults([]); return; }
    if (pickFor === 'to')   { setToB(b);   setPickFor(null); setSearch(''); setResults([]); return; }
    setSelected(b);
    if (isMobile) setPanelOpen(true);
  }

  function calcRoute() {
    if (!fromB || !toB) return;
    const path = findPath(fromB, toB);
    setRoutePts(path);
    setDirections(getSteps(fromB, toB, path));
  }

  function clearRoute() {
    setFromB(null); setToB(null); setRoutePts([]); setDirections(null);
  }

  // Zoom & Pan
  function handleWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setScale(s => Math.max(1, Math.min(3, s * delta)));
  }

  function handleMouseDown(e) {
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  }

  function handleMouseMove(e) {
    if (!dragging) return;
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  }

  function handleMouseUp() {
    setDragging(false);
  }

  function resetView() {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }

  // Convert px to % on image
  function toStyle(px, py) {
    const left = ((px - 18) / 972 * 100).toFixed(3) + '%';
    const top  = ((py - 75) / 490 * 100).toFixed(3) + '%';
    return { position: 'absolute', left, top, transform: 'translate(-50%,-50%)' };
  }

  // Convert pixel points to SVG polyline
  function toSVGPoints(pts) {
    return pts.map(([x, y]) => {
      const px = (x - 18) / 972 * 100;
      const py = (y - 75) / 490 * 100;
      return `${px},${py}`;
    }).join(' ');
  }

  const sidePanel = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '11px 14px', background: 'var(--navy)', color: '#fff', flexShrink: 0 }}>
        <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>Campus Map</div>
        <div style={{ fontSize: '0.65rem', opacity: .8, marginTop: 1 }}>ESIC Medical College & Hospital, Kalaburagi</div>
      </div>

      {/* Search */}
      <div style={{ padding: '10px', borderBottom: '1px solid var(--border)', position: 'relative', flexShrink: 0 }}>
        {pickFor && (
          <div style={{ background: '#FFF8E1', border: '1px solid #FFE082', borderRadius: 6, padding: '6px 10px', marginBottom: 7, fontSize: '0.76rem', color: '#B8860B', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
            <span>Select {pickFor === 'from' ? 'start' : 'destination'}</span>
            <button onClick={() => setPickFor(null)} style={{ background: 'none', border: 'none', color: '#B8860B', cursor: 'pointer', fontWeight: 900, fontSize: 16, lineHeight: 1 }}>×</button>
          </div>
        )}
        <div style={{ position: 'relative' }}>
          <svg style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)' }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2.5"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search buildings..."
            style={{ width: '100%', padding: '9px 28px 9px 28px', border: '1.5px solid var(--border)', borderRadius: 7, fontSize: '16px', outline: 'none', background: 'var(--surface-2)', color: 'var(--text)' }}
          />
          {search && <button onClick={() => { setSearch(''); setResults([]); }} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>}
        </div>
        {results.length > 0 && (
          <div style={{ position: 'absolute', left: 10, right: 10, top: pickFor ? 96 : 52, zIndex: 9999, background: '#fff', border: '1px solid var(--border)', borderRadius: 8, boxShadow: 'var(--shadow-lg)', maxHeight: 220, overflowY: 'auto' }}>
            {results.map(r => (
              <button key={r.code} onClick={() => selectBuilding(r)} style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '9px 12px', background: 'none', border: 'none', borderBottom: '1px solid var(--border)', cursor: 'pointer', textAlign: 'left' }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: r.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 900, flexShrink: 0 }}>{r.num}</div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text)' }}>{r.name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{r.category.replace('_', ' ')}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Route Planner */}
      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', background: 'var(--surface-2)', flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--text)' }}>Route Planner</span>
          {(fromB || toB) && <button onClick={clearRoute} style={{ background: 'none', border: 'none', color: 'var(--red)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>Clear</button>}
        </div>
        <button onClick={() => { setPickFor('from'); setSearch(''); setResults([]); }} style={{ display: 'block', width: '100%', padding: '9px 10px', marginBottom: 6, border: `1.5px solid ${fromB ? '#2E7D32' : 'var(--border)'}`, borderRadius: 7, background: fromB ? '#E8F5E9' : '#fff', textAlign: 'left', fontSize: '0.84rem', cursor: 'pointer', fontWeight: fromB ? 700 : 400, color: fromB ? '#1B5E20' : 'var(--text-muted)' }}>
          {fromB ? `From: ${fromB.name}` : 'Select start location...'}
        </button>
        <button onClick={() => { setPickFor('to'); setSearch(''); setResults([]); }} style={{ display: 'block', width: '100%', padding: '9px 10px', marginBottom: 8, border: `1.5px solid ${toB ? '#C62828' : 'var(--border)'}`, borderRadius: 7, background: toB ? '#FFEBEE' : '#fff', textAlign: 'left', fontSize: '0.84rem', cursor: 'pointer', fontWeight: toB ? 700 : 400, color: toB ? '#B71C1C' : 'var(--text-muted)' }}>
          {toB ? `To: ${toB.name}` : 'Select destination...'}
        </button>
        <button onClick={calcRoute} disabled={!fromB || !toB} style={{ width: '100%', padding: '10px', background: fromB && toB ? 'var(--navy)' : 'var(--border)', color: fromB && toB ? '#fff' : 'var(--text-muted)', border: 'none', borderRadius: 7, fontWeight: 700, fontSize: '0.86rem', cursor: fromB && toB ? 'pointer' : 'not-allowed' }}>
          Get Directions
        </button>

        {directions && (
          <div style={{ marginTop: 10, background: '#fff', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{ background: 'var(--navy)', color: '#fff', padding: '8px 11px', fontSize: '0.78rem', fontWeight: 700, display: 'flex', gap: 12 }}>
              <span>{directions.dist}m</span><span>~{directions.mins} min walk</span>
            </div>
            <div style={{ padding: '8px 10px' }}>
              {directions.steps.map((step, i) => (
                <div key={i} style={{ display: 'flex', gap: 7, marginBottom: 7, alignItems: 'flex-start' }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'var(--blue-light)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.68rem', fontWeight: 900, flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-2)', lineHeight: 1.5 }}>{step}</span>
                </div>
              ))}
              <div style={{ marginTop: 6, padding: '6px 8px', background: '#E8F5E9', borderRadius: 5, fontSize: '0.76rem', color: '#1B5E20', fontWeight: 700 }}>
                Destination: {toB?.name}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stops toggle */}
      <div style={{ padding: '7px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.8rem', cursor: 'pointer', userSelect: 'none' }}>
          <input type="checkbox" checked={showStops} onChange={e => setShowStops(e.target.checked)} style={{ accentColor: 'var(--navy)', width: 14, height: 14 }} />
          <span style={{ color: 'var(--text-2)', fontWeight: 600 }}>Show E-Buggy Stops</span>
        </label>
      </div>

      {/* Selected info */}
      {selected && !pickFor && (
        <div style={{ margin: '8px', background: 'var(--blue-light)', border: '1px solid #90CAF9', borderRadius: 8, padding: '10px 12px', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: selected.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, flexShrink: 0, marginTop: 1 }}>{selected.num}</div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--navy)' }}>{selected.name}</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2, textTransform: 'capitalize' }}>{selected.category.replace('_', ' ')}</div>
              </div>
            </div>
            <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, lineHeight: 1, flexShrink: 0, marginLeft: 6 }}>×</button>
          </div>
          <div style={{ display: 'flex', gap: 7, marginTop: 9 }}>
            <button onClick={() => { setFromB(selected); setSelected(null); }} style={{ flex: 1, padding: '6px', background: '#E8F5E9', border: '1px solid #A5D6A7', borderRadius: 5, fontSize: '0.76rem', color: '#1B5E20', fontWeight: 700, cursor: 'pointer' }}>Set as Start</button>
            <button onClick={() => { setToB(selected); setSelected(null); }} style={{ flex: 1, padding: '6px', background: '#FFEBEE', border: '1px solid #EF9A9A', borderRadius: 5, fontSize: '0.76rem', color: '#B71C1C', fontWeight: 700, cursor: 'pointer' }}>Set as Destination</button>
          </div>
        </div>
      )}

      {/* Building list */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ padding: '5px 12px 3px', fontSize: '0.66rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.07em' }}>
          {BUILDINGS.length} Buildings
        </div>
        {BUILDINGS.map(b => (
          <button key={b.code} onClick={() => selectBuilding(b)} style={{
            display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '8px 12px',
            background: selected?.code === b.code || fromB?.code === b.code || toB?.code === b.code ? 'var(--blue-light)' : 'transparent',
            border: 'none', borderBottom: '1px solid var(--border)',
            borderLeft: selected?.code === b.code ? `3px solid var(--navy)` : fromB?.code === b.code ? `3px solid #2E7D32` : toB?.code === b.code ? `3px solid #C62828` : '3px solid transparent',
            cursor: 'pointer', textAlign: 'left',
          }}>
            <div style={{ width: 22, height: 22, borderRadius: '50%', background: b.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 900, flexShrink: 0 }}>{b.num}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.name}</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{b.category.replace('_', ' ')}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', height: isMobile ? 'auto' : 'calc(100vh - 115px)' }}>

      {/* Sidebar — desktop */}
      {!isMobile && (
        <aside style={{ width: 290, background: '#fff', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' }}>
          {sidePanel}
        </aside>
      )}

      {/* Map area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>

        {/* Zoom controls */}
        <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 100, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button onClick={() => setScale(s => Math.min(3, s * 1.2))} title="Zoom In" style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 20, fontWeight: 700, color: 'var(--text)', boxShadow: 'var(--shadow)' }}>+</button>
          <button onClick={() => setScale(s => Math.max(1, s * 0.8))} title="Zoom Out" style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 20, fontWeight: 700, color: 'var(--text)', boxShadow: 'var(--shadow)' }}>−</button>
          <button onClick={resetView} title="Reset View" style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 16, color: 'var(--text)', boxShadow: 'var(--shadow)' }}>⊙</button>
        </div>

        {/* Map container with pan & zoom */}
        <div
          ref={containerRef}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ flex: 1, overflow: 'hidden', background: '#1a2435', cursor: dragging ? 'grabbing' : 'grab', position: 'relative' }}
        >
          <div style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: 'center center',
            transition: dragging ? 'none' : 'transform 0.1s',
            position: 'relative',
            display: 'inline-block',
            width: '100%',
          }}>

            {/* Campus map image */}
            <img
              ref={imgRef}
              src="/campus-map.jpeg"
              alt="ESIC Campus Map"
              style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', pointerEvents: 'none' }}
              draggable={false}
            />

            {/* SVG overlay for route */}
            <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {routePts.length > 1 && (
                <>
                  <polyline
                    points={toSVGPoints(routePts)}
                    fill="none"
                    stroke="#1565C0"
                    strokeWidth="0.4"
                    strokeDasharray="1.2 0.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    opacity="0.95"
                  />
                  {/* Start/end dots */}
                  {fromB && (() => {
                    const [px, py] = toSVGPoints([[fromB.px, fromB.py]])[0].split(',').map(Number);
                    return <circle cx={px} cy={py} r="0.8" fill="#2E7D32" stroke="#fff" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />;
                  })()}
                  {toB && (() => {
                    const [px, py] = toSVGPoints([[toB.px, toB.py]])[0].split(',').map(Number);
                    return <circle cx={px} cy={py} r="0.8" fill="#C62828" stroke="#fff" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />;
                  })()}
                </>
              )}
            </svg>

            {/* Invisible clickable hotspots — NO extra numbered pins */}
            {BUILDINGS.map(b => {
              const isSel = selected?.code === b.code;
              const isFrom = fromB?.code === b.code;
              const isTo = toB?.code === b.code;
              const hl = isSel || isFrom || isTo;
              const pos = toStyle(b.px, b.py);

              return (
                <div key={b.code} style={{ ...pos, zIndex: hl ? 50 : 10 }}>
                  {/* Invisible clickable circle */}
                  <button
                    onClick={() => selectBuilding(b)}
                    title={`${b.num}. ${b.name}`}
                    style={{
                      width: 50, height: 50, borderRadius: '50%',
                      background: 'transparent',
                      border: hl ? `4px solid ${isFrom ? '#2E7D32' : isTo ? '#C62828' : '#1565C0'}` : 'none',
                      cursor: 'pointer', outline: 'none', padding: 0,
                      boxShadow: hl ? `0 0 0 6px ${isFrom ? 'rgba(46,125,50,.2)' : isTo ? 'rgba(198,40,40,.2)' : 'rgba(21,101,192,.2)'}` : 'none',
                      transition: 'all .2s',
                    }}
                  />
                  {/* Label when selected */}
                  {hl && (
                    <div style={{
                      position: 'absolute', bottom: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)',
                      background: isFrom ? 'rgba(27,94,32,.95)' : isTo ? 'rgba(183,28,28,.95)' : 'rgba(10,35,66,.92)',
                      color: '#fff', padding: '4px 10px', borderRadius: 5,
                      fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap',
                      boxShadow: '0 2px 8px rgba(0,0,0,.4)',
                      pointerEvents: 'none',
                    }}>
                      {isFrom ? 'FROM: ' : isTo ? 'TO: ' : ''}{b.num}. {b.short}
                    </div>
                  )}
                </div>
              );
            })}

            {/* E-Buggy stop markers (small overlays on the existing map circles) */}
            {showStops && STOPS.map(s => {
              const pos = toStyle(s.px, s.py);
              return (
                <div key={s.code} style={{ ...pos, zIndex: 5 }} title={`Stop ${s.num}: ${s.name}`}>
                  <div style={{
                    width: 24, height: 24, borderRadius: '50%',
                    border: '2px solid rgba(0,87,183,.6)',
                    background: 'rgba(0,87,183,.15)',
                    pointerEvents: 'none',
                  }} />
                </div>
              );
            })}

          </div>
        </div>

        {/* Mobile bottom panel */}
        {isMobile && (
          <div style={{ background: '#fff', borderTop: '1px solid var(--border)', maxHeight: panelOpen ? '55vh' : 'auto', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <button onClick={() => setPanelOpen(o => !o)} style={{ width: '100%', padding: '11px 14px', background: 'var(--navy)', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                {selected ? selected.name : fromB && toB ? `${fromB.short} → ${toB.short}` : 'Campus Map — Tap to search'}
              </span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
                {panelOpen ? <path d="M18 15l-6-6-6 6" /> : <path d="M6 9l6 6 6-6" />}
              </svg>
            </button>
            {panelOpen && <div style={{ flex: 1, overflowY: 'auto' }}>{sidePanel}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
