-- =============================================================
-- ESIC Campus Navigation System - Full Schema
-- =============================================================

-- -------------------------------------------------------
-- 1. BUILDINGS & POINTS OF INTEREST
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS buildings (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(20) UNIQUE NOT NULL,
    name        VARCHAR(150) NOT NULL,
    short_name  VARCHAR(50),
    category    VARCHAR(50) NOT NULL, -- hospital, college, residential, amenity, sports
    description TEXT,
    geom        GEOMETRY(POLYGON, 32643),
    centroid    GEOMETRY(POINT, 32643),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------
-- 2. DEPARTMENTS / ROOMS (linked to buildings + floor)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
    id              SERIAL PRIMARY KEY,
    building_id     INTEGER REFERENCES buildings(id),
    code            VARCHAR(30) UNIQUE NOT NULL,
    name            VARCHAR(150) NOT NULL,
    floor_level     INTEGER NOT NULL DEFAULT 0, -- -1=basement, 0=ground, 1=first...
    floor_label     VARCHAR(20),                -- 'Basement -1', 'Ground', 'First', 'Tower 1'...
    category        VARCHAR(50),               -- opd, emergency, icu, lab, admin, amenity
    is_accessible   BOOLEAN DEFAULT TRUE,
    phone           VARCHAR(20),
    geom            GEOMETRY(POINT, 32643),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------
-- 3. CAMPUS WALKWAYS & ROADS (routing edges)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS campus_ways (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100),
    way_type        VARCHAR(30) NOT NULL DEFAULT 'walkway',
    -- way_type: walkway | road | ramp | corridor | stairs | elevator_path
    mode_tags       VARCHAR(50)[] DEFAULT ARRAY['walk'],
    -- mode_tags: walk | buggy | emergency | staff_only
    floor_level     INTEGER DEFAULT 0,
    is_accessible   BOOLEAN DEFAULT TRUE,
    is_indoor       BOOLEAN DEFAULT FALSE,
    geom            GEOMETRY(LINESTRING, 32643),
    -- pgRouting topology columns
    source          INTEGER,
    target          INTEGER,
    cost            DOUBLE PRECISION,          -- forward cost (metres)
    reverse_cost    DOUBLE PRECISION,          -- reverse cost (metres), -1 if one-way
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------
-- 4. E-BUGGY STOPS
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS buggy_stops (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(20) UNIQUE NOT NULL,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    is_active   BOOLEAN DEFAULT TRUE,
    geom        GEOMETRY(POINT, 32643),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------
-- 5. E-BUGGY VEHICLES
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS buggies (
    id              SERIAL PRIMARY KEY,
    vehicle_no      VARCHAR(20) UNIQUE NOT NULL,
    name            VARCHAR(50),
    total_seats     INTEGER NOT NULL DEFAULT 6,
    available_seats INTEGER NOT NULL DEFAULT 6,
    battery_pct     INTEGER DEFAULT 100,       -- 0-100%
    status          VARCHAR(20) DEFAULT 'idle',
    -- status: idle | en_route | charging | maintenance | offline
    current_stop_id INTEGER REFERENCES buggy_stops(id),
    driver_name     VARCHAR(100),
    driver_phone    VARCHAR(20),
    last_seen       TIMESTAMPTZ DEFAULT NOW(),
    geom            GEOMETRY(POINT, 32643),    -- live position
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------
-- 6. E-BUGGY ROUTES (fixed service routes)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS buggy_routes (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(20) UNIQUE NOT NULL,
    name        VARCHAR(100) NOT NULL,
    color_hex   VARCHAR(7) DEFAULT '#3B82F6',
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS buggy_route_stops (
    id          SERIAL PRIMARY KEY,
    route_id    INTEGER REFERENCES buggy_routes(id) ON DELETE CASCADE,
    stop_id     INTEGER REFERENCES buggy_stops(id),
    stop_order  INTEGER NOT NULL,
    eta_minutes INTEGER DEFAULT 0,             -- ETA from route start
    UNIQUE(route_id, stop_order)
);

-- -------------------------------------------------------
-- 7. RIDE BOOKINGS
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS ride_bookings (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID,                      -- NULL for walk-in / anonymous
    buggy_id        INTEGER REFERENCES buggies(id),
    pickup_stop_id  INTEGER REFERENCES buggy_stops(id),
    dropoff_stop_id INTEGER REFERENCES buggy_stops(id),
    passenger_count INTEGER NOT NULL DEFAULT 1,
    status          VARCHAR(20) DEFAULT 'pending',
    -- pending | confirmed | picked_up | completed | cancelled
    scheduled_at    TIMESTAMPTZ,
    picked_up_at    TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------
-- 8. USERS (patients, staff, admin, driver)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(150) UNIQUE,
    phone           VARCHAR(20),
    role            VARCHAR(20) NOT NULL DEFAULT 'visitor',
    -- visitor | patient | staff | driver | admin
    password_hash   TEXT,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------
-- 9. BUGGY TELEMETRY LOG (time-series)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS buggy_telemetry (
    id              BIGSERIAL PRIMARY KEY,
    buggy_id        INTEGER REFERENCES buggies(id),
    geom            GEOMETRY(POINT, 32643),
    battery_pct     INTEGER,
    speed_kmh       NUMERIC(5,2),
    available_seats INTEGER,
    recorded_at     TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------
-- INDEXES
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_campus_ways_geom    ON campus_ways     USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_departments_geom    ON departments     USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_buildings_geom      ON buildings       USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_buggy_stops_geom    ON buggy_stops     USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_buggies_geom        ON buggies         USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_telemetry_buggy     ON buggy_telemetry (buggy_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_departments_bldg    ON departments     (building_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status     ON ride_bookings   (status, created_at DESC);
