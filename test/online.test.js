/* The others who play (src/online, online/room.js). Two of them, each with the real motor, the real line and the real pigeon, and between them the real room: only the wire is ours, and it
   is late and uneven like a true one. */
import { detail } from '../src/engine/pace.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({ resolve: (name, context, next) => name === 'cloudflare:workers' ? { url: 'cloudflare:workers', shortCircuit: true } : next(name, context),
  load: (url, context, next) => url === 'cloudflare:workers' ? { format: 'module', source: 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(url, context) });
const blank = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : (() => g), set: () => true }); c.getContext = () => g; return c; };
await import('../src/game/save.js');
globalThis.document ??= { createElement: blank };
globalThis.WebSocketPair = class { constructor() { this[0] = {}; this[1] = { early: [], send(t) { this.early.push(t); } }; } }; globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { Object.assign(this, { a, b }); } };
const THREE = await import('three');
const { default: door, Room } = await import('../online/room.js'), { ACT, DOING, EVERY, createLine, pack, unpack, where } = await import('../src/online/line.js'), { LATE, between, createOthers } = await import('../src/online/others.js');
const { ACTS, MOVES } = await import('../src/player/moves.js'), { DASH, HEIGHT, RUN, act, drive, motor } = await import('../src/player/motor.js'), { STYLES, choices, styleOf, swatches } = await import('../src/player/plumage.js');
const { PLACES } = await import('../src/game/places.js'), { box } = await import('../src/engine/physics.js');

/* ---------- The room without Cloudflare ---------- */
const context = () => { const all = []; return { all, waitUntil() {}, storage: { due: null, async setAlarm(t) { this.due = t; }, async deleteAlarm() { this.due = null; } }, getWebSockets: () => all, acceptWebSocket: ws => all.push(ws), setWebSocketAutoResponse() {}, getWebSocketAutoResponseTimestamp: ws => ws.ping ?? null }; };
/** Somebody at the room: said is what he has heard. */
function guest(room, ip = '1.1.1.1') {
  const before = room.ctx.all.length; const real = globalThis.Response; globalThis.Response = class { constructor(_, o) { Object.assign(this, o); } };
  const answer = room.fetch({ headers: new Map([['CF-Connecting-IP', ip]]) }); globalThis.Response = real;
  const ws = room.ctx.all[before];
  if (!ws) return { answer };
  ws.readyState = 1;
  const g = { answer, ws, said: [], shut: null, say: a => room.webSocketMessage(ws, typeof a === 'string' ? a : JSON.stringify(a)) };
  g.here = 0; ws.send = t => { if (g.shut !== null) throw new Error('shut'); const a = JSON.parse(t); if (a[0] === 'here') g.here = a[1]; else if (a[0] === 'you') g.id = a[1]; else g.said.push(a); g.on?.(t); }; for (const t of ws.early) ws.send(t);
  ws.close = c => { g.shut = c ?? 1000; ws.readyState = 2; if (g.dead) return; room.ctx.all.splice(room.ctx.all.indexOf(ws), 1); };
  return g;
}
const fresh = () => { const ctx = context(); return new Room(ctx, {}); };
/* A line keeps what hangs on it. */
Object.defineProperties(Object.prototype, { serializeAttachment: { configurable: true, value(v) { this.kept = structuredClone(v); } }, deserializeAttachment: { configurable: true, value() { return structuredClone(this.kept); } } });
test.after(() => { delete Object.prototype.serializeAttachment; delete Object.prototype.deserializeAttachment; });

test('only those in the same place hear where he stands, everybody playing hears who came', () => {
  { const g = guest(fresh()); assert.equal(g.id, g.ws.kept.id, 'he is told who he is'); }
  const room = fresh(), [a, b, c] = [guest(room), guest(room), guest(room)], id = g => g.ws.kept.id, S = [1, 2, 3, 4, 5, 1, 0, 2];
  a.say(['at', 'yard', 7]); b.say(['at', 'k25/coast', 9]); c.say(['at', 'yard', 71]);
  assert.deepEqual(a.said.splice(0), [['came', id(b), ''], ['in', id(c), 71, 'yard', '', 0], ['came', id(c), '']]); assert.deepEqual(c.said, [['in', id(a), 7, 'yard', '', 0]]); assert.deepEqual(b.said.splice(0), [['came', id(c), '']]);
  a.say(S); assert.deepEqual(c.said.at(-1), [id(a), ...S]); assert.equal(a.said.length, 0); assert.deepEqual(b.said, []);
  a.say(['at', 'k25/coast', 7]); assert.deepEqual(c.said.at(-1), ['out', id(a)]); assert.deepEqual(b.said, [['in', id(a), 7, 'k25/coast', '', 0]]);
  room.webSocketClose(a.ws); assert.deepEqual(b.said.slice(-2), [['out', id(a)], ['went', id(a), '']]);
  /* It has slept meanwhile, and knows them still. */
  const again = new Room(room.ctx, {}); c.say = m => again.webSocketMessage(c.ws, JSON.stringify(m)); c.say(['at', 'k25/coast', 71]); assert.deepEqual(b.said.at(-1), ['in', id(c), 71, 'k25/coast', '', 0]);
});

test('whoever sends what is no word of ours, too much of it or too often is shown the door', () => {
  for (const bad of ['hello', '{"a":1}', '["at","yard"]', '["at","<b>hello</b>",1]', '["at","yard","hello"]', '["at","yard",-1]', '[1,2,3,4,5,6,7]', '[1,2,3,4,5,6,7,"hello"]', '[1,2,3,4,5,6,7,1.5]', '[1,2,3,4,5,6,7,1e99]', `["at","yard",1${' '.repeat(700)}]`]) {
    const room = fresh(), a = guest(room), b = guest(room); a.say(['at', 'yard', 1]); b.say(['at', 'yard', 1]); const heard = b.said.length;
    a.say(bad); assert.equal(a.shut, 1008, bad); assert.deepEqual(b.said.slice(heard).map(m => m[0]), ['out', 'went'], bad);
  }
  const room = fresh(), a = guest(room), some = n => { for (let i = 0; i < n; i++) a.say([i, 0, 0, 0, 0, 0, 0, 0]); }; a.say(['at', 'yard', 1]); some(300); assert.equal(a.shut, null, 'half a minute of running that comes all at once, after his line has stuttered'); some(200); assert.equal(a.shut, 1008);
  const full = fresh(), all = Array.from({ length: 61 }, (_, i) => guest(full, `1.1.1.${i >> 3}`)); assert.equal(all[59].answer.status, 101); assert.equal(all[60].answer.status, 503);
  const one = fresh(), his = Array.from({ length: 40 }, () => guest(one, '6.6.6.6')); assert.equal(his[29].answer.status, 101); assert.equal(his[30].answer.status, 503, 'nobody alone takes every seat'); assert.equal(guest(one, '2.2.2.2').answer.status, 101);
});

function refused(bad) {
  const room = fresh(), b = guest(room), others = createOthers(); b.say(['at', 'yard', 1]); others.hear(['in', 7, 1]); const v = others.all.get(7);
  for (const word of bad) {
    const g = guest(room); g.say(['at', 'yard', 2]); const n = b.said.length; g.say(word);
    assert.equal(g.shut, 1008, String(word)); assert.deepEqual(b.said.slice(n), [['out', g.id], ['went', g.id, '']]);
    others.hear([7, ...word]); assert.equal(v.trail.length, 0); assert.equal(v.off, null); assert.equal(unpack(word), null);
  }
  return others;
}
test('a push is three numbers or nothing', () => {
  const short = [1, 2, 3, 4, 5, 1, 0, 16];
  refused([[...short, 7], [...short, 7, 12], [...short, 7, 12, 14, 0]]);
});
test('both ends know how far a word can go, including the spot where he leaves the other', () => {
  const full = [9999999999, -500000, 500000, 0, -314, 63, 64 * 8 - 1, 1023, 4294967295, 500000, -500000];
  const room = fresh(), a = guest(room), b = guest(room); a.say(['at', 'yard', 0]); b.say(['at', 'yard', 1]);
  for (const word of [full.slice(0, 8), full]) { a.say(word); assert.deepEqual(b.said.at(-1), [a.id, ...word]); assert.ok(unpack(word)); }
  /* a later version has moves that this one does not know: they pass, and here he stands */
  const later = unpack(full.with(5, 63).with(6, 511)); assert.equal(later.act, 'idle'); assert.equal(later.doing, null);
  const bad = [[0, 1e10], [1, -500001], [2, 500001], [3, 500001], [4, -315], [5, -1], [5, 64], [6, -1], [6, 64 * 8], [7, 1024], [7, -1], [8, -1], [8, 0], [8, 2 ** 32], [9, 500001], [10, -500001], [1, NaN], [9, Infinity], [3, .5]];
  const others = refused(bad.map(([i, n]) => full.with(i, n)));
  others.hear([7, ...full]); assert.deepEqual(others.all.get(7).trail[0].to, { x: 5000, z: -5000 });
});

