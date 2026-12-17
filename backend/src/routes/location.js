const express = require('express');
const router  = express.Router();
const pool    = require('../db');

// ── GET /api/location/search?q= ───────────────────────────
// Unified search across buildings, departments, buggy stops
router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 2) {
    return res.status(400).json({ error: 'Query must be at least 2 characters' });
  }

  const pattern = `%${q.trim()}%`;

  try {
    const [depts, buildings, stops] = await Promise.all([
      pool.query(`
        SELECT
          'department' AS type,
          d.id::text AS id,
          d.name AS label,
          d.code,
          d.floor_label,
          d.category,
          b.name AS building,
          ST_AsGeoJSON(d.geom)::json AS geometry
        FROM departments d JOIN buildings b ON b.id = d.building_id
        WHERE d.name ILIKE $1 OR d.code ILIKE $1
        LIMIT 10
      `, [pattern]),

      pool.query(`
        SELECT
          'building' AS type,
          id::text AS id,
          name AS label,
          code,
          NULL AS floor_label,
          category,
          NULL AS building,
          ST_AsGeoJSON(centroid)::json AS geometry
        FROM buildings
        WHERE name ILIKE $1 OR code ILIKE $1
        LIMIT 5
      `, [pattern]),

      pool.query(`
        SELECT
          'buggy_stop' AS type,
          id::text AS id,
          name AS label,
          code,
          NULL AS floor_label,
          'transport' AS category,
          NULL AS building,
          ST_AsGeoJSON(geom)::json AS geometry
        FROM buggy_stops
        WHERE (name ILIKE $1 OR code ILIKE $1) AND is_active = true
        LIMIT 5
      `, [pattern]),
    ]);

    res.json([...buildings.rows, ...depts.rows, ...stops.rows]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Search failed' });
  }
});

// ── GET /api/location/nearby?lat=&lng=&radius=&type= ──────
// Find nearby POIs given a user's lat/lng
router.get('/nearby', async (req, res) => {
  const { lat, lng, radius = 200, type } = req.query;

  if (!lat || !lng) return res.status(400).json({ error: 'lat and lng are required' });

  const point = `ST_Transform(ST_SetSRID(ST_MakePoint(${parseFloat(lng)}, ${parseFloat(lat)}), 4326), 32643)`;

  try {
    const result = await pool.query(`
      (
        SELECT 'department' AS type, id::text, name AS label, category,
          ROUND(ST_Distance(geom, ${point})::numeric, 1) AS distance_m,
          ST_AsGeoJSON(geom)::json AS geometry
        FROM departments
        WHERE ST_DWithin(geom, ${point}, $1)
        ${type === 'department' ? '' : type ? 'AND FALSE' : ''}
        ORDER BY distance_m LIMIT 8
      )
      UNION ALL
      (
        SELECT 'buggy_stop' AS type, id::text, name AS label, 'transport' AS category,
          ROUND(ST_Distance(geom, ${point})::numeric, 1) AS distance_m,
          ST_AsGeoJSON(geom)::json AS geometry
        FROM buggy_stops
        WHERE ST_DWithin(geom, ${point}, $1) AND is_active = true
        ${type === 'buggy_stop' ? '' : type ? 'AND FALSE' : ''}
        ORDER BY distance_m LIMIT 5
      )
      ORDER BY distance_m
    `, [parseFloat(radius)]);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Nearby search failed' });
  }
});

module.exports = router;
