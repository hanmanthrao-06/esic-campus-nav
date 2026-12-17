# 🏥 ESIC Hospital Kalaburagi — Cloud-Based Campus Navigation System
## Integration with E-Buggy Fleet

> **Platform**: Web (React) + Mobile-ready PWA  
> **Users**: Patients, Visitors, Staff, Drivers, Admins  
> **Stack**: React · Node.js/Express · PostgreSQL + PostGIS + pgRouting · WebSocket · Docker

---

## 📁 Project Structure

```
├── database/               PostgreSQL schema, seed data, routing topology SQL
│   ├── 01_setup.sql        Create DB user & enable extensions
│   ├── 02_schema.sql       All tables (buildings, departments, buggies, bookings...)
│   ├── 03_seed_campus.sql  ESIC Kalaburagi campus data (buildings, depts, stops, buggies)
│   └── 04_routing_topology.sql  Campus road/walkway network + pgRouting topology
│
├── backend/                Node.js Express API
│   └── src/
│       ├── server.js       Entry point, HTTP + WebSocket server
│       ├── db.js           PostgreSQL connection pool
│       ├── routes/
│       │   ├── navigation.js   Route planning (pgr_dijkstra), dept/building search
│       │   ├── buggy.js        Live buggy tracking, telemetry, nearest buggy
│       │   ├── booking.js      Ride booking CRUD
│       │   ├── location.js     Unified search + nearby POI
│       │   └── auth.js         Register/login/JWT
│       └── websocket/
│           └── telemetry.js    WebSocket server for live buggy updates
│
├── frontend/               React web app
│   └── src/
│       ├── App.js           Router
│       ├── components/
│       │   └── Navbar.js
│       └── pages/
│           ├── HomePage.js      Landing page
│           ├── MapPage.js       Interactive Leaflet map + route planner
│           ├── BuggyPage.js     Live buggy fleet + service routes
│           ├── BookingPage.js   Ride booking UI
│           └── AdminPage.js     Fleet management admin
│
├── driver-portal/          Standalone HTML driver app
│   └── index.html          GPS telemetry sender + booking viewer + route simulator
│
├── gis-data/               GeoJSON source data
│   └── campus_stops.geojson
│
├── docker-compose.yml      Full stack local dev (DB + backend + frontend + driver portal)
└── README.md
```

---

## 🚀 Quick Start

### Option A — Docker (Recommended)

```bash
# 1. Clone / open the project folder
# 2. Start everything
docker-compose up -d

# Services:
# Frontend   → http://localhost:3000
# Backend    → http://localhost:4000
# Driver Portal → http://localhost:5000
# PostgreSQL → localhost:5432
```

### Option B — Manual Setup

#### 1. Database

```bash
# Install PostgreSQL 16 + PostGIS + pgRouting (Windows: use EnterpriseDB + Stack Builder)

psql -U postgres -f database/01_setup.sql
psql -U esic_nav -d esic_campus_db -f database/02_schema.sql
psql -U esic_nav -d esic_campus_db -f database/03_seed_campus.sql
psql -U esic_nav -d esic_campus_db -f database/04_routing_topology.sql
```

#### 2. Backend

```bash
cd backend
cp .env.example .env        # Edit DB credentials and JWT secret
npm install
npm run dev                 # Runs on http://localhost:4000
```

#### 3. Frontend

```bash
cd frontend
npm install
npm start                   # Runs on http://localhost:3000
```

#### 4. Driver Portal

Open `driver-portal/index.html` directly in a browser, or:

```bash
# Serve with any static server:
npx serve driver-portal -p 5000
```

---

## 🗺️ Campus Coverage (ESIC Kalaburagi)

| Landmark | Code | Type |
|---|---|---|
| ESIC Hospital Main | HOSP_MAIN | Hospital |
| ESIC Medical College & PGIMSR | MED_COL | College |
| ESIC International Auditorium | AUDITORIUM | Amenity |
| ESIC Blood Bank | BLOOD_BANK | Hospital |
| Residential Blocks A/B/C | RES_BLOCK_* | Residential |
| Sports Ground & Tennis Court | SPORTS | Sports |

