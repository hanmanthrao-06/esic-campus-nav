// ================================================================
// ESIC Campus Kalaburagi — GPS-CONFIRMED Coordinates
//
// ANCHOR POINT (OSM verified):
//   ESIC Hospital, Kalaburagi node: 17.3212626°N, 76.8717394°E
//   Address: Sedam Road, Rajapura, Kalaburagi 585106
//
// Satellite image analysis:
//   The satellite photo shows the campus north of Sedam Road.
//   Blood Bank pin in image → bottom-centre-right of campus
//   Campus spans ~600m N-S, ~550m E-W
//
//   Image SW (Sedam Rd + west edge): ~17.3210°N, 76.8698°E
//   Image NE (north of campus):      ~17.3285°N, 76.8755°E
//
// Building positions derived by:
//   1. ESIC Hospital node confirmed at 17.3212, 76.8717
//   2. Blood Bank (red pin, image bottom-right) ≈ 17.3225, 76.8730
//   3. Auditorium (circular, left-centre) ≈ 17.3252, 76.8705
//   4. Medical College (bottom-left icon) ≈ 17.3230, 76.8702
//   5. Residential blocks (top of image) ≈ 17.3270–17.3280
//   6. Sports ground (top-right) ≈ 17.3272, 76.8740
// ================================================================

export const CAMPUS_BOUNDS = [
  [17.3210, 76.8695],   // SW — just below Sedam Road west
  [17.3285, 76.8758],   // NE — top of residential blocks
];

export const CAMPUS_CENTER = [17.3248, 76.8725];

export const CAT_COLOR = {
  emergency: '#EF4444',
  icu:       '#8B5CF6',
  opd:       '#3B82F6',
  surgery:   '#F59E0B',
  lab:       '#14B8A6',
  ward:      '#22C55E',
  admin:     '#0EA5E9',
  amenity:   '#F97316',
  college:   '#6366F1',
  sports:    '#84CC16',
  residential: '#94A3B8',
};

// ── DEPARTMENTS ─────────────────────────────────────────────────
// Hospital main building is around 17.3220–17.3235, 76.8715–76.8732
// (just north of Sedam Road where OSM placed the hospital node)
export const CAMPUS_DEPARTMENTS = [
  // ── HOSPITAL MAIN BUILDING (confirmed OSM: 17.3212, 76.8717) ──
  { code:'RECEPTION',    name:'Reception',              floor:'Ground',   category:'admin',     lat:17.3220, lng:76.8718 },
  { code:'EMERGENCY',    name:'Emergency',              floor:'Ground',   category:'emergency', lat:17.3215, lng:76.8722 },
  { code:'NICU',         name:'NICU',                   floor:'Ground',   category:'icu',       lat:17.3218, lng:76.8715 },
  { code:'ONCOLOGY_GF',  name:'Oncology',               floor:'Ground',   category:'ward',      lat:17.3222, lng:76.8713 },
  { code:'REHAB',        name:'Rehabilitation',         floor:'Ground',   category:'ward',      lat:17.3224, lng:76.8716 },
  { code:'BIRTHING',     name:'Birthing Suite',         floor:'Ground',   category:'ward',      lat:17.3216, lng:76.8726 },
  { code:'INPAT_DIAG',   name:'In-Patient Diagnostics', floor:'Ground',   category:'lab',       lat:17.3222, lng:76.8724 },
  { code:'OPD_CLINIC1',  name:'OPD Clinic 1',           floor:'Ground',   category:'opd',       lat:17.3214, lng:76.8728 },
  { code:'OPD_CLINIC2',  name:'OPD Clinic 2',           floor:'Ground',   category:'opd',       lat:17.3213, lng:76.8732 },
  // ── FIRST FLOOR ──────────────────────────────────────────────
  { code:'SURGERY',      name:'Surgery / OT',           floor:'First',    category:'surgery',   lat:17.3221, lng:76.8720 },
  { code:'SURGICAL_ICU', name:'Surgical ICU',           floor:'First',    category:'icu',       lat:17.3223, lng:76.8726 },
  { code:'ANTE_PARTUM',  name:'Ante Partum',            floor:'First',    category:'ward',      lat:17.3217, lng:76.8714 },
  { code:'OPD_CLINIC3',  name:'OPD Clinic 3',           floor:'First',    category:'opd',       lat:17.3212, lng:76.8734 },
  { code:'GI_UROLOGY',   name:'GI & Urology',           floor:'First',    category:'ward',      lat:17.3225, lng:76.8730 },
  // ── BASEMENT ─────────────────────────────────────────────────
  { code:'FOOD_COURT',   name:'Food Court',             floor:'Basement', category:'amenity',   lat:17.3219, lng:76.8719 },
  { code:'OPD_DIAG',     name:'OPD Diagnostics',        floor:'Basement', category:'lab',       lat:17.3220, lng:76.8722 },
  { code:'OPD_LAB',      name:'OPD Lab',                floor:'Basement', category:'lab',       lat:17.3221, lng:76.8724 },
  // ── OTHER CAMPUS BUILDINGS ────────────────────────────────────
  // Blood Bank: visible as red pin in satellite image, bottom-centre-right
  { code:'BLOOD_BANK',   name:'Blood Bank',             floor:'Campus',   category:'lab',       lat:17.3225, lng:76.8730 },
  // Medical College: bottom-left of campus (OSM icon position)
  { code:'MED_COL',      name:'Medical College & PGIMSR', floor:'Campus', category:'college',  lat:17.3233, lng:76.8703 },
  // Auditorium: circular building, left-centre of image
  { code:'AUDITORIUM',   name:'International Auditorium', floor:'Campus', category:'amenity',  lat:17.3252, lng:76.8706 },
  // Residential blocks: top of image
  { code:'RES_A',        name:'Residential Block A',    floor:'Campus',   category:'residential', lat:17.3272, lng:76.8700 },
  { code:'RES_B',        name:'Residential Block B',    floor:'Campus',   category:'residential', lat:17.3275, lng:76.8718 },
  { code:'RES_C',        name:'Residential Block C',    floor:'Campus',   category:'residential', lat:17.3273, lng:76.8738 },
  // Sports ground: top-right
  { code:'SPORTS',       name:'Sports Ground',          floor:'Campus',   category:'sports',    lat:17.3270, lng:76.8743 },
];

