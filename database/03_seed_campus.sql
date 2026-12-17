-- =============================================================
-- ESIC Campus Kalaburagi — Seed Data
-- Based on satellite map + floor plan images
-- Approximate WGS84 coords near ESIC Kalaburagi:
--   Campus centre ≈ 17.3290°N, 76.8200°E
-- Reprojected to EPSG:32643 (UTM Zone 43N)
-- =============================================================

-- -------------------------------------------------------
-- BUILDINGS (approximate centroids from satellite image)
-- -------------------------------------------------------
INSERT INTO buildings (code, name, short_name, category, description, centroid) VALUES
('HOSP_MAIN',  'ESIC Hospital Main Building',                'Main Hospital',   'hospital',    'Main hospital block with OPD, Emergency, ICU, Surgery',               ST_Transform(ST_SetSRID(ST_MakePoint(76.8205, 17.3288), 4326), 32643)),
('MED_COL',    'ESIC Medical College and PGIMSR',            'Medical College', 'college',     'Medical college and postgraduate institute',                           ST_Transform(ST_SetSRID(ST_MakePoint(76.8192, 17.3280), 4326), 32643)),
('AUDITORIUM', 'ESIC International Auditorium Gulbarga',     'Auditorium',      'amenity',     'International conference and auditorium facility',                     ST_Transform(ST_SetSRID(ST_MakePoint(76.8188, 17.3295), 4326), 32643)),
('BLOOD_BANK', 'ESIC Blood Bank Gulbarga',                   'Blood Bank',      'hospital',    'Blood bank and transfusion services',                                  ST_Transform(ST_SetSRID(ST_MakePoint(76.8208, 17.3285), 4326), 32643)),
('RES_BLOCK_A','Residential Block A',                        'Res A',           'residential', 'Staff residential quarters - Block A',                                 ST_Transform(ST_SetSRID(ST_MakePoint(76.8178, 17.3305), 4326), 32643)),
('RES_BLOCK_B','Residential Block B',                        'Res B',           'residential', 'Staff residential quarters - Block B',                                 ST_Transform(ST_SetSRID(ST_MakePoint(76.8198, 17.3308), 4326), 32643)),
('RES_BLOCK_C','Residential Block C',                        'Res C',           'residential', 'Staff residential quarters - Block C',                                 ST_Transform(ST_SetSRID(ST_MakePoint(76.8215, 17.3308), 4326), 32643)),
('SPORTS',     'Sports Ground & Tennis Court',               'Sports',          'sports',      'Sports facilities including tennis court',                             ST_Transform(ST_SetSRID(ST_MakePoint(76.8210, 17.3300), 4326), 32643)),
('MAIN_GATE',  'Main Entrance Gate',                         'Main Gate',       'amenity',     'Campus main entrance from Aroma Road',                                 ST_Transform(ST_SetSRID(ST_MakePoint(76.8200, 17.3270), 4326), 32643));

-- -------------------------------------------------------
-- DEPARTMENTS (from floor plan — image 2)
-- -------------------------------------------------------

-- BASEMENT -1
INSERT INTO departments (building_id, code, name, floor_level, floor_label, category, is_accessible) VALUES
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'FOOD_COURT',   'Food Court',                   -1, 'Basement -1', 'amenity',   TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'OPD_DIAG',     'OPD Diagnostics',              -1, 'Basement -1', 'lab',       TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'OPD_LAB',      'OPD Laboratory',               -1, 'Basement -1', 'lab',       TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'PARKING_B1',   'Parking - Basement',           -1, 'Basement -1', 'amenity',   TRUE);

-- GROUND FLOOR
INSERT INTO departments (building_id, code, name, floor_level, floor_label, category, is_accessible) VALUES
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'RECEPTION',    'Reception / Information',       0, 'Ground Floor', 'admin',     TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'EMERGENCY',    'Emergency Services',            0, 'Ground Floor', 'emergency', TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'NICU',         'NICU',                          0, 'Ground Floor', 'icu',       TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'ONCOLOGY_GF',  'Oncology',                      0, 'Ground Floor', 'ward',      TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'REHAB',        'Rehabilitation',                0, 'Ground Floor', 'ward',      TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'BIRTHING',     'Birthing Suite',                0, 'Ground Floor', 'ward',      TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'INPAT_DIAG',   'In-Patient Diagnostics',        0, 'Ground Floor', 'lab',       TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'OPD_CLINIC1',  'OPD Clinic 1',                  0, 'Ground Floor', 'opd',       TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'OPD_CLINIC2',  'OPD Clinic 2',                  0, 'Ground Floor', 'opd',       TRUE);