test('the alarm wakes the sleeping room even when the only words are pings, and stops with the last line', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
  const room = fresh(), { ctx } = room, { storage } = ctx, start = Date.now();
  const wake = async () => { t.mock.timers.tick(storage.due - Date.now()); storage.due = null; await new Room(ctx, {}).alarm(); };
  assert.equal(storage.due, null);
  const a = guest(room), b = guest(room); a.say(['at', 'a', 1, 'b']); b.say(['at', 'b', 2]);
  assert.equal(storage.due, start + 150000);
  t.mock.timers.tick(120000); a.ws.ping = new Date(); await wake();
  assert.equal(b.shut, 1001); assert.deepEqual(a.said.slice(-2), [['out', b.id], ['went', b.id, '']]); assert.equal(a.here, 0); assert.equal(storage.due, start + 270000);
  const again = new Room(ctx, {}), gone = guest(again); assert.equal(storage.due, Date.now() + 30000);
  again.webSocketClose(gone.ws); assert.equal(storage.due, start + 270000, 'no early alarm for somebody who has left');
  const c = guest(again); assert.equal(storage.due, Date.now() + 30000);
  await wake(); assert.equal(c.shut, 1001); assert.equal(storage.due, start + 270000);
  await wake(); assert.equal(a.shut, 1001); assert.equal(storage.due, null);
  const last = new Room(ctx, {}), d = guest(last); assert.ok(storage.due); last.webSocketClose(d.ws); assert.equal(storage.due, null);
});

test('whoever shut his laptop without a word is gone after a while', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
  const room = fresh(), a = guest(room), b = guest(room); a.say(['at', 'yard', 1]); b.say(['at', 'yard', 2]);
  t.mock.timers.tick(140e3); b.ws.ping = new Date(); b.say([1, 0, 0, 0, 0, 0, 0, 0]); assert.equal(a.shut, null);
  t.mock.timers.tick(40e3); b.ws.ping = new Date(); b.say([2, 0, 0, 0, 0, 0, 0, 0]); assert.equal(a.shut, 1001); assert.deepEqual(b.said.slice(-2), [['out', a.id], ['went', a.id, '']]); assert.equal(b.shut, null);
  /* The room sleeps after ten quiet seconds, and forgets when it looked last. Whoever is dead does not live on that way, and does not come back when it wakes. */
  const c = guest(room); c.dead = true; c.say(['at', 'yard', 3]); t.mock.timers.tick(170e3); b.ws.ping = new Date();
  let woken = new Room(room.ctx, {}); woken.webSocketMessage(b.ws, '[3,0,0,0,0,0,0,0]'); assert.equal(c.shut, 1001); assert.deepEqual(b.said.slice(-2), [['out', c.id], ['went', c.id, '']]);
  woken = new Room(room.ctx, {}); const heard = b.said.length; woken.webSocketMessage(b.ws, '["at","yard",2]'); assert.equal(b.said.length, heard, 'nobody else is there');
  const d = guest(room); t.mock.timers.tick(31e3); d.ws.ping = b.ws.ping = new Date(); room.sweep(); assert.equal(d.shut, 1001, 'he has never said where he is');
});

test('the room opens for the game and for our own computers, and near those who play', async () => {
  const asked = [], env = { ROOM: { idFromName: n => n, get: (id, o) => { asked.push([id, o]); return { fetch: () => 'in' }; } } }, ask = (origin, path = '/v1', up = 'websocket') => door.fetch({ url: `https://x.dev${path}`, headers: new Map([['Origin', origin], ['Upgrade', up]]) }, env);
  assert.equal(await ask('https://epi-ptychio.vercel.app'), 'in'); assert.equal(await ask('http://127.0.0.1:4180'), 'in'); assert.deepEqual(asked[0], ['v1', { locationHint: 'eeur' }]);
  for (const other of ['https://example.com', 'https://epi-ptychio.vercel.app.example.com', 'http://localhost.example.com', undefined]) assert.equal((await ask(other)).status, 403, String(other));
  assert.equal((await ask('http://localhost:1', '/')).status, 404); assert.equal((await ask('http://localhost:1', '/v1', null)).status, 426);
});

/* ---------- What is said ---------- */
test('there is a word for everything a pigeon does, and every place and every style gets through', () => {
  assert.deepEqual([...ACT].sort(), [...Object.keys(ACTS), 'land'].sort()); assert.deepEqual([...DOING].filter(Boolean).sort(), Object.keys(MOVES).sort());
  for (const { parts } of Object.values(MOVES)) { assert.ok(parts.length <= 8); assert.ok(!parts.at(-1).loop || parts.length === 1); }
  const room = fresh(), g = guest(room); for (const p of [...Object.keys(PLACES), 'k25/plain', 'k25/mountain', 'k25/plateau', 'k25/tower', 'k25/demo']) { g.say(['at', p, STYLES - 1]); assert.equal(g.shut, null, p); }
  const m = motor(1.234, -56.789, 7, 3.21); m.act = 'jump'; act(m, 'sit'); m.doing.part = 2;
  assert.deepEqual(unpack(pack(m, { reads: true, scarf: true }, 99.6)), { t: 100, x: 1.23, y: 3.21, z: -56.79, yaw: .72, act: 'jump', doing: 'sit', part: 2, reads: true, bag: false, scarf: true, hard: false, free: false, leaves: false, whom: 0, to: null });
  assert.deepEqual((({ whom, to, leaves }) => [whom, to, leaves])(unpack(pack(m, { whom: 7, to: { x: 1.234, z: -5 }, leaves: true }))), [7, { x: 1.23, z: -5 }, true]);
  assert.deepEqual((({ act, doing }) => [act, doing])(unpack(pack(m, { still: true }))), ['idle', null], 'whoever is in the menu stands');
});

