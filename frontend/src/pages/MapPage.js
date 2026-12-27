import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import useIsMobile from '../hooks/useIsMobile';

// ================================================================
// ESIC Campus Navigation
// Image: campus-map.jpeg  1536 x 1024 px
//
// ROAD CENTRELINES (confirmed by pixel-colour sampling):
//   RY_TOP  = 193   top perimeter road  (cream band y=190-203)
//   RY_H1   = 265   internal E-W road 1 (band y=214-317, centre 265)
//   RY_H2   = 408   internal E-W road 2 (band y=342-475, centre 408)
//   RY_BOT  = 814   bottom perimeter road (band y=809-819)
//   RX_LEFT = 115   left perimeter road
//   RX_V1   = 415   internal N-S road 1 (between left and centre columns)
//   RX_V2   = 737   internal N-S road 2 (between centre columns)
//   RX_V3   = 1165  internal N-S road 3 (between centre and right columns)
//   RX_RIGHT= 1460  right perimeter road
//
// Every building has an ACCESS NODE — the nearest point on the
// road network — connected by a short spur. Routes go:
//   building → access_node → road_network → access_node → building
// ================================================================

// Image dimensions
const IMG_W = 1536;
const IMG_H = 1024;

// Road grid constants
const T  = 193;    // top road y
const H1 = 265;    // horizontal road 1 y
const H2 = 408;    // horizontal road 2 y
const BT = 814;    // bottom road y
const L  = 115;    // left road x
const V1 = 415;    // vertical road 1 x
const V2 = 737;    // vertical road 2 x
const V3 = 1165;   // vertical road 3 x
const R  = 1460;   // right road x

// ── Buildings — pixel centres read from 1536x1024 map ────────────
const BUILDINGS = [
  { num:1,  code:'MED_COL',    name:'ESIC Medical College & PGIMSR',       short:'Medical College',   px:580,  py:620,  color:'#1565C0', category:'college'    },
  { num:2,  code:'HOSP_OPD',   name:'Main Hospital & OPD',                  short:'Main Hospital',     px:870,  py:650,  color:'#E53935', category:'hospital'   },
  { num:3,  code:'BLOOD_BANK', name:'ESIC Blood Bank Gulbarga',             short:'Blood Bank',        px:840,  py:510,  color:'#B71C1C', category:'blood_bank' },
  { num:4,  code:'DENTAL',     name:'Dental & Nursing College',             short:'Dental College',    px:1310, py:390,  color:'#AD1457', category:'dental'     },
  { num:5,  code:'AUDITORIUM', name:'ESIC International Auditorium',        short:'Auditorium',        px:555,  py:450,  color:'#00838F', category:'amenity'    },
  { num:6,  code:'ADMIN',      name:'Academic Administration Block',         short:'Admin Block',       px:200,  py:680,  color:'#6A1B9A', category:'admin'      },
  { num:7,  code:'GIRLS_HST',  name:'Girls Hostel',                         short:'Girls Hostel',      px:1310, py:230,  color:'#EF8C00', category:'hostel'     },
  { num:8,  code:'STAFF_PG',   name:'Staff Quarters / PG Resident Blocks',  short:'PG Quarters',       px:195,  py:220,  color:'#EF8C00', category:'hostel'     },
  { num:9,  code:'RESEARCH',   name:'Research Block',                       short:'Research Block',    px:840,  py:380,  color:'#1565C0', category:'college'    },
  { num:10, code:'BOYS_HST',   name:'Boys Hostel',                          short:'Boys Hostel',       px:195,  py:300,  color:'#EF8C00', category:'hostel'     },
  { num:11, code:'STAFF_QTR',  name:'Staff Quarters / Boys Hostel',         short:'Staff Quarters',    px:195,  py:380,  color:'#EF8C00', category:'hostel'     },
  { num:12, code:'ACAD_RES',   name:'Academic Research Block',              short:'Academic Research', px:555,  py:235,  color:'#1565C0', category:'college'    },
  { num:13, code:'DENTAL_2',   name:'Dental & Nursing College (Block 2)',   short:'Dental Block 2',    px:1200, py:510,  color:'#AD1457', category:'dental'     },
  { num:14, code:'DENTAL_3',   name:'Dental & Nursing College (Block 3)',   short:'Dental Block 3',    px:1310, py:510,  color:'#AD1457', category:'dental'     },
  { num:15, code:'SPORTS',     name:'Sports Ground & Court',                short:'Sports Ground',     px:920,  py:230,  color:'#2E7D32', category:'sports'     },
  { num:16, code:'REHAB',      name:'Physiotherapy & Rehab Centre',         short:'Physio Centre',     px:195,  py:490,  color:'#00695C', category:'rehab'      },
  { num:17, code:'SKILLS_LAB', name:'Clinical Skills & Simulation Lab',     short:'Skills Lab',        px:1310, py:650,  color:'#455A64', category:'skills_lab' },
];