-- FIRST FLOOR
INSERT INTO departments (building_id, code, name, floor_level, floor_label, category, is_accessible) VALUES
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'SURGERY',      'Surgery',                       1, 'First Floor', 'surgery',   TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'SURGICAL_ICU', 'Surgical ICU',                  1, 'First Floor', 'icu',       TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'ANTE_PARTUM',  'Ante Partum',                   1, 'First Floor', 'ward',      TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'OPD_CLINIC3',  'OPD Clinic 3',                  1, 'First Floor', 'opd',       TRUE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'GI_UROLOGY',   'GI & Urology',                  1, 'First Floor', 'ward',      TRUE);

-- TOWERS (upper floors)
INSERT INTO departments (building_id, code, name, floor_level, floor_label, category, is_accessible) VALUES
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'TOWER1_WARD',  'Tower 1 - General Ward',        4, 'Tower 1',     'ward',      FALSE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'TOWER2_WARD',  'Tower 2 - General Ward',        3, 'Tower 2',     'ward',      FALSE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'TOWER3_WARD',  'Tower 3 - General Ward',        2, 'Tower 3',     'ward',      FALSE),
((SELECT id FROM buildings WHERE code='HOSP_MAIN'), 'TOWER4_WARD',  'Tower 4 - General Ward',        2, 'Tower 4',     'ward',      FALSE);

-- BLOOD BANK
INSERT INTO departments (building_id, code, name, floor_level, floor_label, category, is_accessible) VALUES
((SELECT id FROM buildings WHERE code='BLOOD_BANK'), 'BLOOD_BANK_REC','Blood Bank Reception',         0, 'Ground Floor', 'lab',      TRUE),
((SELECT id FROM buildings WHERE code='BLOOD_BANK'), 'TRANSFUSION',   'Transfusion Services',         0, 'Ground Floor', 'lab',      TRUE);

-- -------------------------------------------------------
-- E-BUGGY STOPS (from satellite road network)
-- -------------------------------------------------------
INSERT INTO buggy_stops (code, name, description, geom) VALUES
('BS01', 'Main Gate Stop',          'Campus main entrance - Aroma Road',                ST_Transform(ST_SetSRID(ST_MakePoint(76.8200, 17.3272), 4326), 32643)),
('BS02', 'Hospital Main Entrance',  'Drop-off at main hospital entrance',               ST_Transform(ST_SetSRID(ST_MakePoint(76.8205, 17.3283), 4326), 32643)),
('BS03', 'Emergency Drop-off',      'Emergency services dedicated stop',                ST_Transform(ST_SetSRID(ST_MakePoint(76.8208, 17.3287), 4326), 32643)),
('BS04', 'OPD Block',               'Outpatient department stop',                       ST_Transform(ST_SetSRID(ST_MakePoint(76.8202, 17.3286), 4326), 32643)),
('BS05', 'Medical College Gate',    'ESIC Medical College & PGIMSR entrance',           ST_Transform(ST_SetSRID(ST_MakePoint(76.8192, 17.3278), 4326), 32643)),
('BS06', 'Auditorium Stop',         'Near ESIC International Auditorium',               ST_Transform(ST_SetSRID(ST_MakePoint(76.8188, 17.3293), 4326), 32643)),
('BS07', 'Blood Bank Stop',         'ESIC Blood Bank Gulbarga',                         ST_Transform(ST_SetSRID(ST_MakePoint(76.8208, 17.3284), 4326), 32643)),
('BS08', 'Residential Zone A',      'Staff residential quarters north-west',            ST_Transform(ST_SetSRID(ST_MakePoint(76.8178, 17.3303), 4326), 32643)),
('BS09', 'Residential Zone B',      'Staff residential quarters north-centre',          ST_Transform(ST_SetSRID(ST_MakePoint(76.8198, 17.3306), 4326), 32643)),
('BS10', 'Residential Zone C',      'Staff residential quarters north-east',            ST_Transform(ST_SetSRID(ST_MakePoint(76.8215, 17.3306), 4326), 32643)),
('BS11', 'Sports Ground Stop',      'Sports ground and tennis court area',              ST_Transform(ST_SetSRID(ST_MakePoint(76.8210, 17.3298), 4326), 32643));

