// ================================================================
// ESIC Medical College, Hospital & PGIMSR — Kalaburagi
// Campus Map & Building Directory — 2D Campus Map
//
// CONFIRMED COORDINATES from campus map image:
//   Reference point: 17°19'15.3"N, 76°52'22.2"E
//   = 17.32092°N, 76.87283°E
//
// Campus scale from map: 0–200m shown
// Campus bounds derived by proportional mapping from the
// official 2D Campus Directory Map image
//
// Map image pixel layout (1024×768 approx):
//   Top-left  (NW) ≈ 17.3252°N, 76.8695°E
//   Top-right (NE) ≈ 17.3252°N, 76.8760°E
//   Bot-left  (SW) ≈ 17.3195°N, 76.8695°E
//   Bot-right (SE) ≈ 17.3195°N, 76.8760°E
//   Campus width  ≈ 650m E-W
//   Campus height ≈ 630m N-S
//
// E-Buggy stops = numbered circles on the map (amenity markers)
// ================================================================

export const CAMPUS_BOUNDS = [
  [17.3195, 76.8695],   // SW
  [17.3253, 76.8762],   // NE
];

export const CAMPUS_CENTER = [17.3224, 76.8728];

export const CAT_COLOR = {
  hospital:    '#E53935',
  college:     '#1565C0',
  hostel:      '#EF8C00',
  admin:       '#6A1B9A',
  sports:      '#2E7D32',
  amenity:     '#00838F',
  blood_bank:  '#B71C1C',
  dental:      '#AD1457',
  rehab:       '#00695C',
  skills_lab:  '#37474F',
};

// ── NUMBERED BUILDINGS (from campus map 1-17) ───────────────────
// Positions derived from proportional pixel mapping of the
// official campus directory map image
export const CAMPUS_DEPARTMENTS = [
  // ── HEALTHCARE / HOSPITAL ──────────────────────────────────────
  {
    code: 'HOSP_OPD', num: 2,
    name: 'Main Hospital & OPD',
    short: 'Main Hospital',
    floor: 'Ground', category: 'hospital',
    lat: 17.3210, lng: 76.8738,
    desc: 'General Hospital — Outpatient, Inpatient, Emergency, ICU, Surgery'
  },
  {
    code: 'BLOOD_BANK', num: 3,
    name: 'ESIC Blood Bank',
    short: 'Blood Bank',
    floor: 'Ground', category: 'blood_bank',
    lat: 17.3218, lng: 76.8738,
    desc: 'Blood Bank Unit — Transfusion & Donation Services'
  },
  {
    code: 'DENTAL', num: 4,
    name: 'Dental & Nursing College',
    short: 'Dental Block',
    floor: 'Ground', category: 'dental',
    lat: 17.3214, lng: 76.8752,
    desc: 'Dental & Nursing College Block — Clinical Training'
  },

  // ── ACADEMIC ───────────────────────────────────────────────────
  {
    code: 'MED_COL', num: 1,
    name: 'ESIC Medical College & PGIMSR',
    short: 'Medical College',
    floor: 'Ground', category: 'college',
    lat: 17.3207, lng: 76.8720,
    desc: 'College Block — MBBS, MD/MS & Postgraduate Programmes'
  },
  {
    code: 'ADMIN', num: 6,
    name: 'Academic / Administration Block',
    short: 'Admin Block',
    floor: 'Ground', category: 'admin',
    lat: 17.3218, lng: 76.8703,
    desc: 'Administration, Faculty Offices, Academic Block'
  },
  {
    code: 'RESEARCH', num: 12,
    name: 'Academic Research Block',
    short: 'Research Block',
    floor: 'Ground', category: 'college',
    lat: 17.3230, lng: 76.8720,
    desc: 'Research Block — Laboratories, Seminar Halls'
  },
  {
    code: 'SKILLS_LAB', num: 17,
    name: 'Clinical Skills & Simulation Lab',
    short: 'Skills Lab',
    floor: 'Ground', category: 'skills_lab',
    lat: 17.3207, lng: 76.8752,
    desc: 'Clinical Skills Centre — Simulation Mannequins, Procedural Training'
  },

  // ── AMENITIES ──────────────────────────────────────────────────
  {
    code: 'AUDITORIUM', num: 5,
    name: 'ESIC International Auditorium',
    short: 'Auditorium',
    floor: 'Ground', category: 'amenity',
    lat: 17.3222, lng: 76.8716,
    desc: 'Main Auditorium — Conferences, Convocations, Events'
  },
  {
    code: 'REHAB', num: 16,
    name: 'Physiotherapy & Rehab Centre',
    short: 'Physio Centre',
    floor: 'Ground', category: 'rehab',
    lat: 17.3218, lng: 76.8700,
    desc: 'Physiotherapy & Rehabilitation Centre'
  },
  {
    code: 'SPORTS', num: 15,
    name: 'Sports Ground & Court',
    short: 'Sports Ground',
    floor: 'Campus', category: 'sports',
    lat: 17.3242, lng: 76.8730,
    desc: 'Sports Ground, Tennis Courts, Athletic Track'
  },

  // ── HOSTELS / RESIDENTIAL ──────────────────────────────────────
  {
    code: 'GIRLS_HOSTEL', num: 7,
    name: 'Girls Hostel',
    short: 'Girls Hostel',
    floor: 'Campus', category: 'hostel',
    lat: 17.3242, lng: 76.8752,
    desc: 'Girls Hostel Block — Student Accommodation'
  },
  {
    code: 'STAFF_PG', num: 8,
    name: 'Staff Quarters / PG Resident Blocks',
    short: 'PG Quarters',
    floor: 'Campus', category: 'hostel',
    lat: 17.3248, lng: 76.8700,
    desc: 'Staff Quarters & Postgraduate Resident Accommodation'
  },
  {
    code: 'BOYS_HOSTEL', num: 9,
    name: 'Boys Hostel',
    short: 'Boys Hostel',
    floor: 'Campus', category: 'hostel',
    lat: 17.3236, lng: 76.8700,
    desc: 'Boys Hostel Block — Student Accommodation'
  },
  {
    code: 'STAFF_BOYS', num: 10,
    name: 'Staff Quarters / Boys Hostel',
    short: 'Staff Quarters',
    floor: 'Campus', category: 'hostel',
    lat: 17.3230, lng: 76.8700,
    desc: 'Staff Residential Quarters'
  },
  {
    code: 'STAFF_QTR', num: 11,
    name: 'Staff Quarters / Boys Hostel (South)',
    short: 'Staff Qtr S',
    floor: 'Campus', category: 'hostel',
    lat: 17.3222, lng: 76.8700,
    desc: 'Staff Housing — South Block'
  },
];