test('only the site itself calls the room, and on our computers only a page that asks for it', () => {
  const at = u => where(new URL(u));
  assert.match(at('https://epi-ptychio.vercel.app/'), /^wss:\/\//); assert.equal(at('https://epi-ptychio.vercel.app/?online=ws://evil'), at('https://epi-ptychio.vercel.app/'));
  assert.equal(at('http://127.0.0.1:4180/'), null); assert.equal(at('http://127.0.0.1:4180/?online=ws://127.0.0.1:8787/v1'), 'ws://127.0.0.1:8787/v1'); assert.equal(at('https://epi-ptychio-abc.vercel.app/'), null); assert.equal(where(undefined), null);
});

/** A line whose socket and clock are ours. */
function wire() {
  const w = { t: 0, socks: [], sent: [], heard: [], due: [] };
  class Socket { constructor() { this.readyState = 0; w.socks.push(this); } send(t) { w.sent.push(t); } close() { this.readyState = 3; } }
  w.line = createLine({ url: 'ws://x', hear: a => w.heard.push(a), Socket, now: () => w.t, later: (f, ms) => { const o = { f, at: w.t + ms }; w.due.push(o); return o; }, never: o => { w.due = w.due.filter(x => x !== o); }, chance: () => .5 });
  w.up = () => { const s = w.socks.at(-1); s.readyState = 1; s.onopen(); }; w.hears = a => w.socks.at(-1).onmessage({ data: JSON.stringify(a) });
  w.pass = ms => { for (const end = w.t + ms; ;) { const next = w.due.filter(o => o.at <= end).sort((a, b) => a.at - b.at)[0]; if (!next) { w.t = end; return; } w.t = Math.max(w.t, next.at); w.due = w.due.filter(o => o !== next); next.f(); } };
  return w;
}
test('alone he says nothing, and in company only while something changes', () => {
  const w = wire(), m = motor(0, 0), states = () => w.sent.filter(t => /^\[\d/.test(t)).length, go = (secs, x) => { for (let i = 0; i < secs * 60; i++) { w.pass(1000 / 60); drive(m, { solids: [] }, { x, z: 0 }, 1 / 60); m.events.length = 0; w.line.tell(m, {}); } };
  w.line.at('yard', 3); w.line.open(); w.line.open(); assert.equal(w.socks.length, 1); w.up(); assert.deepEqual(w.sent, ['["at","yard",3]']);
  go(3, 1); assert.equal(states(), 0, 'alone');
  w.hears(['in', 5, 1, 'yard']); w.pass(0); assert.equal(states(), 1, 'whoever comes sees him at once');
  go(2, 0); const still = states(); assert.ok(still <= 4, `${still}: he has only come to a stop`); go(10, 0); assert.equal(states(), still, 'he stands');
  go(4, 1); const ran = states() - still; assert.ok(ran >= 28 && ran <= 4000 / EVERY + 3, `${ran} in four seconds`);
  w.line.tell(m, { still: true }); assert.equal(unpack(JSON.parse(w.sent.at(-1))).act, 'idle', 'the menu, in the very frame he opens it');
  w.hears(['out', 5]); const n = states(); go(2, 1); assert.equal(states(), n, 'alone again');
  /* He goes through a door while word of somebody behind him is still on its way. */
  w.line.at('k25/coast', 3); const heard = w.heard.length; w.hears(['in', 6, 1, 'yard']); w.hears([6, 1, 0, 0, 0, 0, 0, 0, 0]); go(1, 1); assert.equal(w.heard.length, heard); assert.equal(w.line.others, 0); assert.equal(states(), n);
});
test('one answer serves a crowd, even without another frame, and none goes to somebody deaf', () => {
  const w = wire(), m = motor(0, 0), states = () => w.sent.filter(t => /^\[\d/.test(t)).map(t => JSON.parse(t)[0]);
  w.line.at('a', 1, 'b'); w.line.open(); w.up(); w.line.tell(m, {});
  for (let i = 1; i <= 59; i++) w.hears(['in', i, 0, 'a', '', 0]);
  w.pass(80); assert.equal(states().length, 1);
  w.hears(['in', 1, 0, 'b', '', 0, 1]); w.pass(80); assert.equal(states().length, 1, 'even though others hear him');
  for (let i = 0; i < 80; i++) { w.hears(['in', 1, 0, 'a', '', 0]); w.line.tell(m, {}); w.pass(1); }
  w.pass(50); const times = states(); assert.ok(times.length >= 3 && times.at(-1) >= 239);
  for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] >= 40, String(times));
  w.hears(['in', 1, 0, 'a', '', 0]); w.line.close(); const n = states().length; w.pass(100); assert.equal(states().length, n);
});

test('a broken line is picked up again, later and later, and a silent one is broken', () => {
  const w = wire(); w.line.at('yard', 3); w.line.open(); w.up(); w.hears(['in', 5, 1, 'yard']);
  w.socks.at(-1).onclose(); assert.deepEqual(w.heard.slice(-2), [[], ['here', null]], 'nobody is there any more'); assert.equal(w.line.on, false);
  w.pass(2100); assert.equal(w.socks.length, 2); w.up(); assert.equal(w.sent.filter(t => t.includes('"at"')).length, 2, 'he says again where he is');
  /* The room does not answer at all, for the rest of the day. */
  w.socks.at(-1).onerror(); w.pass(3600e3); const n = w.socks.length; w.pass(3600e3); assert.ok(n > 4 && w.socks.length - n <= 14, `${w.socks.length - n} times in an hour`);
  const q = wire(); q.line.open(); q.up(); q.pass(59e3); assert.equal(q.sent.filter(t => t === 'ping').length, 1); assert.equal(q.line.on, true); q.pass(40e3); assert.equal(q.line.on, false, 'nobody has answered');
  /* Hours without a network, and then it is back; and a good hour alone makes the next break a short one. */
  const p = wire(); p.line.open(); for (let i = 0; i < 9; i++) { p.socks.at(-1).onerror?.(); p.pass(400e3); } p.line.again(); p.pass(3e3); p.up(); for (let i = 0; i < 10; i++) { p.pass(30e3); p.socks.at(-1).onmessage({ data: 'pong' }); }
  const before = p.socks.length; p.socks.at(-1).onclose(); p.pass(3e3); assert.equal(p.socks.length, before + 1); w.line.close(); w.line.again(); w.pass(3600e3); assert.equal(w.line.on, false);
  const r = wire(); r.line.open(); r.up(); r.line.close(); r.pass(3600e3); assert.equal(r.socks.length, 1, 'whoever has gone does not come back by himself');
});

/* ---------- What one sees ---------- */
const flat = { solids: [], floor: 0 }, still = { x: 0, z: 0 }, dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** One plays, the other looks on, for so many seconds. want(t): what the one does. look(v, t, m): in every frame of the other. The wire takes 40 to 110 ms. */
function pair(secs, want, look, { reads = () => false, fps = 60, seed = 11 } = {}) {
  let t = 5000; const rnd = dice(seed), room = fresh(), A = guest(room), B = guest(room), post = [], m = motor(0, 0), others = createOthers({ now: () => t }), scene = new THREE.Scene();
  others.enter({ scene, world: flat });
  let free = 0; B.on = text => { free = Math.max(free, t + 40 + rnd() * 70); post.push([free, JSON.parse(text)]); };
  const line = createLine({ url: 'x', hear() {}, now: () => t - 3210, later: () => 0, never() {}, Socket: class { constructor() { this.readyState = 1; A.on = data => this.onmessage({ data }); setImmediate(() => 0); } send(s) { if (s !== 'ping') room.webSocketMessage(A.ws, s); } close() {} } });
  line.at('yard', 5); line.open(); room.webSocketMessage(A.ws, '["at","yard",5]'); room.webSocketMessage(B.ws, '["at","yard",9]');
  const me = { x: 6, y: 0, z: 6 }, eye = { x: 9, y: 2, z: 9 };
  for (let i = 0; i < secs * fps; i++) {
    t += 1000 / fps;
    want(i / fps, m); drive(m, flat, m.want ?? still, 1 / fps); m.events.length = 0; line.tell(m, { reads: reads(i / fps), bag: true });
    while (post.length && post[0][0] <= t) others.hear(post.shift()[1]);
    others.show(1 / fps, me, { eye });
    const v = [...others.all.values()][0]; if (v?.a) look(v, i / fps, m);
  }
  return { others, scene, room, A, B, post, m };
}
test('he is seen where he was a moment ago, and he runs evenly although the messages do not come so', () => {
  let worst = 0, hops = 0, high = 0; const acts = new Set();
  for (let seed = 1; seed < 13; seed++) {
    const was = []; let last = null;
    pair(9, (t, m) => { m.want = t < 1 ? still : { x: Math.sin(t * .9), z: Math.cos(t * .9), jump: Math.abs(t % 2 - 1) < 1 / 119 }; }, (v, t, m) => {
      was.push([m.body.x, m.body.y, m.body.z]);
      const p = v.a.root.position; acts.add(v.m.act); high = Math.max(high, p.y); worst = Math.max(worst, Math.min(...was.slice(-40).map(q => Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z))));
      if (last && t > 2) hops = Math.max(hops, Math.hypot(p.x - last[0], p.z - last[2])); last = [p.x, p.y, p.z];
    }, { seed: seed * 7919 });
  }
  assert.ok(worst < .12, `${worst.toFixed(3)} m from anywhere he has been`); assert.ok(hops < 4.61 / 60 * 1.25, `${(hops * 100).toFixed(1)} cm in one frame, where a runner makes 7.7`);
  assert.ok(high > .55 && high < .75, `jumps ${high.toFixed(2)} m high`); for (const a of ['idle', 'run', 'jump', 'land']) assert.ok(acts.has(a), a);
});
test('he sits down, and gets up again; he pecks once; and whoever goes leaves nothing behind', () => {
  const parts = new Set(), after = []; let pecks = 0, before = null;
  const { others, scene, room, A } = pair(9, (t, m) => { if (t === 1) act(m, 'peck'); if (Math.abs(t - 3) < .001) act(m, 'sit', { secs: 2 }); }, (v, t) => {
    const d = v.m.doing; if (d?.name === 'peck' && before !== 'peck') pecks++; before = d?.name; if (d?.name === 'sit') parts.add(d.part); if (t > 7.5) after.push(d);
  });
  assert.equal(pecks, 1); assert.deepEqual([...parts], [0, 1, 2]); assert.ok(after.every(d => d === null));
  assert.equal(scene.children.length, 2, 'a pigeon and its shadow'); others.hear(['out', A.ws.kept.id]); assert.equal(scene.children.length, 0); assert.equal(others.all.size, 0); assert.ok(room);
});
test('he takes his book out, sits down and reads, and puts it away, and then his wings are as they were', () => {
  let book = null, low = 9, shown = 0, end = null, strikes = 0, from = 0;
  pair(16, (t, m) => { m.want = still; }, (v, t) => {
    const b = v.a.root.children.find(c => c.rotation.order === 'YXZ' && c.children.length === 5), hips = v.a.model.joints.hips.position.y; if (b?.visible) { book = b; shown++; }
    if (t > 7 && t < 9) { low = Math.min(low, hips); if (!from) from = v.a.strikes; } strikes = v.a.strikes; end = { on: v.reader.on, hips, wing: v.a.model.joints.wingL.scale.y, book: !!b };
  }, { reads: t => t > 1 && t < 10 });
  assert.ok(book && shown > 400, 'the book'); assert.ok(low < .3, `he sits: ${low}`); assert.deepEqual([end.on, end.wing, end.book], [false, 1, false]); assert.ok(end.hips > .95, 'on his feet');
});
test('a game that stood still for a while catches up, and somebody who is put elsewhere does not fly there', () => {
  const s = (t, x, act = 'run') => ({ t, x, y: 0, z: 0, yaw: 0, act }), at = (l, p) => between([...l], p).x;
  assert.equal(at([s(0, 0), s(120, 1)], 60), .5); assert.equal(at([s(0, 0), s(120, 1)], 500), 1); assert.equal(at([s(0, 0), s(120, 1)], -5), 0);
  assert.equal(at([s(0, 0, 'idle'), s(9000, 1)], 5000), 0, 'he stood there, and did not creep'); assert.equal(at([s(0, 0, 'idle'), s(9000, 1)], 8940), .5); assert.equal(at([s(0, 0), s(120, 50)], 110), 0);
  /* His computer slept for half a minute, and his clock with it: he goes on running, and does not hop from word to word. And whose line dies while he runs stands still. */
  {
    let t = 0, slept = 0, still = 0; const o = createOthers({ now: () => t }), draw = () => o.show(1 / 60, { x: 5, y: 0, z: 5 }, { eye: { x: 9, y: 2, z: 9 } }); o.enter({ scene: new THREE.Scene(), world: flat }); o.hear(['in', 1, 1]);
    for (let i = 0, last = null; i < 600; i++) { if (i === 200) { t += 30e3; slept = 30e3; } t += 1000 / 60; if (i % 7 === 0) o.hear([1, Math.round(t - slept), Math.round(i * 7.6), 0, 0, 0, 1, 0, 0]); draw(); const { x } = o.all.get(1).s; if (i > 260 && x === last) still++; last = x; }
    assert.ok(still < 5, `${still} frames without a step`); assert.equal(o.all.get(1).m.act, 'run'); for (let i = 0; i < 120; i++) { t += 1000 / 60; draw(); } assert.equal(o.all.get(1).m.act, 'idle');
  }
  const others = createOthers({ now: () => 0 }); others.enter({ scene: new THREE.Scene(), world: flat }); others.hear(['in', 1, 1]); for (let i = 0; i < 5000; i++) others.hear([1, i * 120, i, 0, 0, 0, 1, 0, 0]);
  assert.ok(others.all.get(1).trail.length <= 40); assert.ok(LATE >= EVERY);
  /* Somebody who sits there reading already is seen sitting, and does not take the book out for everybody who comes. */
  let t = 0; const o = createOthers({ now: () => t }); o.enter({ scene: new THREE.Scene(), world: flat }); o.hear(['in', 1, 1]); o.hear([1, 0, 0, 0, 0, 0, 0, 0, 1]); for (let i = 0; i < 30; i++) { t += 16; o.show(.016, { x: 5, y: 0, z: 5 }, { eye: { x: 9, y: 2, z: 9 } }); }
  assert.ok(o.all.get(1).a.model.joints.hips.position.y < .35);
});
/** A place with somebody at each of these points: [id, x, z, doing, part]. seen(): who is drawn after a moment. */
function crowd(place, ...some) {
  let t = 1000; const others = createOthers({ now: () => t }), me = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 1.6, z: -30 }; others.enter({ scene: new THREE.Scene(), world: flat, ...place });
  for (const [id, x, z, doing = 0] of some) { others.hear(['in', id, id]); others.hear([id, 1, Math.round(x * 100), 0, Math.round(z * 100), 0, 0, DOING.indexOf(doing || null) * 8, 16]); }   /* 16: they can be pushed */
  const seen = (o = {}, n = 40) => { for (let i = 0; i < n; i++) { t += 50; others.show(.05, me, { eye, ...o }); } return [...others.all.values()].filter(v => v.a?.root.visible).map(v => v.id); };
  return { others, me, eye, seen };
}
test('nobody goes away because one walks through him. Only on the start screen, whoever stands in him, and on the one chair of the class one of two is drawn', () => {
  assert.deepEqual(crowd({}, [1, .1, 0], [2, 5, 0], [3, 5.1, 0]).seen(), [1, 2, 3], 'in each other, and there all the same');
  const first = crowd({}, [1, .1, 0], [2, .8, 0], [3, 5, 0], [4, 5.1, 0]); assert.deepEqual(first.seen({ start: true }), [2, 3, 4], 'the start screen: not the one in him, but all around'); assert.deepEqual(first.seen(), [1, 2, 3, 4], 'and him too as soon as he plays');
  const by = crowd({}, [1, 0, 1]); by.eye.z = 1.9; assert.deepEqual(by.seen(), [1], 'the lens comes near him'); by.eye.z = 1.1; by.eye.y = 1; assert.deepEqual(by.seen(), [], 'it is in him');
  assert.deepEqual(crowd({}, [1, .1, 0, 'sat'], [2, 5, 0, 'sat'], [3, 5.1, 0, 'nap'], [4, 6, 0, 'sat']).seen(), [2, 4]);
});
test('nobody stands before the lens or in a scene, and a weak computer draws the nearest', () => {
  const { me, eye, seen } = crowd({}, [2, 5, 0], [4, 0, -3], [5, 8, 0], [6, 9, 1], [7, 10, 3], [8, 100, 0], [9, 11, 4]); eye.z = -3;
  assert.deepEqual(seen(), [2, 5, 6, 7, 9], 'not the one in the lens, not the far one'); assert.deepEqual(seen({ hide: true }), []);
  assert.deepEqual(seen({ step: 'low' }), [2, 5, 6, 7], 'whoever is not drawn takes nobody else his turn'); me.x = 9.5; assert.deepEqual(seen({ step: 'low' }), [5, 6, 7, 9]);
});

