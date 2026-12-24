/* The two things of the village that move (docs/places/village.md, 1, 4 and 6): the boat with its rope, its engine, its crates and its way to the bridge, and the
   board on the wall of the telegraph office where two ribbons are compared. How they come to move is village.js.

     createBoat(game, room, live) → { group, solids, … }    it takes one of the boats that come in with the light (room.js, FLEET[3]) and gives it an engine
       set({ rope, engine }, { now })   tied or not, running or not           strain(state)  what happens when the answer is wrong: it pulls at its rope, or drifts
       sail(true)            from now on it carries the crates to the bridge and back, for good. leaving: true for the moment it sets off (whoever reads it puts it back)
       waits()               'berth' or 'far' while it lies there, else null     here()  is it in the harbour at all?
       board()  leave()      he gets in, and out at the end where it lies, with E  riding
     createBoard(game, room) → { group, solids, rows(top, low, { good, bad, hole }), turn(half), ticks(on), book(there), update }
       rows                  each a list of pieces [word, name]: the letters on paper in the colour of the piece, its name below. bad: the place of the first letter that differs */
import * as THREE from 'three';
import { INK } from '../../../engine/ink.js';
import { circle } from '../../../engine/physics.js';
import { loft } from '../../../engine/shapes.js';
import { pipe } from '../../../world/kit.js';
import { C, bar, ease, moving, sheet, thing } from '../land/tools.js';
import { AT } from './village-play.js';

const DECK = .62, K = 1.1, REST = 14, SAILS = 30, STAY = 12;
const paper = (g, tint) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: tint, transparent: true, depthWrite: false })); return m; };

