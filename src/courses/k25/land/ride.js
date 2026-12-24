/* The rides of the country (docs/world.md, «Περάσματα»): the train between the plain and the mountain, the cable car up to the plateau, the boat over the
   bay. One sits outside, the camera is the player's all the way, and what goes by is the country itself. Half way, where nothing near stands but what
   both regions show alike, the next region takes over in one frame. If it is not ready yet, the ride only slows down and waits for it on the way.

     const ride = createRide(game);
     await ride('train', { … })      from wherever the player is. true: he stands at the other end, in the other region. false: it could not start,
                                     or he left it through the menu, or the next region never came and it went back. The place that called it is no longer his by then: do nothing of it after the await
     ride.on                         'train', 'cable', 'boat' or null

     options   say: [{ at: .2, who, text }, …]   said on the way. at: 0 … 1 of it. who: a name or a character of the region where it is said
               vehicle: Object3D     your own, floor at y 0 as in WAYS, looking along +z. Otherwise the one of this file
               company: [{ x, z, yaw, actor }]   not of this file: put whoever comes along beside the seat in on.ride (below)
               start, end            names of sounds, at the beginning and at the end
               off: { x, y, z }      where he gets off, in the metres of the other region

   What it asks of a place, all optional
     on.ride({ id, on, there })      on true: the vehicle is on its way, so hide your own that stands there. false: it stands at your end again.
                                     It is called in both regions. there: he has just come in with it
     E goes faster. The goal line stays yours: it is carried over.

   WAYS[id] = { line, from, to, secs, … }   data, the tests read it. a, b: the regions at its two ends, on a course() of country.js from metre `from`
     to metre `to` (null: the end of it). seat: the feet of the pigeon over the line. off: where one steps off, from the end: x, z (offB: at the end b, where the
     platform is on the other side)
   journey({ length, secs, ramp, gate }) → { s, v, tick(dt, { open, haste }) }   how far it has come. It starts and brakes softly, never passes the
     gate before it is open, and with haste it is more than twice as fast. Pure numbers */
import * as THREE from 'three';
import { share } from '../../../engine/share.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { floorAt } from '../../../engine/physics.js';
import { C, OFFSET, course } from './country.js';

const PATIENCE = 40;   /* seconds that it stands on the way and waits for the next region. Then it goes back */
export const WAYS = {
  train: { line: 'track', a: 'k25/plain', b: 'k25/mountain', from: 154, to: null, secs: 25, ramp: 6, seat: .85, pose: 'sit', off: { x: 0, z: 3.4 }, offB: { x: 0, z: -2.8 }, reach: 9, up: 2.2, pitch: .2, rock: .012 },
  cable: { line: 'cable', a: 'k25/mountain', b: 'k25/plateau', from: 0, to: null, secs: 20, ramp: 5, seat: 0, pose: null, off: { x: 0, z: 3 }, reach: 7.5, up: 1.4, pitch: .12, rock: .02 },
  boat: { line: 'crossing', a: 'k25/tower', b: 'k25/coast', from: 0, to: null, secs: 25, ramp: 7, seat: .35, pose: 'sit', off: { x: 0, z: 0, ahead: 4.5 }, reach: 9, up: 1.8, pitch: .16, rock: .03 }
};

export function journey({ length, secs, ramp, gate = length / 2 }) {
  /* All in all `secs`: the ramps cost half of themselves each. */
  const top = length / (secs - ramp), slow = top / ramp;
  let rate = 1;
  const j = {
    s: 0, v: 0,
    tick(dt, { open = true, haste = false } = {}) {
      rate += ((haste ? 2.6 : 1) - rate) * (1 - Math.exp(-dt * 2.5));
      const a = slow * rate * rate, brake = left => Math.sqrt(2 * a * Math.max(0, left));
      let want = Math.min(top * rate, brake(length - j.s) + top * .02);
      if (!open && j.s < gate) want = Math.min(want, brake(gate - j.s - top * .1));
      j.v += Math.max(-a * dt * 1.6, Math.min(a * dt, want - j.v));
      j.v = Math.max(0, j.v);
      const was = j.s;
      j.s = Math.min(length, j.s + j.v * dt);
      if (!open && was < gate && j.s >= gate) { j.s = Math.max(was, gate - .01); j.v = 0; }
      return j;
    }
  };
  return j;
}