// ── E-Buggy stops — on road junctions ────────────────────────────
const STOPS = [
  { num:1,  code:'BS01', name:'Main Gate South',    px:737,  py:BT  },
  { num:2,  code:'BS02', name:'Medical College',    px:580,  py:BT  },
  { num:3,  code:'BS03', name:'Main Hospital',      px:870,  py:BT  },
  { num:4,  code:'BS04', name:'Blood Bank',         px:V2,   py:H2  },
  { num:5,  code:'BS05', name:'Auditorium',         px:V1,   py:H2  },
  { num:6,  code:'BS06', name:'Admin / West Road',  px:V1,   py:BT  },
  { num:7,  code:'BS07', name:'Girls Hostel',       px:V3,   py:H1  },
  { num:8,  code:'BS08', name:'PG Staff Quarters',  px:L,    py:H1  },
  { num:9,  code:'BS09', name:'Boys Hostel North',  px:V1,   py:H1  },
  { num:10, code:'BS10', name:'Staff Quarters',     px:L,    py:H2  },
  { num:11, code:'BS11', name:'Sports Junction',    px:V2,   py:H1  },
  { num:12, code:'BS12', name:'Dental Area',        px:V3,   py:H2  },
  { num:13, code:'BS13', name:'Clinical Skills',    px:V3,   py:BT  },
  { num:14, code:'BS14', name:'Physio & Rehab',     px:V1,   py:H2  },
];

// ================================================================
// ROAD NETWORK GRAPH
//
// Nodes = road intersections on the grid.
// Edges = straight road segments between consecutive nodes.
//
// Grid intersections (x, y):
//   (L,  T)  (V1, T)  (V2, T)  (V3, T)  (R, T)
//   (L, H1)  (V1,H1)  (V2,H1)  (V3,H1)  (R,H1)
//   (L, H2)  (V1,H2)  (V2,H2)  (V3,H2)  (R,H2)
//   (L, BT)  (V1,BT)  (V2,BT)  (V3,BT)  (R,BT)
//
// Plus access spurs from each building to nearest road node.
// ================================================================