test('a longer view has room for more players, still bounded by houses and the old limit on who can push', () => {
  const { others, seen } = crowd({}, ...Array.from({ length: 17 }, (_, i) => [i + 1, (i + 1) * 6, 0]));
  assert.equal(seen().length, 6);
  try {
    detail.reach = 2.5;
    assert.equal(seen().length, 15);
    assert.equal(seen({ step: 'normal' }).length, 15); assert.equal(seen({ step: 'low' }).length, 4, 'and nobody further away than before');
    assert.deepEqual(crowd({}, [1, 149, 0], [2, 151, 0]).seen(), [1]);
    assert.deepEqual(crowd({ world: { solids: [box(40, 60, -30, 30, 0, 10)] } }, [1, 100, 0]).seen(), []);
    seen();
    assert.equal([...others.all.values()].filter(v => v.on && !v.extra).length, 6);
  } finally { detail.reach = 1; }
});

/** Two who both play, 50 ms of wire each way: he runs from 0, 0 for secs, and then stands. She stands at 3 (at), aside. free: can she be pushed? stands: her game stands still (the menu).
    hers(i, m): where she wants to go. pause: from then to then, in s, he has the menu open.
    → what happened, 60 times a second: { he, she: where they are, sees: where he sees her, act: how, feels: her own act, firm: does she stop him } */
