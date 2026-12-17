-- =============================================================
-- ESIC Campus Navigation System - Database Setup
-- PostgreSQL + PostGIS + pgRouting
-- ESIC Hospital & Medical College, Kalaburagi (Gulbarga)
-- SRID: EPSG:32643 (UTM Zone 43N) for meter-accurate distances
-- =============================================================

-- Run as postgres superuser:
-- psql -U postgres -f 01_setup.sql

CREATE USER esic_nav WITH PASSWORD 'esic_nav_secure_2024';
CREATE DATABASE esic_campus_db OWNER esic_nav;

\c esic_campus_db

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgrouting;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

GRANT ALL PRIVILEGES ON DATABASE esic_campus_db TO esic_nav;
GRANT ALL ON SCHEMA public TO esic_nav;
