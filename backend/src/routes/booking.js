const express = require('express');
const router  = require('express').Router();
const pool    = require('../db');
const { broadcast } = require('../websocket/telemetry');
const notif   = require('../services/notifications');

// ── POST /api/booking ──────────────────────────────────────
// Create a ride booking
router.post('/', async (req, res) => {
  const { pickup_stop_code, dropoff_stop_code, passenger_count = 1, scheduled_at, notes, user_id } = req.body;

  if (!pickup_stop_code || !dropoff_stop_code) {
    return res.status(400).json({ error: 'pickup_stop_code and dropoff_stop_code are required' });
  }
  if (passenger_count < 1 || passenger_count > 8) {
    return res.status(400).json({ error: 'passenger_count must be between 1 and 8' });
  }

  try {
    // Resolve stop codes to IDs
    const stopsResult = await pool.query(`
      SELECT id, code, name FROM buggy_stops WHERE code = ANY($1) AND is_active = true
    `, [[pickup_stop_code, dropoff_stop_code]]);

    const stops = Object.fromEntries(stopsResult.rows.map(s => [s.code, s]));
    if (!stops[pickup_stop_code])  return res.status(404).json({ error: 'Pickup stop not found' });
    if (!stops[dropoff_stop_code]) return res.status(404).json({ error: 'Drop-off stop not found' });

    // Find best available buggy near pickup
    const buggyResult = await pool.query(`
      SELECT b.id
      FROM buggies b, buggy_stops s
      WHERE s.id = $1
        AND b.status IN ('idle', 'en_route')
        AND b.available_seats >= $2
        AND b.geom IS NOT NULL
      ORDER BY b.geom <-> s.geom
      LIMIT 1
    `, [stops[pickup_stop_code].id, passenger_count]);

    const buggy_id = buggyResult.rows[0]?.id || null;

    // Create booking
    const booking = await pool.query(`
      INSERT INTO ride_bookings
        (user_id, buggy_id, pickup_stop_id, dropoff_stop_id, passenger_count, status, scheduled_at, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [
      user_id || null,
      buggy_id,
      stops[pickup_stop_code].id,
      stops[dropoff_stop_code].id,
      passenger_count,
      buggy_id ? 'confirmed' : 'pending',
      scheduled_at || null,
      notes || null,
    ]);

    // If confirmed, reduce available seats
    if (buggy_id) {
      await pool.query(`
        UPDATE buggies SET available_seats = available_seats - $1 WHERE id = $2
      `, [passenger_count, buggy_id]);
    }

    const result = booking.rows[0];

    broadcast({
      type: 'NEW_BOOKING',
      booking_id: result.id,
      buggy_id,
      pickup:  stops[pickup_stop_code].name,
      dropoff: stops[dropoff_stop_code].name,
      status:  result.status,
    });

    // ── Notifications (fire-and-forget, never block the response) ──
    if (req.body.phone) {
      const notifPayload = {
        phone:          req.body.phone,
        bookingId:      result.id,
        pickup:         stops[pickup_stop_code].name,
        dropoff:        stops[dropoff_stop_code].name,
        passengerCount: passenger_count,
      };

      if (result.status === 'confirmed' && buggy_id) {
        // Fetch buggy/driver details for richer message
        pool.query('SELECT name, driver_name, driver_phone FROM buggies WHERE id=$1', [buggy_id])
          .then(br => {
            const b = br.rows[0] || {};
            notif.notifyBookingConfirmed({ ...notifPayload, buggyName: b.name, driverName: b.driver_name, driverPhone: b.driver_phone, estimatedWait: '3–5 minutes' });
            // Also notify driver
            if (b.driver_phone) {
              notif.notifyDriverNewBooking({ phone: b.driver_phone, bookingId: result.id, pickup: stops[pickup_stop_code].name, dropoff: stops[dropoff_stop_code].name, passengerCount: passenger_count });
            }
          }).catch(() => {});
      } else {
        notif.notifyBookingPending(notifPayload).catch(() => {});
      }
    }

    res.status(201).json({
      booking_id:   result.id,
      status:       result.status,
      buggy_id,
      pickup_stop:  stops[pickup_stop_code].name,
      dropoff_stop: stops[dropoff_stop_code].name,
      estimated_wait: buggy_id ? '3-5 minutes' : 'Waiting for available buggy',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Booking failed' });
  }
});

// ── GET /api/booking/:id ───────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        rb.*,
        p.name  AS pickup_stop_name,
        d.name  AS dropoff_stop_name,
        b.vehicle_no, b.driver_name, b.driver_phone,
        ST_AsGeoJSON(b.geom)::json AS buggy_position
      FROM ride_bookings rb
      JOIN buggy_stops p ON p.id = rb.pickup_stop_id
      JOIN buggy_stops d ON d.id = rb.dropoff_stop_id
      LEFT JOIN buggies b ON b.id = rb.buggy_id
      WHERE rb.id = $1
    `, [req.params.id]);

    if (!result.rows.length) return res.status(404).json({ error: 'Booking not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ── PATCH /api/booking/:id/status ─────────────────────────
router.patch('/:id/status', async (req, res) => {
  const { status } = req.body;
  const valid = ['pending','confirmed','picked_up','completed','cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  try {
    const extra = status === 'picked_up'  ? ', picked_up_at = NOW()' :
                  status === 'completed'  ? ', completed_at = NOW()' : '';

    const result = await pool.query(`
      UPDATE ride_bookings SET status = $1 ${extra} WHERE id = $2 RETURNING *
    `, [status, req.params.id]);

    if (!result.rows.length) return res.status(404).json({ error: 'Booking not found' });

    // Restore seats if cancelled or completed
    const booking = result.rows[0];
    if (['completed','cancelled'].includes(status) && booking.buggy_id) {
      await pool.query(`
        UPDATE buggies SET available_seats = available_seats + $1 WHERE id = $2
      `, [booking.passenger_count, booking.buggy_id]);
    }

    broadcast({ type: 'BOOKING_STATUS_UPDATE', booking_id: req.params.id, status });

    // ── Status-based notifications ────────────────────────────
    if (req.body.phone) {
      const b = result.rows[0];
      if (status === 'picked_up') {
        notif.notifyBuggyArrived({ phone: req.body.phone, bookingId: b.id, stopName: 'Pickup Stop', buggyName: 'ESIC Buggy', availableSeats: b.passenger_count }).catch(() => {});
      } else if (status === 'completed') {
        // Fetch dropoff stop name
        pool.query('SELECT name FROM buggy_stops WHERE id=$1', [b.dropoff_stop_id])
          .then(r => notif.notifyRideCompleted({ phone: req.body.phone, dropoff: r.rows[0]?.name || 'Destination' }))
          .catch(() => {});
      } else if (status === 'cancelled') {
        notif.notifyBookingCancelled({ phone: req.body.phone, bookingId: b.id, reason: req.body.reason || '' }).catch(() => {});
      }
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ── GET /api/booking/driver/:buggyId ──────────────────────
// Active bookings for a driver's buggy
router.get('/driver/:buggyId', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        rb.id, rb.passenger_count, rb.status, rb.notes, rb.created_at,
        p.name AS pickup_stop, p.code AS pickup_code,
        d.name AS dropoff_stop, d.code AS dropoff_code,
        ST_AsGeoJSON(p.geom)::json AS pickup_geom,
        ST_AsGeoJSON(d.geom)::json AS dropoff_geom
      FROM ride_bookings rb
      JOIN buggy_stops p ON p.id = rb.pickup_stop_id
      JOIN buggy_stops d ON d.id = rb.dropoff_stop_id
      WHERE rb.buggy_id = $1 AND rb.status IN ('confirmed','picked_up')
      ORDER BY rb.created_at
    `, [req.params.buggyId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