function meets(secs, { world = flat, free = true, stands = false, place = {}, aside = 0, dir = { x: 1, z: 0 }, after = 1.5, dash = false, bang = () => {}, wire = () => 100, hers = () => still, pause = [9e9, 9e9], at = 3 } = {}) {
  let t = 1e4; const room = fresh(), post = [], log = [];
  const player = (x, z, style) => {
    const g = guest(room), p = { g, m: motor(x, z, Math.PI / 2), others: createOthers({ now: () => t, bang }), sent: 0, free: 0 }; p.others.hear(['you', g.ws.kept.id]); p.others.enter({ scene: new THREE.Scene(), world, ...place });
    g.on = text => post.push([p.free = Math.max(p.free, t + wire()), () => { const a = JSON.parse(text); if (a[0] !== 'here') { p.others.hear(a); if (a[0] === 'in') p.fresh = true; } }]);
    p.tell = (free, still) => { const f = pack(p.m, { ...p.others.push, free, still }, t), l = p.last; if (p.fresh || !l || f[5] !== l[5] || f[7] !== l[7] || f[6] !== l[6] || f[8] !== l[8] || p.others.push.leaves && (f[9] !== l[9] || f[10] !== l[10]) || t - p.sent >= EVERY && [1, 3, 4].some(i => f[i] !== l[i])) { p.fresh = false; p.last = f; p.sent = t; g.say(f); } };
    g.say(['at', 'yard', style]); return p;
  };
  const he = player(0, 0, 1), she = player(at, aside, 2);
  const step = (p, want, free) => { want = { ...want, dash: dash && p === he }; free &&= !p.m.doing; drive(p.m, world, want, 1 / 60, p.others.meet(p.m, want, 1 / 60, free)); p.m.events.length = 0; }, look = p => p.others.show(1 / 60, { x: p.m.body.x, y: p.m.body.y, z: p.m.body.z }, { eye: { x: 0, y: 9, z: 20 } });
  for (let i = 0; i < (secs + after) * 60 + 40; i++) {
    t += 1000 / 60; for (const due of post.filter(o => o[0] <= t)) { post.splice(post.indexOf(due), 1); due[1](); }
    const menu = i / 60 > pause[0] && i / 60 < pause[1]; if (!menu) step(he, i < 40 || i > secs * 60 + 40 ? still : dir, true); if (!stands) step(she, hers(i, she.m), free); look(he); look(she); he.tell(!he.m.doing, menu); she.tell(free && !she.m.doing, stands);
    const v = [...he.others.all.values()][0]; log.push({ he: [he.m.body.x, he.m.body.z], she: [she.m.body.x, she.m.body.z], sees: v?.s && [v.s.x, v.s.z], act: v?.m.act, feels: she.m.act, pushes: !!he.others.push.whom && !he.others.push.leaves && !he.others.push.hard, high: [she.m.body.y, v?.s?.y ?? 0], does: [she.m.doing?.name, v?.m.doing?.name], part: v?.m.doing?.part, firm: !!v?.firm });
  }
  return log;
}
test('he pushes her along: she goes at once in his picture, a moment later in hers, and in the end she stands where he has left her', () => {
  for (const aside of [0, .25, -.4]) {
    const log = meets(2.2, { aside }), end = log.at(-1), from = log.findIndex(l => l.pushes), off = log.findLastIndex(l => l.pushes), last = log[off].sees, miss = Math.hypot(end.she[0] - last[0], end.she[1] - last[1]);
    assert.ok(log[from + 6].sees[0] > 3.2, 'at once'); assert.ok(log.findIndex(l => l.she[0] > 3.05) - from < 14, 'she feels it soon'); assert.ok(last[0] - 3 > 3.4 * .9 * (off - from) / 60, `${(last[0] - 3).toFixed(1)} m in ${((off - from) / 60).toFixed(1)} s`);
    assert.ok(off - from > 1.4 * 60, `he does not slip off her, ${aside} m beside the middle: ${((off - from) / 60).toFixed(2)} s`); assert.ok(log[from + 30].act === 'reel' && log[from + 30].feels === 'reel');
    assert.ok(miss < .3, `she ends ${miss.toFixed(2)} m from where he saw her`);
    const back = Math.max(...log.slice(from + 1).map((l, i) => log[from + i].sees[0] - l.sees[0])); assert.ok(back < .04, `she never jumps back in his picture: ${(back * 100).toFixed(1)} cm`); assert.ok(log.every(l => !l.sees || Math.hypot(l.he[0] - l.sees[0], l.he[1] - l.sees[1]) > .5), 'and he is never in her');
  }
});
test('once he has stopped pushing nothing moves any more, over any line, and she stands at the very spot', () => {
  for (let seed = 1; seed < 9; seed++) {
    const rnd = dice(seed * 104729), slow = 40 + seed * 22, dir = seed % 2 ? { x: 1, z: 0 } : { x: .96, z: .28 }, log = meets(1.5 + seed * .13, { dir, aside: seed % 2 ? .1 * (seed - 4) / 2 : .8, after: 2.6, wire: () => slow + rnd() * 70 });
    const off = log.findLastIndex(l => l.pushes), at = log[off + 1].sees, moved = Math.max(...log.slice(off + 1).map(l => Math.hypot(l.sees[0] - at[0], l.sees[1] - at[1]))), end = log.at(-1); assert.ok(off > 60, 'he has pushed her');
    assert.ok(moved < .02, `${slow} to ${slow + 70} ms of wire: she still moves ${(moved * 100).toFixed(1)} cm in his picture`); assert.ok(Math.hypot(end.she[0] - at[0], end.she[1] - at[1]) < .03, `and stands ${(Math.hypot(end.she[0] - at[0], end.she[1] - at[1]) * 100).toFixed(1)} cm from there`);
    const hop = Math.max(...log.slice(1).map((l, i) => Math.hypot(l.she[0] - log[i].she[0], l.she[1] - log[i].she[1]))); assert.ok(hop < 3.4 * 1.7 / 60, `in her own game she never hops: ${(hop * 100).toFixed(1)} cm in a frame`);
  }
});
test('whoever runs into her with all his might knocks her over, once, at the same spot in both games', () => {
  let bangs = 0; const log = meets(2.6, { dash: true, after: 2.4, bang: () => bangs++ }), hit = log.findIndex(l => l.does[1] === 'hurt'), hers = log.findIndex(l => l.does[0] === 'hurt'), end = log.at(-1);
  assert.equal(bangs, 1); assert.ok(hers - hit < 14 && hers > hit, 'she feels it soon'); assert.ok(Math.max(...log.map(l => l.high[0])) > .35 && Math.max(...log.map(l => l.high[1])) > .35, 'she flies, in both'); assert.ok(end.she[0] - 3 > 1.8 && end.she[0] - 3 < 3.4, `${(end.she[0] - 3).toFixed(1)} m`);
  const land = log.slice(hit).findIndex(l => l.high[1] < .01) + hit; assert.ok(Math.abs(log[hit + 50].sees[0] - end.she[0]) < .25, `she lies ${(log[hit + 50].sees[0] - end.she[0]).toFixed(2)} m from where she really is`); assert.deepEqual([...new Set(log.slice(hit).map(l => l.part).filter(p => p !== undefined))], [0, 1, 2, 3, 4], 'flies, sits, sees stars, gets up'); assert.ok(land - hit < 30);
  assert.deepEqual(end.does, [undefined, undefined], 'and is on her feet again'); assert.ok(log.filter((l, i) => i && l.does[0] === 'hurt' && log[i - 1].does[0] !== 'hurt').length === 1, 'not twice');
  assert.ok(meets(1.2, { dash: true, free: false }).every(l => l.she[0] === 3 && !l.does[1]), 'nobody is knocked away from a machine');
});
test('whoever has been knocked over gets up and runs off with his legs, where he really is, and nobody walks through him (the user, 25/12/2026: «moving without walk animation … I may even phase through them»)', () => {
  for (const [slow, dir] of [[40, 1], [100, -1], [180, 1]]) {
    const log = meets(1.6, { dash: true, aside: -dir * (.35 + slow / 260), after: 6, wire: () => slow, hers: i => i < 40 ? still : i < 90 ? { x: 0, z: dir } : { x: Math.sin(i / 50), z: dir * Math.cos(i / 50) } });   /* she runs when he hits her, and as soon as she is up again */
    const hit = log.findIndex(l => l.does[1] === 'hurt'), rises = log.findIndex((l, i) => i > hit + 30 && l.does[0] === 'hurt' && !log[i + 1].does[0]), late = Math.round((slow * 1 + 200) / 1000 * 60), then = log.slice(rises + late + 40, -late);
    assert.ok(hit > 0 && rises > 0 && then.length > 120); assert.deepEqual([...new Set(then.map(l => l.act))], ['run'], `${slow} ms of wire`); assert.ok(then.every(l => l.firm), 'she is solid again');
    const off = Math.max(...then.map((l, i) => Math.min(...log.slice(rises + 40 + i - 14, rises + late + 40 + i + 1).map(o => Math.hypot(o.she[0] - l.sees[0], o.she[1] - l.sees[1]))))); assert.ok(off < .06, `${(off * 100).toFixed(1)} cm beside her way`);
  }
});
test('whoever ran when he was hit lies at the same spot in both games, and does not slide there while he sits', () => {
  for (const z of [1, -1]) {
    const log = meets(2.2, { dash: true, aside: -z * .7, after: 3, hers: i => i < 40 || i > 75 ? still : { x: 0, z } }), hit = log.findIndex(l => l.does[1] === 'hurt'), end = log.at(-1), down = log.slice(hit + 45, hit + 110);
    assert.ok(hit > 0 && log.some(l => l.does[0] === 'hurt'), 'he has hit her, and she knows'); const slid = Math.max(...down.map(l => Math.hypot(l.sees[0] - end.sees[0], l.sees[1] - end.sees[1]))); assert.ok(slid < .3, `she slides ${slid.toFixed(2)} m`); assert.ok(Math.hypot(end.she[0] - end.sees[0], end.she[1] - end.sees[1]) < .02);
  }
});
test('over an edge he comes down where the other sees it too, and a knock takes nobody where he could not get by himself: no faster than he sprints, no higher than he jumps', () => {
  const edge = { solids: [box(-30, 4.4, -9, 9, -3, 0)], floor: -3 }, log = meets(1.6, { world: edge, dash: true, after: 4 }), end = log.at(-1), hit = log.findIndex(l => l.does[1] === 'hurt'); assert.ok(end.high[0] < -2.9 && end.high[1] < -2.9, 'three metres down, in both');
  assert.ok(Math.hypot(end.she[0] - end.sees[0], end.she[1] - end.sees[1]) < .02 && Math.abs(log[hit + 58].sees[0] - end.sees[0]) < .15, `she lies at ${end.she[0].toFixed(1)}, and he has seen her come down at ${log[hit + 58].sees[0].toFixed(1)}`);
  for (const dir of [1, -1]) for (const world of [edge, flat]) {
    const all = meets(2, { world, dash: true, aside: -dir * .7, after: 3, hers: (i, m) => ({ x: 0, z: i > 40 && i < 80 ? dir : 0, jump: m.body.grounded && i > 45 }) }), fast = Math.max(...all.slice(1).map((l, i) => l.does[0] === 'hurt' ? Math.hypot(l.she[0] - all[i].she[0], l.she[1] - all[i].she[1]) * 60 : 0));
    assert.ok(all.some(l => l.does[0] === 'hurt')); assert.ok(fast < RUN * DASH * 1.04, `${fast.toFixed(1)} m/s`); assert.ok(Math.max(...all.map(l => l.high[0])) < HEIGHT + .02, 'and she was jumping when it happened');
  }
});
test('two who run at each other and both go on pushing: one of them gives way, and nobody pushes a mere picture before him', () => {
  for (const slow of [40, 110, 180]) for (const [x, z] of [[1, 0], [-.8, .6], [0, 1]]) for (const dash of [false, true]) {
    /* She starts opposite him, wherever he goes. */
    const log = meets(6, { dir: { x, z }, dash, after: 1, wire: () => slow, aside: z * 3, at: x * 3, hers: i => i > 40 && i < 400 ? { x: -x, z: -z, dash } : still }), late = Math.round((slow + 200) / 1000 * 60), n = `${slow} ms, towards ${x} ${z}${dash ? ', sprinting' : ''}`;
    const off = log.map((l, i) => l.sees && i > late ? Math.min(...log.slice(Math.max(0, i - late - 30), i + 1).map(o => Math.hypot(o.she[0] - l.sees[0], o.she[1] - l.sees[1]))) : 0), long = off.reduce(([n, most], d) => d > 1.5 ? [n + 1, Math.max(most, n + 1)] : [0, most], [0, 0])[1] / 60;
    assert.ok(long < .75, `${n}: she is not where he sees her for ${long.toFixed(2)} s`); assert.ok(off.at(-1) < .05, `${n}: at the end she is ${off.at(-1).toFixed(2)} m from there`);
  }
});
test('whoever walks away after he has been pushed is not drawn back, also when he stands again', () => {
  for (const [from, secs] of [[100, .2], [106, .45], [112, .45]]) { const log = meets(1, { after: 3, hers: i => i > from && i < from + secs * 60 ? { x: 0, z: 1 } : still }), at = log[Math.round(from + secs * 60) + 12].she, end = log.at(-1).she; assert.ok(Math.hypot(end[0] - at[0], end[1] - at[1]) < .12, `${Math.hypot(end[0] - at[0], end[1] - at[1]).toFixed(2)} m, and nobody touched her`); }
});
test('whose line falls silent stays on what he runs over, although it is not there in this world, and does not hang in the air with his stars', () => {
  const last = (words, secs) => { let t = 1000; const others = createOthers({ now: () => t }); others.enter({ scene: new THREE.Scene(), world: flat }); others.hear(['in', 1, 1]); for (let i = 0; i < 30; i++) { t += 100; const w = words(i); others.hear([1, t, ...w]); others.show(.1, { x: 0, y: 0, z: 9 }, { eye: { x: 0, y: 5, z: 12 } }); } for (let i = 0; i < secs * 20; i++) { t += 50; others.show(.05, { x: 0, y: 0, z: 9 }, { eye: { x: 0, y: 5, z: 12 } }); } return others.all.get(1); };
  const over = last(i => [i * 40, 400, 0, 157, 1, 0, 16], 5); assert.ok(over.s.y > 3.99 && over.m.act === 'idle', 'on his bridge'); const jumps = last(i => [i * 40, i > 27 ? 45 : 0, 0, 157, i > 27 ? 2 : 1, 0, 16], 5); assert.ok(jumps.s.y < .01, 'down again');
  const lies = last(i => [0, i > 27 ? 35 : 0, 0, 157, 2, i > 27 ? DOING.indexOf('hurt') * 8 + 1 : 0, 0], 30); assert.ok(lies.s.y < .01 && !lies.m.doing, 'on his feet');
});
test('an old page, which says where it has hit him and not where he will lie, throws him as before', () => {
  const { others, seen } = crowd({}, [7, -.7, 0]); others.hear(['you', 1]); seen(); const m = motor(0, 0); others.meet(m, { ...still }, 1 / 60); others.hear([7, 3000, -70, 0, 0, 157, 1, 0, 24, 1, 4, 0]); others.meet(m, { ...still }, 1 / 60); assert.ok(m.body.vx > 5 && Math.abs(m.body.vz) < .1);
});
test('both sprint at each other and both go over: whoever sits there with his stars stays where he fell until he is up, over a slow line too; and whoever is pushed staggers all the time', () => {
  for (const slow of [60, 120, 180]) for (const at of [4, 5.2]) {
    const log = meets(1.2, { dash: true, at, after: 4, wire: () => slow, hers: i => i > 40 && i < 112 ? { x: -1, z: 0, dash: true } : still }), sits = log.map((l, i) => l.does[1] === 'hurt' && l.part >= 2 && log[i - 9]?.part >= 2 && log[i - 9].does[1] === 'hurt' ? Math.hypot(l.sees[0] - log[i - 9].sees[0], l.sees[1] - log[i - 9].sees[1]) : 0), end = log.at(-1);
    assert.ok(log.some(l => l.does[0] === 'hurt') && log.some(l => l.does[1] === 'hurt')); assert.ok(Math.max(...sits.slice(0, -1).filter((d, i) => i > log.findIndex(l => l.part >= 2) + 18)) < .12, `${slow} ms: she slides ${(Math.max(...sits)).toFixed(2)} m in a sixth of a second while she sits`); assert.ok(Math.hypot(end.she[0] - end.sees[0], end.she[1] - end.sees[1]) < .03, 'and in the end she is where he sees her');
  }
  const log = meets(2.2, {}), from = log.findIndex(l => l.pushes), to = log.findLastIndex(l => l.pushes); assert.deepEqual([...new Set(log.slice(from + 1, to).map(l => l.act))], ['reel']);
});
test('no knock is lost when two words come in one breath, and none strikes him later, when he was busy', () => {
  const word = (t, hard) => [7, t, -60, 0, 0, 157, 1, 0, 16 + 8 * hard, ...hard ? [1, 250, 0] : []], strikes = (free, again) => { const { others, seen } = crowd({}, [7, -2, 0]); others.hear(['you', 1]); seen(); const m = motor(0, 0); others.meet(m, { ...still }, 1 / 60); others.hear(word(3000, 1)); others.hear(word(3040, 0)); others.meet(m, { ...still }, 1 / 60, free); if (again) others.meet(m, { ...still }, 1 / 60, true); return m; };
  const m = strikes(true); assert.equal(m.doing?.name, 'hurt'); assert.ok(m.body.vx > 4 && Math.abs(m.body.vz) < .01, 'to where the other sees him lie'); assert.equal(strikes(false, true).doing, null);
});
test('two who both press into one corner do not throw each other through the wall, and nobody is taken along by somebody who only runs past', () => {
  const corner = { solids: [box(2, 2.4, -9, 2.4, 0, 3), box(-9, 2.4, 2, 2.4, 0, 3)], floor: 0 }, { others, me, seen } = crowd({ world: corner }, [1, 1.66, 1.66]), m = motor(0, 0), into = { x: .707, z: .707 }; let far = 0;
  for (let i = 0; i < 240; i++) { seen({}, i % 3 ? 0 : 1); const want = { ...into }; drive(m, corner, want, 1 / 60, others.meet(m, want, 1 / 60)); m.events.length = 0; Object.assign(me, { x: m.body.x, z: m.body.z }); far = Math.max(far, m.body.x, m.body.z); } assert.ok(far < 1.7, `${far.toFixed(2)}, and the wall is at 2`);
  let t = 1000; const by = createOthers({ now: () => t }), he = motor(0, 0); by.enter({ scene: new THREE.Scene(), world: flat }); by.hear(['in', 1, 1]);
  for (let i = 0; i < 300; i++) { t += 1000 / 60; if (i % 8 === 0) by.hear([1, Math.round(t), Math.round(-600 + i * 7.6), 0, 0, 157, 1, 0, 16]); const want = { ...still }; drive(he, flat, want, 1 / 60, by.meet(he, want, 1 / 60)); by.show(1 / 60, { x: he.body.x, y: 0, z: 0 }, { eye: { x: 0, y: 5, z: 12 } }); } assert.ok(Math.abs(he.body.x) < .01, `he has been taken ${he.body.x.toFixed(2)} m along`);
});
test('with his menu open he pushes nobody: she goes on in his picture, and what he did before is forgotten', () => {
  const log = meets(6, { pause: [1.5, 4], after: .1, hers: i => i / 60 > 1.7 ? { x: 0, z: 1 } : still }), at = s => log[Math.round(s * 60)]; assert.ok(at(1.45).act === 'reel', 'he pushes her'); assert.ok(at(2.8).act === 'run' && Math.hypot(at(2.8).sees[0] - at(2.8 - .35).she[0], at(2.8).sees[1] - at(2.8 - .35).she[1]) < .3, 'she has walked away'); assert.ok(at(4.3).act === 'run');
});
test('a line that stops for a moment: his legs do not run on the spot, and then he runs there and does not hop', () => {
  let t = 1000; const others = createOthers({ now: () => t }), log = []; others.enter({ scene: new THREE.Scene(), world: flat }); others.hear(['in', 1, 1]); const kept = [];
  for (let i = 0; i < 300; i++) {
    t += 1000 / 60; if (i % 8 === 0) kept.push([1, Math.round(t), Math.round(i * 7.6), 0, 0, 157, 1, 0, 16]); if (i < 120 || i > 165) for (const a of kept.splice(0)) others.hear(a);   /* three quarters of a second without a word */
    others.show(1 / 60, { x: 0, y: 0, z: 9 }, { eye: { x: 0, y: 5, z: 12 } }); const v = others.all.get(1); log.push([v.s?.x ?? 0, v.m.act]);
  }
  const step = Math.max(...log.slice(60).map(([x], i) => x - log[59 + i][0])); assert.ok(step < .25, `${step.toFixed(2)} m in one picture`); assert.ok(log.slice(150, 164).every(l => l[1] === 'idle'), 'he waits'); assert.equal(log[175][1], 'run'); assert.ok(Math.abs(log.at(-1)[0] - (299 - 12 - 4) * .076) < .5, 'and is where he is');
});
test('whoever cannot be pushed is in nobody\'s way: the menu, a machine, and a wall behind him only for a moment', () => {
  const plain = meets(1.6, { free: false, stands: true }).at(-1).he[0]; assert.ok(plain > 6.8, 'her menu is open: he does not even slow down'); const busy = meets(1.6, { free: false }); assert.ok(Math.abs(busy.at(-1).he[0] - plain) < .05, 'she is busy with a machine'); assert.ok(busy.every(l => l.she[0] === 3));
  const wall = { solids: [box(3.36, 3.6, -3, 3, 0, 3)], floor: 0 }, log = meets(3, { world: wall }), held = log.filter(l => l.pushes).length / 60; assert.ok(log.at(-1).she[0] < 3.05 && log.at(-1).he[0] > 2.9, 'he gets to the wall behind her'); assert.ok(held > .3 && held < .7, `after ${held.toFixed(2)} s`);
  assert.ok(meets(1.4, { aside: .62 }).every(l => l.she[0] < 3.02), 'whoever only brushes past does not take her along');
});
test('two out of the same door walk out of each other, one falls through a head and not off it sideways, and whoever is not seen is in nobody\'s way', () => {
  const EAST = { x: 1, z: 0 }, runs = ({ others, me, seen }, m, dir, secs) => { for (let i = 0; i < secs * 60; i++) { seen({}, i % 3 ? 0 : 1); const want = { ...dir }; drive(m, flat, want, 1 / 60, others.meet(m, want, 1 / 60)); m.events.length = 0; Object.assign(me, { x: m.body.x, y: m.body.y, z: m.body.z }); } return m.body; };
  assert.ok(runs(crowd({}, [1, .1, 0]), motor(0, 0), EAST, .5).x > 1.6);
  const m = motor(3, 0, 0, 3), high = crowd({}, [1, 3.1, 0]); Object.assign(high.me, { x: 3, y: 3, z: 0 }); high.seen(); m.body.grounded = false; const b = runs(high, m, still, 1.5); assert.ok(b.y < .01 && Math.hypot(b.x - 3, b.z) < .01);
  const hidden = crowd({}, [1, .9, 0]); hidden.seen({ hide: true }); assert.equal(hidden.others.meet(motor(0, 0), { ...EAST }, 1 / 60), null);
});