/* ---------- What one sits in ---------- */
const S = (s, tint) => ({ s, tint }), bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
const at = (parts, x, y, z, turn = 0) => parts.map(p => ({ s: placed(p.s, pose(x, y, z, turn)), tint: p.tint }));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
/** One mesh. It is lit by the two lamps of the country, like the pigeon, so it goes from one light into the next. */
function built(parts) {
  const pos = [], nor = [], col = [];
  for (const { s, tint } of parts) { const c = rgb(tint); for (let i = 0; i < s.pos.length; i += 3) { pos.push(s.pos[i], s.pos[i + 1], s.pos[i + 2]); nor.push(s.nor[i], s.nor[i + 1], s.nor[i + 2]); col.push(...c); } }
  return new THREE.Mesh(share({ position: [pos, 3], normal: [nor, 3], color: [col, 3] }), new THREE.MeshLambertMaterial({ vertexColors: true }));
}
const wheels = long => [-1, 1].flatMap(e => [-1, 1].map(s => S(placed(loft([[-.1, .42], [.1, .42]], 9), pose(s * .95, .42, e * long, 0, 1, 0, Math.PI / 2)), C.iron)));
const VEHICLES = {
  /* It looks along +z: the engine, a closed coach, and the open one with the benches, where he sits. The wheat wagon behind it. */
  train() {
    const chassis = () => [S(bar(-1.15, 1.15, .55, .82, -2.9, 2.9), C.iron), ...wheels(1.9)];
    const open = [...chassis(), S(bar(-1.25, 1.25, .75, .85, -2.8, 2.8), C.wood), ...[-1, 1].flatMap(s => [S(bar(s * 1.2 - .05, s * 1.2 + .05, .85, 1.3, -2.8, 2.8), C.train), S(bar(-1.25, 1.25, .85, 1.75, s * 2.75 - .05, s * 2.75 + .05), C.train)]), ...[-1.7, 1.5].flatMap(z => [S(bar(-1.05, 1.05, 1.22, 1.3, z - .28, z + .28), C.wood), S(bar(-1.05, 1.05, 1.3, 1.95, z - .34, z - .26), C.wood), S(bar(-1, 1, .85, 1.22, z - .05, z + .05), C.bark)])];
    const coach = [...chassis(), S(bar(-1.25, 1.25, .85, 3.1, -2.8, 2.8), C.train), S(bar(-1.38, 1.38, 3.1, 3.3, -2.95, 2.95), C.stubble), ...[-1.9, -.65, .65, 1.9].flatMap(z => [-1, 1].map(s => S(bar(s * 1.26 - .02, s * 1.26 + .02, 1.75, 2.6, z - .4, z + .4), C.glow)))];
    const engine = [S(bar(-1.15, 1.15, .55, 1, -3.2, 3.4), C.iron), ...wheels(2.2), ...wheels(.8), S(placed(loft([[0, .98], [4, .98]], 10), pose(0, 1.95, -.7, 0, 1, Math.PI / 2)), C.trainDark), S(bar(-1.2, 1.2, 1, 3.2, -3.1, -.7), C.train), S(bar(-1.35, 1.35, 3.2, 3.42, -3.3, -.5), C.roof), S(loft([[2.7, .3, .3, 0, 2.5], [3.9, .26, .26, 0, 2.5], [4.2, .42, .42, 0, 2.5]], 8), C.iron), S(loft([[2.8, .34, .34, 0, 1], [3.3, .3, .3, 0, 1], [3.5, .05, .05, 0, 1]], 8), C.bronze), S(bar(-1.1, 1.1, .3, .8, 3.4, 3.6), C.red)];
    const wheat = [...chassis(), S(bar(-1.25, 1.25, .85, 2.05, -2.8, 2.8), C.wood), S(loft([[1.95, 1.15, 2.7], [2.35, .85, 2.1], [2.62, .35, .9]], 8), C.field)];
    return [...at(engine, 0, 0, 12.6), ...at(coach, 0, 0, 6.2), ...open, ...at(wheat, 0, 0, -6.2)];
  },
  cable() {
    const posts = [-1.24, -.42, .42, 1.24].flatMap(z => [-1, 1].map(s => S(bar(s * 1.1 - .05, s * 1.1 + .05, 1, 2.3, z - .05, z + .05, 'yY'), C.roof)));
    return [S(bar(-1.1, 1.1, -.18, 0, -1.3, 1.3), C.red), S(bar(-1.18, 1.18, 2.3, 2.5, -1.38, 1.38), C.red), ...[-1, 1].flatMap(s => [S(bar(s * 1.1 - .05, s * 1.1 + .05, 0, 1, -1.3, 1.3), C.red), S(bar(s * 1.1 - .07, s * 1.1 + .07, 1, 1.08, -1.3, 1.3), C.cut), S(bar(-1.1, 1.1, 0, 1, s * 1.3 - .05, s * 1.3 + .05), C.red), S(bar(-1.1, 1.1, 1, 1.08, s * 1.3 - .07, s * 1.3 + .07), C.cut)]), ...posts,
      S(bar(-.07, .07, 2.5, 6.3, -.07, .07, 'yY'), C.iron), S(bar(-.1, .1, 6.2, 6.4, -.9, .9), C.iron), ...[-.7, .7].map(z => S(placed(loft([[-.07, .28], [.07, .28]], 8), pose(0, 6.6, z, 0, 1, 0, Math.PI / 2)), C.iron))];
  },
  /* The fisherman's boat: a wooden hull with a blue rim, a bench across, and the small engine at the back. */
  boat() {
    const ring = [[-2.3, .75, .5], [-1.2, 1, .12], [.4, 1.05, .08], [1.7, .7, .2], [2.7, .06, .62]], hull = shape(t => {
      for (let i = 0; i + 1 < ring.length; i++) { const [z, w, k] = ring[i], [q, u, l] = ring[i + 1], rim = v => .62 + .06 * v * v; for (const s of [-1, 1]) { const a = [s * w, rim(z), z, 0, 0], b = [s * w * .55, k - .3, z, 0, 0], c = [s * u * .55, l - .3, q, 0, 0], d = [s * u, rim(q), q, 0, 0]; for (const [e, f, g] of [[a, b, c], [a, c, d]]) { t(e, f, g); t(g, f, e); } const m = [0, k - .3, z, 0, 0], n = [0, l - .3, q, 0, 0]; for (const [e, f, g] of [[b, m, n], [b, n, c]]) { t(e, f, g); t(g, f, e); } } }
      const [z, w, k] = ring[0], v = (x, y) => [x, y, z, 0, 0]; for (const [e, f, g] of [[v(-w, .94), v(w, .94), v(w * .55, k - .3)], [v(-w, .94), v(w * .55, k - .3), v(-w * .55, k - .3)]]) { t(e, f, g); t(g, f, e); }
    }, { flat: true });
    const rim = [-1, 1].flatMap(s => ring.slice(1).map(([z, w], i) => { const [q, u] = ring[i], a = Math.atan2(s * (w - u), z - q), l = Math.hypot(w - u, z - q); return S(placed(bar(-.07, .07, -.06, .06, -l / 2, l / 2), pose(s * (w + u) / 2, .66 + .06 * ((z + q) / 2) ** 2, (z + q) / 2, a)), C.blue); }));
    return [S(hull, C.white), ...rim, S(bar(-.75, .75, .02, .1, -1.9, 1.5), C.wood), S(bar(-.9, .9, .42, .5, -.75, -.25), C.wood), S(bar(-.55, .55, .5, .58, 1, 1.4), C.wood), S(bar(-.3, .3, .5, 1.15, -2.5, -2.05), C.roof), S(bar(-.05, .05, .9, .98, -2.2, -1.3), C.iron)];
  }
};
/** The boat as it lies at a pier, for the region that builds the pier: the same one that sails. */
export const boatModel = () => built(VEHICLES.boat());
/** Smoke or foam: a few lumps that stay behind and grow, in steps like everything that moves here. */
const TRAIL = { train: { n: 6, y: 4.3, z: 15.1, back: 17, rise: 4.2, size: .32, grow: .75, tint: C.white, wide: .3 }, boat: { n: 8, y: -.02, z: -2.4, back: 13, rise: 0, size: .4, grow: .9, tint: C.white, wide: 1.6, flat: .16 } };
function trail(id) {
  const o = TRAIL[id];
  if (!o) return null;
  const group = new THREE.Group(), lump = built([S(loft([[-.8, .5], [0, 1], [.8, .4]], 6), o.tint)]), all = Array.from({ length: o.n }, () => { const m = new THREE.Mesh(lump.geometry, lump.material); group.add(m); return m; });
  return { group, tick(time, k) { const beat = Math.floor(time * 8) / 8; all.forEach((m, i) => { const t = (beat * .55 + i / o.n) % 1, g = (o.size + o.grow * t) * (t > .85 ? (1 - t) / .15 : 1) * Math.min(1, k * 3); m.visible = g > .05; m.position.set(Math.sin(i * 2.4) * o.wide * (.3 + t), o.y + o.rise * t, o.z - o.back * t * k); m.scale.set(g, g * (o.flat ?? 1), g); }); } };
}