// All road segments: each is an ordered list of [x,y] waypoints.
// Dijkstra builds an undirected graph from consecutive pairs.
const ROAD_SEGMENTS = [
  // ── Top perimeter (y = T) ─────────────────────────────────────
  { id:'top_peri', pts:[[L,T],[V1,T],[V2,T],[V3,T],[R,T]] },

  // ── Bottom perimeter (y = BT) ─────────────────────────────────
  { id:'bot_peri', pts:[[L,BT],[V1,BT],[V2,BT],[V3,BT],[R,BT]] },

  // ── Left perimeter (x = L) ───────────────────────────────────
  { id:'left_peri', pts:[[L,T],[L,H1],[L,H2],[L,BT]] },

  // ── Right perimeter (x = R) ──────────────────────────────────
  { id:'right_peri', pts:[[R,T],[R,H1],[R,H2],[R,BT]] },

  // ── Internal N-S road 1 (x = V1) ─────────────────────────────
  { id:'ns_v1', pts:[[V1,T],[V1,H1],[V1,H2],[V1,BT]] },

  // ── Internal N-S road 2 (x = V2) ─────────────────────────────
  { id:'ns_v2', pts:[[V2,T],[V2,H1],[V2,H2],[V2,BT]] },

  // ── Internal N-S road 3 (x = V3) ─────────────────────────────
  { id:'ns_v3', pts:[[V3,T],[V3,H1],[V3,H2],[V3,BT]] },

  // ── Internal E-W road 1 (y = H1) ─────────────────────────────
  { id:'ew_h1', pts:[[L,H1],[V1,H1],[V2,H1],[V3,H1],[R,H1]] },

  // ── Internal E-W road 2 (y = H2) ─────────────────────────────
  { id:'ew_h2', pts:[[L,H2],[V1,H2],[V2,H2],[V3,H2],[R,H2]] },

  // ── Building access spurs (building → nearest road node) ──────
  // Each spur adds an intermediate node AT the building entrance
  // so the route starts/ends visually at the building marker.

  // B1 Medical College (580,620) → access at (580,BT) via H2 road
  // Actually B1 is between H2(408) and BT(814). Nearest road = H2.
  // Add spur node (580,H2) on the H2 road, then spur to building.
  { id:'spur_b1',  pts:[[580,H2],[580,620]] },   // access on H2 road

  // B2 Hospital (870,650) → nearest road = H2 at x=870
  { id:'spur_b2',  pts:[[870,H2],[870,650]] },

  // B3 Blood Bank (840,510) → between H2(408) and H1(265), nearest=H2
  { id:'spur_b3',  pts:[[840,H2],[840,510]] },

  // B4 Dental (1310,390) → between H1(265) and H2(408), nearest=H2
  // But x=1310 is between V3(1165) and R(1460).
  // Add node (V3,H2) already in grid. Spur: (1310,H2)→(1310,390)
  { id:'spur_b4a', pts:[[V3,H2],[1310,H2]] },     // along H2
  { id:'spur_b4b', pts:[[1310,H2],[1310,390]] },   // up to building

  // B5 Auditorium (555,450) → nearest road node = (V1,H2)
  { id:'spur_b5',  pts:[[555,H2],[555,450]] },

  // B6 Admin (200,680) → between H2(408) and BT(814), nearest=H2
  { id:'spur_b6',  pts:[[200,H2],[200,680]] },

  // B7 Girls Hostel (1310,230) → between T(193) and H1(265), nearest=H1
  { id:'spur_b7a', pts:[[V3,H1],[1310,H1]] },      // along H1
  { id:'spur_b7b', pts:[[1310,H1],[1310,230]] },    // up to building

  // B8 Staff PG (195,220) → between T(193) and H1(265), nearest=T
  { id:'spur_b8',  pts:[[195,T],[195,220]] },

  // B9 Research (840,380) → between H1(265) and H2(408), nearest=H2
  { id:'spur_b9',  pts:[[840,H2],[840,380]] },

  // B10 Boys Hostel (195,300) → between H1(265) and H2(408), nearest=H1
  { id:'spur_b10', pts:[[195,H1],[195,300]] },

  // B11 Staff Qtr (195,380) → nearest=H2
  { id:'spur_b11', pts:[[195,H2],[195,380]] },

  // B12 Academic Research (555,235) → between T and H1, nearest=H1
  { id:'spur_b12', pts:[[555,H1],[555,235]] },

  // B13 Dental 2 (1200,510) → between H2 and BT, nearest=H2
  { id:'spur_b13a', pts:[[V3,H2],[1200,H2]] },
  { id:'spur_b13b', pts:[[1200,H2],[1200,510]] },

  // B14 Dental 3 (1310,510) → same as B13 side
  { id:'spur_b14a', pts:[[V3,H2],[1310,H2]] },     // shared with B4
  { id:'spur_b14b', pts:[[1310,H2],[1310,510]] },

  // B15 Sports (920,230) → between T and H1, nearest=H1
  { id:'spur_b15', pts:[[920,H1],[920,230]] },

  // B16 Rehab (195,490) → between H2 and BT, nearest=H2
  { id:'spur_b16', pts:[[195,H2],[195,490]] },

  // B17 Skills Lab (1310,650) → between H2 and BT, nearest=H2
  { id:'spur_b17a', pts:[[V3,H2],[1310,H2]] },     // shared spur
  { id:'spur_b17b', pts:[[1310,H2],[1310,650]] },

  // Extra cross-connectors along H2 for mid-campus buildings
  { id:'h2_extra', pts:[[L,H2],[195,H2],[415,H2],[555,H2],[580,H2],[737,H2],[840,H2],[870,H2],[V3,H2],[1200,H2],[1310,H2],[R,H2]] },
  // Extra cross-connectors along H1
  { id:'h1_extra', pts:[[L,H1],[195,H1],[415,H1],[555,H1],[737,H1],[920,H1],[V3,H1],[1310,H1],[R,H1]] },
  // Extra connectors along BT
  { id:'bt_extra', pts:[[L,BT],[195,BT],[415,BT],[580,BT],[737,BT],[870,BT],[V3,BT],[1310,BT],[R,BT]] },
  // Extra connectors along T
  { id:'t_extra',  pts:[[L,T],[195,T],[415,T],[737,T],[920,T],[V3,T],[1310,T],[R,T]] },
];