// ── E-BUGGY STOPS ───────────────────────────────────────────────
// Positioned at numbered circles / key junctions from the map
export const CAMPUS_STOPS = [
  { code:'BS01', name:'Main Gate South',          lat:17.3198, lng:76.8728, num:1 },
  { code:'BS02', name:'Medical College Entrance',  lat:17.3207, lng:76.8720, num:2 },
  { code:'BS03', name:'Main Hospital / OPD',       lat:17.3210, lng:76.8738, num:3 },
  { code:'BS04', name:'Blood Bank',                lat:17.3218, lng:76.8738, num:4 },
  { code:'BS05', name:'Auditorium',                lat:17.3222, lng:76.8716, num:5 },
  { code:'BS06', name:'Admin Block',               lat:17.3218, lng:76.8703, num:6 },
  { code:'BS07', name:'Girls Hostel',              lat:17.3242, lng:76.8752, num:7 },
  { code:'BS08', name:'PG Staff Quarters',         lat:17.3248, lng:76.8700, num:8 },
  { code:'BS09', name:'Boys Hostel North',         lat:17.3236, lng:76.8700, num:9 },
  { code:'BS10', name:'Staff Quarters',            lat:17.3230, lng:76.8700, num:10 },
  { code:'BS11', name:'Sports Ground',             lat:17.3242, lng:76.8730, num:11 },
  { code:'BS12', name:'Dental & Nursing',          lat:17.3214, lng:76.8752, num:12 },
  { code:'BS13', name:'Clinical Skills Lab',       lat:17.3207, lng:76.8752, num:13 },
  { code:'BS14', name:'Physio & Rehab Centre',     lat:17.3218, lng:76.8700, num:14 },
];

