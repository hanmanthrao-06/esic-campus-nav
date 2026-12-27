import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import useIsMobile from '../hooks/useIsMobile';

// ================================================================
// ESIC Campus Navigation — Fixed coordinate system
//
// GROUND TRUTH: campus-map.jpeg is 1536 × 1024 px.
// ALL coordinates below are in that pixel space.
//
// SVG overlay uses viewBox="0 0 1536 1024" so every pixel
// coordinate maps 1-to-1 with the image — no conversion needed.
//
// HTML hotspot positioning uses:
//   left = x / 1536 * 100 %
//   top  = y / 1024 * 100 %
// ================================================================

const IMG_W = 1536;
const IMG_H = 1024;

// ── Building pixel centres (read from 1536×1024 image) ───────────
// These match the printed numbers on the campus directory map.
const BUILDINGS = [
  { num:1,  code:'MED_COL',    name:'ESIC Medical College & PGIMSR',       short:'Medical College',   px:580,  py:742,  color:'#1565C0', category:'college'    },
  { num:2,  code:'HOSP_OPD',   name:'Main Hospital & OPD',                  short:'Main Hospital',     px:886,  py:742,  color:'#E53935', category:'hospital'   },
  { num:3,  code:'BLOOD_BANK', name:'ESIC Blood Bank Gulbarga',             short:'Blood Bank',        px:871,  py:546,  color:'#B71C1C', category:'blood_bank' },
  { num:4,  code:'DENTAL',     name:'Dental & Nursing College',             short:'Dental College',    px:1307, py:452,  color:'#AD1457', category:'dental'     },
  { num:5,  code:'AUDITORIUM', name:'ESIC International Auditorium',        short:'Auditorium',        px:568,  py:469,  color:'#00838F', category:'amenity'    },
  { num:6,  code:'ADMIN',      name:'Academic Administration Block',         short:'Admin Block',       px:192,  py:776,  color:'#6A1B9A', category:'admin'      },
  { num:7,  code:'GIRLS_HST',  name:'Girls Hostel',                         short:'Girls Hostel',      px:1307, py:315,  color:'#EF8C00', category:'hostel'     },
  { num:8,  code:'STAFF_PG',   name:'Staff Quarters / PG Resident Blocks',  short:'PG Quarters',       px:192,  py:204,  color:'#EF8C00', category:'hostel'     },
  { num:9,  code:'RESEARCH',   name:'Research Block',                       short:'Research Block',    px:841,  py:452,  color:'#1565C0', category:'college'    },
  { num:10, code:'BOYS_HST',   name:'Boys Hostel',                          short:'Boys Hostel',       px:192,  py:315,  color:'#EF8C00', category:'hostel'     },
  { num:11, code:'STAFF_QTR',  name:'Staff Quarters / Boys Hostel',         short:'Staff Quarters',    px:192,  py:460,  color:'#EF8C00', category:'hostel'     },
  { num:12, code:'ACAD_RES',   name:'Academic Research Block',              short:'Academic Research', px:568,  py:315,  color:'#1565C0', category:'college'    },
  { num:13, code:'DENTAL_2',   name:'Dental & Nursing College (Block 2)',   short:'Dental Block 2',    px:1211, py:597,  color:'#AD1457', category:'dental'     },
  { num:14, code:'DENTAL_3',   name:'Dental & Nursing College (Block 3)',   short:'Dental Block 3',    px:1307, py:597,  color:'#AD1457', category:'dental'     },
  { num:15, code:'SPORTS',     name:'Sports Ground & Court',                short:'Sports Ground',     px:923,  py:315,  color:'#2E7D32', category:'sports'     },
  { num:16, code:'REHAB',      name:'Physiotherapy & Rehab Centre',         short:'Physio Centre',     px:192,  py:597,  color:'#00695C', category:'rehab'      },
  { num:17, code:'SKILLS_LAB', name:'Clinical Skills & Simulation Lab',     short:'Skills Lab',        px:1307, py:776,  color:'#455A64', category:'skills_lab' },
];