// ── Build Dijkstra graph ──────────────────────────────────────────
function buildGraph() {
  const nodes = new Map();

  function getNode(x, y) {
    const key = `${Math.round(x)},${Math.round(y)}`;
    if (!nodes.has(key)) nodes.set(key, { x, y, edges: [] });
    return nodes.get(key);
  }

  ROAD_SEGMENTS.forEach(seg => {
    for (let i = 0; i < seg.pts.length - 1; i++) {
      const [x1, y1] = seg.pts[i];
      const [x2, y2] = seg.pts[i + 1];
      const n1 = getNode(x1, y1);
      const n2 = getNode(x2, y2);
      const d  = Math.hypot(x2 - x1, y2 - y1);
      // Avoid duplicate edges
      if (!n1.edges.find(e => e.to === n2)) n1.edges.push({ to: n2, dist: d });
      if (!n2.edges.find(e => e.to === n1)) n2.edges.push({ to: n1, dist: d });
    }
  });

  return nodes;
}

const GRAPH = buildGraph();

// ── Dijkstra: returns [[x,y], ...] pixel path ─────────────────────
function findPath(fromB, toB) {
  function snapToGraph(bx, by) {
    let best = null;
    let bestD = Infinity;
    GRAPH.forEach(n => {
      const d = Math.hypot(n.x - bx, n.y - by);
      if (d < bestD) { bestD = d; best = n; }
    });
    return best;
  }

  const startNode = snapToGraph(fromB.px, fromB.py);
  const endNode   = snapToGraph(toB.px,   toB.py);

  if (!startNode || !endNode || startNode === endNode) {
    return [[fromB.px, fromB.py], [toB.px, toB.py]];
  }

  const dist    = new Map();
  const prev    = new Map();
  const visited = new Set();
  const queue   = [];

  GRAPH.forEach(n => { dist.set(n, Infinity); prev.set(n, null); });
  dist.set(startNode, 0);
  queue.push(startNode);

  while (queue.length > 0) {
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

  // Reconstruct
  const path = [];
  let curr = endNode;
  let safety = 0;
  while (curr !== null && safety < 500) {
    path.unshift([curr.x, curr.y]);
    curr = prev.get(curr);
    safety++;
    if (curr === undefined) break;
  }

  if (path.length < 2) {
    // No road path found — show error, not a straight line
    return null;
  }

  return path;
}

// ── Distance and directions ───────────────────────────────────────
// Scale: image is ~670m wide across 1536-115=1421px active → 0.471 m/px
const SCALE = 0.471;

function getDirections(fromB, toB, path) {
  const totalPx = path.reduce((s, pt, i) =>
    i === 0 ? 0 : s + Math.hypot(pt[0] - path[i-1][0], pt[1] - path[i-1][1]), 0);
  const meters = Math.round(totalPx * SCALE);
  const mins   = Math.max(1, Math.round(meters / 80));
  return { dist: meters, mins,
    steps: [
      `Start at ${fromB.name}`,
      `Follow the campus road (${meters} m)`,
      `Arrive at ${toB.name}`,
    ]
  };
}

// ── Coordinate helpers ────────────────────────────────────────────
function toPercent(x, y) {
  return {
    position: 'absolute',
    left: `${(x / IMG_W * 100).toFixed(4)}%`,
    top:  `${(y / IMG_H * 100).toFixed(4)}%`,
    transform: 'translate(-50%,-50%)',
  };
}

function pointsToSVG(pts) {
  return pts.map(([x, y]) => `${x},${y}`).join(' ');
}

// ── Component ─────────────────────────────────────────────────────
export default function MapPage() {
  const [sp] = useSearchParams();
  const isMobile = useIsMobile();

  const [selected,   setSelected]   = useState(null);
  const [fromB,      setFromB]      = useState(null);
  const [toB,        setToB]        = useState(null);
  const [routePts,   setRoutePts]   = useState([]);
  const [routeError, setRouteError] = useState(null);
  const [directions, setDirections] = useState(null);
  const [pickFor,    setPickFor]    = useState(null);
  const [search,     setSearch]     = useState('');
  const [results,    setResults]    = useState([]);
  const [showStops,  setShowStops]  = useState(true);
  const [panelOpen,  setPanelOpen]  = useState(true);
  const [scale,      setScale]      = useState(1);
  const [offset,     setOffset]     = useState({ x:0, y:0 });
  const [dragging,   setDragging]   = useState(false);
  const [dragStart,  setDragStart]  = useState({ x:0, y:0 });
  const containerRef = useRef(null);

  useEffect(() => {
    const q = sp.get('q');
    if (!q) return;
    const m = BUILDINGS.find(b => b.name.toLowerCase().includes(q.toLowerCase()));
    if (m) setSelected(m);
  }, [sp]);

  useEffect(() => {
    if (search.length < 2) { setResults([]); return; }
    const q = search.toLowerCase();
    setResults(BUILDINGS.filter(b =>
      b.name.toLowerCase().includes(q) || b.category.includes(q) || String(b.num) === q
    ).slice(0, 8));
  }, [search]);

  function selectBuilding(b) {
    if (pickFor === 'from') { setFromB(b); setPickFor(null); setSearch(''); setResults([]); return; }
    if (pickFor === 'to')   { setToB(b);   setPickFor(null); setSearch(''); setResults([]); return; }
    setSelected(b);
    if (isMobile) setPanelOpen(true);
  }

  function calcRoute() {
    if (!fromB || !toB) return;
    setRouteError(null);
    if (fromB.code === toB.code) { setRouteError('Start and destination are the same.'); return; }
    const path = findPath(fromB, toB);
    if (!path) {
      setRouteError('No road connection found between these buildings.');
      setRoutePts([]); setDirections(null);
    } else {
      setRoutePts(path);
      setDirections(getDirections(fromB, toB, path));
    }
  }

  function clearRoute() {
    setFromB(null); setToB(null); setRoutePts([]);
    setDirections(null); setRouteError(null);
  }

  const handleWheel = useCallback(e => {
    e.preventDefault();
    setScale(s => Math.max(1, Math.min(5, s * (e.deltaY > 0 ? 0.9 : 1.1))));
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
  function handleMouseUp()  { setDragging(false); }
  function resetView()      { setScale(1); setOffset({ x:0, y:0 }); }

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // ── Side panel ──────────────────────────────────────────────────
  const sidePanel = (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>
      {/* Header */}
      <div style={{ padding:'11px 14px', background:'var(--navy)', color:'#fff', flexShrink:0 }}>
        <div style={{ fontWeight:800, fontSize:'0.9rem' }}>Campus Map</div>
        <div style={{ fontSize:'0.65rem', opacity:.8, marginTop:1 }}>ESIC Medical College & Hospital, Kalaburagi</div>
      </div>

      {/* Search */}
      <div style={{ padding:'10px', borderBottom:'1px solid var(--border)', position:'relative', flexShrink:0 }}>
        {pickFor && (
          <div style={{ background:'#FFF8E1', border:'1px solid #FFE082', borderRadius:6, padding:'6px 10px', marginBottom:7, fontSize:'0.76rem', color:'#B8860B', fontWeight:700, display:'flex', justifyContent:'space-between' }}>
            <span>Select {pickFor === 'from' ? 'start' : 'destination'}</span>
            <button onClick={() => setPickFor(null)} style={{ background:'none', border:'none', color:'#B8860B', cursor:'pointer', fontWeight:900, fontSize:16 }}>×</button>
          </div>
        )}
        <div style={{ position:'relative' }}>
          <svg style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)' }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search buildings..."
            style={{ width:'100%', padding:'9px 28px', border:'1.5px solid var(--border)', borderRadius:7, fontSize:'16px', outline:'none', background:'var(--surface-2)', color:'var(--text)' }}
          />
          {search && <button onClick={() => { setSearch(''); setResults([]); }} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:18 }}>×</button>}
        </div>
        {results.length > 0 && (
          <div style={{ position:'absolute', left:10, right:10, top: pickFor ? 96 : 52, zIndex:9999, background:'#fff', border:'1px solid var(--border)', borderRadius:8, boxShadow:'var(--shadow-lg)', maxHeight:220, overflowY:'auto' }}>
            {results.map(r => (
              <button key={r.code} onClick={() => selectBuilding(r)} style={{ display:'flex', alignItems:'center', gap:9, width:'100%', padding:'9px 12px', background:'none', border:'none', borderBottom:'1px solid var(--border)', cursor:'pointer', textAlign:'left' }}>
                <div style={{ width:22, height:22, borderRadius:'50%', background:r.color, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:900, flexShrink:0 }}>{r.num}</div>
                <div>
                  <div style={{ fontSize:'0.86rem', fontWeight:600, color:'var(--text)' }}>{r.name}</div>
                  <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', textTransform:'capitalize' }}>{r.category.replace('_',' ')}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Route Planner */}
      <div style={{ padding:'10px 12px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)', flexShrink:0 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
          <span style={{ fontWeight:800, fontSize:'0.82rem', color:'var(--text)' }}>Route Planner</span>
          {(fromB || toB) && <button onClick={clearRoute} style={{ background:'none', border:'none', color:'var(--red)', fontSize:'0.74rem', fontWeight:700, cursor:'pointer' }}>Clear</button>}
        </div>
        <button onClick={() => { setPickFor('from'); setSearch(''); setResults([]); }}
          style={{ display:'block', width:'100%', padding:'9px 10px', marginBottom:6, border:`1.5px solid ${fromB ? '#2E7D32':'var(--border)'}`, borderRadius:7, background:fromB ? '#E8F5E9':'#fff', textAlign:'left', fontSize:'0.84rem', cursor:'pointer', fontWeight:fromB ? 700:400, color:fromB ? '#1B5E20':'var(--text-muted)' }}>
          {fromB ? `From: ${fromB.name}` : 'Select start location...'}
        </button>
        <button onClick={() => { setPickFor('to'); setSearch(''); setResults([]); }}
          style={{ display:'block', width:'100%', padding:'9px 10px', marginBottom:8, border:`1.5px solid ${toB ? '#C62828':'var(--border)'}`, borderRadius:7, background:toB ? '#FFEBEE':'#fff', textAlign:'left', fontSize:'0.84rem', cursor:'pointer', fontWeight:toB ? 700:400, color:toB ? '#B71C1C':'var(--text-muted)' }}>
          {toB ? `To: ${toB.name}` : 'Select destination...'}
        </button>
        <button onClick={calcRoute} disabled={!fromB || !toB}
          style={{ width:'100%', padding:'10px', background:fromB && toB ? 'var(--navy)':'var(--border)', color:fromB && toB ? '#fff':'var(--text-muted)', border:'none', borderRadius:7, fontWeight:700, fontSize:'0.86rem', cursor:fromB && toB ? 'pointer':'not-allowed' }}>
          Get Directions
        </button>

        {routeError && (
          <div style={{ marginTop:8, padding:'8px 10px', background:'#FFEBEE', border:'1px solid #EF9A9A', borderRadius:6, fontSize:'0.78rem', color:'#B71C1C', fontWeight:600 }}>
            ⚠ {routeError}
          </div>
        )}

        {directions && (
          <div style={{ marginTop:10, background:'#fff', border:'1px solid var(--border)', borderRadius:8, overflow:'hidden' }}>
            <div style={{ background:'var(--navy)', color:'#fff', padding:'8px 11px', fontSize:'0.78rem', fontWeight:700, display:'flex', gap:12 }}>
              <span>{directions.dist} m</span><span>~{directions.mins} min walk</span>
            </div>
            <div style={{ padding:'8px 10px' }}>
              {directions.steps.map((step, i) => (
                <div key={i} style={{ display:'flex', gap:7, marginBottom:7, alignItems:'flex-start' }}>
                  <div style={{ width:20, height:20, borderRadius:'50%', background:'var(--blue-light)', color:'var(--blue)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.68rem', fontWeight:900, flexShrink:0, marginTop:1 }}>{i+1}</div>
                  <span style={{ fontSize:'0.78rem', color:'var(--text-2)', lineHeight:1.5 }}>{step}</span>
                </div>
              ))}
              <div style={{ marginTop:6, padding:'6px 8px', background:'#E8F5E9', borderRadius:5, fontSize:'0.76rem', color:'#1B5E20', fontWeight:700 }}>
                Destination: {toB?.name}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* E-Buggy stops toggle */}
      <div style={{ padding:'7px 12px', borderBottom:'1px solid var(--border)', flexShrink:0 }}>
        <label style={{ display:'flex', alignItems:'center', gap:7, fontSize:'0.8rem', cursor:'pointer', userSelect:'none' }}>
          <input type="checkbox" checked={showStops} onChange={e => setShowStops(e.target.checked)} style={{ accentColor:'var(--navy)', width:14, height:14 }} />
          <span style={{ color:'var(--text-2)', fontWeight:600 }}>Show E-Buggy Stops</span>
        </label>
      </div>

      {/* Selected building info */}
      {selected && !pickFor && (
        <div style={{ margin:'8px', background:'var(--blue-light)', border:'1px solid #90CAF9', borderRadius:8, padding:'10px 12px', flexShrink:0 }}>
          <div style={{ display:'flex', justifyContent:'space-between' }}>
            <div style={{ display:'flex', gap:8, alignItems:'flex-start' }}>
              <div style={{ width:24, height:24, borderRadius:'50%', background:selected.color, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:900, flexShrink:0, marginTop:1 }}>{selected.num}</div>
              <div>
                <div style={{ fontWeight:800, fontSize:'0.9rem', color:'var(--navy)' }}>{selected.name}</div>
                <div style={{ fontSize:'0.74rem', color:'var(--text-muted)', marginTop:2, textTransform:'capitalize' }}>{selected.category.replace('_',' ')}</div>
              </div>
            </div>
            <button onClick={() => setSelected(null)} style={{ background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:16, flexShrink:0, marginLeft:6 }}>×</button>
          </div>
          <div style={{ display:'flex', gap:7, marginTop:9 }}>
            <button onClick={() => { setFromB(selected); setSelected(null); }} style={{ flex:1, padding:'6px', background:'#E8F5E9', border:'1px solid #A5D6A7', borderRadius:5, fontSize:'0.76rem', color:'#1B5E20', fontWeight:700, cursor:'pointer' }}>Set as Start</button>
            <button onClick={() => { setToB(selected); setSelected(null); }} style={{ flex:1, padding:'6px', background:'#FFEBEE', border:'1px solid #EF9A9A', borderRadius:5, fontSize:'0.76rem', color:'#B71C1C', fontWeight:700, cursor:'pointer' }}>Set as Destination</button>
          </div>
        </div>
      )}

      {/* Building list */}
      <div style={{ flex:1, overflowY:'auto' }}>
        <div style={{ padding:'5px 12px 3px', fontSize:'0.66rem', fontWeight:800, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'.07em' }}>
          {BUILDINGS.length} Buildings
        </div>
        {BUILDINGS.map(b => (
          <button key={b.code} onClick={() => selectBuilding(b)} style={{
            display:'flex', alignItems:'center', gap:9, width:'100%', padding:'8px 12px',
            background: selected?.code===b.code || fromB?.code===b.code || toB?.code===b.code ? 'var(--blue-light)':'transparent',
            border:'none', borderBottom:'1px solid var(--border)',
            borderLeft: selected?.code===b.code ? '3px solid var(--navy)' : fromB?.code===b.code ? '3px solid #2E7D32' : toB?.code===b.code ? '3px solid #C62828':'3px solid transparent',
            cursor:'pointer', textAlign:'left',
          }}>
            <div style={{ width:22, height:22, borderRadius:'50%', background:b.color, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:900, flexShrink:0 }}>{b.num}</div>
            <div style={{ minWidth:0 }}>
              <div style={{ fontSize:'0.82rem', fontWeight:600, color:'var(--text)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{b.name}</div>
              <div style={{ fontSize:'0.68rem', color:'var(--text-muted)', textTransform:'capitalize' }}>{b.category.replace('_',' ')}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  // ── Map render ──────────────────────────────────────────────────
  return (
    <div style={{ display:'flex', flexDirection:isMobile ? 'column':'row', height:isMobile ? 'auto':'calc(100vh - 115px)' }}>

      {!isMobile && (
        <aside style={{ width:290, background:'#fff', borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', flexShrink:0, overflow:'hidden' }}>
          {sidePanel}
        </aside>
      )}

      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', position:'relative' }}>

        {/* Zoom controls */}
        <div style={{ position:'absolute', top:10, right:10, zIndex:100, display:'flex', flexDirection:'column', gap:6 }}>
          <button onClick={() => setScale(s => Math.min(5, s * 1.2))} title="Zoom In"
            style={{ width:36, height:36, borderRadius:'50%', background:'#fff', border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', fontSize:20, fontWeight:700, boxShadow:'var(--shadow)' }}>+</button>
          <button onClick={() => setScale(s => Math.max(1, s * 0.83))} title="Zoom Out"
            style={{ width:36, height:36, borderRadius:'50%', background:'#fff', border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', fontSize:20, fontWeight:700, boxShadow:'var(--shadow)' }}>−</button>
          <button onClick={resetView} title="Reset"
            style={{ width:36, height:36, borderRadius:'50%', background:'#fff', border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', fontSize:16, boxShadow:'var(--shadow)' }}>⊙</button>
        </div>

        {/* Map pan/zoom wrapper */}
        <div ref={containerRef}
          onMouseDown={handleMouseDown} onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
          style={{ flex:1, overflow:'hidden', background:'#1a2435', cursor:dragging ? 'grabbing':'grab', position:'relative' }}>

          {/* Everything inside shares 1536×1024 coordinate space */}
          <div style={{
            transform:`translate(${offset.x}px,${offset.y}px) scale(${scale})`,
            transformOrigin:'center center',
            transition:dragging ? 'none':'transform 0.1s ease-out',
            position:'relative', display:'inline-block', width:'100%',
          }}>
            {/* Base map image */}
            <img src="/campus-map.jpeg" alt="ESIC Campus Map"
              style={{ width:'100%', height:'auto', display:'block', userSelect:'none', pointerEvents:'none' }}
              draggable={false}
            />

            {/* SVG overlay — viewBox matches image exactly */}
            <svg
              style={{ position:'absolute', top:0, left:0, width:'100%', height:'100%', pointerEvents:'none', overflow:'visible' }}
              viewBox={`0 0 ${IMG_W} ${IMG_H}`}
              preserveAspectRatio="none"
            >
              {/* Route polyline — follows road network */}
              {routePts.length > 1 && (
                <polyline
                  points={pointsToSVG(routePts)}
                  fill="none"
                  stroke="#1565C0"
                  strokeWidth="8"
                  strokeDasharray="16 8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.9"
                />
              )}

              {/* Route glow (white outline behind blue line for visibility) */}
              {routePts.length > 1 && (
                <polyline
                  points={pointsToSVG(routePts)}
                  fill="none"
                  stroke="white"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.4"
                />
              )}

              {/* Start marker A — green circle */}
              {fromB && routePts.length > 0 && (
                <g>
                  <circle cx={fromB.px} cy={fromB.py} r="18" fill="#2E7D32" stroke="white" strokeWidth="3"/>
                  <text x={fromB.px} y={fromB.py+6} textAnchor="middle" fill="white" fontSize="15" fontWeight="bold" style={{userSelect:'none'}}>A</text>
                </g>
              )}

              {/* End marker B — red circle */}
              {toB && routePts.length > 0 && (
                <g>
                  <circle cx={toB.px} cy={toB.py} r="18" fill="#C62828" stroke="white" strokeWidth="3"/>
                  <text x={toB.px} y={toB.py+6} textAnchor="middle" fill="white" fontSize="15" fontWeight="bold" style={{userSelect:'none'}}>B</text>
                </g>
              )}
            </svg>

            {/* Invisible clickable hotspots — one per building, NO extra markers */}
            {BUILDINGS.map(b => {
              const isSel  = selected?.code === b.code;
              const isFrom = fromB?.code    === b.code;
              const isTo   = toB?.code      === b.code;
              const hl     = isSel || isFrom || isTo;
              return (
                <div key={b.code} style={{ ...toPercent(b.px, b.py), zIndex: hl ? 50 : 10 }}>
                  <button onClick={() => selectBuilding(b)} title={`${b.num}. ${b.name}`}
                    style={{
                      width:52, height:52, borderRadius:'50%',
                      background:'transparent',
                      border: hl ? `4px solid ${isFrom ? '#2E7D32' : isTo ? '#C62828' : '#1565C0'}` : 'none',
                      boxShadow: hl ? `0 0 0 5px ${isFrom ? 'rgba(46,125,50,.3)' : isTo ? 'rgba(198,40,40,.3)' : 'rgba(21,101,192,.3)'}` : 'none',
                      cursor:'pointer', outline:'none', padding:0, transition:'all .18s',
                    }}
                  />
                  {hl && (
                    <div style={{
                      position:'absolute', bottom:'calc(100% + 5px)', left:'50%', transform:'translateX(-50%)',
                      background: isFrom ? 'rgba(27,94,32,.95)' : isTo ? 'rgba(183,28,28,.95)' : 'rgba(10,35,66,.92)',
                      color:'#fff', padding:'3px 9px', borderRadius:4,
                      fontSize:'0.73rem', fontWeight:700, whiteSpace:'nowrap',
                      boxShadow:'0 2px 8px rgba(0,0,0,.35)', pointerEvents:'none',
                    }}>
                      {isFrom ? 'FROM: ' : isTo ? 'TO: ' : ''}{b.num}. {b.short}
                    </div>
                  )}
                </div>
              );
            })}

            {/* E-Buggy stop markers — small, non-intrusive */}
            {showStops && STOPS.map(s => (
              <div key={s.code} style={{ ...toPercent(s.px, s.py), zIndex:5 }} title={`Stop ${s.num}: ${s.name}`}>
                <div style={{
                  width:14, height:14, borderRadius:'50%',
                  border:'2px solid rgba(0,87,183,.8)',
                  background:'rgba(0,87,183,.25)',
                  pointerEvents:'none',
                }}/>
              </div>
            ))}

          </div>
        </div>

        {/* Mobile bottom sheet */}
        {isMobile && (
          <div style={{ background:'#fff', borderTop:'1px solid var(--border)', maxHeight: panelOpen ? '55vh':'44px', transition:'max-height .3s ease', overflow:'hidden', flexShrink:0 }}>
            <button onClick={() => setPanelOpen(o => !o)}
              style={{ width:'100%', padding:'10px 14px', background:'var(--navy)', color:'#fff', border:'none', textAlign:'left', fontWeight:700, fontSize:'0.86rem', cursor:'pointer', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span>Campus Map</span>
              <span style={{ fontSize:18 }}>{panelOpen ? '▾':'▸'}</span>
            </button>
            <div style={{ height:'calc(55vh - 44px)', overflow:'hidden' }}>
              {sidePanel}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
