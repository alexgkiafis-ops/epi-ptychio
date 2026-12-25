/* Friends at a border between two places, without a picture (test/nextdoor.test.js). Everybody has the real motor, line, pigeons (src/online) and neighbour (createBeside, src/game/next.js), each two places of his own, and between them is
   the real room (online/room.js). Only the wire is ours, and the few lines of src/main.js that carry him over: step() and go().

     The country is one floor at the height 0. Place `a` lies south of its line at z −1 and stands where the country does. `b` lies north of its line at z 1 and has metres of its own (OFF). `yard` lies nowhere: one gets there by a door.
     createBridge({ slow, more, seed }) → { t, players, frames(n, each), carried, … }      slow, more: ms of wire each way, at least, and more by chance
       join({ at, z, x, old, see }) → player       old: his page is still the one of before (test/kit/old). see: from so many metres on he sees the neighbour, as on a weak computer
         player: { id, name, m, want, online, said, gone, sees, door(name, x, z), spot() → where he is in the country }      sees(o): how he sees that one: { x, y, z } in the country, head, pigeons (how many), scene … or null.
                 said: how he has told the room how he stands: [name of his place, ...what]. told: whom he pushes, as src/online/others.js has it */
import { registerHooks } from 'node:module';
registerHooks({ resolve: (name, context, next) => name === 'cloudflare:workers' ? { url: 'cloudflare:workers', shortCircuit: true } : next(name, context),
  load: (url, context, next) => url === 'cloudflare:workers' ? { format: 'module', source: 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(url, context) });
const blank = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : (() => g), set: () => true }); c.getContext = () => g; return c; };
await import('../../src/game/save.js'); globalThis.document ??= { createElement: blank };
globalThis.WebSocketPair = class { constructor() { this[0] = {}; this[1] = { early: [], readyState: 1, send(t) { this.early.push(t); }, close(why) { this.shut = why; this.readyState = 3; }, serializeAttachment(v) { this.kept = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.kept); } }; } };
globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { Object.assign(this, { a, b }); } };
const THREE = await import('three'), { Room } = await import('../../online/room.js'), { createLine } = await import('../../src/online/line.js'), { createOnline } = await import('../../src/online/online.js'), { createBeside, gap, shift } = await import('../../src/game/next.js'), { drive, motor } = await import('../../src/player/motor.js');
const old = { ...await import('./old/line.js'), ...await import('./old/others.js') };

export const OFF = { x: 100, y: 3, z: 40 };
const Real = globalThis.Response;
/** The room, and what Cloudflare gives it. sleeps(): it has slept, and knows only what hangs on the lines. */
export function createRoom() {
  const lines = [], ctx = { waitUntil() {}, storage: { due: null, async setAlarm(t) { this.due = t; }, async deleteAlarm() { this.due = null; } }, getWebSockets: () => lines, acceptWebSocket: ws => lines.push(ws), setWebSocketAutoResponse() {}, getWebSocketAutoResponseTimestamp: () => Date.now() }, r = { room: new Room(ctx, {}), lines };
  /** Somebody calls: his end of the line. hear(text) from then on. */
  r.call = hear => {
    globalThis.Response = class { constructor(_, o) { Object.assign(this, o); } }; r.room.fetch({ headers: new Map([['CF-Connecting-IP', `1.1.1.${lines.length}`]]) }); globalThis.Response = Real;
    const ws = lines.at(-1); for (const t of ws.early) hear(t); ws.send = hear;
    return { ws, say: text => r.room.webSocketMessage(ws, text) };
  };
  r.sleeps = () => { r.room = new Room(ctx, {}); };
  return r;
}

