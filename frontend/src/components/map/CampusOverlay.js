// ================================================================
// ESIC Medical College, Hospital & PGIMSR — Kalaburagi
// Campus Map & Building Directory — Calibrated 2D Map
//
// CONFIRMED REFERENCE: 17°19'15.3"N, 76°52'22.2"E
//   = 17.32092°N, 76.87283°E (printed on campus map)
//
// IMAGE CALIBRATION (new clean 2D map, 1040×600px):
//   Campus drawing area: x=20–1000px, y=80–580px
//   Width  = 980px = ~650m → 1px = 0.664m
//   Height = 500px = ~490m → 1px = 0.98m
//
//   GPS mapping:
//     x=20   → lng=76.8695  (west edge)
//     x=1000 → lng=76.8749  (east edge, before compass/scale)
//     y=80   → lat=17.3254  (north edge)
//     y=580  → lat=17.3197  (south edge, before scale bar)
//
//   Formula:
//     lng = 76.8695 + (px - 20) / 980 * 0.0054
//     lat = 17.3254 - (py - 80) / 500 * 0.0057
//
// BUILDING PIXEL CENTRES read from image:
//   1=Medical College    px(390,435)
//   2=Main Hospital&OPD  px(600,435)
//   3=Blood Bank         px(590,320)
//   4=Dental&Nursing     px(885,265)
//   5=Auditorium         px(385,275)
//   6=Admin Block        px(130,455)
//   7=Girls Hostel       px(885,185)
//   8=Staff/PG Quarters  px(130,120)
//   9=Research Block     px(570,265)
//  10=Boys Hostel        px(130,185)
//  11=Staff/Boys Hostel  px(130,270)
//  12=Academic Research  px(385,185)
//  13=Dental Block 2     px(820,350)
//  14=Dental Block 3     px(885,350)
//  15=Sports Ground      px(625,185)
//  16=Physio&Rehab       px(130,350)
//  17=Clinical Skills    px(885,455)
// ================================================================

// Full image bounds
export const CAMPUS_BOUNDS = [
  [17.3194, 76.8692],   // SW
  [17.3258, 76.8752],   // NE
];

export const CAMPUS_CENTER = [17.3225, 76.8720];

// Helper: pixel to GPS
// px(x,y) where x=0..1040, y=0..600
function px(x, y) {
  const lng = 76.8695 + (x - 20) / 980 * 0.0054;
  const lat = 17.3254 - (y - 80) / 500 * 0.0057;
  return { lat: Math.round(lat * 100000) / 100000, lng: Math.round(lng * 100000) / 100000 };
}

export const CAT_COLOR = {
  hospital:   '#E53935',
  college:    '#1565C0',
  hostel:     '#EF8C00',
  admin:      '#6A1B9A',
  sports:     '#2E7D32',
  amenity:    '#00838F',
  blood_bank: '#B71C1C',
  dental:     '#AD1457',
  rehab:      '#00695C',
  skills_lab: '#455A64',
};

// ── BUILDINGS (pixel-calibrated) ──────────────────────────────────
const b = {
  1:  px(390, 435),   // Medical College
  2:  px(600, 435),   // Main Hospital & OPD
  3:  px(590, 320),   // Blood Bank
  4:  px(885, 265),   // Dental & Nursing College
  5:  px(385, 275),   // Auditorium
  6:  px(130, 455),   // Admin Block
  7:  px(885, 185),   // Girls Hostel
  8:  px(130, 120),   // Staff/PG Quarters
  9:  px(570, 265),   // Research Block
  10: px(130, 185),   // Boys Hostel
  11: px(130, 270),   // Staff/Boys Hostel
  12: px(385, 185),   // Academic Research
  13: px(820, 350),   // Dental Block 2
  14: px(885, 350),   // Dental Block 3
  15: px(625, 185),   // Sports Ground
  16: px(130, 350),   // Physio & Rehab
  17: px(885, 455),   // Clinical Skills Lab
};