-- -------------------------------------------------------
-- E-BUGGY VEHICLES
-- -------------------------------------------------------
INSERT INTO buggies (vehicle_no, name, total_seats, available_seats, battery_pct, status, driver_name, driver_phone) VALUES
('ESIC-BUG-01', 'Blue Buggy 1',   6, 6, 92, 'idle',     'Raju Kumar',     '9876543210'),
('ESIC-BUG-02', 'Green Buggy 2',  6, 4, 78, 'en_route', 'Suresh Patil',   '9876543211'),
('ESIC-BUG-03', 'Red Buggy 3',    8, 8, 55, 'charging', 'Mahesh Reddy',   '9876543212'),
('ESIC-BUG-04', 'Yellow Buggy 4', 6, 6, 88, 'idle',     'Vinod Sharma',   '9876543213');

-- -------------------------------------------------------
-- E-BUGGY SERVICE ROUTES
-- -------------------------------------------------------
INSERT INTO buggy_routes (code, name, color_hex) VALUES
('ROUTE_A', 'Main Loop (Gate → Hospital → Residential)', '#3B82F6'),
('ROUTE_B', 'Medical Loop (Hospital → College → Auditorium)', '#10B981'),
('ROUTE_C', 'Emergency Express (Gate → Emergency Direct)', '#EF4444');

-- Route A stops
INSERT INTO buggy_route_stops (route_id, stop_id, stop_order, eta_minutes) VALUES
((SELECT id FROM buggy_routes WHERE code='ROUTE_A'), (SELECT id FROM buggy_stops WHERE code='BS01'), 1, 0),
((SELECT id FROM buggy_routes WHERE code='ROUTE_A'), (SELECT id FROM buggy_stops WHERE code='BS02'), 2, 3),
((SELECT id FROM buggy_routes WHERE code='ROUTE_A'), (SELECT id FROM buggy_stops WHERE code='BS04'), 3, 5),
((SELECT id FROM buggy_routes WHERE code='ROUTE_A'), (SELECT id FROM buggy_stops WHERE code='BS07'), 4, 7),
((SELECT id FROM buggy_routes WHERE code='ROUTE_A'), (SELECT id FROM buggy_stops WHERE code='BS09'), 5, 10),
((SELECT id FROM buggy_routes WHERE code='ROUTE_A'), (SELECT id FROM buggy_stops WHERE code='BS10'), 6, 12),
((SELECT id FROM buggy_routes WHERE code='ROUTE_A'), (SELECT id FROM buggy_stops WHERE code='BS08'), 7, 14),
((SELECT id FROM buggy_routes WHERE code='ROUTE_A'), (SELECT id FROM buggy_stops WHERE code='BS01'), 8, 18);

-- Route B stops
INSERT INTO buggy_route_stops (route_id, stop_id, stop_order, eta_minutes) VALUES
((SELECT id FROM buggy_routes WHERE code='ROUTE_B'), (SELECT id FROM buggy_stops WHERE code='BS02'), 1, 0),
((SELECT id FROM buggy_routes WHERE code='ROUTE_B'), (SELECT id FROM buggy_stops WHERE code='BS04'), 2, 2),
((SELECT id FROM buggy_routes WHERE code='ROUTE_B'), (SELECT id FROM buggy_stops WHERE code='BS05'), 3, 5),
((SELECT id FROM buggy_routes WHERE code='ROUTE_B'), (SELECT id FROM buggy_stops WHERE code='BS06'), 4, 8),
((SELECT id FROM buggy_routes WHERE code='ROUTE_B'), (SELECT id FROM buggy_stops WHERE code='BS11'), 5, 11),
((SELECT id FROM buggy_routes WHERE code='ROUTE_B'), (SELECT id FROM buggy_stops WHERE code='BS02'), 6, 14);

-- Route C stops (emergency express)
INSERT INTO buggy_route_stops (route_id, stop_id, stop_order, eta_minutes) VALUES
((SELECT id FROM buggy_routes WHERE code='ROUTE_C'), (SELECT id FROM buggy_stops WHERE code='BS01'), 1, 0),
((SELECT id FROM buggy_routes WHERE code='ROUTE_C'), (SELECT id FROM buggy_stops WHERE code='BS03'), 2, 2);