export function createBridge({ slow = 40, more = 30, seed = 7 } = {}) {
  let dice = seed; const rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647, post = [], w = { t: 1e4, players: [], ...createRoom() };
  const carry = (p, way, f) => { p[way] = Math.max(p[way] ?? 0, w.t + slow + rnd() * more); post.push([p[way], f]); };

  function join({ at = 'a', x = 0, z = 9, see = 46, old: before = false, style = w.players.length } = {}) {
    const p = { said: [], words: [], gone: [], want: { x: 0, z: 0 }, name: at, dash: false }, skew = rnd() * 1e6, now = () => w.t + skew, off = { a: { x: 0, y: 0, z: 0 }, b: OFF, yard: { x: 0, y: 0, z: 0 } };
    const rooms = Object.fromEntries(Object.entries(off).map(([name, o]) => { const scene = new THREE.Scene(); scene.userData.offset = o; return [name, { name, started: true, actors: [], place: { scene, world: { solids: [], floor: -o.y } } }]; }));
    rooms.a.place.passages = [{ x: 0, z: -8, w: 400, d: 14, to: 'b', beside: true, see }]; rooms.b.place.passages = [{ x: -OFF.x, z: 8 - OFF.z, w: 400, d: 14, to: 'a', beside: true, see }];
    const camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 260), beside = createBeside({ renderer: { info: {}, render() {} }, room: n => rooms[n], sharp: () => 'sharp' });
    let wire = null, here = rooms[at]; p.rooms = rooms; p.beside = beside;
    const make = o => { const Socket = class { constructor() { this.readyState = 1; p.end = this; wire = w.call(t => carry(p, 'down', () => { const a = JSON.parse(t); if (a[0] === 'you') p.id = a[1]; p.heard?.(a); this.onmessage({ data: t }); })); } send(t) { if (t === 'ping') return; const a = JSON.parse(t); (typeof a[0] === 'number' ? p.said : p.words).push(typeof a[0] === 'number' ? [here.name, ...a] : a); carry(p, 'up', () => wire.say(t)); } close() {} }; const line = (before ? old : { createLine }).createLine({ ...o, url: 'x', Socket, now, later: () => 0, never() {} }), { tell } = line; return Object.assign(Object.defineProperties({}, Object.getOwnPropertyDescriptors(line)), { tell: (m, f) => { p.told = f; tell(m, f); } }); };
    if (before) {   /* src/online/online.js of that day, as far as it matters here */
      const others = old.createOthers({ now }), line = make({ hear(a) { if (a[0] === 'say' || a[0] === 'here') return; if (a[0] === 'out') p.gone.push(a[1]); others.hear(a); } }); let on = null;
      p.online = { get all() { return others.all; }, head: others.head, show: others.show, meet: others.meet, open() { line.at(on, style); line.open(); }, sees() {}, enter(name, place) { others.enter(place); if (on) line.at(name, style); on = name; }, tell: (m, o) => line.tell(m, { ...o, ...others.push }), say: t => line.say(t) };
    } else p.online = createOnline({ style, name: `n${style}`, gone: id => p.gone.push(id), now, line: make });
    p.stand = (name, x, z) => { const o = off[name]; here = rooms[name]; p.name = name; p.m = motor(x - o.x, z - o.z, Math.PI, -o.y); p.online.enter(name, here.place); beside.enter(here); beside.snap(); };
    p.door = p.stand;
    p.spot = () => { const o = off[p.name], b = p.m.body; return { x: b.x + p.m.soft.x + o.x, y: b.y + p.m.soft.y + o.y, z: b.z + p.m.soft.z + o.z }; };
    function go(name) {   /* src/main.js */
      const there = rooms[name], from = here, d = shift(from.place.scene, there.place.scene), b = p.m.body; b.x += d.x; b.y += d.y; b.z += d.z; b.ground += d.y; b.floor = null; b.touching.length = 0;
      here = there; p.name = name; beside.over(from, there); p.online.enter(name, there.place, beside.on ? from : null); p.crossed = w.t;
    }
    p.frame = dt => {
      const { m } = p, free = p.free ?? !m.doing, b = m.body, want = { ...p.want, dash: p.dash };
      p.online.tell(m, { free, reads: false, still: false });
      drive(m, here.place.world, want, dt, p.online.meet(m, want, dt, free)); m.events.length = 0;
      for (const q of here.place.passages ?? []) if (gap(q, b.x, b.z) === 0 && beside.whole(q.to)) { go(q.to); break; }
      const who = { x: b.x + m.soft.x, y: b.y + m.soft.y, z: b.z + m.soft.z, yaw: m.yaw }; camera.position.set(who.x + 3, who.y + 2.4, who.z + 5);
      beside.step(dt, w.t / 1000, who, camera); p.online.sees(beside.on ? beside.now.room : null); p.drawn = p.online.show(dt, who, { eye: camera.position, step: p.step ?? 'sharp' });
    };
    p.sees = o => {
      const v = p.online.all.get(o.id), root = v?.a?.root; if (!v?.on || !root.visible) return null;
      const f = off[p.name], q = root.position, s = v.a.shadow.position, home = Object.keys(rooms).find(n => v.a.shadow.parent === rooms[n].place.scene), h = p.online.head(o.id, {});
      return { v, x: q.x + f.x, y: q.y + f.y, z: q.z + f.z, head: h && h.y + f.y, here: root.parent === here.place.scene, home, shadow: { x: s.x + off[home].x, y: s.y + off[home].y, z: s.z + off[home].z }, pigeons: Object.values(rooms).flatMap(r => r.place.scene.children).filter(c => c === root || c.type === 'Group' && c.name !== 'beside').length, act: v.m.act, does: v.m.doing?.name ?? null };
    };
    p.stand(at, x, z); p.online.open(); p.end.onopen(); w.players.push(p); return p;
  }
  /** So many frames for everybody, 60 a second. each(i): before every one of them; after(i): after it. */
  w.frames = (n, each, after) => { const real = Date.now; Date.now = () => w.t; try { for (let i = 0; i < n; i++) { w.t += 1000 / 60; post.sort((a, b) => a[0] - b[0]); while (post[0]?.[0] <= w.t) post.shift()[1](); each?.(i); for (const p of w.players) p.frame(1 / 60); after?.(i); } } finally { Date.now = real; } };
  w.join = join;
  return w;
}
