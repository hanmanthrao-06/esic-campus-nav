// WebSocket URL — works in both dev and production
// In dev:        ws://localhost:4000/ws
// In production: wss://your-backend.onrender.com/ws
export function getWsUrl() {
  if (process.env.REACT_APP_API_URL) {
    // Convert https:// → wss:// or http:// → ws://
    return process.env.REACT_APP_API_URL
      .replace(/^https/, 'wss')
      .replace(/^http/, 'ws') + '/ws';
  }
  // Development fallback
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${window.location.hostname}:4000/ws`;
}
