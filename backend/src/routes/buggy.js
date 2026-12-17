const express = require('express');
const router  = express.Router();
const pool    = require('../db');

// ── GET /api/buggy/live ────────────────────────────────────
// All buggies with live positions
router.get('/live', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        b.id, b.vehicle_no, b.name, b.total_seats, b.available_seats,
        b.battery_pct, b.status, b.driver_name, b.driver_phone,
        b.last_seen,
        s.code  AS current_stop_code,
        s.name  AS current_stop_name,
        ST_AsGeoJSON(b.geom)::json AS position
      FROM buggies b
      LEFT JOIN buggy_stops s ON s.id = b.current_stop_id
      ORDER BY b.vehicle_no
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ── GET /api/buggy/stops ───────────────────────────────────
router.get('/stops', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id, code, name, description, is_active,
        ST_AsGeoJSON(geom)::json AS position
      FROM buggy_stops
      WHERE is_active = true
      ORDER BY code
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ── GET /api/buggy/routes ──────────────────────────────────
router.get('/routes', async (req, res) => {
  try {
    const routes = await pool.query(`
      SELECT id, code, name, color_hex, is_active FROM buggy_routes WHERE is_active = true
    `);

    const result = [];
    for (const route of routes.rows) {
      const stops = await pool.query(`
        SELECT
          brs.stop_order, brs.eta_minutes,
          s.id, s.code, s.name, s.description,
          ST_AsGeoJSON(s.geom)::json AS position
        FROM buggy_route_stops brs
        JOIN buggy_stops s ON s.id = brs.stop_id
        WHERE brs.route_id = $1
        ORDER BY brs.stop_order
      `, [route.id]);
      result.push({ ...route, stops: stops.rows });
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ── GET /api/buggy/:id ─────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        b.*,
        s.name AS current_stop_name,
        ST_AsGeoJSON(b.geom)::json AS position
      FROM buggies b
      LEFT JOIN buggy_stops s ON s.id = b.current_stop_id
      WHERE b.id = $1
    `, [req.params.id]);

    if (!result.rows.length) return res.status(404).json({ error: 'Buggy not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ── PATCH /api/buggy/:id/telemetry ────────────────────────
// Called by driver portal / GPS device
router.patch('/:id/telemetry', async (req, res) => {
  const { lat, lng, battery_pct, available_seats, status, current_stop_id, speed_kmh } = req.body;

  try {
    // Update buggy live state
    await pool.query(`
      UPDATE buggies SET
        geom = CASE WHEN $1::float IS NOT NULL AND $2::float IS NOT NULL
                    THEN ST_Transform(ST_SetSRID(ST_MakePoint($2, $1), 4326), 32643)
                    ELSE geom END,
        battery_pct     = COALESCE($3, battery_pct),
        available_seats = COALESCE($4, available_seats),
        status          = COALESCE($5, status),
        current_stop_id = COALESCE($6, current_stop_id),
        last_seen       = NOW()
      WHERE id = $7
    `, [lat, lng, battery_pct, available_seats, status, current_stop_id, req.params.id]);

    // Insert telemetry log
    if (lat && lng) {
      await pool.query(`
        INSERT INTO buggy_telemetry (buggy_id, geom, battery_pct, speed_kmh, available_seats)
        VALUES ($1, ST_Transform(ST_SetSRID(ST_MakePoint($3, $2), 4326), 32643), $4, $5, $6)
      `, [req.params.id, lat, lng, battery_pct, speed_kmh || 0, available_seats]);
    }

    // Broadcast to WebSocket clients
    const { broadcast } = require('../websocket/telemetry');
    broadcast({ type: 'BUGGY_UPDATE', buggy_id: parseInt(req.params.id), lat, lng, battery_pct, available_seats, status });

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ── GET /api/buggy/nearest/:stopCode ──────────────────────
// Find the nearest available buggy to a stop
router.get('/nearest/:stopCode', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        b.id, b.vehicle_no, b.name, b.available_seats, b.battery_pct, b.status,
        b.driver_name, b.driver_phone,
        ROUND(ST_Distance(b.geom, s.geom)::numeric, 1) AS distance_m,
        ROUND((ST_Distance(b.geom, s.geom) / 200)::numeric, 1) AS eta_minutes
      FROM buggies b, buggy_stops s
      WHERE s.code = $1
        AND b.status IN ('idle', 'en_route')
        AND b.available_seats > 0
        AND b.geom IS NOT NULL
      ORDER BY b.geom <-> s.geom
      LIMIT 3
    `, [req.params.stopCode]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
