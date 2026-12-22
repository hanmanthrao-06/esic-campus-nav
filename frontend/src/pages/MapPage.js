import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import useIsMobile from '../hooks/useIsMobile';

// ================================================================
// ESIC Campus Map — Pure Image Overlay (no Leaflet)
//
// The campus map image (1040×585 visible area) is displayed at
// full width. Each building/stop has a position expressed as
// percentage of the image width/height so it scales perfectly
// on any screen size.
//
// Image analysis (1040×585px campus area, excluding title ~75px top):
//   Total image size: ~1040×660px
//   Campus drawing: x=18..990, y=75..590 (px)
//   => w=972px, h=515px of actual campus content
//
// % formula:
//   left% = (px_x - 18) / 972 * 100
//   top%  = (px_y - 75) / 515 * 100
// ================================================================

// All buildings with pixel-precise positions from the image
const BUILDINGS = [
  { num:1,  code:'MED_COL',    name:'ESIC Medical College & PGIMSR',      short:'Medical College',   px:388, py:437, color:'#1565C0', category:'college',    desc:'College Block — MBBS, MD/MS, Postgraduate Programmes' },
  { num:2,  code:'HOSP_OPD',   name:'Main Hospital & OPD',                short:'Main Hospital',     px:598, py:437, color:'#E53935', category:'hospital',   desc:'General Hospital — OPD, Emergency, ICU, Surgery, Wards' },
  { num:3,  code:'BLOOD_BANK', name:'ESIC Blood Bank Gulbarga',           short:'Blood Bank',        px:588, py:325, color:'#B71C1C', category:'blood_bank', desc:'Blood Bank Unit — Transfusion & Donation Services' },
  { num:4,  code:'DENTAL',     name:'Dental & Nursing College',           short:'Dental College',    px:878, py:265, color:'#AD1457', category:'dental',     desc:'Dental & Nursing College Block — Clinical Training' },
  { num:5,  code:'AUDITORIUM', name:'ESIC International Auditorium',      short:'Auditorium',        px:383, py:275, color:'#00838F', category:'amenity',    desc:'Main Auditorium — Conferences, Convocations, Events' },
  { num:6,  code:'ADMIN',      name:'Academic Administration Block',      short:'Admin Block',       px:128, py:452, color:'#6A1B9A', category:'admin',      desc:'Administration, Faculty Offices, Academic Departments' },
  { num:7,  code:'GIRLS_HST',  name:'Girls Hostel',                       short:'Girls Hostel',      px:878, py:183, color:'#EF8C00', category:'hostel',     desc:'Girls Hostel Block — Student Accommodation' },
  { num:8,  code:'STAFF_PG',   name:'Staff Quarters / PG Resident Blocks',short:'PG Quarters',       px:128, py:118, color:'#EF8C00', category:'hostel',     desc:'Staff Quarters & PG Resident Accommodation' },
  { num:9,  code:'RESEARCH',   name:'Research Block',                     short:'Research Block',    px:567, py:265, color:'#1565C0', category:'college',    desc:'Research Block — Laboratories, Seminar Halls' },
  { num:10, code:'BOYS_HST',   name:'Boys Hostel',                        short:'Boys Hostel',       px:128, py:183, color:'#EF8C00', category:'hostel',     desc:'Boys Hostel Block — Student Accommodation' },
  { num:11, code:'STAFF_QTR',  name:'Staff Quarters / Boys Hostel',       short:'Staff Quarters',    px:128, py:268, color:'#EF8C00', category:'hostel',     desc:'Staff Residential Quarters' },
  { num:12, code:'ACAD_RES',   name:'Academic Research Block',            short:'Academic Research', px:383, py:183, color:'#1565C0', category:'college',    desc:'Academic Research Block — Labs, Seminar Halls' },
  { num:13, code:'DENTAL_2',   name:'Dental & Nursing College (Block 2)', short:'Dental Block 2',    px:815, py:350, color:'#AD1457', category:'dental',     desc:'Dental & Nursing College — Block 2' },
  { num:14, code:'DENTAL_3',   name:'Dental & Nursing College (Block 3)', short:'Dental Block 3',    px:878, py:350, color:'#AD1457', category:'dental',     desc:'Dental & Nursing College — Block 3' },
  { num:15, code:'SPORTS',     name:'Sports Ground & Court',              short:'Sports Ground',     px:618, py:183, color:'#2E7D32', category:'sports',     desc:'Sports Ground, Tennis & Basketball Courts' },
  { num:16, code:'REHAB',      name:'Physiotherapy & Rehab Centre',       short:'Physio Centre',     px:128, py:350, color:'#00695C', category:'rehab',      desc:'Physiotherapy & Rehabilitation Centre' },
  { num:17, code:'SKILLS_LAB', name:'Clinical Skills & Simulation Lab',   short:'Skills Lab',        px:878, py:452, color:'#455A64', category:'skills_lab', desc:'Clinical Skills Centre — Simulation & Procedural Training' },
];

