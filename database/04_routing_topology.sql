-- =============================================================
-- ESIC Campus — Campus Ways (Road/Walkway Network)
-- Based on satellite image road network
-- Run AFTER 02_schema.sql and 03_seed_campus.sql
-- =============================================================

-- Insert approximate campus road/walkway segments
-- These match the internal road network visible in the satellite image

INSERT INTO campus_ways (name, way_type, mode_tags, floor_level, is_accessible, is_indoor, geom) VALUES

-- Main spine road (vertical, centre of campus)
('Main Campus Road North-South', 'road', ARRAY['walk','buggy'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8200, 17.3272),
   ST_MakePoint(76.8200, 17.3310)
 ), 4326), 32643)),

-- East-West road (upper cross)
('Campus Road East-West Upper', 'road', ARRAY['walk','buggy'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8178, 17.3303),
   ST_MakePoint(76.8220, 17.3303)
 ), 4326), 32643)),

-- East-West road (middle cross)
('Campus Road East-West Middle', 'road', ARRAY['walk','buggy'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8178, 17.3290),
   ST_MakePoint(76.8220, 17.3290)
 ), 4326), 32643)),

-- West vertical connector
('West Connector Road', 'road', ARRAY['walk','buggy'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8178, 17.3272),
   ST_MakePoint(76.8178, 17.3310)
 ), 4326), 32643)),

-- East vertical connector
('East Connector Road', 'road', ARRAY['walk','buggy'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8220, 17.3272),
   ST_MakePoint(76.8220, 17.3310)
 ), 4326), 32643)),

-- Hospital to emergency path
('Hospital Emergency Path', 'walkway', ARRAY['walk','emergency'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8205, 17.3283),
   ST_MakePoint(76.8208, 17.3287)
 ), 4326), 32643)),

-- Hospital main entrance walkway
('Hospital Entrance Walkway', 'walkway', ARRAY['walk'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8200, 17.3280),
   ST_MakePoint(76.8205, 17.3283)
 ), 4326), 32643)),

-- Auditorium path
('Auditorium Access Path', 'walkway', ARRAY['walk','buggy'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8192, 17.3290),
   ST_MakePoint(76.8188, 17.3293)
 ), 4326), 32643)),

-- Medical College path
('Medical College Access', 'walkway', ARRAY['walk','buggy'], 0, TRUE, FALSE,
 ST_Transform(ST_SetSRID(ST_MakeLine(
   ST_MakePoint(76.8192, 17.3285),
   ST_MakePoint(76.8192, 17.3278)
 ), 4326), 32643));

-- -------------------------------------------------------
-- Set cost = edge length in metres (EPSG:32643)
-- -------------------------------------------------------
UPDATE campus_ways
SET
  cost         = ST_Length(geom),
  reverse_cost = ST_Length(geom);

-- -------------------------------------------------------
-- Spatial index
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS campus_ways_geom_idx ON campus_ways USING GIST(geom);

-- -------------------------------------------------------
-- Build pgRouting topology
-- tolerance 0.5m for snapping nodes
-- -------------------------------------------------------
SELECT pgr_createTopology('campus_ways', 0.5, 'geom', 'id');

-- -------------------------------------------------------
-- Verify topology
-- -------------------------------------------------------
SELECT pgr_analyzeGraph('campus_ways', 0.5, 'geom', 'id');

-- -------------------------------------------------------
-- Test: Dijkstra from stop 1 to stop 5
-- (Adjust node IDs after running pgr_createTopology)
-- -------------------------------------------------------
-- SELECT seq, node, edge, cost, agg_cost
-- FROM pgr_dijkstra(
--   'SELECT id, source, target, cost, reverse_cost FROM campus_ways',
--   1, 5, directed := false
-- );
