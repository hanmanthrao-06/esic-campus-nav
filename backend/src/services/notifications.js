/**
 * ESIC Campus Nav — Notification Service
 * Supports: SMS via Twilio, WhatsApp via Twilio WhatsApp sandbox / WABA
 *
 * Required env vars:
 *   TWILIO_ACCOUNT_SID
 *   TWILIO_AUTH_TOKEN
 *   TWILIO_SMS_FROM        e.g. +1XXXXXXXXXX  (Twilio phone number)
 *   TWILIO_WHATSAPP_FROM   e.g. whatsapp:+14155238886  (Twilio sandbox or WABA)
 */

require('dotenv').config();

let twilioClient = null;

function getTwilio() {
  if (twilioClient) return twilioClient;
  const sid   = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) {
    console.warn('⚠  Twilio credentials not set — notifications disabled');
    return null;
  }
  const twilio = require('twilio');
  twilioClient = twilio(sid, token);
  return twilioClient;
}

// ── normalise phone number to E.164 ──────────────────────────
function e164(phone) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  // Indian mobile numbers: prefix +91 if 10 digits
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.startsWith('+')) return phone;
  return `+${digits}`;
}

// ── Send SMS ──────────────────────────────────────────────────
async function sendSMS(to, body) {
  const client = getTwilio();
  if (!client) return { skipped: true };

  const toNum = e164(to);
  if (!toNum) { console.warn('Invalid phone for SMS:', to); return { error: 'invalid_phone' }; }

  try {
    const msg = await client.messages.create({
      body,
      from: process.env.TWILIO_SMS_FROM,
      to:   toNum,
    });
    console.log(`✉  SMS sent to ${toNum} — SID: ${msg.sid}`);
    return { sid: msg.sid, status: msg.status };
  } catch (err) {
    console.error('SMS send failed:', err.message);
    return { error: err.message };
  }
}

// ── Send WhatsApp ─────────────────────────────────────────────
async function sendWhatsApp(to, body) {
  const client = getTwilio();
  if (!client) return { skipped: true };

  const toNum = e164(to);
  if (!toNum) { console.warn('Invalid phone for WA:', to); return { error: 'invalid_phone' }; }

  try {
    const msg = await client.messages.create({
      body,
      from: process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886',
      to:   `whatsapp:${toNum}`,
    });
    console.log(`💬 WhatsApp sent to ${toNum} — SID: ${msg.sid}`);
    return { sid: msg.sid, status: msg.status };
  } catch (err) {
    console.error('WhatsApp send failed:', err.message);
    return { error: err.message };
  }
}

// ── Send both SMS + WhatsApp ──────────────────────────────────
async function sendBoth(phone, message) {
  const [sms, wa] = await Promise.allSettled([
    sendSMS(phone, message),
    sendWhatsApp(phone, message),
  ]);
  return { sms: sms.value, whatsapp: wa.value };
}

// ═══════════════════════════════════════════════════════════════
//  BOOKING NOTIFICATION TEMPLATES
// ═══════════════════════════════════════════════════════════════

async function notifyBookingConfirmed({ phone, bookingId, pickup, dropoff, passengerCount, buggyName, driverName, driverPhone, estimatedWait }) {
  const short = bookingId?.slice(0, 8).toUpperCase() || 'N/A';
  const msg =
`✅ *ESIC Campus Buggy — Ride Confirmed*

📋 Booking: ${short}
📍 From: ${pickup}
🎯 To:   ${dropoff}
👥 Passengers: ${passengerCount}
🚌 Buggy: ${buggyName || 'Assigned'}
👤 Driver: ${driverName || 'TBA'} ${driverPhone ? '· ' + driverPhone : ''}
⏱ Wait: ${estimatedWait || '3–5 minutes'}

ESIC Hospital Kalaburagi
🏥 helpdesk: 08472-XXXXXX`;

  return sendBoth(phone, msg);
}

async function notifyBookingPending({ phone, bookingId, pickup, dropoff, passengerCount }) {
  const short = bookingId?.slice(0, 8).toUpperCase() || 'N/A';
  const msg =
`⏳ *ESIC Campus Buggy — Ride Queued*

📋 Booking: ${short}
📍 From: ${pickup}
🎯 To:   ${dropoff}
👥 Passengers: ${passengerCount}

All buggies are currently occupied. You are in the queue. We will confirm and notify you as soon as a buggy is available.

ESIC Hospital Kalaburagi`;

  return sendBoth(phone, msg);
}

async function notifyBuggyArrived({ phone, bookingId, stopName, buggyName, availableSeats }) {
  const short = bookingId?.slice(0, 8).toUpperCase() || 'N/A';
  const msg =
`🚌 *Your Buggy Has Arrived!*

Booking: ${short}
📍 Stop: ${stopName}
🚌 ${buggyName}
💺 ${availableSeats} seats available

Please board within 3 minutes.
ESIC Hospital Kalaburagi`;

  return sendBoth(phone, msg);
}

async function notifyRideCompleted({ phone, dropoff }) {
  const msg =
`✅ *Ride Completed — ESIC Campus*

You have arrived at: *${dropoff}*

Thank you for using ESIC E-Buggy service.
Rate your experience: esic-nav.app/feedback

ESIC Hospital Kalaburagi 🏥`;

  return sendBoth(phone, msg);
}

async function notifyBookingCancelled({ phone, bookingId, reason }) {
  const short = bookingId?.slice(0, 8).toUpperCase() || 'N/A';
  const msg =
`❌ *Booking Cancelled — ESIC Campus Buggy*

Booking: ${short}
${reason ? 'Reason: ' + reason : ''}

You can re-book at any time.
ESIC Hospital Kalaburagi`;

  return sendBoth(phone, msg);
}

async function notifyDriverNewBooking({ phone, bookingId, pickup, dropoff, passengerCount }) {
  const short = bookingId?.slice(0, 8).toUpperCase() || 'N/A';
  const msg =
`📋 *New Ride Assignment*

Booking: ${short}
📍 Pickup:   ${pickup}
🎯 Drop-off: ${dropoff}
👥 Passengers: ${passengerCount}

Please proceed to pickup stop.
ESIC Campus Navigation`;

  return sendSMS(phone, msg); // driver gets SMS only (no WA sandbox needed)
}

module.exports = {
  sendSMS,
  sendWhatsApp,
  sendBoth,
  notifyBookingConfirmed,
  notifyBookingPending,
  notifyBuggyArrived,
  notifyRideCompleted,
  notifyBookingCancelled,
  notifyDriverNewBooking,
};
