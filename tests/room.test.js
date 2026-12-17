import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameServer } from '../server/room.js';

test('two players share a lobby, fill with bots and receive snapshots', () => {
  const game = createGameServer();
  const join = name => {
    const got = [];
    const conn = game.connect({ readyState: 1, send: d => got.push(JSON.parse(d)) });
    conn.message(JSON.stringify({ t: 'join', name }));
    return { got, conn };
  };
  const a = join('A'), b = join('B');
  for (let i = 0; i < 3000 && !b.got.some(m => m.t === 'snapshot'); i++) game.tick();
  const snap = b.got.find(m => m.t === 'snapshot');
  assert.ok(a.got.some(m => m.t === 'start'));
  assert.ok(snap.players.length > 2);
  assert.equal(a.got.find(m => m.t === 'welcome').seed, b.got.find(m => m.t === 'welcome').seed);
  a.conn.close();
  assert.ok(b.got.some(m => m.t === 'playerLeft'));
  b.conn.close();
  game.dispose();
});
