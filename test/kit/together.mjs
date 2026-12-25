/* People who play with each other for minutes, without a picture: they chase, sprint, flee, jump, peck, stand about and open their menu, each on a clock of his own and with frames of his own, over a line
   that is late and uneven. All of it is the real code (online/room.js, line.js, others.js, motor.js), and only the wire and their wishes are ours. In every frame of everybody the picture he has of the others
   is held against what they really do. It found in seconds what no single test had: who slid along without his legs, whom one could walk through, who was thrown through a wall (25/12/2026).

     together({ games, players, wire, seed, trace }) → { knocks, felt, minutes, of: { what: { secs, times, longest: [[secs, 'game 3 at 12.4'], …] } } }     wire: good usual bad. trace: [game, from, to] prints that piece of it
     node test/kit/together.mjs [games of a minute] [players] [wire] [seed] [--trace=game:from:to]        forty games take three seconds */
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

registerHooks({ resolve: (name, context, next) => name === 'cloudflare:workers' ? { url: 'cloudflare:workers', shortCircuit: true } : next(name, context),
  load: (url, context, next) => url === 'cloudflare:workers' ? { format: 'module', source: 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(url, context) });
const blank = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : (() => g), set: () => true }); c.getContext = () => g; return c; };
await import('../../src/game/save.js'); globalThis.document ??= { createElement: blank };
globalThis.WebSocketPair = class { constructor() { this[0] = {}; this[1] = { early: [], send(t) { this.early.push(t); }, serializeAttachment(v) { this.kept = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.kept); } }; } }; globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { Object.assign(this, { a, b }); } };
const THREE = await import('three'), { Room } = await import('../../online/room.js'), { createLine } = await import('../../src/online/line.js'), { createOthers } = await import('../../src/online/others.js'), { act, drive, motor } = await import('../../src/player/motor.js'), { box } = await import('../../src/engine/physics.js');

/** What may be wrong with somebody in the picture of another, and how it is said. The last two are he himself, in his own game. */
export const WRONG = { glides: 'goes without walking', slides: 'slides while he sits', spot: 'walks on the spot', back: 'walks backwards', ghost: 'can be walked through', air: 'is pushed, and is somewhere else', off: 'is not where he really is', hops: 'hops', glided: 'goes without walking in his own game', out: 'is out of the walls' };
const WIRES = { good: [15, 15, 0], usual: [30, 45, .002], bad: [70, 140, .01] };   /* ms each way, at least, and more by chance. And how often it stops for up to a second, in a message */
const MINDS = [['chase', 4, .8, 3], ['flee', 2, .4, 1.8], ['roam', 2, .4, 1.8], ['stand', 1.5, .2, 2.2], ['menu', .4, .4, 2]], MANY = MINDS.reduce((n, m) => n + m[1], 0);   /* how often, and for how many seconds */
const HALF = 7, YARD = { floor: 0, solids: [[-7, 7, -7.4, -7], [-7, 7, 7, 7.4], [-7.4, -7, -7.4, 7.4], [7, 7.4, -7.4, 7.4], [-2.6, -1.4, -1, .6], [2, 4.4, 2.4, 2.8]].map(([a, b, c, d]) => box(a, b, c, d, 0, 3)) };