test('what somebody writes reaches everybody, wherever he is, as one plain short line under his name', () => {
  const room = fresh(), [a, b, c] = [guest(room), guest(room), guest(room)], id = a.ws.kept.id, last = g => g.said.at(-1);
  assert.deepEqual([a.here, b.here, c.here], [0, 0, 0], 'nobody plays yet'); a.say(['at', 'yard', 1]); b.say(['at', 'k25/coast', 1]); c.say(['at', 'yard', 1]); assert.deepEqual([a.here, b.here, c.here], [2, 2, 2]);
  a.say(['name', '  Μαρία  ']); a.say(['say', 'καλημέρα!']); assert.deepEqual(last(b), ['say', id, 'Μαρία', 'καλημέρα!']); assert.deepEqual(last(c), last(b)); assert.ok(!a.said.some(m => m[0] === 'say'), 'he has seen it already');
  a.say(['say', ' <b>x</b>\n\u202Eabc\u0000  d ']); assert.equal(last(b)[3], '<b>x</b> abc d', 'the page shows it as letters'); a.say(['say', 'e' + '\u0301\u0302\u0303\u0304\u0305\u0306'.repeat(9)]); assert.ok(last(b)[3].length <= 3, 'no towers');
  a.say(['say', 'α'.repeat(400)]); assert.equal(last(b)[3].length, 120); const n = b.said.length; a.say(['say', '   ']); assert.equal(b.said.length, n); for (let i = 0; i < 40; i++) a.say(['say', `${i}`]); assert.equal(b.said.length, n + 16, 'twenty in ten seconds'); assert.equal(a.shut, null, 'and he is not thrown out for it');
  b.say(['name', 'x'.repeat(99)]); b.say(['say', 'hi']); assert.equal(last(a)[2].length, 16); b.say(['name', { a: 1 }]); b.say(['say', ['x']]); assert.equal(b.shut, null); assert.equal(last(a)[3], 'hi');
  /* The room has slept: it still knows what he is called. */
  const again = new Room(room.ctx, {}); again.webSocketMessage(a.ws, '["say","ακόμα εδώ"]'); assert.deepEqual(last(c), ['say', id, 'Μαρία', 'ακόμα εδώ']); again.webSocketClose(c.ws); assert.deepEqual([a.here, b.here], [1, 1]);
  a.say(JSON.stringify(['say', 'α'.repeat(700)])); assert.equal(a.shut, 1008);
});
test('from the start screen one sees who plays, and nobody sees him or counts him until he begins', async () => {
  const room = fresh(), [a, b] = [guest(room), guest(room)], S = [1, 2, 3, 4, 5, 1, 0, 16], id = b.ws.kept.id; a.say(['at', 'yard', 1]); b.say(['look', 'yard']);
  assert.deepEqual([a.here, b.here], [0, 1]); assert.deepEqual(a.said.at(-1).slice(0, 2).concat(a.said.at(-1)[5]), ['in', id, 1], 'he hears that somebody looks on, and speaks'); a.say(S); assert.deepEqual(b.said.at(-1), [a.ws.kept.id, ...S]);
  const c = guest(room); c.say(['look', 'yard']); assert.ok(!c.said.some(m => m[1] === id), 'two who look on have nothing to tell each other');
  const { others } = crowd({}, [1, 5, 0]); others.hear(a.said.at(-1)); assert.equal(others.all.has(id), false, 'and there is no pigeon'); b.say(['at', 'yard', 9]); assert.deepEqual([a.here, b.here], [1, 1]); others.hear(a.said.at(-2)); assert.equal(others.all.has(id), true);
  const { createOnline } = await import('../src/online/online.js'), sent = [], o = createOnline({ style: 4, line: ({ hear }) => ({ open: () => sent.push('open'), close() {}, look: p => sent.push(`look ${p}`), at: (p, s) => sent.push(`at ${p} ${s}`), tell() {}, again() {}, name() {}, say() {} }) });
  o.enter('yard', { scene: new THREE.Scene(), world: flat }); o.watch(); o.open(); o.enter('k25', { scene: new THREE.Scene(), world: flat }); assert.deepEqual(sent, ['look yard', 'open', 'at yard 4', 'open', 'at k25 4']);
  const w = wire(); w.line.look('yard'); w.line.open(); w.up(); w.hears(['in', 5, 1, 'yard']); const heard = w.heard.length; w.line.at('yard', 3); assert.equal(w.heard.length, heard, 'whom he saw he sees still'); assert.equal(w.line.others, 1); w.line.at('k25', 3); assert.equal(w.line.others, 0);
});
test('other feathers: he has them at once, and whoever sees him sees them on the same pigeon', () => {
  const room = fresh(), [a, b, c] = [guest(room), guest(room), guest(room)], id = a.ws.kept.id; a.say(['at', 'yard', 1]); b.say(['at', 'yard', 2]); c.say(['at', 'k25/coast', 3]); const n = c.said.length;
  a.say(['style', 40]); assert.deepEqual(b.said.at(-1), ['in', id, 40, 'yard', '', 0]); a.say(['name', 'Εύα']); assert.deepEqual(b.said.at(-1), ['in', id, 40, 'yard', 'Εύα', 0], 'and another name'); assert.equal(c.said.length, n); c.say(['at', 'yard', 3]); assert.ok(c.said.some(m => m[1] === id && m[2] === 40)); a.say(['style', 'red']); assert.equal(a.shut, 1008);
  const { others, seen } = crowd({}, [1, 5, 0]); seen(); const v = others.all.get(1), was = v.a, map = was.model.body.material.map; others.hear(['in', 1, 33, 'yard', 'Εύα']); assert.equal(others.all.get(1).name, 'Εύα'); assert.equal(others.all.get(1).a, was); assert.notEqual(was.model.body.material.map, map); assert.deepEqual(seen(), [1]);
  const w = wire(); w.line.at('yard', 3); w.line.open(); w.up(); w.line.paint(9); assert.equal(w.sent.at(-1), '["style",9]'); w.socks.at(-1).onclose(); w.pass(3e3); w.up(); assert.equal(w.sent.at(-1), '["at","yard",9]', 'also after the line has broken');
  for (let i = 0; i < STYLES; i++) assert.equal(styleOf(choices(i)), i); for (let i = 0; i < 6; i++) { const { coats, necks, ties } = swatches(i); assert.equal(coats.length * necks.length * ties.length, STYLES); }
});
test('the game hears of it: names, words, how many play, and whose bubble has to go', async () => {
  const { createOnline } = await import('../src/online/online.js'), log = [], w = {}, on = name => (...a) => log.push([name, ...a]);
  const o = createOnline({ style: 4, name: '', said: on('said'), count: on('count'), gone: on('gone'), line: ({ hear }) => { w.hear = hear; return { others: 0, open() {}, close() {}, at() {}, look() {}, tell() {}, again() {}, name: on('name'), say: on('say') }; } });
  assert.deepEqual(log.splice(0), [['name', 'Περιστέρι 5']]); o.call('Νίκος'); o.call('  '); assert.deepEqual(log.splice(0), [['name', 'Νίκος'], ['name', 'Περιστέρι 5']]); o.enter('yard', { scene: new THREE.Scene(), world: flat });
  w.hear(['here', 2]); w.hear(['in', 7, 1]); w.hear(['say', 7, 'Άννα', 'γεια']); w.hear(['say', 9, '', 'από μακριά']); w.hear(['out', 7]); w.hear(['in', 8, 1]); w.hear([]);
  assert.deepEqual(log, [['count', 2], ['said', { id: 7, name: 'Άννα', text: 'γεια' }], ['said', { id: 9, name: 'Περιστέρι', text: 'από μακριά' }], ['gone', 7], ['gone', 8]]); assert.equal(o.all.size, 0);
  assert.equal(o.head(8, {}), null);
  { const sent = [], w = createOnline({ style: 1, line: () => ({ name() {}, say: t => sent.push(t), again() {} }) }), went = Array.from({ length: 23 }, (_, i) => w.say(`${i}`)); assert.equal(sent.length, 20, 'as many as the room passes on'); assert.deepEqual(went.slice(18), [true, true, false, false, false]); }
});