// ── E-Buggy stops (1536×1024 px) ─────────────────────────────────
const STOPS = [
  { num:1,  code:'BS01', name:'Main Gate South',    px:797,  py:947  },
  { num:2,  code:'BS02', name:'Medical College',    px:580,  py:836  },
  { num:3,  code:'BS03', name:'Main Hospital',      px:886,  py:836  },
  { num:4,  code:'BS04', name:'Blood Bank',         px:871,  py:631  },
  { num:5,  code:'BS05', name:'Auditorium',         px:568,  py:631  },
  { num:6,  code:'BS06', name:'Admin / West Road',  px:398,  py:836  },
  { num:7,  code:'BS07', name:'Girls Hostel',       px:1307, py:409  },
  { num:8,  code:'BS08', name:'PG Staff Quarters',  px:192,  py:264  },
  { num:9,  code:'BS09', name:'Boys Hostel North',  px:398,  py:264  },
  { num:10, code:'BS10', name:'Staff Quarters',     px:192,  py:375  },
  { num:11, code:'BS11', name:'Sports Junction',    px:923,  py:375  },
  { num:12, code:'BS12', name:'Dental Area',        px:1307, py:546  },
  { num:13, code:'BS13', name:'Clinical Skills',    px:1307, py:836  },
  { num:14, code:'BS14', name:'Physio & Rehab',     px:398,  py:631  },
];

// ================================================================
// ROAD NETWORK — coordinates in 1536×1024 pixel space
//
// The campus map shows a clear grid-like road network:
//   • Outer perimeter ring
//   • 2 internal N-S spines  (x≈398, x≈797, x≈1122)
//   • 3 internal E-W roads   (y≈264, y≈375, y≈631, y≈836)
//   • Short spurs to buildings
//
// Every ROADS entry is an ordered list of [x,y] waypoints.
// Dijkstra builds a node-edge graph from consecutive pairs.
// ================================================================
const ROADS = [
  // ── Outer perimeter ──────────────────────────────────────────
  { id:'ring_south', pts:[[ 29,947],[398,947],[797,947],[1122,947],[1447,947]] },
  { id:'ring_north', pts:[[ 29,179],[398,179],[797,179],[1122,179],[1447,179]] },
  { id:'ring_west',  pts:[[ 29,179],[ 29,264],[ 29,375],[ 29,631],[ 29,836],[ 29,947]] },
  { id:'ring_east',  pts:[[1447,179],[1447,264],[1447,375],[1447,631],[1447,836],[1447,947]] },

  // ── N-S spine roads ───────────────────────────────────────────
  { id:'spine_west',   pts:[[398,179],[398,264],[398,375],[398,631],[398,836],[398,947]] },
  { id:'spine_center', pts:[[797,179],[797,264],[797,375],[797,631],[797,836],[797,947]] },
  { id:'spine_east',   pts:[[1122,179],[1122,264],[1122,375],[1122,631],[1122,836],[1122,947]] },

  // ── E-W cross roads ───────────────────────────────────────────
  { id:'ew_top',    pts:[[ 29,264],[192,264],[398,264],[568,264],[797,264],[923,264],[1122,264],[1307,264],[1447,264]] },
  { id:'ew_upper',  pts:[[ 29,375],[192,375],[398,375],[568,375],[797,375],[923,375],[1122,375],[1307,375],[1447,375]] },
  { id:'ew_middle', pts:[[ 29,631],[192,631],[398,631],[568,631],[797,631],[871,631],[1122,631],[1211,631],[1307,631],[1447,631]] },
  { id:'ew_lower',  pts:[[ 29,836],[192,836],[398,836],[580,836],[797,836],[886,836],[1122,836],[1307,836],[1447,836]] },

  // ── Short spurs connecting buildings to the nearest road ──────
  // Blood bank: drops south from ew_upper at x=871 to building at y=546
  { id:'spur_blood',    pts:[[871,631],[871,580],[871,546]] },
  // Research block: drops south from ew_top at x=841 to y=452
  { id:'spur_research', pts:[[797,375],[841,375],[841,452]] },
  // Dental block 2 (B13): connects x=1211 between ew_middle and ew_upper
  { id:'spur_dental2',  pts:[[1211,631],[1211,597]] },
  // Dental blocks 3+4+7 on east side: x=1307 between ew_top and ew_middle
  { id:'spur_dental_e', pts:[[1307,375],[1307,409],[1307,452],[1307,546],[1307,597],[1307,631]] },
  // Admin block: spur from ew_lower at x=192 going to y=776
  { id:'spur_admin',    pts:[[192,836],[192,776]] },
  // Medical college: spur from ew_lower at x=580 going to y=742
  { id:'spur_medcol',   pts:[[580,836],[580,742]] },
  // Hospital: spur from ew_lower at x=886 going to y=742
  { id:'spur_hospital', pts:[[886,836],[886,742]] },
  // Skills lab (B17): spur from ew_lower at x=1307 going to y=776
  { id:'spur_skills',   pts:[[1307,836],[1307,776]] },
  // Auditorium: spur from ew_middle at x=568 going up to y=469
  { id:'spur_auditorium',pts:[[568,631],[568,469]] },
  // Sports (B15): spur from ew_upper at x=923 going up to y=315
  { id:'spur_sports',   pts:[[923,375],[923,315]] },
  // Girls hostel (B7): already covered by spur_dental_e x=1307,y=315
  { id:'spur_girls',    pts:[[1307,264],[1307,315]] },
  // Boys hostel (B10): spur from ew_top at x=192 going to y=315
  { id:'spur_boys',     pts:[[192,264],[192,315]] },
  // Staff qtrs (B11): spur from ew_upper at x=192 going to y=460
  { id:'spur_staff',    pts:[[192,375],[192,460]] },
  // Rehab (B16): spur from ew_middle at x=192 going to y=597
  { id:'spur_rehab',    pts:[[192,631],[192,597]] },
  // PG quarters (B8): spur from ew_top at x=192 going to y=204
  { id:'spur_pg',       pts:[[192,264],[192,204]] },
  // Academic research (B12): spur from ew_top at x=568 going to y=315
  { id:'spur_acadres',  pts:[[568,264],[568,315]] },
  // Dental B4 (top-right): spur from ew_top at x=1307 going to y=452
  { id:'spur_dental4',  pts:[[1307,264],[1307,315],[1307,375],[1307,452]] },
];

