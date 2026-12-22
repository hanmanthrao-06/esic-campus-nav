// ================================================================
// ESIC Medical College, Hospital & PGIMSR — Kalaburagi
// Campus Map & Building Directory
//
// CONFIRMED: 17°19'15.3"N, 76°52'22.2"E = 17.32092°N, 76.87283°E
//
// IMAGE CALIBRATION:
// The campus-map.jpg image (from the 2D directory map) includes:
//   - Title area at top (~10% of image height)
//   - Legend panel on right (~22% of image width)
//   - The actual campus drawing occupies the remaining area
//
// Actual campus drawing area in image (pixels, 1024×768 image):
//   Left edge:   ~30px  = 2.9% of width
//   Right edge:  ~795px = 77.6% of width
//   Top edge:    ~90px  = 11.7% of height
//   Bottom edge: ~710px = 92.4% of height
//
// GPS bounds of full image (derived from scale bar + ref coords):
//   The scale bar shows 0-100-200m
//   Campus width  ≈ 650m E-W
//   Campus height ≈ 600m N-S
//   Full image SW ≈ 17.3195, 76.8690
//   Full image NE ≈ 17.3260, 76.8760 (including legend area)
//
// Campus drawing only (excluding title + legend):
//   SW: 17.3195, 76.8695
//   NE: 17.3253, 76.8738   ← right edge stops before legend panel
//
// BUILDING POSITIONS mapped pixel-by-pixel from the 2D map:
// ================================================================

// Full image bounds (the entire campus-map.jpg file)
export const CAMPUS_BOUNDS = [
  [17.3192, 76.8688],   // SW — slightly outside campus for padding
  [17.3262, 76.8762],   // NE — includes legend area of image
];

// Centre of the actual campus drawing area
export const CAMPUS_CENTER = [17.3225, 76.8720];

// Category colors matching the map legend colors
export const CAT_COLOR = {
  hospital:   '#E53935',   // red — Healthcare
  college:    '#1565C0',   // blue — Academic
  hostel:     '#EF8C00',   // orange — Residential
  admin:      '#6A1B9A',   // purple — Admin
  sports:     '#2E7D32',   // green — Sports
  amenity:    '#00838F',   // teal — Amenities
  blood_bank: '#B71C1C',   // dark red
  dental:     '#AD1457',   // pink
  rehab:      '#00695C',   // dark teal
  skills_lab: '#37474F',   // dark grey
};

// ── PRECISE BUILDING POSITIONS ──────────────────────────────────
// Method: The map image shows the campus at known scale (200m bar).
// Campus centre reference: 17.32092°N, 76.87283°E
// 1 degree lat ≈ 111,000m → 0.001° ≈ 111m
// 1 degree lng ≈ 101,000m → 0.001° ≈ 101m
//
// From the 2D map image, campus drawing spans ~600m N-S × ~600m E-W
// that is ≈ 0.0054° lat × 0.0059° lng
//
// Building positions read from pixel locations in the map:
// Map drawing area: left=76.8695, right=76.8745, top(N)=17.3253, bottom(S)=17.3197