test('only those playing hear who starts and stops, once, even after sleep or two close calls', () => {
  const room = fresh(), a = guest(room), b = guest(room), c = guest(room);
  a.say(['at', 'yard', 2]); c.say(['look', 'yard']); b.say(['look', 'yard']); b.say(['name', ' Μαρία ']);
  const told = g => g.said.filter(([what]) => what === 'came' || what === 'went');
  assert.deepEqual(told(a), []);
  b.say(['at', 'k25/town', 4]); b.say(['at', 'yard', 3]); b.say(['at', 'yard', 1]);
  assert.deepEqual(told(a), [['came', b.id, 'Μαρία']]);
  b.say(['look', 'yard']); b.say(['look', 'yard']);
  assert.deepEqual(told(a), [['came', b.id, 'Μαρία'], ['went', b.id, 'Μαρία']]);
  b.say(['at', 'yard', 2]);
  const again = new Room(room.ctx, {}); again.webSocketError(b.ws); again.webSocketClose(b.ws); again.webSocketClose(c.ws);
  assert.deepEqual(told(a), [0, 1, 2, 3].map(i => [i % 2 ? 'went' : 'came', b.id, 'Μαρία']));
  assert.deepEqual([told(b), told(c), a.here], [[], [], 0]);
});

test('the count never waits, the chat allows eight seconds for a broken line, even with two of one name', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const { createOnline } = await import('../src/online/online.js'), said = [], counts = [];
  let hear;
  createOnline({ style: 1, line(o) { hear = o.hear; return { name() {} }; }, count: n => counts.push(n), came: line => said.push(line) });
  const name = 'Μαρία';
  hear(['you', 7]); hear(['came', 7, name]); hear(['went', 7, name]);
  hear(['here', 0]); hear(['went', 3, name]); t.mock.timers.tick(7999); hear(['here', 1]); hear(['came', 5, name]); t.mock.timers.tick(1);
  assert.deepEqual(said, []); assert.deepEqual(counts, [0, 1]);
  hear(['went', 5, name]); hear(['went', 6, name]); hear(['came', 9, name]); hear(['came', 10, 'Άννα']); t.mock.timers.tick(7999);
  assert.deepEqual(said, [{ name: 'Άννα', yes: true }]);
  t.mock.timers.tick(1); assert.deepEqual(said.at(-1), { name, yes: false }); assert.equal(said.length, 2);
  hear(['went', 9, name]); hear(['here', null]); t.mock.timers.tick(8000); assert.equal(said.length, 2);
});