export function createBoat(game, room, live) {
  const group = new THREE.Group(), { x: X, z: Z, yaw: YAW } = AT.berth, first = [-82, -33];
  /* Until room.js hands it over by name it is known by where it lies: at anchor, or already in its berth. */
  let hull = room.villageBoat ?? null;
  const find = () => hull ??= room.scene.children.find(o => o.children.length && [first, [X, Z]].some(([x, z]) => Math.hypot(o.position.x - x, o.position.z - z) < .4) && Math.abs(o.position.y + .12) < .1) ?? null;
  /* What it has that the others do not. The bow is at −x. */
  const deck = new THREE.Group(), motor = moving([[bar(.35, 1.0, .3, .74, -.27, .27), C.steel], [bar(.42, .93, .74, .8, -.2, .2), C.brass], [loft([[.78, .07], [1.24, .06], [1.26, .1], [1.34, .1]].map(([h, w]) => [h, w, w, .68, 0]), 8), C.iron]], .02);
  const crates = new THREE.Group(), crate = (x, z, s) => { const g = moving([[bar(-s / 2, s / 2, 0, s * .8, -s / 2, s / 2), '#b9814e'], ...[-.3, 0, .3].map(k => [bar(-s / 2 - .012, s / 2 + .012, s * (.4 + k) - .02, s * (.4 + k) + .02, -s / 2 - .012, s / 2 + .012), '#8a5a34', { line: false }]), [bar(-s * .4, s * .4, s * .78, s * .86, -s * .4, s * .4), '#a9c4d6', { line: false }]], .016); g.position.set(x, DECK, z); g.rotation.y = z; return g; };
  crates.add(crate(-.55, .55, .56), crate(-.5, -.5, .5)); crates.visible = false; deck.add(motor, crates);
  const smoke = Array.from({ length: 5 }, () => { const m = paper(new THREE.IcosahedronGeometry(.13, 0), '#e9e2ee'); group.add(m); return m; });
  const quayCrates = new THREE.Group(); for (const [x, z, s] of [[-11.95 + 1.0, -10.4, .62], [-10.95, -9.62 + -1.42, .5]]) { const c = crate(0, 0, s); c.position.set(x, 1, z); quayCrates.add(c); } group.add(quayCrates);
  /* The rope: tight from the bow to the bollard, or in a heap beside it. */
  const cord = moving([[pipe([[0, 0, 0, .035], [.25, -.05, 0, .035], [.5, -.07, 0, .035], [.75, -.05, 0, .035], [1, 0, 0, .035]], 4, [0, 0, 1, 1]), '#d9b36b']], .012), coil = moving([[loft([[0, .24], [.05, .27], [.1, .24], [.11, .12]], 9), '#d9b36b']], .014);
  const tie = new THREE.Group(); tie.add(cord); group.add(tie, coil); coil.position.set(AT.ring.x + .5, 1, AT.ring.z - .15);
  const plank = new THREE.Group(); plank.add(thing([[bar(-1.05, 1.05, -.05, .03, -.32, .32), C.plank], ...[-.6, -.2, .2, .6].map(x => [bar(x - .03, x + .03, .03, .07, -.32, .32), C.dark, { line: false }])], .018)); plank.position.set(-11.95, 1.03, Z); plank.rotation.z = .06; plank.visible = false; group.add(plank);

  let s = { rope: true, engine: false }, out = 0, pull = 0, pulled = null, sails = false, trip = 0, riding = false, tak = 0, now = 0, mine = false, place = null, own = null;
  const legs = AT.way.slice(1).map((p, i) => Math.hypot(p[0] - AT.way[i][0], p[1] - AT.way[i][1])), total = legs.reduce((a, b) => a + b, 0), LOOP = REST + SAILS + STAY + SAILS;
  function along(k) {
    let d = Math.max(0, Math.min(1, k)) ** 2 * (3 - 2 * k) * total, i = 0;
    while (i < legs.length - 1 && d > legs[i]) d -= legs[i++];
    const [a, b] = [AT.way[i], AT.way[i + 1]], t = d / legs[i];
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(-(b[1] - a[1]) * -1, -(b[0] - a[0])) };
  }
  const waits = () => !sails ? null : trip < REST - 1.5 ? 'berth' : trip > REST + SAILS && trip < REST + SAILS + STAY - 1 ? 'far' : null;
  const me = {
    group, solids: quayCrates.children.map(c => circle(c.position.x, c.position.z, .3, 1, 1.5, { cam: false })), leaving: false, waits, get riding() { return riding; }, here: () => { const b = find(); return !!b && Math.hypot(b.position.x - X, b.position.z - Z) < 3; },
    set(next, { now: at = false } = {}) {
      if (next.rope !== s.rope && !at) game.sound(next.rope ? 'lift' : 'reel', AT.ring); if (next.engine !== s.engine && !at) game.sound('switch', AT.berth);
      s = { rope: next.rope, engine: next.engine }; pulled = null; if (at) out = s.rope ? 0 : 1; return me;
    },
    strain(state) { pulled = state; pull = 1; return me; },
    sail(yes) { sails = !!yes; trip = 0; return me; },
    reset() { sails = false; trip = 0; riding = false; pulled = null; out = 0; me.leaving = false; },
    board() {
      const b = find(); if (!b || riding) return;
      riding = true; const wanted = waits(); game.hero.act('sit', Infinity); game.hero.freeze('calm'); game.frame({ reach: 8.5, up: 1.7, pitch: .2 }, 1); if (wanted === 'berth') trip = Math.max(trip, REST - 4);
      own = { spot: { id: 'v-off', x: 0, z: 0, verb: 'Κατέβα', title: 'Βάρκα', when: () => !!waits(), do: () => me.leave() }, lost() { riding = false; own = null; },
        tick: () => riding ? { x: b.position.x - Math.cos(b.rotation.y) * 1.45 * K, y: b.position.y + .98 * K, z: b.position.z + Math.sin(b.rotation.y) * 1.45 * K, ground: -.1, yaw: b.rotation.y - Math.PI / 2 } : null };
      game.board(own);
    },
    leave() {
      if (!riding) return;
      riding = false; own = null; game.board(null); game.hero.freeze(false); game.hero.act(null); game.frame(null, 1);
      const to = waits() === 'far' ? AT.far : { x: AT.plank.x + .9, z: AT.plank.z }; game.hero.fly({ x: to.x, y: 1, z: to.z }, .7, { arc: .7 });
    },
    update(dt, time, who, floor) {
      const b = find(); now = time;
      if (!b) return;
      if (!mine) { mine = true; motor.position.x = -.12; deck.scale.setScalar(K); b.add(deck); }
      const home = Math.hypot(b.position.x - X, b.position.z - Z) < .3, on = s.engine || sails && trip > REST - 2.5 && !(trip > REST + SAILS && trip < REST + SAILS + STAY - 2);
      if (sails) {
        const was = trip; trip = (trip + dt) % LOOP; if (was < REST - 3 && trip >= REST - 3) me.leaving = true;
        const k = trip < REST ? 0 : trip < REST + SAILS ? (trip - REST) / SAILS : trip < REST + SAILS + STAY ? 1 : 1 - (trip - REST - SAILS - STAY) / SAILS, p = along(k), back = trip > REST + SAILS + STAY, c = back ? p.yaw + Math.PI : p.yaw;
        place ??= { yaw: YAW };
        const lie = k <= .01 ? YAW : k >= .99 ? p.yaw : c; place.yaw += Math.atan2(Math.sin(lie - place.yaw), Math.cos(lie - place.yaw)) * (1 - Math.exp(-dt * 1.4));
        b.position.set(p.x, -.12 + Math.sin(time * 1.3) * .035, p.z); b.rotation.set(Math.sin(time * 1.1) * .03, place.yaw, 0);
        crates.visible = !back && trip < REST + SAILS + 4 && trip > 3 || back && false; plank.visible = waits() === 'berth'; quayCrates.visible = !crates.visible; live.x = p.x; live.z = p.z;
      } else {
        quayCrates.visible = true; crates.visible = false; plank.visible = false;
        if (home) {
          pull = Math.max(0, pull - dt * .3); const drift = pulled === 'free-off' ? 1 + (1 - pull) * 1.2 : pulled === 'tied-on' ? .22 + .1 * Math.sin(time * 9) : s.rope ? 0 : 1;
          out = ease(out, drift, dt, 1.6); b.position.x = X - out * .95; if (on) b.position.y += Math.sin(time * 40) * .012;
        }
      }
      motor.position.y = DECK - .3 + (on ? Math.abs(Math.sin(time * 26)) * .025 : 0);
      if (on && (tak -= dt) < 0) { tak = .24; if (Math.hypot(who.x - b.position.x, who.z - b.position.z) < 22) game.sound('tick', { x: b.position.x, z: b.position.z, gain: .5 }); }
      const cos = Math.cos(b.rotation.y), sin = Math.sin(b.rotation.y), fx = b.position.x + .56 * K * cos, fz = b.position.z - .56 * K * sin;
      smoke.forEach((m, i) => { const t = (time * .5 + i / 5) % 1; m.visible = on; m.position.set(fx + Math.sin(i * 2 + time) * .1 + t * .5, b.position.y + 1.7 * K + t * 1.5, fz); m.scale.setScalar(.6 + t * 1.8); m.material.opacity = .75 * (1 - t); });
      const tied = sails ? trip < REST - 3 || trip > LOOP - 1 : s.rope; coil.visible = !tied && home || sails && !tied; tie.visible = tied && Math.hypot(b.position.x - X, b.position.z - Z) < 2.5;
      if (tie.visible) { const x0 = b.position.x + K * (.3 * cos + 1.1 * sin), z0 = b.position.z + K * (-.3 * sin + 1.1 * cos), y0 = b.position.y + .86 * K, dx = AT.ring.x - x0, dy = 1.4 - y0, dz = AT.ring.z - z0, l = Math.hypot(dx, dy, dz); tie.position.set(x0, y0, z0); tie.scale.set(l, 1, 1); tie.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)), 'YXZ'); }
    }
  };
  return me;
}

