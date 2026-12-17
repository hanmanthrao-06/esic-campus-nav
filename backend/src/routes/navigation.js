const express = require('express');
const router  = express.Router();
const pool    = require('../db');

// ── GET /api/navigation/route ──────────────────────────────
// Query params: fromId, toId, mode (walk|buggy|accessible)
// Returns shortest path between two nodes using pgRouting Dijkstra
router.get('/route', async (req, res) => {
  const { fromId, toId, mode = 'walk' } = req.query;

  if (!fromId || !toId) {
    return res.status(400).json({ error: 'fromId and toId are required' });
  }

  try {
    // Find nearest campus_ways node to source/destination dept
    const sourceNodeQuery = `
      SELECT cw_v.id
      FROM campus_ways_vertices_pgr cw_v
      ORDER BY cw_v.the_geom <-> (
        SELECT geom FROM departments WHERE id = $1
      )
      LIMIT 1
    `;
    const targetNodeQuery = `
      SELECT cw_v.id
      FROM campus_ways_vertices_pgr cw_v
      ORDER BY cw_v.the_geom <-> (
        SELECT geom FROM departments WHERE id = $1
      )
      LIMIT 1
    `;

    const [srcResult, tgtResult] = await Promise.all([
      pool.query(sourceNodeQuery, [fromId]),
      pool.query(targetNodeQuery, [toId]),
    ]);

    if (!srcResult.rows.length || !tgtResult.rows.length) {
      return res.status(404).json({ error: 'Could not find routing nodes near departments' });
    }

    const sourceNode = srcResult.rows[0].id;
    const targetNode = tgtResult.rows[0].id;

    // Build mode filter for edge query
    let modeFilter = '';
    if (mode === 'buggy') {
      modeFilter = `AND 'buggy' = ANY(mode_tags)`;
    } else if (mode === 'accessible') {
      modeFilter = `AND is_accessible = true`;
    }

    // Run Dijkstra
    const routeQuery = `
      SELECT
        r.seq,
        r.node,
        r.edge,
        r.cost,
        r.agg_cost,
        ST_AsGeoJSON(cw.geom)::json AS geometry,
        cw.name AS segment_name,
        cw.way_type,
        cw.floor_level
      FROM pgr_dijkstra(
        'SELECT id, source, target, cost, reverse_cost
         FROM campus_ways
         WHERE cost > 0 ${modeFilter}',
        $1, $2, directed := false
      ) AS r
      LEFT JOIN campus_ways cw ON cw.id = r.edge
      ORDER BY r.seq
    `;

    const result = await pool.query(routeQuery, [sourceNode, targetNode]);

    // Build GeoJSON FeatureCollection for route
    const features = result.rows
      .filter(row => row.geometry)
      .map(row => ({
        type: 'Feature',
        geometry: row.geometry,
        properties: {
          seq:          row.seq,
          segment_name: row.segment_name,
          way_type:     row.way_type,
          floor_level:  row.floor_level,
          cost_m:       parseFloat(row.cost).toFixed(1),
        },
      }));

    const totalDistance = result.rows.reduce((sum, r) => sum + (r.cost || 0), 0);
    const walkingMinutes = (totalDistance / 80).toFixed(1); // ~80m/min walking speed

    res.json({
      type: 'FeatureCollection',
      features,
      summary: {
        total_distance_m: parseFloat(totalDistance.toFixed(1)),
        estimated_minutes: parseFloat(walkingMinutes),
        mode,
        segments: features.length,
      },
    });
  } catch (err) {
    console.error('Routing error:', err.message);
    res.status(500).json({ error: 'Routing failed', detail: err.message });
  }
});

// ── GET /api/navigation/departments ───────────────────────
// Search departments by name, floor, category
router.get('/departments', async (req, res) => {
  const { q, floor, category, building } = req.query;

  let where = [];
  let params = [];
  let idx = 1;

  if (q) {
    where.push(`(d.name ILIKE $${idx} OR d.code ILIKE $${idx})`);
    params.push(`%${q}%`);
    idx++;
  }
  if (floor !== undefined) {
    where.push(`d.floor_level = $${idx}`);
    params.push(parseInt(floor));
    idx++;
  }
  if (category) {
    where.push(`d.category = $${idx}`);
    params.push(category);
    idx++;
  }
  if (building) {
    where.push(`b.code = $${idx}`);
    params.push(building);
    idx++;
  }

  const sql = `
    SELECT
      d.id, d.code, d.name, d.floor_level, d.floor_label,
      d.category, d.is_accessible, d.phone,
      b.name AS building_name, b.code AS building_code,
      ST_AsGeoJSON(d.geom)::json AS geometry
    FROM departments d
    JOIN buildings b ON b.id = d.building_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY d.name
    LIMIT 50
  `;

  try {
    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ── GET /api/navigation/buildings ─────────────────────────
router.get('/buildings', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id, code, name, short_name, category, description,
        ST_AsGeoJSON(centroid)::json AS centroid
      FROM buildings
      ORDER BY name
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ── GET /api/navigation/floors/:buildingCode ───────────────
router.get('/floors/:buildingCode', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT
        d.floor_level, d.floor_label,
        COUNT(*) AS dept_count
      FROM departments d
      JOIN buildings b ON b.id = d.building_id
      WHERE b.code = $1
      GROUP BY d.floor_level, d.floor_label
      ORDER BY d.floor_level
    `, [req.params.buildingCode]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