// E-Buggy stops at road junctions
const STOPS = [
  { num:1,  code:'BS01', name:'Main Gate South',    px:538, py:565 },
  { num:2,  code:'BS02', name:'Medical College',    px:388, py:487 },
  { num:3,  code:'BS03', name:'Main Hospital',      px:598, py:487 },
  { num:4,  code:'BS04', name:'Blood Bank',         px:588, py:375 },
  { num:5,  code:'BS05', name:'Auditorium',         px:383, py:365 },
  { num:6,  code:'BS06', name:'Admin / West Road',  px:230, py:487 },
  { num:7,  code:'BS07', name:'Girls Hostel',       px:878, py:233 },
  { num:8,  code:'BS08', name:'PG Staff Quarters',  px:128, py:150 },
  { num:9,  code:'BS09', name:'Boys Hostel',        px:230, py:150 },
  { num:10, code:'BS10', name:'Staff Quarters',     px:128, py:233 },
  { num:11, code:'BS11', name:'Sports Junction',    px:618, py:233 },
  { num:12, code:'BS12', name:'Dental Area',        px:878, py:315 },
  { num:13, code:'BS13', name:'Clinical Skills',    px:878, py:487 },
  { num:14, code:'BS14', name:'Physio & Rehab',     px:230, py:375 },
];

// Road paths as SVG polylines (pixel coordinates)
const ROADS = [
  // Outer ring
  [[18,565],[270,565],[538,565],[700,565],[990,565]],
  [[18,100],[270,100],[538,100],[700,100],[990,100]],
  [[18,100],[18,330],[18,490],[18,565]],
  [[990,100],[990,330],[990,490],[990,565]],
  // Main N-S spines
  [[270,100],[270,220],[270,375],[270,490],[270,565]],
  [[538,100],[538,220],[538,375],[538,490],[538,565]],
  [[760,100],[760,220],[760,375],[760,490],[760,565]],
  // E-W roads
  [[18,220],[270,220],[538,220],[760,220],[990,220]],
  [[18,375],[270,375],[538,375],[760,375],[990,375]],
  [[18,490],[270,490],[538,490],[760,490],[990,490]],
  // Internal connectors
  [[270,490],[388,490],[538,490]],
  [[538,375],[588,340],[588,310]],
  [[538,220],[567,220],[567,265]],
  [[760,375],[815,375],[815,350]],
];

// Routes between stops (pixel waypoints)
const ROUTES = {
  'BS01:BS03': [[538,565],[538,490]],
  'BS01:BS02': [[538,565],[538,490],[388,490]],
  'BS02:BS03': [[388,490],[538,490]],
  'BS03:BS04': [[538,490],[538,375],[588,375],[588,340]],
  'BS03:BS05': [[538,490],[538,375],[383,375]],
  'BS04:BS07': [[588,340],[760,340],[760,220],[878,220]],
  'BS05:BS06': [[383,375],[270,375],[270,490]],
  'BS05:BS12': [[383,375],[760,375],[760,315],[815,315]],
  'BS06:BS10': [[270,490],[270,375],[270,220]],
  'BS09:BS08': [[230,150],[128,150]],
  'BS10:BS09': [[128,233],[128,150],[230,150]],
  'BS10:BS11': [[128,233],[270,233],[538,233],[618,233]],
  'BS11:BS07': [[618,233],[760,233],[878,233]],
  'BS01:BS14': [[538,565],[270,565],[270,490],[270,375]],
  'BS13:BS03': [[878,490],[760,490],[538,490]],
};