export const CAMPUS_DEPARTMENTS = [
  { code:'MED_COL',      num:1,  name:'ESIC Medical College & PGIMSR',       short:'Medical College', floor:'Ground', category:'college',    lat:b[1].lat, lng:b[1].lng, desc:'College Block — MBBS, MD/MS, Postgraduate Programmes' },
  { code:'HOSP_OPD',     num:2,  name:'Main Hospital & OPD',                  short:'Main Hospital',  floor:'Ground', category:'hospital',   lat:b[2].lat, lng:b[2].lng, desc:'General Hospital — OPD, Emergency, ICU, Surgery, Wards' },
  { code:'BLOOD_BANK',   num:3,  name:'ESIC Blood Bank Gulbarga',             short:'Blood Bank',     floor:'Ground', category:'blood_bank', lat:b[3].lat, lng:b[3].lng, desc:'Blood Bank Unit — Transfusion & Donation Services' },
  { code:'DENTAL',       num:4,  name:'Dental & Nursing College',             short:'Dental College', floor:'Ground', category:'dental',     lat:b[4].lat, lng:b[4].lng, desc:'Dental & Nursing College Block' },
  { code:'AUDITORIUM',   num:5,  name:'ESIC International Auditorium',        short:'Auditorium',     floor:'Ground', category:'amenity',    lat:b[5].lat, lng:b[5].lng, desc:'Main Auditorium — Conferences, Convocations, Events' },
  { code:'ADMIN',        num:6,  name:'Academic Administration Block',         short:'Admin Block',    floor:'Ground', category:'admin',      lat:b[6].lat, lng:b[6].lng, desc:'Administration, Faculty Offices, Academic Departments' },
  { code:'GIRLS_HOSTEL', num:7,  name:'Girls Hostel',                         short:'Girls Hostel',   floor:'Campus', category:'hostel',     lat:b[7].lat, lng:b[7].lng, desc:'Girls Hostel Block — Student Accommodation' },
  { code:'STAFF_PG',     num:8,  name:'Staff Quarters / PG Resident Blocks',  short:'PG Quarters',    floor:'Campus', category:'hostel',     lat:b[8].lat, lng:b[8].lng, desc:'Staff Quarters & Postgraduate Resident Accommodation' },
  { code:'RESEARCH',     num:9,  name:'Research Block',                        short:'Research Block', floor:'Ground', category:'college',    lat:b[9].lat, lng:b[9].lng, desc:'Research Block — Laboratories, Seminar Halls' },
  { code:'BOYS_HOSTEL',  num:10, name:'Boys Hostel',                           short:'Boys Hostel',    floor:'Campus', category:'hostel',     lat:b[10].lat,lng:b[10].lng,desc:'Boys Hostel Block — Student Accommodation' },
  { code:'STAFF_QTR',    num:11, name:'Staff Quarters / Boys Hostel',          short:'Staff Qtr',      floor:'Campus', category:'hostel',     lat:b[11].lat,lng:b[11].lng,desc:'Staff Residential Quarters' },
  { code:'ACAD_RES',     num:12, name:'Academic Research Block',               short:'Academic Res',   floor:'Ground', category:'college',    lat:b[12].lat,lng:b[12].lng,desc:'Academic Research — Laboratories' },
  { code:'DENTAL_2',     num:13, name:'Dental & Nursing College (Block 2)',    short:'Dental B2',      floor:'Ground', category:'dental',     lat:b[13].lat,lng:b[13].lng,desc:'Dental & Nursing College — Block 2' },
  { code:'DENTAL_3',     num:14, name:'Dental & Nursing College (Block 3)',    short:'Dental B3',      floor:'Ground', category:'dental',     lat:b[14].lat,lng:b[14].lng,desc:'Dental & Nursing College — Block 3' },
  { code:'SPORTS',       num:15, name:'Sports Ground & Court',                 short:'Sports Ground',  floor:'Campus', category:'sports',     lat:b[15].lat,lng:b[15].lng,desc:'Sports Ground, Tennis Courts, Athletic Track' },
  { code:'REHAB',        num:16, name:'Physiotherapy & Rehab Centre',          short:'Physio Centre',  floor:'Ground', category:'rehab',      lat:b[16].lat,lng:b[16].lng,desc:'Physiotherapy & Rehabilitation Centre' },
  { code:'SKILLS_LAB',   num:17, name:'Clinical Skills & Simulation Lab',      short:'Skills Lab',     floor:'Ground', category:'skills_lab', lat:b[17].lat,lng:b[17].lng,desc:'Clinical Skills Centre — Simulation & Procedural Training' },
];

// ── E-BUGGY STOPS (road junctions from the map) ──────────────────
// Blue circles visible as amenity markers on the campus map
const s = {
  1:  px(540, 575),   // Main Gate — south entrance road
  2:  px(390, 490),   // Medical College entrance
  3:  px(600, 490),   // Hospital entrance
  4:  px(590, 380),   // Blood Bank junction
  5:  px(385, 370),   // Auditorium junction
  6:  px(230, 490),   // Admin / west road
  7:  px(885, 240),   // Girls Hostel
  8:  px(130, 155),   // PG Quarters
  9:  px(230, 155),   // Boys Hostel / Research junction
  10: px(130, 230),   // Staff Quarters west
  11: px(620, 240),   // Sports / mid-campus junction
  12: px(885, 320),   // Dental area junction
  13: px(885, 490),   // Clinical Skills junction
  14: px(230, 390),   // Physio & Rehab junction
};