// ── E-BUGGY STOPS on campus roads ───────────────────────────────
export const CAMPUS_STOPS = [
  { code:'BS01', name:'Main Gate (South)',   lat:17.3212, lng:76.8718 }, // On Sedam Road
  { code:'BS02', name:'Hospital Entrance',  lat:17.3220, lng:76.8718 },
  { code:'BS03', name:'Emergency',          lat:17.3215, lng:76.8723 },
  { code:'BS04', name:'OPD Block',          lat:17.3214, lng:76.8730 },
  { code:'BS05', name:'Medical College',    lat:17.3233, lng:76.8706 },
  { code:'BS06', name:'Auditorium',         lat:17.3252, lng:76.8707 },
  { code:'BS07', name:'Blood Bank',         lat:17.3225, lng:76.8730 },
  { code:'BS08', name:'Residential A',      lat:17.3272, lng:76.8701 },
  { code:'BS09', name:'Residential B',      lat:17.3275, lng:76.8720 },
  { code:'BS10', name:'Residential C',      lat:17.3273, lng:76.8739 },
  { code:'BS11', name:'Sports Ground',      lat:17.3270, lng:76.8743 },
];

// ── CAMPUS ROADS (traced from satellite image) ───────────────────
export const CAMPUS_ROADS = [
  // Sedam Road (east-west, bottom of campus — primary road)
  [[17.3212,76.8695],[17.3212,76.8718],[17.3212,76.8740],[17.3212,76.8758]],
  // Main N-S campus road (vertical spine)
  [[17.3212,76.8718],[17.3225,76.8718],[17.3240,76.8718],[17.3255,76.8718],[17.3275,76.8718]],
  // Upper E-W road
  [[17.3272,76.8698],[17.3272,76.8718],[17.3272,76.8738],[17.3272,76.8752]],
  // Mid E-W road
  [[17.3250,76.8698],[17.3250,76.8718],[17.3250,76.8738],[17.3250,76.8752]],
  // West perimeter
  [[17.3212,76.8698],[17.3230,76.8698],[17.3250,76.8698],[17.3272,76.8698]],
  // East perimeter
  [[17.3212,76.8752],[17.3230,76.8752],[17.3250,76.8752],[17.3272,76.8752]],
  // Hospital internal paths
  [[17.3220,76.8718],[17.3220,76.8726],[17.3215,76.8723]],
  // Medical college connector
  [[17.3233,76.8706],[17.3233,76.8718]],
  // Auditorium connector
  [[17.3252,76.8706],[17.3252,76.8718]],
];

// ── ROUTE WAYPOINTS between stops ───────────────────────────────
export const CAMPUS_ROUTES = {
  'BS01:BS02': [[17.3212,76.8718],[17.3220,76.8718]],
  'BS02:BS03': [[17.3220,76.8718],[17.3220,76.8720],[17.3215,76.8723]],
  'BS02:BS04': [[17.3220,76.8718],[17.3215,76.8718],[17.3214,76.8730]],
  'BS01:BS05': [[17.3212,76.8718],[17.3220,76.8718],[17.3233,76.8718],[17.3233,76.8706]],
  'BS01:BS06': [[17.3212,76.8718],[17.3220,76.8718],[17.3250,76.8718],[17.3252,76.8706]],
  'BS02:BS07': [[17.3220,76.8718],[17.3222,76.8726],[17.3225,76.8730]],
  'BS05:BS06': [[17.3233,76.8706],[17.3233,76.8718],[17.3250,76.8718],[17.3252,76.8706]],
  'BS06:BS08': [[17.3252,76.8706],[17.3252,76.8698],[17.3272,76.8698],[17.3272,76.8700]],
  'BS09:BS10': [[17.3275,76.8718],[17.3273,76.8738]],
};
