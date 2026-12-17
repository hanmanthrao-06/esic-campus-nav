const express = require('express');
const router  = express.Router();
const notif   = require('../services/notifications');

// ── POST /api/notifications/test ──────────────────────────
// Quick smoke-test — send a test SMS+WA to a given number
router.post('/test', async (req, res) => {
  const { phone, channel = 'both' } = req.body;
  if (!phone) return res.status(400).json({ error: 'phone required' });

  const msg = `🏥 ESIC Campus Nav — Test message from ESIC Hospital Kalaburagi navigation system. If you received this, notifications are working correctly.`;

  try {
    let result;
    if (channel === 'sms')       result = await notif.sendSMS(phone, msg);
    else if (channel === 'wa')   result = await notif.sendWhatsApp(phone, msg);
    else                         result = await notif.sendBoth(phone, msg);

    res.json({ success: true, channel, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/notifications/booking-confirmed ─────────────
// Trigger a booking-confirmed notification manually (admin tool / webhook)
router.post('/booking-confirmed', async (req, res) => {
  const { phone, bookingId, pickup, dropoff, passengerCount, buggyName, driverName, driverPhone } = req.body;
  if (!phone || !bookingId) return res.status(400).json({ error: 'phone and bookingId required' });

  try {
    const result = await notif.notifyBookingConfirmed({ phone, bookingId, pickup, dropoff, passengerCount, buggyName, driverName, driverPhone, estimatedWait: '3-5 minutes' });
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/notifications/buggy-arrived ─────────────────
router.post('/buggy-arrived', async (req, res) => {
  const { phone, bookingId, stopName, buggyName, availableSeats } = req.body;
  if (!phone || !bookingId) return res.status(400).json({ error: 'phone and bookingId required' });
  try {
    const result = await notif.notifyBuggyArrived({ phone, bookingId, stopName, buggyName, availableSeats });
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