// Convert px to % within image (image campus area: x=18..990, y=100..565)
function pct(px, py) {
  return {
    left: ((px - 18) / 972 * 100).toFixed(2),
    top:  ((py - 75) / 490 * 100).toFixed(2),
  };
}

// Find route between two buildings
function getRoute(fromB, toB) {
  if (!fromB || !toB) return [];
  // Find nearest stops
  const dist = (b, s) => Math.hypot(b.px - s.px, b.py - s.py);
  const fromStop = STOPS.reduce((a, s) => dist(fromB, s) < dist(fromB, a) ? s : a, STOPS[0]);
  const toStop   = STOPS.reduce((a, s) => dist(toB,   s) < dist(toB,   a) ? s : a, STOPS[0]);

  const key1 = `${fromStop.code}:${toStop.code}`;
  const key2 = `${toStop.code}:${fromStop.code}`;
  const pts = ROUTES[key1] || (ROUTES[key2] ? [...ROUTES[key2]].reverse() : null)
    || [[fromStop.px, fromStop.py], [toStop.px, toStop.py]];

  return [[fromB.px, fromB.py], ...pts, [toB.px, toB.py]];
}

function getSteps(fromB, toB) {
  const dx = toB.px - fromB.px;
  const dy = toB.py - fromB.py;
  // 1px ≈ 0.67m at this map scale (650m / 972px)
  const dist = Math.round(Math.hypot(dx, dy) * 0.67);
  const mins = Math.max(1, Math.round(dist / 80));
  const dir = dx > 0 ? 'east' : 'west';
  const ns  = dy > 0 ? 'south' : 'north';

  return {
    dist, mins,
    steps: [
      `Exit ${fromB.name} and proceed to the nearest campus road`,
      dist > 250
        ? `Walk ${ns} then ${dir} along the main campus road (~${dist}m)`
        : `Follow the internal path ${dir} to ${toB.name} (~${dist}m)`,
      `Arrive at ${toB.name}`,
    ]
  };
}

const CAT_COLOR = {
  hospital:'#E53935', college:'#1565C0', hostel:'#EF8C00', admin:'#6A1B9A',
  sports:'#2E7D32', amenity:'#00838F', blood_bank:'#B71C1C', dental:'#AD1457',
  rehab:'#00695C', skills_lab:'#455A64',
};