export const CAMPUS_DEPARTMENTS = [
  // ── BOTTOM ROW (southernmost buildings) ───────────────────────
  {
    code:'MED_COL', num:1,
    name:'ESIC Medical College & PGIMSR',
    short:'Medical College',
    floor:'Ground', category:'college',
    lat:17.3203, lng:76.8710,
    desc:'College Block — MBBS, MD/MS, Postgraduate Programmes'
  },
  {
    code:'HOSP_OPD', num:2,
    name:'Main Hospital & OPD',
    short:'Main Hospital',
    floor:'Ground', category:'hospital',
    lat:17.3203, lng:76.8727,
    desc:'General Hospital — OPD, Emergency, ICU, Surgery, Wards'
  },
  {
    code:'BLOOD_BANK', num:3,
    name:'ESIC Blood Bank',
    short:'Blood Bank',
    floor:'Ground', category:'blood_bank',
    lat:17.3213, lng:76.8731,
    desc:'Blood Bank Unit — Transfusion & Donation Services'
  },
  {
    code:'DENTAL', num:4,
    name:'Dental & Nursing College',
    short:'Dental Block',
    floor:'Ground', category:'dental',
    lat:17.3210, lng:76.8738,
    desc:'Dental & Nursing College Block'
  },
  {
    code:'SKILLS_LAB', num:17,
    name:'Clinical Skills & Simulation Lab',
    short:'Skills Lab',
    floor:'Ground', category:'skills_lab',
    lat:17.3202, lng:76.8737,
    desc:'Clinical Skills Centre — Simulation & Procedural Training'
  },

  // ── MIDDLE ROW ─────────────────────────────────────────────────
  {
    code:'AUDITORIUM', num:5,
    name:'ESIC International Auditorium',
    short:'Auditorium',
    floor:'Ground', category:'amenity',
    lat:17.3220, lng:76.8714,
    desc:'Main Auditorium — Conferences, Convocations, Events'
  },
  {
    code:'ADMIN', num:6,
    name:'Academic / Administration Block',
    short:'Admin Block',
    floor:'Ground', category:'admin',
    lat:17.3217, lng:76.8703,
    desc:'Administration, Faculty Offices, Academic Departments'
  },
  {
    code:'REHAB', num:16,
    name:'Physiotherapy & Rehab Centre',
    short:'Physio Centre',
    floor:'Ground', category:'rehab',
    lat:17.3217, lng:76.8697,
    desc:'Physiotherapy & Rehabilitation Centre'
  },
  {
    code:'RESEARCH', num:12,
    name:'Academic Research Block',
    short:'Research Block',
    floor:'Ground', category:'college',
    lat:17.3225, lng:76.8721,
    desc:'Research Block — Laboratories, Seminar Halls'
  },

  // ── TOP ROW (northernmost) ──────────────────────────────────────
  {
    code:'SPORTS', num:15,
    name:'Sports Ground & Court',
    short:'Sports Ground',
    floor:'Campus', category:'sports',
    lat:17.3243, lng:76.8722,
    desc:'Sports Ground, Tennis Courts, Athletic Track'
  },
  {
    code:'GIRLS_HOSTEL', num:7,
    name:'Girls Hostel',
    short:'Girls Hostel',
    floor:'Campus', category:'hostel',
    lat:17.3243, lng:76.8738,
    desc:'Girls Hostel Block — Student Accommodation'
  },
  {
    code:'STAFF_PG', num:8,
    name:'Staff Quarters / PG Resident Blocks',
    short:'PG Quarters',
    floor:'Campus', category:'hostel',
    lat:17.3250, lng:76.8698,
    desc:'Staff Quarters & Postgraduate Resident Accommodation'
  },
  {
    code:'BOYS_HOSTEL', num:9,
    name:'Boys Hostel',
    short:'Boys Hostel',
    floor:'Campus', category:'hostel',
    lat:17.3237, lng:76.8698,
    desc:'Boys Hostel Block — Student Accommodation'
  },
  {
    code:'STAFF_QTR_B', num:10,
    name:'Staff Quarters / Boys Hostel',
    short:'Staff Qtr B',
    floor:'Campus', category:'hostel',
    lat:17.3230, lng:76.8698,
    desc:'Staff Residential Quarters — Boys Housing Block'
  },
  {
    code:'STAFF_QTR_S', num:11,
    name:'Staff Quarters / Boys Hostel (South)',
    short:'Staff Qtr S',
    floor:'Campus', category:'hostel',
    lat:17.3223, lng:76.8698,
    desc:'Staff Housing — South Block'
  },
];

// ── E-BUGGY STOPS (numbered circles on campus map) ──────────────
// Positioned at key junctions and building entrances
export const CAMPUS_STOPS = [
  { code:'BS01', name:'Main Gate South',       lat:17.3196, lng:76.8720, num:1 },
  { code:'BS02', name:'Medical College',        lat:17.3203, lng:76.8710, num:2 },
  { code:'BS03', name:'Main Hospital / OPD',    lat:17.3203, lng:76.8727, num:3 },
  { code:'BS04', name:'Blood Bank',             lat:17.3213, lng:76.8731, num:4 },
  { code:'BS05', name:'Auditorium',             lat:17.3220, lng:76.8714, num:5 },
  { code:'BS06', name:'Admin Block',            lat:17.3217, lng:76.8703, num:6 },
  { code:'BS07', name:'Girls Hostel',           lat:17.3243, lng:76.8738, num:7 },
  { code:'BS08', name:'PG Staff Quarters',      lat:17.3250, lng:76.8698, num:8 },
  { code:'BS09', name:'Boys Hostel',            lat:17.3237, lng:76.8698, num:9 },
  { code:'BS10', name:'Staff Quarters',         lat:17.3230, lng:76.8698, num:10 },
  { code:'BS11', name:'Sports Ground',          lat:17.3243, lng:76.8722, num:11 },
  { code:'BS12', name:'Dental & Nursing',       lat:17.3210, lng:76.8738, num:12 },
  { code:'BS13', name:'Clinical Skills Lab',    lat:17.3202, lng:76.8737, num:13 },
  { code:'BS14', name:'Physio & Rehab',         lat:17.3217, lng:76.8697, num:14 },
];