// ── Build Dijkstra graph from road segments ───────────────────────
function buildGraph() {
  const nodes = new Map();

  function getNode(x, y) {
    const key = `${x},${y}`;
    if (!nodes.has(key)) nodes.set(key, { x, y, edges: [] });
    return nodes.get(key);
  }

  ROADS.forEach(road => {
    const pts = road.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const n1 = getNode(x1, y1);
      const n2 = getNode(x2, y2);
      const dist = Math.hypot(x2 - x1, y2 - y1);
      n1.edges.push({ to: n2, dist });
      n2.edges.push({ to: n1, dist });
    }
  });

  return nodes;
}

const GRAPH = buildGraph();

// ── Dijkstra: returns array of [x,y] pixel points ────────────────
function findPath(fromB, toB) {
  // Find the nearest graph node to a given pixel point
  function snapToGraph(px, py) {
    let best = null;
    let bestDist = Infinity;
    GRAPH.forEach(n => {
      const d = Math.hypot(n.x - px, n.y - py);
      if (d < bestDist) { bestDist = d; best = n; }
    });
    return best;
  }

  const startNode = snapToGraph(fromB.px, fromB.py);
  const endNode   = snapToGraph(toB.px,   toB.py);

  if (!startNode || !endNode || startNode === endNode) {
    return [[fromB.px, fromB.py], [toB.px, toB.py]];
  }

  // Standard Dijkstra with a simple sorted array (graph is small)
  const dist = new Map();
  const prev = new Map();
  const visited = new Set();
  const queue = [];

  GRAPH.forEach(n => {
    dist.set(n, Infinity);
    prev.set(n, null);
  });
  dist.set(startNode, 0);
  queue.push(startNode);

  while (queue.length > 0) {
    // Pick node with minimum distance
    queue.sort((a, b) => dist.get(a) - dist.get(b));
    const u = queue.shift();

    if (visited.has(u)) continue;
    visited.add(u);

    if (u === endNode) break;

    for (const { to, dist: edgeDist } of u.edges) {
      if (visited.has(to)) continue;
      const alt = dist.get(u) + edgeDist;
      if (alt < dist.get(to)) {
        dist.set(to, alt);
        prev.set(to, u);
        queue.push(to);
      }
    }
  }

  // Reconstruct path from endNode back to startNode
  const roadPath = [];
  let curr = endNode;
  while (curr !== null) {
    roadPath.unshift([curr.x, curr.y]);
    curr = prev.get(curr);
    if (curr === undefined) break;
  }

  // If no road path was found (disconnected graph), return straight line
  if (roadPath.length < 2) {
    return [[fromB.px, fromB.py], [toB.px, toB.py]];
  }

  // Prepend building entrance and append destination entrance
  // so the route starts/ends exactly at the building marker
  return [[fromB.px, fromB.py], ...roadPath, [toB.px, toB.py]];
}