test('names and words clear the crown on a bench, on the ground with a book and when both sitting and reading', () => {
  const { others, seen } = crowd({}, [1, 3, 0, 'seat'], [2, 4, 0], [3, 5, 0, 'seat'], [4, 6, 0, 'sat']);
  seen();
  for (const id of [2, 3, 4]) { const v = others.all.get(id); others.hear([id, 2010, v.s.x * 100, 0, 0, 0, 0, DOING.indexOf(v.s.doing) * 8, 1]); }
  const crown = new THREE.Vector3();
  for (let i = 0; i < 110; i++) {
    seen({}, 1);
    for (const v of others.all.values()) {
      v.a.model.crown(crown);
      const high = v.a.root.position.y + crown.y * v.a.root.scale.y, name = v.s.y + 1.88 - v.low;
      assert.ok(name > high && others.head(v.id, {}).y > name, `pigeon ${v.id}, frame ${i}, top ${high}, name ${name}`);
    }
  }
  assert.ok([...others.all.values()].every(v => v.a.model.joints.hips.position.y < .35 && v.reader.on === (v.id !== 1)));
});

test('a bench knows about a reader even before he is drawn, and gives his place back when he leaves', async () => {
  const { createOnline } = await import('../src/online/online.js');
  let hear;
  const online = createOnline({ style: 2, line(o) { hear = o.hear; return { name() {}, look() {} }; } });
  const places = [1, 1.85].map(x => ({ x, y: 14.47, z: 3.32 })), me = { x: 2, y: 14, z: 4 };
  online.enter('k25/town', { scene: new THREE.Scene(), world: flat });
  online.show(.05, me, { eye: { x: 4, y: 16, z: 1 } }); assert.equal(online.free(places), places[1]);
  hear(['in', 7, 1, 'k25/town']); hear([7, 0, 185, 1447, 332, 0, 0, DOING.indexOf('seat') * 8 + 1, 1]);
  assert.equal(online.free(places), places[0]);
  hear(['out', 7]); assert.equal(online.free(places), places[1]);
});
