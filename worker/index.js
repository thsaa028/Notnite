import { createGameServer } from '../server/room.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/ws') return env.ASSETS.fetch(request);
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('Expected WebSocket', { status: 426 });
    const name = url.searchParams.get('room') || 'public';
    if (!/^[\w-]{1,32}$/.test(name)) return new Response('Bad room name', { status: 400 });
    return env.GAME_ROOM.get(env.GAME_ROOM.idFromName(name)).fetch(request);
  },
};

// One Durable Object per room. The match lives in memory while anyone is
// connected; when the last socket leaves, the timer stops and it is discarded.
export class GameRoom {
  sockets = new Set();
  game = null;
  timer = null;

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    if (!this.game) {
      this.game = createGameServer();
      this.timer = setInterval(this.game.tick, this.game.tickMs);
    }
    const conn = this.game.connect(server);
    this.sockets.add(server);
    server.addEventListener('message', ({ data }) => {
      const text = typeof data === 'string' ? data : new TextDecoder().decode(data);
      if (text.length > 16384) return server.close(1009, 'Message too large');
      conn.message(text);
    });
    const drop = () => {
      if (!this.sockets.delete(server)) return;
      conn.close();
      try { server.close(1000); } catch {}
      if (this.sockets.size) return;
      clearInterval(this.timer);
      this.game.dispose();
      this.game = null;
    };
    server.addEventListener('close', drop);
    server.addEventListener('error', drop);
    return new Response(null, { status: 101, webSocket: client });
  }
}