export default function MapPage() {
  const [sp] = useSearchParams();
  const initQ = sp.get('q') || '';
  const isMobile = useIsMobile();

  const [selected, setSelected]   = useState(null);
  const [fromB,    setFromB]       = useState(null);
  const [toB,      setToB]         = useState(null);
  const [routePts, setRoutePts]    = useState([]);
  const [directions, setDirections]= useState(null);
  const [pickFor,  setPickFor]     = useState(null);
  const [search,   setSearch]      = useState('');
  const [results,  setResults]     = useState([]);
  const [showStops,setShowStops]   = useState(true);
  const [panelOpen,setPanelOpen]   = useState(false);
  const [buggies,  setBuggies]     = useState([]);
  const [imgSize,  setImgSize]     = useState({ w: 1, h: 1 });
  const imgRef = useRef(null);
  const containerRef = useRef(null);

  // Auto-select from ?q=
  useEffect(() => {
    if (!initQ) return;
    const q = initQ.toLowerCase();
    const m = BUILDINGS.find(b => b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q));
    if (m) setSelected(m);
  }, [initQ]);

  // Load buggies
  useEffect(() => {
    api.get('/buggy/live').then(r => setBuggies(r.data)).catch(() => {});
  }, []);

  // Track image render size for overlay positioning
  useEffect(() => {
    function update() {
      if (imgRef.current) {
        setImgSize({ w: imgRef.current.offsetWidth, h: imgRef.current.offsetHeight });
      }
    }
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Search
  useEffect(() => {
    if (search.length < 2) { setResults([]); return; }
    const q = search.toLowerCase();
    setResults(BUILDINGS.filter(b =>
      b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q)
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
    setRoutePts(getRoute(fromB, toB));
    setDirections(getSteps(fromB, toB));
  }

  function clearRoute() {
    setFromB(null); setToB(null); setRoutePts([]); setDirections(null);
  }

  // Convert pixel coords to rendered position on image
  function toStyle(px, py) {
    const left = ((px - 18) / 972 * 100).toFixed(3) + '%';
    const top  = ((py - 75) / 490 * 100).toFixed(3) + '%';
    return { position:'absolute', left, top, transform:'translate(-50%,-50%)', zIndex:10 };
  }

  // Convert pixel points to SVG polyline string
  function toSVGPoints(pts) {
    return pts.map(([px, py]) => {
      const x = (px - 18) / 972 * imgSize.w;
      const y = (py - 75) / 490 * imgSize.h;
      return `${x},${y}`;
    }).join(' ');
  }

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
            <span>Select {pickFor === 'from' ? 'start' : 'destination'} from map or list</span>
            <button onClick={() => setPickFor(null)} style={{ background:'none', border:'none', color:'#B8860B', cursor:'pointer', fontWeight:900, fontSize:16, lineHeight:1 }}>×</button>
          </div>
        )}
        <div style={{ position:'relative' }}>
          <svg style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)' }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search buildings..."
            style={{ width:'100%', padding:'9px 28px 9px 28px', border:'1.5px solid var(--border)', borderRadius:7, fontSize:'16px', outline:'none', background:'var(--surface-2)', color:'var(--text)' }}
          />
          {search && <button onClick={() => { setSearch(''); setResults([]); }} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:18, lineHeight:1 }}>×</button>}
        </div>
        {results.length > 0 && (
          <div style={{ position:'absolute', left:10, right:10, top: pickFor?96:52, zIndex:9999, background:'#fff', border:'1px solid var(--border)', borderRadius:8, boxShadow:'var(--shadow-lg)', maxHeight:220, overflowY:'auto' }}>
            {results.map(r => (
              <button key={r.code} onClick={() => selectBuilding(r)} style={{ display:'flex', alignItems:'center', gap:9, width:'100%', padding:'9px 12px', background:'none', border:'none', borderBottom:'1px solid var(--border)', cursor:'pointer', textAlign:'left' }}>
                <div style={{ width:22, height:22, borderRadius:'50%', background:r.color, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:900, flexShrink:0 }}>{r.num}</div>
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
      <div style={{ padding:'10px 12px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)', flexShrink:0 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
          <span style={{ fontWeight:800, fontSize:'0.82rem', color:'var(--text)' }}>Route Planner</span>
          {(fromB||toB) && <button onClick={clearRoute} style={{ background:'none', border:'none', color:'var(--red)', fontSize:'0.74rem', fontWeight:700, cursor:'pointer' }}>Clear</button>}
        </div>
        <button onClick={() => { setPickFor('from'); setSearch(''); setResults([]); }} style={{ display:'block', width:'100%', padding:'9px 10px', marginBottom:6, border:`1.5px solid ${fromB ? '#2E7D32' : 'var(--border)'}`, borderRadius:7, background: fromB?'#E8F5E9':'#fff', textAlign:'left', fontSize:'0.84rem', cursor:'pointer', fontWeight:fromB?700:400, color:fromB?'#1B5E20':'var(--text-muted)' }}>
          {fromB ? `From: ${fromB.name}` : 'Select start location...'}
        </button>
        <button onClick={() => { setPickFor('to'); setSearch(''); setResults([]); }} style={{ display:'block', width:'100%', padding:'9px 10px', marginBottom:8, border:`1.5px solid ${toB ? '#C62828' : 'var(--border)'}`, borderRadius:7, background: toB?'#FFEBEE':'#fff', textAlign:'left', fontSize:'0.84rem', cursor:'pointer', fontWeight:toB?700:400, color:toB?'#B71C1C':'var(--text-muted)' }}>
          {toB ? `To: ${toB.name}` : 'Select destination...'}
        </button>
        <button onClick={calcRoute} disabled={!fromB||!toB} style={{ width:'100%', padding:'10px', background:fromB&&toB?'var(--navy)':'var(--border)', color:fromB&&toB?'#fff':'var(--text-muted)', border:'none', borderRadius:7, fontWeight:700, fontSize:'0.86rem', cursor:fromB&&toB?'pointer':'not-allowed' }}>
          Get Directions
        </button>

        {directions && (
          <div style={{ marginTop:10, background:'#fff', border:'1px solid var(--border)', borderRadius:8, overflow:'hidden' }}>
            <div style={{ background:'var(--navy)', color:'#fff', padding:'8px 11px', fontSize:'0.78rem', fontWeight:700, display:'flex', gap:12 }}>
              <span>{directions.dist}m</span><span>~{directions.mins} min walk</span>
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

      {/* Buggy stops toggle */}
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
                <div style={{ fontSize:'0.74rem', color:'var(--text-muted)', marginTop:2 }}>{selected.desc}</div>
              </div>
            </div>
            <button onClick={() => setSelected(null)} style={{ background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:16, lineHeight:1, flexShrink:0, marginLeft:6 }}>×</button>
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
            background: selected?.code===b.code||fromB?.code===b.code||toB?.code===b.code ? 'var(--blue-light)' : 'transparent',
            border:'none', borderBottom:'1px solid var(--border)',
            borderLeft: selected?.code===b.code?`3px solid var(--navy)`:fromB?.code===b.code?`3px solid #2E7D32`:toB?.code===b.code?`3px solid #C62828`:'3px solid transparent',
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

  return (
    <div style={{ display:'flex', flexDirection: isMobile?'column':'row', height: isMobile?'auto':'calc(100vh - 115px)' }}>

      {/* Sidebar — desktop */}
      {!isMobile && (
        <aside style={{ width:290, background:'#fff', borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', flexShrink:0, overflow:'hidden' }}>
          {sidePanel}
        </aside>
      )}

      {/* Map area */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Campus map image with overlays */}
        <div ref={containerRef} style={{ flex:1, position:'relative', overflow:'auto', background:'#1a2435', display:'flex', alignItems:'flex-start', justifyContent:'center' }}>
          <div style={{ position:'relative', display:'inline-block', width:'100%', maxWidth:'100%' }}>

            {/* Campus map image */}
            <img
              ref={imgRef}
              src="/campus-map.jpeg"
              alt="ESIC Campus Map & Building Directory"
              onLoad={() => setImgSize({ w: imgRef.current.offsetWidth, h: imgRef.current.offsetHeight })}
              style={{ width:'100%', height:'auto', display:'block', userSelect:'none' }}
              draggable={false}
            />

            {/* SVG overlay for roads and route */}
            <svg style={{ position:'absolute', top:0, left:0, width:'100%', height:'100%', pointerEvents:'none', overflow:'visible' }}
              viewBox={`0 0 ${imgSize.w} ${imgSize.h}`}
              preserveAspectRatio="none"
            >
              {/* Route line — bright blue dashed, follows roads */}
              {routePts.length > 1 && (
                <polyline
                  points={toSVGPoints(routePts)}
                  fill="none"
                  stroke="#1565C0"
                  strokeWidth="4"
                  strokeDasharray="12 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.95"
                />
              )}
              {/* Route start/end circles */}
              {fromB && routePts.length > 1 && (() => {
                const x = (fromB.px - 18) / 972 * imgSize.w;
                const y = (fromB.py - 75) / 490 * imgSize.h;
                return <circle cx={x} cy={y} r="8" fill="#2E7D32" stroke="#fff" strokeWidth="2.5" />;
              })()}
              {toB && routePts.length > 1 && (() => {
                const x = (toB.px - 18) / 972 * imgSize.w;
                const y = (toB.py - 75) / 490 * imgSize.h;
                return <circle cx={x} cy={y} r="8" fill="#C62828" stroke="#fff" strokeWidth="2.5" />;
              })()}
            </svg>

            {/* Building markers */}
            {BUILDINGS.map(b => {
              const isSel  = selected?.code === b.code;
              const isFrom = fromB?.code === b.code;
              const isTo   = toB?.code   === b.code;
              const hl     = isSel || isFrom || isTo;
              const col    = isFrom ? '#1B5E20' : isTo ? '#C62828' : b.color;
              const size   = hl ? 32 : 24;
              const pos    = toStyle(b.px, b.py);
              return (
                <div key={b.code} style={{ ...pos, zIndex: hl ? 50 : 10 }}>
                  <button
                    onClick={() => selectBuilding(b)}
                    title={b.name}
                    style={{
                      width:size, height:size, borderRadius:'50%',
                      background:col, border:`${hl?3:2}px solid #fff`,
                      display:'flex', alignItems:'center', justifyContent:'center',
                      fontSize: hl?13:10, fontWeight:900, color:'#fff',
                      cursor:'pointer', boxShadow: hl?`0 0 0 3px ${col}55,0 3px 12px rgba(0,0,0,.5)`:'0 2px 6px rgba(0,0,0,.4)',
                      fontFamily:'Inter,sans-serif',
                      transition:'all .2s',
                      outline:'none', padding:0,
                    }}
                  >
                    {b.num}
                  </button>
                  {/* Label */}
                  {hl && (
                    <div style={{
                      position:'absolute', bottom:'calc(100% + 5px)', left:'50%', transform:'translateX(-50%)',
                      background: isFrom?'rgba(27,94,32,.95)':isTo?'rgba(183,28,28,.95)':'rgba(10,35,66,.92)',
                      color:'#fff', padding:'3px 9px', borderRadius:5,
                      fontSize:'0.72rem', fontWeight:700, whiteSpace:'nowrap',
                      boxShadow:'0 2px 8px rgba(0,0,0,.4)',
                    }}>
                      {isFrom?'FROM: ':isTo?'TO: ':''}{b.short}
                    </div>
                  )}
                </div>
              );
            })}

            {/* E-Buggy stops */}
            {showStops && STOPS.map(s => {
              const pos = toStyle(s.px, s.py);
              return (
                <div key={s.code} style={{ ...pos, zIndex:8 }}>
                  <div title={`Stop ${s.num}: ${s.name}`} style={{
                    width:20, height:20, borderRadius:'50%',
                    background:'#0057B7', border:'2px solid #fff',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:9, fontWeight:900, color:'#fff',
                    boxShadow:'0 1px 5px rgba(0,0,80,.5)',
                    fontFamily:'Inter,sans-serif', cursor:'default',
                  }}>
                    {s.num}
                  </div>
                </div>
              );
            })}

          </div>
        </div>

        {/* Mobile bottom panel */}
        {isMobile && (
          <div style={{ background:'#fff', borderTop:'1px solid var(--border)', maxHeight: panelOpen?'55vh':'auto', overflow:'hidden', display:'flex', flexDirection:'column' }}>
            <button onClick={() => setPanelOpen(o => !o)} style={{ width:'100%', padding:'11px 14px', background:'var(--navy)', color:'#fff', border:'none', cursor:'pointer', display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
              <span style={{ fontWeight:700, fontSize:'0.88rem' }}>
                {selected ? selected.name : fromB && toB ? `${fromB.short} → ${toB.short}` : 'Campus Map — Tap to search'}
              </span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
                {panelOpen ? <path d="M18 15l-6-6-6 6"/> : <path d="M6 9l6 6 6-6"/>}
              </svg>
            </button>
            {panelOpen && <div style={{ flex:1, overflowY:'auto' }}>{sidePanel}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
