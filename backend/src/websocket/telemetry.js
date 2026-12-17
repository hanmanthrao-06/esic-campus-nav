const { WebSocketServer } = require('ws');

let wss = null;
const clients = new Set();

function initWebSocket(server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    clients.add(ws);
    console.log(`WS client connected. Total: ${clients.size}`);

    // Send current buggy snapshot on connect
    ws.send(JSON.stringify({ type: 'CONNECTED', message: 'ESIC Campus Nav WebSocket' }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        // Driver sending live telemetry
        if (msg.type === 'DRIVER_TELEMETRY') {
          const { buggy_id, lat, lng, battery_pct, available_seats, speed_kmh, status } = msg;
          // Persist via internal HTTP call or direct DB (handled in buggy route)
          broadcast({
            type:            'BUGGY_UPDATE',
            buggy_id,
            lat,
            lng,
            battery_pct,
            available_seats,
            speed_kmh,
            status,
            ts:              new Date().toISOString(),
          });
        }

        // Driver simulator ping
        if (msg.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG', ts: new Date().toISOString() }));
        }
      } catch (e) {
        console.warn('WS parse error:', e.message);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      console.log(`WS client disconnected. Total: ${clients.size}`);
    });

    ws.on('error', (err) => {
      console.error('WS error:', err.message);
      clients.delete(ws);
    });
  });

  console.log('✅  WebSocket server attached at /ws');
}

function broadcast(payload) {
  if (!wss) return;
  const msg = JSON.stringify(payload);
  for (const client of clients) {
    if (client.readyState === 1) { // OPEN
      client.send(msg);
    }
  }
}

module.exports = { initWebSocket, broadcast };