### Hospital Floors
| Floor | Departments |
|---|---|
| Basement -1 | Food Court, OPD Diagnostics, OPD Lab, Parking |
| Ground | Reception, Emergency, NICU, Oncology, Rehab, Birthing Suite, In-Patient Diagnostics, OPD Clinics 1 & 2 |
| First | Surgery, Surgical ICU, Ante Partum, OPD Clinic 3, GI & Urology |
| Towers 1–4 | General Wards |

---

## 🚌 E-Buggy Fleet

| Vehicle | Driver | Seats | Routes |
|---|---|---|---|
| ESIC-BUG-01 | Raju Kumar | 6 | A, C |
| ESIC-BUG-02 | Suresh Patil | 6 | A, B |
| ESIC-BUG-03 | Mahesh Reddy | 8 | B |
| ESIC-BUG-04 | Vinod Sharma | 6 | A |

### Service Routes
- **Route A** — Main Loop: Gate → Hospital → Blood Bank → Residential → back
- **Route B** — Medical Loop: Hospital → Medical College → Auditorium → Sports → back
- **Route C** — Emergency Express: Gate → Emergency (direct, 2 min)

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/navigation/route?fromId=&toId=&mode=` | Shortest path (Dijkstra) |
| GET | `/api/navigation/departments?q=&floor=&category=` | Search departments |
| GET | `/api/navigation/buildings` | All campus buildings |
| GET | `/api/buggy/live` | All buggies with live positions |
| GET | `/api/buggy/stops` | All buggy stops |
| GET | `/api/buggy/routes` | Service routes with stops |
| GET | `/api/buggy/nearest/:stopCode` | Nearest available buggy |
| PATCH | `/api/buggy/:id/telemetry` | Update buggy position/status |
| POST | `/api/booking` | Create ride booking |
| GET | `/api/booking/:id` | Booking details |
| PATCH | `/api/booking/:id/status` | Update booking status |
| GET | `/api/location/search?q=` | Unified POI search |
| GET | `/api/location/nearby?lat=&lng=&radius=` | Nearby POIs |
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |

### WebSocket (`ws://localhost:4000/ws`)
| Message Type | Direction | Description |
|---|---|---|
| `DRIVER_TELEMETRY` | Driver → Server | Live GPS + battery + seats |
| `BUGGY_UPDATE` | Server → All Clients | Broadcast live buggy state |
| `NEW_BOOKING` | Server → Driver | New ride request |
| `BOOKING_STATUS_UPDATE` | Server → All | Booking status changed |

---

## ☁️ Cloud Deployment

### Database (Supabase / Neon)
1. Create a new PostgreSQL project with PostGIS enabled
2. Run `01_setup.sql` → `02_schema.sql` → `03_seed_campus.sql` → `04_routing_topology.sql`
3. Copy connection string to backend `.env`

### Backend (Render / Railway)
1. Connect GitHub repo
2. Set build command: `npm ci`; start command: `node src/server.js`
3. Add env vars from `.env.example`

### Frontend (Vercel / Netlify)
1. Build command: `npm run build`
2. Output dir: `build`
3. Set `REACT_APP_API_URL` env var to backend URL

---

## 🔧 Importing Real Campus Map Data

```bash
# If you have a GeoJSON of campus paths:
ogr2ogr -f "PostgreSQL" PG:"dbname=esic_campus_db user=esic_nav" \
  gis-data/campus_paths.geojson -nln campus_ways \
  -t_srs EPSG:32643 -lco GEOMETRY_NAME=geom

# After import, rebuild topology:
psql -U esic_nav -d esic_campus_db -c \
  "SELECT pgr_createTopology('campus_ways', 0.5, 'geom', 'id');"
```

---

*Built for ESIC Hospital Kalaburagi (Gulbarga) — Karnataka, India*