export const CAMPUS_STOPS = [
  { code:'BS01', name:'Main Gate South',       lat:s[1].lat,  lng:s[1].lng,  num:1  },
  { code:'BS02', name:'Medical College',        lat:s[2].lat,  lng:s[2].lng,  num:2  },
  { code:'BS03', name:'Main Hospital / OPD',    lat:s[3].lat,  lng:s[3].lng,  num:3  },
  { code:'BS04', name:'Blood Bank',             lat:s[4].lat,  lng:s[4].lng,  num:4  },
  { code:'BS05', name:'Auditorium',             lat:s[5].lat,  lng:s[5].lng,  num:5  },
  { code:'BS06', name:'Admin Block West',       lat:s[6].lat,  lng:s[6].lng,  num:6  },
  { code:'BS07', name:'Girls Hostel',           lat:s[7].lat,  lng:s[7].lng,  num:7  },
  { code:'BS08', name:'PG Staff Quarters',      lat:s[8].lat,  lng:s[8].lng,  num:8  },
  { code:'BS09', name:'Boys Hostel',            lat:s[9].lat,  lng:s[9].lng,  num:9  },
  { code:'BS10', name:'Staff Quarters',         lat:s[10].lat, lng:s[10].lng, num:10 },
  { code:'BS11', name:'Sports Ground',          lat:s[11].lat, lng:s[11].lng, num:11 },
  { code:'BS12', name:'Dental & Nursing',       lat:s[12].lat, lng:s[12].lng, num:12 },
  { code:'BS13', name:'Clinical Skills Lab',    lat:s[13].lat, lng:s[13].lng, num:13 },
  { code:'BS14', name:'Physio & Rehab',         lat:s[14].lat, lng:s[14].lng, num:14 },
];

// ── CAMPUS ROADS (traced from grey road network in map image) ─────
// Roads are the grey paths visible between buildings
export const CAMPUS_ROADS = (() => {
  // Convert pixel pairs to [lat,lng] arrays
  const r = (...pts) => pts.map(([x,y]) => [px(x,y).lat, px(x,y).lng]);
  return [
    // Outer ring road — south edge
    r([20,555],[270,555],[540,555],[700,555],[980,555]),
    // Outer ring road — north edge
    r([20,105],[270,105],[540,105],[700,105],[980,105]),
    // Outer ring road — west edge
    r([20,105],[20,280],[20,420],[20,555]),
    // Outer ring road — east edge
    r([980,105],[980,280],[980,420],[980,555]),

    // Main N-S spine (centre, between col.1 and hospital)
    r([540,105],[540,220],[540,370],[540,490],[540,555]),
    // West N-S road (behind admin/hostel blocks)
    r([270,105],[270,220],[270,370],[270,490],[270,555]),
    // East N-S road (dental/clinical side)
    r([760,105],[760,220],[760,370],[760,490],[760,555]),

    // E-W roads
    r([20,220],[270,220],[540,220],[760,220],[980,220]),   // upper E-W
    r([20,370],[270,370],[540,370],[760,370],[980,370]),   // middle E-W
    r([20,490],[270,490],[540,490],[760,490],[980,490]),   // lower E-W

    // Internal connectors
    r([270,490],[390,490],[540,490]),                      // college to hospital
    r([540,370],[590,340],[590,310]),                      // blood bank spur
    r([540,220],[590,220],[590,265]),                      // research block spur
  ];
})();

// ── ROUTE WAYPOINTS (road-following paths) ─────────────────────────
export const CAMPUS_ROUTES = (() => {
  const r = (...pts) => pts.map(([x,y]) => [px(x,y).lat, px(x,y).lng]);
  return {
    'BS01:BS02': r([540,555],[540,490],[390,490]),
    'BS01:BS03': r([540,555],[540,490]),
    'BS02:BS03': r([390,490],[540,490]),
    'BS03:BS04': r([540,490],[540,370],[590,370],[590,340]),
    'BS03:BS05': r([540,490],[540,370],[390,370]),
    'BS04:BS07': r([590,340],[760,340],[760,220],[885,220]),
    'BS05:BS06': r([390,370],[270,370],[270,490]),
    'BS05:BS12': r([390,370],[760,370],[760,320]),
    'BS06:BS10': r([270,490],[270,370],[270,220]),
    'BS09:BS08': r([270,155],[130,155]),
    'BS10:BS09': r([270,230],[270,155]),
    'BS10:BS11': r([270,230],[270,220],[540,220],[620,220]),
    'BS11:BS07': r([620,220],[760,220],[885,220]),
    'BS01:BS14': r([540,555],[270,555],[270,490],[270,390]),
    'BS02:BS05': r([390,490],[390,370]),
    'BS13:BS03': r([885,490],[760,490],[540,490]),
  };
})();
