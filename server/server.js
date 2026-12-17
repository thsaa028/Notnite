// NotFortnite Node server (LAN / self-hosted). Game logic lives in room.js.
//   cd server && npm install && npm start     (PORT defaults to 8081)
import { WebSocketServer } from 'ws';
import { createGameServer } from './room.js';

const PORT = process.env.PORT || 8081;
const wss = new WebSocketServer({ port: PORT, maxPayload: 16384 });
const game = createGameServer();
setInterval(game.tick, game.tickMs);
wss.on('connection', (ws) => {
  const conn = game.connect(ws);
  ws.on('message', conn.message);
  ws.on('close', conn.close);
});
console.log(`[notfortnite] server listening on :${PORT}`);
