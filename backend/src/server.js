require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const rateLimit   = require('express-rate-limit');
const { createServer } = require('http');

const navigationRouter   = require('./routes/navigation');
const buggyRouter        = require('./routes/buggy');
const bookingRouter      = require('./routes/booking');
const locationRouter     = require('./routes/location');
const authRouter         = require('./routes/auth');
const notificationsRouter = require('./routes/notifications');
const { initWebSocket }  = require('./websocket/telemetry');

const app  = express();
const PORT = process.env.PORT || 4000;

// ── Security & Middleware ──────────────────────────────────
app.use(helmet());
app.use(morgan('dev'));
app.use(cors({
  origin: [
    process.env.FRONTEND_URL    || 'http://localhost:3000',
    process.env.DRIVER_PORTAL_URL || 'http://localhost:5000',
  ],
  credentials: true,
}));
app.use(express.json());

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
app.use(limiter);

// ── Health Check ───────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ESIC Campus Nav API', ts: new Date() });
});

// ── API Routes ─────────────────────────────────────────────
app.use('/api/auth',          authRouter);
app.use('/api/navigation',   navigationRouter);
app.use('/api/buggy',        buggyRouter);
app.use('/api/booking',      bookingRouter);
app.use('/api/location',     locationRouter);
app.use('/api/notifications', notificationsRouter);

// ── 404 ────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// ── Error Handler ──────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// ── HTTP + WebSocket Server ────────────────────────────────
const server = createServer(app);
initWebSocket(server);

server.listen(PORT, () => {
  console.log(`\n🏥  ESIC Campus Nav API running on http://localhost:${PORT}`);
  console.log(`🔌  WebSocket telemetry on ws://localhost:${PORT}/ws\n`);
});