// ── CAMPUS ROADS (traced from the 2D directory map) ──────────────
// Roads visible as grey paths in the campus map image
export const CAMPUS_ROADS = [
  // === OUTER RING ROAD ===
  [[17.3196,76.8695],[17.3196,76.8710],[17.3196,76.8727],[17.3196,76.8745]],  // South
  [[17.3254,76.8695],[17.3254,76.8710],[17.3254,76.8727],[17.3254,76.8745]],  // North
  [[17.3196,76.8695],[17.3215,76.8695],[17.3235,76.8695],[17.3254,76.8695]],  // West
  [[17.3196,76.8745],[17.3215,76.8745],[17.3235,76.8745],[17.3254,76.8745]],  // East

  // === MAIN INTERNAL ROADS ===
  // Central N-S spine
  [[17.3196,76.8720],[17.3207,76.8720],[17.3220,76.8720],[17.3237,76.8720],[17.3254,76.8720]],
  // West N-S road (behind admin/hostel blocks)
  [[17.3196,76.8705],[17.3210,76.8705],[17.3225,76.8705],[17.3240,76.8705],[17.3254,76.8705]],
  // East N-S road (dental/hospital side)
  [[17.3196,76.8738],[17.3210,76.8738],[17.3225,76.8738],[17.3243,76.8738],[17.3254,76.8738]],

  // E-W roads
  [[17.3254,76.8695],[17.3254,76.8705],[17.3254,76.8720],[17.3254,76.8738],[17.3254,76.8745]],  // Top E-W
  [[17.3240,76.8695],[17.3240,76.8705],[17.3240,76.8720],[17.3240,76.8738],[17.3240,76.8745]],  // Mid-upper E-W
  [[17.3225,76.8695],[17.3225,76.8705],[17.3225,76.8720],[17.3225,76.8738],[17.3225,76.8745]],  // Mid E-W
  [[17.3210,76.8695],[17.3210,76.8705],[17.3210,76.8720],[17.3210,76.8738],[17.3210,76.8745]],  // Lower E-W

  // Hospital/college internal connectors
  [[17.3203,76.8720],[17.3203,76.8727],[17.3203,76.8738]],
  [[17.3213,76.8720],[17.3213,76.8731],[17.3213,76.8738]],
];

// ── ROUTE WAYPOINTS (road-following paths between stops) ─────────
export const CAMPUS_ROUTES = {
  'BS01:BS02': [[17.3196,76.8720],[17.3200,76.8720],[17.3203,76.8715],[17.3203,76.8710]],
  'BS01:BS03': [[17.3196,76.8720],[17.3200,76.8720],[17.3203,76.8720],[17.3203,76.8727]],
  'BS02:BS03': [[17.3203,76.8710],[17.3203,76.8720],[17.3203,76.8727]],
  'BS03:BS04': [[17.3203,76.8727],[17.3210,76.8727],[17.3213,76.8731]],
  'BS03:BS05': [[17.3203,76.8727],[17.3203,76.8720],[17.3210,76.8720],[17.3220,76.8720],[17.3220,76.8714]],
  'BS04:BS07': [[17.3213,76.8731],[17.3213,76.8738],[17.3225,76.8738],[17.3240,76.8738],[17.3243,76.8738]],
  'BS05:BS06': [[17.3220,76.8714],[17.3220,76.8705],[17.3217,76.8703]],
  'BS06:BS11': [[17.3217,76.8703],[17.3217,76.8695],[17.3217,76.8695],[17.3225,76.8695],[17.3240,76.8695],[17.3240,76.8705],[17.3240,76.8720],[17.3243,76.8722]],
  'BS05:BS12': [[17.3220,76.8714],[17.3220,76.8720],[17.3213,76.8720],[17.3210,76.8720],[17.3210,76.8738]],
  'BS01:BS14': [[17.3196,76.8720],[17.3196,76.8705],[17.3210,76.8705],[17.3217,76.8705],[17.3217,76.8697]],
  'BS08:BS09': [[17.3250,76.8698],[17.3240,76.8698],[17.3237,76.8698]],
  'BS09:BS10': [[17.3237,76.8698],[17.3230,76.8698]],
  'BS10:BS11': [[17.3230,76.8698],[17.3230,76.8695],[17.3240,76.8695],[17.3240,76.8705],[17.3240,76.8720],[17.3243,76.8722]],
  'BS11:BS07': [[17.3243,76.8722],[17.3243,76.8730],[17.3243,76.8738]],
  'BS02:BS06': [[17.3203,76.8710],[17.3210,76.8710],[17.3210,76.8705],[17.3217,76.8705],[17.3217,76.8703]],
};