// ── Direction text from road path ────────────────────────────────
function getDirections(fromB, toB, path) {
  const totalPx = path.reduce((sum, pt, i) => {
    if (i === 0) return 0;
    return sum + Math.hypot(pt[0] - path[i - 1][0], pt[1] - path[i - 1][1]);
  }, 0);
  // 1 px ≈ 0.44 m at this image scale (1536px ≈ 670m across ~65-acre campus)
  const meters = Math.round(totalPx * 0.44);
  const mins   = Math.max(1, Math.round(meters / 80));
  return {
    dist: meters,
    mins,
    steps: [
      `Start at ${fromB.name}`,
      `Follow the campus road network (${meters} m)`,
      `Arrive at ${toB.name}`,
    ],
  };
}

// ── Coordinate helpers ────────────────────────────────────────────
// Position an HTML element at (px, py) in the 1536×1024 image.
// The image is rendered as width:100%, height:auto.
function toPercent(px, py) {
  return {
    position: 'absolute',
    left: `${(px / IMG_W * 100).toFixed(4)}%`,
    top:  `${(py / IMG_H * 100).toFixed(4)}%`,
    transform: 'translate(-50%, -50%)',
  };
}

// Convert an array of [x,y] pixel points to SVG polyline points string.
// SVG uses viewBox="0 0 1536 1024" so raw pixel coords work directly.
function toSVGPoints(pts) {
  return pts.map(([x, y]) => `${x},${y}`).join(' ');
}