/* ---------- The ride ---------- */
export function createRide(game) {
  let on = null;
  const tell = (name, ...a) => { try { game.place.on?.ride?.(...a); } catch (e) { console.error(name, e); } };
  async function ride(id, { say = [], vehicle = null, start = null, end = null, off = null } = {}) {
    const w = WAYS[id];
    if (!w) throw new Error(`There is no ride «${id}». There are: ${Object.keys(WAYS).join(' ')}`);
    if (on || game.mode !== 'play') return false;
    const line = course(w.line), back = game.name === w.b, to = back ? w.a : w.b, a = w.from, b = w.to ?? line.length, length = b - a;
    const shifted = () => game.place.scene.userData.offset ?? OFFSET[game.name] ?? { x: 0, y: 0, z: 0 };
    let home = null;   /* the metre from which it went back, because the next region never came */
    let go = journey({ length, secs: w.secs, ramp: w.ramp }); const smoke = trail(id), root = new THREE.Group(), body = vehicle ?? built(VEHICLES[id]());
    on = id;
    game.prepare(to);
    body.rotation.order = 'YXZ'; root.add(body); if (smoke) root.add(smoke.group);
    /** Where it is after s metres of the way, in the metres of the region where the player is. */
    const spot = s => { const p = line.at(back ? b - s : a + s), o = shifted(); return { x: p.x - o.x, y: p.y - o.y, z: p.z - o.z, yaw: p.yaw }; };
    const ended = () => go.s >= (home ?? length) - .02;
    const place = () => { const p = spot(home === null ? go.s : home - go.s); root.position.set(p.x, p.y, p.z); root.rotation.y = p.yaw; return p; };
    const far = yes => { const c = game.place.scene.userData.country; if (c && id !== 'boat') c.show(id === 'cable' ? 'cabin' : id, yes ? undefined : false); };
    const join = there => { game.place.scene.add(root); far(false); tell('on.ride', { id, on: true, there }); };
    /* Backwards the train is pushed and the cabin does not turn, so only the boat comes about. */
    const turned = id === 'boat' && back ? Math.PI : 0, says = [...say].sort((p, q) => p.at - q.at);
    root.children.forEach(o => { o.rotation.y = turned; });
    place(); join(false);
    const first = spot(0);
    await game.hero.fly({ x: first.x, y: first.y + w.seat, z: first.z }, .7, { arc: .5 });
    if (start) game.sound(start);
    let hasty = false, time = 0, stuck = 0, done;
    const over = new Promise(r => { done = r; });
    game.frame({ reach: w.reach, up: w.up, pitch: w.pitch }, 1.2);
    if (w.pose) game.hero.act(w.pose, Infinity);
    game.hero.freeze('calm');
    const seated = p => ({ x: p.x, y: root.position.y + w.seat, z: p.z, ground: p.y - (id === 'cable' ? 6 : 0), ...(w.pose && { yaw: p.yaw + turned }) });
    const way = {
      spot: { id: `ride-${id}`, x: 0, z: 0, verb: 'Πιο γρήγορα', title: { train: 'Τρένο', cable: 'Τελεφερίκ', boat: 'Βάρκα' }[id], do() { hasty = true; way.spot = null; } },
      lost() { root.removeFromParent(); on = null; done(false); },
      tick(dt) {
        time += dt;
        const ready = game.name === to || home !== null, was = go.s;
        if (!ready && !game.near(to)) {
          game.prepare(to);   /* asked again if it failed */
          stuck = go.v < .5 && go.s > 1 ? stuck + dt : 0;
          if (stuck > PATIENCE) { home = go.s; go = journey({ length: home, secs: Math.max(8, w.secs * home / length), ramp: 3 }); says.length = 0; game.say('Ο δρόμος παρακάτω δεν κατέβηκε από το δίκτυο. Γυρίζουμε πίσω.'); return seated(place()); }
        }
        go.tick(dt, { open: ready || game.near(to), haste: hasty });
        /* Half way, and only once: from here on it is the other region. */
        if (!ready && was < length / 2 && go.s >= length / 2 && game.near(to)) {
          far(true); root.removeFromParent();
          game.travel(to, { seamless: true, with: { ride: id } });
          join(true);
        }
        while (says.length && go.s / length >= says[0].at) { const { at: _, ...l } = says.shift(); game.say(l); }
        const p = place(), k = go.v * w.secs / length, sway = Math.floor(time * 12) / 12;
        body.rotation.z = Math.sin(sway * (id === 'boat' ? 1.7 : 5.1)) * w.rock * Math.min(1, k); body.rotation.x = id === 'boat' ? -Math.min(.09, k * .06) + Math.sin(sway * 2.3) * .02 : 0;
        if (id === 'boat') root.position.y += Math.sin(time * 1.3) * .05;
        smoke?.tick(time, Math.min(1, k));
        if (!ended()) return seated(p);
        game.board(null); done(true);
        return null;
      }
    };
    game.board(way);
    if (!await over) return false;
    /* There. He gets up and hops off, and what stands at this end from now on is the region's own. */
    if (end) game.sound(end);
    game.hero.freeze(false); if (w.pose) game.hero.act(null);
    const p = spot(home === null ? length : 0), step = (game.name === w.b && w.offB) || w.off, out = home === null && off || { x: p.x + step.x + Math.sin(p.yaw + turned) * (step.ahead ?? 0), z: p.z + step.z + Math.cos(p.yaw + turned) * (step.ahead ?? 0) };
    const y = out.y ?? floorAt(game.place.world, out.x, out.z, .3, p.y + 1.6);
    /* Whoever looked back or to the other side would now have the vehicle before the lens: the camera comes round to where it was going. */
    const ahead = p.yaw + (home === null ? 0 : Math.PI), aside = Math.abs(Math.atan2(Math.sin(game.camera.yaw - ahead), Math.cos(game.camera.yaw - ahead))) > 1;
    if (aside) game.frame({ yaw: ahead }, 1);
    game.frame(null, 1);
    await game.hero.fly({ x: out.x, y, z: out.z }, .7, { arc: .6 });
    far(true); root.removeFromParent(); on = null;
    tell('on.ride', { id, on: false, there: home === null });
    return home === null;
  }
  Object.defineProperty(ride, 'on', { get: () => on });
  return ride;
}