/* ---------- The board of the telegraph office ---------- */
const TINTS = { x: '#a9def5', y: '#ffd58a', w: '#c6eda0', u: '#f2c0ea', 'x^R': '#a9def5', 'y^R': '#ffd58a', 'u^R': '#f2c0ea' }, WIDE = 1.95, HIGH = 1.3;
export function createBoard(game, room) {
  const y0 = room.points.stathis.y, group = new THREE.Group(), Y = y0 + 1.5; group.position.set(AT.board.x, Y, AT.board.z);
  group.add(thing([[bar(-WIDE / 2 - .07, WIDE / 2 + .07, -HIGH / 2 - .07, HIGH / 2 + .07, -.05, .05), C.dark], [bar(-WIDE / 2, WIDE / 2, -HIGH / 2, HIGH / 2, .05, .06), C.slate, { line: false }]], .02));
  let state = { top: [], low: [], o: {} }, turning = 0, half = null;
  const S = .34;
  const draw = pen => {
    const { top, low, o } = state;
    for (const [i, row] of [top, low].entries()) {
      const words = row.map(p => p[0]).join(''), mid = HIGH * (i ? .7 : .22), cell = Math.min(S, (WIDE - .4) / Math.max(5, [...words].length + (o.hole ? 1 : 0))); let n = 0, x = .22;
      for (const [w, id] of row) {
        const letters = [...w], wide = Math.max(letters.length, 0) * cell, hole = !letters.length && id;
        if (hole) { pen.box(x + .02, mid - cell / 2, cell * .8, cell, { line: .025, ink: '#fff0c8' }); pen.text(id, x + cell * .4 + .02, mid, { size: cell * .8, ink: '#fff0c8' }); x += cell * .8 + .06; continue; }
        pen.box(x, mid - cell * .56, wide, cell * 1.12, { fill: TINTS[id] ?? '#fff8e2', line: .02, ink: INK });
        letters.forEach((c, k) => { const at = n++; const bad = o.bad === at, good = o.good; if (bad || good) pen.box(x + k * cell + .02, mid - cell * .52, cell - .04, cell * 1.04, { fill: bad ? '#ff6a4a' : '#8fe08d', line: 0 }); pen.text(c, x + (k + .5) * cell, mid, { size: cell * 1.05, ink: INK }); });
        if (id) pen.text(id, x + wide / 2, mid + cell * .56 + .12, { size: .22, ink: '#fff0c8' });
        x += wide + .05;
      }
    }
  };
  const face = sheet(game, group, { at: { x: 0, y: 0, z: .065 }, w: WIDE, h: HIGH, draw });
  /* The key of the telegraph stands on a small table beside the bench, and later ribbons hang out of the window. */
  const desk = thing([[bar(-.34, .34, .66, .74, -.22, .22), C.plank], [bar(-.29, -.23, 0, .66, -.17, .17), C.wood], [bar(.23, .29, 0, .66, -.17, .17), C.wood], [bar(-.2, .12, .74, .79, -.1, .1), C.dark]], .02), arm = moving([[bar(-.17, .13, 0, .03, -.025, .025), C.brass], [loft([[.02, .05], [.07, .06], [.09, .03]].map(([h, w]) => [h, w, w, -.15, 0]), 8), INK, { line: false }]], .012);
  const table = new THREE.Group(); table.add(desk, arm); arm.position.set(-.02, .84, 0); table.position.set(AT.keys.x - AT.board.x, y0 - Y, AT.keys.z - AT.board.z); group.add(table);
  const strips = new THREE.Group(); for (const [i, x] of [1.98, 2.1, 2.24].entries()) { const g = thing([[bar(-.05, .05, -.9 - i * .16, 0, 0, .012), '#fff8e2']], .008); g.position.set(x, .3, .1); g.rotation.z = (i - 1) * .05; strips.add(g); } strips.visible = false; group.add(strips);
  /* The book under the leg of the middle table of the café. */
  const book = thing([[bar(-.2, .2, 0, .07, -.15, .15), '#e2452b'], [bar(-.19, .2, .012, .058, -.16, .14), '#fff8e2', { line: false }]], .016); book.position.set(AT.book.x + .12, 1, AT.book.z - .14); book.rotation.y = .5; book.updateMatrixWorld?.(); const lies = new THREE.Group(); lies.add(book); room.scene.add(lies);
  let ticking = false;
  const me = {
    group, solids: [circle(AT.keys.x, AT.keys.z, .3, y0, y0 + .8, { cam: false })],
    rows(top, low, o = {}) { state = { top, low, o }; face.draw(draw); return me; },
    turn(then) { turning = 1; half = then; return me; },
    ticks(on) { ticking = !!on; strips.visible = ticking; return me; }, book(there) { lies.visible = !!there; return me; },
    update(dt, time) {
      if (turning > 0) { const was = turning; turning = Math.max(0, turning - dt / .8); if (was > .5 && turning <= .5) { half?.(); half = null; } face.mesh.scale.y = Math.abs(Math.cos(turning * Math.PI)) || .01; }
      const down = ticking && [0, .5, .8, 1.6, 2.1, 2.3].some(t => { const k = time % 3 - t; return k > 0 && k < .13; });
      if (down && arm.rotation.z === 0 && Math.hypot(game.hero.x - AT.keys.x, game.hero.z - AT.keys.z) < 12) game.sound('telegraph', { x: AT.keys.x, z: AT.keys.z, gain: .25 });
      arm.rotation.z = down ? .1 : 0;
    }
  };
  return me;
}