export function together({ games = 6, players = 2, wire = 'usual', seed = 1, trace = null } = {}) {
  const real = Date.now, Real = globalThis.Response, of = Object.fromEntries(Object.keys(WRONG).map(k => [k, { secs: 0, times: 0, longest: [] }])), all = { knocks: 0, felt: 0, minutes: games * players * (players - 1), of };
  let T = 1e6; Date.now = () => T;
  for (let game = 0; game < games; game++) {
    let dice = seed * 7919 + game * 104729 + 13; const began = T, rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647, some = (a, b) => a + (b - a) * rnd(), lines = [], post = [], [least, more, stops] = WIRES[wire];
    const room = new Room({ waitUntil() {}, storage: { due: null, async setAlarm(t) { this.due = t; }, async deleteAlarm() { this.due = null; } }, getWebSockets: () => lines, acceptWebSocket: ws => lines.push(ws), setWebSocketAutoResponse() {}, getWebSocketAutoResponseTimestamp: () => T }, {});
    const carry = (o, way, f) => { o[way] = Math.max(o[way] ?? 0, T + least + rnd() * more + (rnd() < stops ? rnd() * 1000 : 0)); post.push([o[way], f]); post.sort((a, b) => a[0] - b[0]); };
    const them = Array.from({ length: players }, (_, i) => {
      globalThis.Response = class { constructor(_, o) { Object.assign(this, o); } }; room.fetch({ headers: new Map([['CF-Connecting-IP', '1.1.1.' + i]]) }); globalThis.Response = Real;
      const ws = lines.at(-1), skew = some(-5e5, 5e5), now = () => T + skew, p = { i, fps: [60, 60, 30, 144][Math.floor(rnd() * 4)], next: T + rnd() * 16, m: motor(-4 + i * 4, i % 2 * 3), until: 0, want: { x: 0, z: 0 }, was: [], sees: new Map(), glided: 0 };
      ws.readyState = 1; ws.close = why => { throw new Error(`the room has thrown somebody out: ${why}`); };
      p.others = createOthers({ now, bang: () => { all.knocks++; } }); p.others.enter({ scene: new THREE.Scene(), world: YARD });
      let end = null; ws.send = t => carry(p, 'down', () => { const a = JSON.parse(t); if (a[0] === 'you') p.id = a[1]; end.onmessage({ data: t }); });
      p.line = createLine({ url: 'x', now, later: () => 0, never() {}, hear: a => p.others.hear(a), Socket: class { constructor() { end = this; this.readyState = 1; } send(t) { if (t !== 'ping') carry(p, 'up', () => room.webSocketMessage(ws, t)); } close() {} } });
      p.line.at('yard', i); p.line.open(); for (const t of ws.early) ws.send(t); end.onopen(); return p;
    });
    const at = () => (T - began) / 1000;
    /** It goes on being wrong, or no more. What lasts no longer than `after` is nothing. */
    const wrong = (o, k, is, dt, after) => { const w = of[k]; if (is) { o[k] += dt; if (o[k] > after) w.secs += dt; } else { if (o[k] > after) { w.times++; w.longest.push([+o[k].toFixed(2), `game ${game} at ${at().toFixed(1)}`]); } o[k] = 0; } };
    function wishes(p) {
      const near = [...p.others.all.values()].filter(v => v.s).sort((a, b) => a.far - b.far)[0], b = p.m.body, w = p.want;
      if (T > p.until) { let r = rnd() * MANY; const [mind, , a, z] = MINDS.find(m => (r -= m[1]) <= 0); Object.assign(p, { mind, until: T + 1000 * some(a, z), angle: rnd() * 7, dash: rnd() < (mind === 'chase' ? .7 : .4) }); }
      p.menu = p.mind === 'menu'; w.x = w.z = 0; w.jump = !p.menu && rnd() < .15 / p.fps; if (!p.m.doing && !p.menu && rnd() < .05 / p.fps) act(p.m, 'peck');
      if (near && ['chase', 'flee'].includes(p.mind)) { const dx = near.s.x - b.x, dz = near.s.z - b.z, d = (Math.hypot(dx, dz) || 1) * (p.mind === 'flee' ? -1 : 1); w.x = dx / d; w.z = dz / d; } else if (p.mind === 'roam') { w.x = Math.sin(p.angle); w.z = Math.cos(p.angle); }
      w.dash = p.dash && !!(w.x || w.z);
    }
    function frame(p, dt) {
      wishes(p); const { m } = p, b = m.body, free = !(m.doing && !['peck', 'throw'].includes(m.doing.name));   /* in the order of src/main.js */
      if (!p.menu) { drive(m, YARD, p.want, dt, p.others.meet(m, p.want, dt, free)); for (const e of m.events.splice(0)) if (e.type === 'knock') all.felt++; }
      p.others.show(dt, { x: b.x, y: b.y, z: b.z }, { eye: { x: b.x - 3, y: b.y + 2.4, z: b.z - 4.5 } }); p.line.tell(m, { free, still: p.menu, ...p.others.push });
      p.was.push([T, b.x + m.soft.x, b.z + m.soft.z]); if (p.was.length > 300) p.was.shift();
      wrong(p, 'glided', !p.menu && m.speed > 1.2 && m.act === 'idle' && !m.doing, dt, .25); if (Math.max(Math.abs(b.x), Math.abs(b.z)) > HALF) { of.out.secs += dt; if (!p.lost) { of.out.times++; of.out.longest.push([0, `game ${game} at ${at().toFixed(1)}`]); } p.lost = true; } else p.lost = false;
      for (const o of them) {
        const v = o !== p && p.others.all.get(o.id); if (!v?.s || !v.on) { p.sees.delete(o); continue; }
        const { s, m: { act, doing } } = v, q = p.sees.get(o) ?? { l: [], glides: 0, slides: 0, spot: 0, back: 0, ghost: 0, air: 0, off: 0, apart: 0, last: -1e9 }; p.sees.set(o, q); if (v.shoved || v.pred?.fly) q.last = T;
        const legs = doing ? doing.name === 'hurt' && doing.part >= 2 ? 'sits' : 'does' : act, then = q.l.at(-1), step = then && !v.shoved ? Math.hypot(s.x - then.x, s.z - then.z) : 0; if (step > .5) { of.hops.secs += step; of.hops.times++; of.hops.longest.push([+step.toFixed(1), `game ${game} at ${at().toFixed(1)}`]); }
        q.l.push({ t: T, x: s.x, z: s.z }); if (q.legs !== legs) { q.legs = legs; q.l.splice(0, q.l.length - 1); } while (q.l.length > 2 && q.l[1].t < T - 200) q.l.shift();   /* how fast he goes, as long as his legs do the same */
        const [a] = q.l, secs = (T - a.t) / 1000, goes = secs > .12 ? Math.hypot(s.x - a.x, s.z - a.z) / secs : null, d = Math.hypot(s.x - b.x, s.z - b.z); q.apart = d > b.r + .4 ? q.apart + dt : 0;
        wrong(q, 'glides', goes > 1.2 && legs === 'idle', dt, .1); wrong(q, 'slides', goes > 1.2 && legs === 'sits', dt, .1); wrong(q, 'spot', goes !== null && goes < .25 && legs === 'run', dt, .3); wrong(q, 'back', goes > 1.5 && legs === 'run' && Math.cos(Math.atan2(s.x - a.x, s.z - a.z) - s.yaw) < 0, dt, .12); wrong(q, 'ghost', free && !p.menu && s.free && v.trail.at(-1).free && q.apart > .3 && !v.firm, dt, .1);
        const now = o.was.at(-1); wrong(q, 'air', !!v.shoved && !!now && Math.hypot(now[1] - s.x, now[2] - s.z) > 3, dt, .15);
        let miss = 9; for (let i = o.was.length; i-- && T - o.was[i][0] < 1500;) miss = Math.min(miss, Math.hypot(o.was[i][1] - s.x, o.was[i][2] - s.z)); wrong(q, 'off', miss > .3 && T - q.last > 1500, dt, .1);
        if (trace?.[0] === game && at() > trace[1] && at() < trace[2] && !(T - q.told < 90)) { q.told = T; const n = x => x.toFixed(2).padStart(6), does = m => `${m.act} ${m.doing ? m.doing.name + m.doing.part : ''}`.padEnd(11); console.log(at().toFixed(2), `${p.i} sees ${o.i} at`, n(s.x), n(s.z), does(v.m), '| he is at', n(o.m.body.x), n(o.m.body.z), does(o.m), o.menu ? 'MENU' : '', '| I am at', n(b.x), n(b.z), p.mind, v.shoved ? 'PUSHED' : v.pred?.over ? 'over' : v.pred ? 'sent' : '', v.firm ? '' : 'soft'); }
      }
    }
    while (at() < 60) { const p = them.reduce((a, b) => a.next < b.next ? a : b); if (post[0]?.[0] <= p.next) { T = Math.max(T, post[0][0]); post.shift()[1](); continue; } T = p.next; frame(p, 1 / p.fps); p.next += 1000 / p.fps; }
    T += 5000;
  }
  Date.now = real; for (const w of Object.values(of)) w.longest.sort((a, b) => b[0] - a[0]);
  return all;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), [games = 40, players = 2, wire = 'usual', seed = 1] = args.filter(a => !a.startsWith('--')), trace = args.find(a => a.startsWith('--trace='))?.slice(8).split(':').map(Number) ?? null, r = together({ games: +games, players: +players, wire, seed: +seed, trace });
  console.log(`${wire} line, ${players} players, ${games} minutes: ${r.knocks} knocked over, ${r.felt} of them felt it`); for (const [k, w] of Object.entries(r.of)) console.log(`  ${WRONG[k].padEnd(38)} ${(w.secs / r.minutes).toFixed(2).padStart(6)} ${k === 'hops' ? 'm' : 's'} a minute · ${String(w.times).padStart(4)} times · longest ${w.longest.slice(0, 3).map(l => l.join(' in ')).join(' | ') || 0}`);
}