// ── CAMPUS ROADS (traced from campus map image) ─────────────────
// All main internal roads visible in the directory map
export const CAMPUS_ROADS = [
  // === PERIMETER / RING ROAD ===
  // South boundary (bottom road along campus edge)
  [[17.3198,76.8695],[17.3198,76.8720],[17.3198,76.8740],[17.3198,76.8762]],
  // North boundary
  [[17.3252,76.8695],[17.3252,76.8720],[17.3252,76.8740],[17.3252,76.8762]],
  // West boundary
  [[17.3198,76.8695],[17.3215,76.8695],[17.3235,76.8695],[17.3252,76.8695]],
  // East boundary
  [[17.3198,76.8762],[17.3215,76.8762],[17.3235,76.8762],[17.3252,76.8762]],

  // === MAIN INTERNAL ROADS ===
  // Central N-S road (main spine through campus centre)
  [[17.3198,76.8728],[17.3207,76.8728],[17.3220,76.8728],[17.3235,76.8728],[17.3252,76.8728]],
  // East N-S road (between hospital and dental blocks)
  [[17.3198,76.8748],[17.3210,76.8748],[17.3225,76.8748],[17.3240,76.8748],[17.3252,76.8748]],
  // West N-S road (behind academic / admin blocks)
  [[17.3198,76.8706],[17.3210,76.8706],[17.3225,76.8706],[17.3240,76.8706],[17.3252,76.8706]],

  // E-W road: upper cross (connects north blocks)
  [[17.3243,76.8695],[17.3243,76.8706],[17.3243,76.8716],[17.3243,76.8728],[17.3243,76.8748],[17.3243,76.8762]],
  // E-W road: middle cross (connects auditorium area)
  [[17.3222,76.8695],[17.3222,76.8706],[17.3222,76.8716],[17.3222,76.8728],[17.3222,76.8748],[17.3222,76.8762]],
  // E-W road: lower cross (connects hospital / college)
  [[17.3207,76.8695],[17.3207,76.8706],[17.3207,76.8716],[17.3207,76.8728],[17.3207,76.8748],[17.3207,76.8762]],

  // === INTERNAL CONNECTORS ===
  // Hospital courtyard loop
  [[17.3207,76.8728],[17.3210,76.8732],[17.3212,76.8738],[17.3210,76.8744],[17.3207,76.8748]],
  // Medical college internal path
  [[17.3203,76.8720],[17.3207,76.8720],[17.3210,76.8720],[17.3212,76.8724]],
  // Auditorium access road
  [[17.3222,76.8706],[17.3222,76.8712],[17.3222,76.8716]],
  // Blood bank spur
  [[17.3222,76.8728],[17.3220,76.8734],[17.3218,76.8738]],
];

// ── ROUTE PATHS between stops ───────────────────────────────────
export const CAMPUS_ROUTES = {
  // Route A: Main Loop
  'BS01:BS02': [[17.3198,76.8728],[17.3207,76.8728],[17.3207,76.8720]],
  'BS02:BS03': [[17.3207,76.8720],[17.3207,76.8728],[17.3210,76.8732],[17.3210,76.8738]],
  'BS03:BS04': [[17.3210,76.8738],[17.3215,76.8738],[17.3218,76.8738]],
  'BS03:BS12': [[17.3210,76.8738],[17.3210,76.8748],[17.3214,76.8752]],
  'BS02:BS05': [[17.3207,76.8720],[17.3207,76.8716],[17.3215,76.8716],[17.3222,76.8716]],
  'BS05:BS06': [[17.3222,76.8716],[17.3222,76.8706],[17.3218,76.8703]],
  'BS06:BS09': [[17.3218,76.8703],[17.3222,76.8700],[17.3230,76.8700],[17.3236,76.8700]],
  'BS09:BS08': [[17.3236,76.8700],[17.3243,76.8700],[17.3248,76.8700]],
  'BS08:BS11': [[17.3248,76.8700],[17.3243,76.8706],[17.3243,76.8716],[17.3243,76.8728],[17.3243,76.8730],[17.3242,76.8730]],
  'BS11:BS07': [[17.3242,76.8730],[17.3243,76.8740],[17.3243,76.8748],[17.3242,76.8752]],
  'BS01:BS14': [[17.3198,76.8706],[17.3207,76.8706],[17.3218,76.8706],[17.3218,76.8700]],
};