// ── Main component ────────────────────────────────────────────────
export default function MapPage() {
  const [sp] = useSearchParams();
  const isMobile = useIsMobile();

  const [selected,    setSelected]    = useState(null);
  const [fromB,       setFromB]       = useState(null);
  const [toB,         setToB]         = useState(null);
  const [routePts,    setRoutePts]    = useState([]);
  const [directions,  setDirections]  = useState(null);
  const [pickFor,     setPickFor]     = useState(null);
  const [search,      setSearch]      = useState('');
  const [results,     setResults]     = useState([]);
  const [showStops,   setShowStops]   = useState(true);
  const [panelOpen,   setPanelOpen]   = useState(true);
  const [scale,       setScale]       = useState(1);
  const [offset,      setOffset]      = useState({ x: 0, y: 0 });
  const [dragging,    setDragging]    = useState(false);
  const [dragStart,   setDragStart]   = useState({ x: 0, y: 0 });

  const containerRef = useRef(null);

  // Auto-select from ?q= URL param
  useEffect(() => {
    const q = sp.get('q');
    if (!q) return;
    const ql = q.toLowerCase();
    const m = BUILDINGS.find(b => b.name.toLowerCase().includes(ql) || b.code.toLowerCase() === ql);
    if (m) setSelected(m);
  }, [sp]);

  // Live search
  useEffect(() => {
    if (search.length < 2) { setResults([]); return; }
    const q = search.toLowerCase();
    setResults(
      BUILDINGS.filter(b =>
        b.name.toLowerCase().includes(q) ||
        b.category.includes(q) ||
        String(b.num) === q
      ).slice(0, 8)
    );
  }, [search]);

  function selectBuilding(b) {
    if (pickFor === 'from') {
      setFromB(b); setPickFor(null); setSearch(''); setResults([]);
      return;
    }
    if (pickFor === 'to') {
      setToB(b); setPickFor(null); setSearch(''); setResults([]);
      return;
    }
    setSelected(b);
    if (isMobile) setPanelOpen(true);
  }

  function calcRoute() {
    if (!fromB || !toB) return;
    const path = findPath(fromB, toB);
    setRoutePts(path);
    setDirections(getDirections(fromB, toB, path));
  }

  function clearRoute() {
    setFromB(null); setToB(null); setRoutePts([]); setDirections(null);
  }

  // ── Zoom / Pan handlers ─────────────────────────────────────────
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    setScale(s => Math.max(1, Math.min(4, s * factor)));
  }, []);

  function handleMouseDown(e) {
    if (e.button !== 0) return;
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  }

  function handleMouseMove(e) {
    if (!dragging) return;
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  }

  function handleMouseUp() { setDragging(false); }

  function resetView() { setScale(1); setOffset({ x: 0, y: 0 }); }

  // Attach wheel listener with { passive: false } so preventDefault works
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // ── Side panel ──────────────────────────────────────────────────
  const sidePanel = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '11px 14px', background: 'var(--navy)', color: '#fff', flexShrink: 0 }}>
        <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>Campus Map</div>
        <div style={{ fontSize: '0.65rem', opacity: 0.8, marginTop: 1 }}>ESIC Medical College & Hospital, Kalaburagi</div>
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
          <svg style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)' }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search buildings..."
            style={{ width: '100%', padding: '9px 28px', border: '1.5px solid var(--border)', borderRadius: 7, fontSize: '16px', outline: 'none', background: 'var(--surface-2)', color: 'var(--text)' }}
          />
          {search && (
            <button onClick={() => { setSearch(''); setResults([]); }} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
          )}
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
          {(fromB || toB) && (
            <button onClick={clearRoute} style={{ background: 'none', border: 'none', color: 'var(--red)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>Clear</button>
          )}
        </div>
        <button
          onClick={() => { setPickFor('from'); setSearch(''); setResults([]); }}
          style={{ display: 'block', width: '100%', padding: '9px 10px', marginBottom: 6, border: `1.5px solid ${fromB ? '#2E7D32' : 'var(--border)'}`, borderRadius: 7, background: fromB ? '#E8F5E9' : '#fff', textAlign: 'left', fontSize: '0.84rem', cursor: 'pointer', fontWeight: fromB ? 700 : 400, color: fromB ? '#1B5E20' : 'var(--text-muted)' }}
        >
          {fromB ? `From: ${fromB.name}` : 'Select start location...'}
        </button>
        <button
          onClick={() => { setPickFor('to'); setSearch(''); setResults([]); }}
          style={{ display: 'block', width: '100%', padding: '9px 10px', marginBottom: 8, border: `1.5px solid ${toB ? '#C62828' : 'var(--border)'}`, borderRadius: 7, background: toB ? '#FFEBEE' : '#fff', textAlign: 'left', fontSize: '0.84rem', cursor: 'pointer', fontWeight: toB ? 700 : 400, color: toB ? '#B71C1C' : 'var(--text-muted)' }}
        >
          {toB ? `To: ${toB.name}` : 'Select destination...'}
        </button>
        <button
          onClick={calcRoute}
          disabled={!fromB || !toB}
          style={{ width: '100%', padding: '10px', background: fromB && toB ? 'var(--navy)' : 'var(--border)', color: fromB && toB ? '#fff' : 'var(--text-muted)', border: 'none', borderRadius: 7, fontWeight: 700, fontSize: '0.86rem', cursor: fromB && toB ? 'pointer' : 'not-allowed' }}
        >
          Get Directions
        </button>

        {directions && (
          <div style={{ marginTop: 10, background: '#fff', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{ background: 'var(--navy)', color: '#fff', padding: '8px 11px', fontSize: '0.78rem', fontWeight: 700, display: 'flex', gap: 12 }}>
              <span>{directions.dist} m</span><span>~{directions.mins} min walk</span>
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

      {/* E-Buggy stops toggle */}
      <div style={{ padding: '7px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.8rem', cursor: 'pointer', userSelect: 'none' }}>
          <input type="checkbox" checked={showStops} onChange={e => setShowStops(e.target.checked)} style={{ accentColor: 'var(--navy)', width: 14, height: 14 }} />
          <span style={{ color: 'var(--text-2)', fontWeight: 600 }}>Show E-Buggy Stops</span>
        </label>
      </div>

      {/* Selected building info */}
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
          <button
            key={b.code}
            onClick={() => selectBuilding(b)}
            style={{
              display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '8px 12px',
              background: selected?.code === b.code || fromB?.code === b.code || toB?.code === b.code ? 'var(--blue-light)' : 'transparent',
              border: 'none', borderBottom: '1px solid var(--border)',
              borderLeft: selected?.code === b.code ? '3px solid var(--navy)' : fromB?.code === b.code ? '3px solid #2E7D32' : toB?.code === b.code ? '3px solid #C62828' : '3px solid transparent',
              cursor: 'pointer', textAlign: 'left',
            }}
          >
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

  // ── Map render ──────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', height: isMobile ? 'auto' : 'calc(100vh - 115px)' }}>

      {/* Desktop sidebar */}
      {!isMobile && (
        <aside style={{ width: 290, background: '#fff', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' }}>
          {sidePanel}
        </aside>
      )}

      {/* Map area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>

        {/* Zoom controls */}
        <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 100, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button onClick={() => setScale(s => Math.min(4, s * 1.2))} title="Zoom In"
            style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 20, fontWeight: 700, color: 'var(--text)', boxShadow: 'var(--shadow)' }}>+</button>
          <button onClick={() => setScale(s => Math.max(1, s * 0.83))} title="Zoom Out"
            style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 20, fontWeight: 700, color: 'var(--text)', boxShadow: 'var(--shadow)' }}>−</button>
          <button onClick={resetView} title="Reset View"
            style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 16, color: 'var(--text)', boxShadow: 'var(--shadow)' }}>⊙</button>
        </div>

        {/* Map pan/zoom container */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ flex: 1, overflow: 'hidden', background: '#1a2435', cursor: dragging ? 'grabbing' : 'grab', position: 'relative' }}
        >
          {/*
            Everything inside this div moves together:
            image + SVG overlay + HTML hotspots.
            They all share the same coordinate space (1536×1024 px).
          */}
          <div style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: 'center center',
            transition: dragging ? 'none' : 'transform 0.1s ease-out',
            position: 'relative',
            display: 'inline-block',
            width: '100%',
          }}>

            {/* Campus map image — natural size is 1536×1024 */}
            <img
              src="/campus-map.jpeg"
              alt="ESIC Campus Map"
              style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', pointerEvents: 'none' }}
              draggable={false}
            />

            {/*
              SVG overlay — viewBox matches the image exactly (1536×1024).
              preserveAspectRatio="none" stretches it to fill 100%×100%
              of the image div, so coordinates stay pixel-perfect.
            */}
            <svg
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}
              viewBox={`0 0 ${IMG_W} ${IMG_H}`}
              preserveAspectRatio="none"
            >
              {/* Route polyline — follows road network nodes */}
              {routePts.length > 1 && (
                <polyline
                  points={toSVGPoints(routePts)}
                  fill="none"
                  stroke="#1565C0"
                  strokeWidth="6"
                  strokeDasharray="12 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.92"
                />
              )}

              {/* Start marker — green pin with number */}
              {fromB && routePts.length > 0 && (
                <g>
                  <circle cx={fromB.px} cy={fromB.py} r="14" fill="#2E7D32" stroke="#fff" strokeWidth="3" />
                  <text x={fromB.px} y={fromB.py + 5} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold" style={{ userSelect: 'none' }}>A</text>
                </g>
              )}

              {/* End marker — red pin with number */}
              {toB && routePts.length > 0 && (
                <g>
                  <circle cx={toB.px} cy={toB.py} r="14" fill="#C62828" stroke="#fff" strokeWidth="3" />
                  <text x={toB.px} y={toB.py + 5} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold" style={{ userSelect: 'none' }}>B</text>
                </g>
              )}
            </svg>

            {/* Invisible clickable hotspots — one per building */}
            {BUILDINGS.map(b => {
              const isSel  = selected?.code === b.code;
              const isFrom = fromB?.code    === b.code;
              const isTo   = toB?.code      === b.code;
              const hl     = isSel || isFrom || isTo;

              return (
                <div key={b.code} style={{ ...toPercent(b.px, b.py), zIndex: hl ? 50 : 10 }}>
                  <button
                    onClick={() => selectBuilding(b)}
                    title={`${b.num}. ${b.name}`}
                    style={{
                      width: 56, height: 56,
                      borderRadius: '50%',
                      background: 'transparent',
                      border: hl
                        ? `4px solid ${isFrom ? '#2E7D32' : isTo ? '#C62828' : '#1565C0'}`
                        : 'none',
                      boxShadow: hl
                        ? `0 0 0 5px ${isFrom ? 'rgba(46,125,50,.25)' : isTo ? 'rgba(198,40,40,.25)' : 'rgba(21,101,192,.25)'}`
                        : 'none',
                      cursor: 'pointer',
                      outline: 'none',
                      padding: 0,
                      transition: 'all .18s',
                    }}
                  />
                  {hl && (
                    <div style={{
                      position: 'absolute',
                      bottom: 'calc(100% + 6px)',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: isFrom ? 'rgba(27,94,32,.95)' : isTo ? 'rgba(183,28,28,.95)' : 'rgba(10,35,66,.92)',
                      color: '#fff',
                      padding: '3px 9px',
                      borderRadius: 4,
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      boxShadow: '0 2px 8px rgba(0,0,0,.35)',
                      pointerEvents: 'none',
                    }}>
                      {isFrom ? 'FROM: ' : isTo ? 'TO: ' : ''}{b.num}. {b.short}
                    </div>
                  )}
                </div>
              );
            })}

            {/* E-Buggy stop markers */}
            {showStops && STOPS.map(s => (
              <div key={s.code} style={{ ...toPercent(s.px, s.py), zIndex: 5 }} title={`Stop ${s.num}: ${s.name}`}>
                <div style={{
                  width: 20, height: 20, borderRadius: '50%',
                  border: '2px solid rgba(0,87,183,.7)',
                  background: 'rgba(0,87,183,.2)',
                  pointerEvents: 'none',
                }} />
              </div>
            ))}

          </div>
        </div>

        {/* Mobile bottom sheet */}
        {isMobile && (
          <div style={{ background: '#fff', borderTop: '1px solid var(--border)', maxHeight: panelOpen ? '55vh' : '44px', transition: 'max-height .3s ease', overflow: 'hidden', flexShrink: 0 }}>
            <button
              onClick={() => setPanelOpen(o => !o)}
              style={{ width: '100%', padding: '10px 14px', background: 'var(--navy)', color: '#fff', border: 'none', textAlign: 'left', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <span>Campus Map</span>
              <span style={{ fontSize: 18, lineHeight: 1 }}>{panelOpen ? '▾' : '▸'}</span>
            </button>
            <div style={{ height: 'calc(55vh - 44px)', overflow: 'hidden' }}>
              {sidePanel}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
