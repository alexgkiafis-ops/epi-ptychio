/* Words made of little envelopes on legs (docs/places/opening.md 7 «Οι λέξεις», 3.3, 3.5). Only how they look and move: they know
   no rule and no door. A word is a paper chain that walks like a train: the first letter leads, each holds the corner of the one in
   front, and round a corner the chain bends. It is read from its LEFT side as it walks (heading east, its faces look north), and the
   letters are printed on both sides. One mesh and one outline for the whole word, about 44 triangles a letter and as many of outline.
   Its a is ochre with a red stamp, its b pale blue with a blue one, on every door of the floor.

     LETTER                      numbers: w .42, h .30, pitch .45 (from one letter to the next), tall .62 (top of a standing letter), gap .35 (between words)
     word('bab') → {
       root                      THREE.Group, add it to your scene. Every x, z and yaw you give is in the space of this group
       text, length              letters, and metres from end to end: 1.32 for three
       place(x, z, heading, y?)  at once: the first letter there, the rest behind it in a straight line. heading as in docs/engine.md (π/2: east)
       ground(fn | null)         (x, z) → y under each letter, for the stairs
       go(x, z, { run, back })   await: the first letter walks there and the chain follows it. back: backwards, the last one leads.
                                 true when it got there, false if something else was asked in between
       front(x, z, faces)        await: every letter to its place in a straight row with its middle at (x, z), faces looking along
                                 the yaw `faces`: the word spelled out, first letter on the left of whoever it looks at
       knock(i, to)              await: letter i jumps to the point { x, y, z }, bonks it with its corner and falls back.
                                 The promise ends at the bonk. ring(to): the same for the last letter, and a bell
       pose(name)                idle  wait (looks at a watch it has not got)  frozen (stiff, the last letter with its corner up)
                                 sit  shrug  proud  wave  show (holds its paper up)  peek
       look(x, z) | look(null)   the letters turn their faces to this point
       paper(on)                 the first letter holds the paper of the word
       stamp('pass' | 'fail' | null)   on that paper: green ΠΕΡΝΑΕΙ, red ΔΕΝ ΠΕΡΝΑΕΙ. It shows the paper too
       mark(i, true | false | null)    letter i lights up green or red: what the rule looked at (3.3). marks(list) for all of them
       hot(i | -1)               the letter that is knocking now glows and grows
       at(i = 0, up = .2) → { x, y, z }   over letter i, for a label. In the space of root. The same object every time
       moving                    is it walking or in the middle of something
       update(dt, time)          every frame
       remove()                  out of the scene, and its memory given back
     }
     giant('bab', size = 4)      the same word with root.scale: who stands in the right eye (2.5). What you tell it is still in its own metres
     stanchion() → { root, at }  the post with «ε» that keeps the place of the word without letters (3.5). Stands at root.position */
import * as THREE from 'three';
import { fill } from '../../../engine/paint.js';
import { loft, shape } from '../../../engine/shapes.js';
import { TAU, card, crate, pack, paint, tones, write } from '../../../world/kit.js';
import { C } from '../../../world/palette.js';
import { puppet } from './look.js';

export const LETTER = { w: .42, h: .3, pitch: .45, tall: .62, gap: .35 };
const { w: LW, h: LH, pitch: PITCH } = LETTER, LEG = LETTER.tall - LH, THICK = .05, POSES = 16, WALK = 1.5, RUN = 3.4, U = [0, 0, 1, 1];
const INKS = { a: ['#e3b24c', C.red], b: ['#9fd0e6', '#2a5db0'] };

let made = null;
function sheetOf() {
  if (made) return made;
  const P = {};
  for (const [ch, [paper, stamp]] of Object.entries(INKS)) {
    const T = tones(paper, .62, .82, 1, 1.14);
    P[ch] = paint(32, 24, [...T, stamp, '#f6f1e4', C.ink], (g, w, h) => {
      fill(g, w, h, T[3], T[2], T[2]);
      g.strokeStyle = T[1]; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(13, 9); g.moveTo(32, 0); g.lineTo(19, 9); g.stroke();
      g.fillStyle = T[0]; g.fillRect(0, h - 1.4, w, 1.4); g.fillRect(w - 1.2, 0, 1.2, h); g.fillStyle = T[3]; g.fillRect(0, 0, w, 1);
      g.fillStyle = '#f6f1e4'; g.fillRect(23, 2, 7, 8); g.fillStyle = stamp; g.fillRect(24, 3, 5, 6);
    }, { grain: 5, after: g => {
      write(g, ch, ch === 'a' ? 10 : 9, 8, C.ink, { size: 20, weight: 700 });
      g.fillStyle = C.ink; g.fillRect(8, 3, 2, 3); g.fillRect(15, 3, 2, 3); g.fillStyle = '#f6f1e4'; g.fillRect(8, 3, 1, 1); g.fillRect(15, 3, 1, 1);
    } });
  }
  P.edge = paint(8, 8, ['#f6f1e4', '#cfc7b4'], (g, w, h) => fill(g, w, h, '#f6f1e4', '#cfc7b4'), { grain: 4 });
  P.leg = paint(4, 4, [C.ink, '#3a2c24'], (g, w, h) => { g.fillStyle = C.ink; g.fillRect(0, 0, w, h); }, { grain: 0 });
  P.boot = paint(8, 8, [C.ink, '#3a3342', '#6a6470'], (g, w, h) => { g.fillStyle = C.ink; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3342'; g.fillRect(1, 1, 5, 2); g.fillStyle = '#6a6470'; g.fillRect(1, 1, 2, 1); }, { grain: 0 });
  const slip = (mark, tint) => paint(16, 20, ['#f6f1e4', '#d9cfb0', C.ink, ...(tint ? [tint] : [])], (g, w, h) => {
    fill(g, w, h, '#f6f1e4', '#f6f1e4', '#d9cfb0'); g.fillStyle = C.ink; for (const [y, a] of [[3, 10], [6, 8]]) g.fillRect(3, y, a, 1);
    if (!tint) return;
    g.strokeStyle = tint; g.lineWidth = 1.6; g.beginPath(); g.arc(8, 13, 5, 0, TAU); g.stroke();
    g.lineWidth = 1.5; g.beginPath(); if (mark) { g.moveTo(5.4, 13); g.lineTo(7.4, 15.2); g.lineTo(11, 10.6); } else { g.moveTo(5.6, 10.6); g.lineTo(10.4, 15.4); g.moveTo(10.4, 10.6); g.lineTo(5.6, 15.4); } g.stroke();
  }, { grain: 3 });
  P.slip = slip(); P.pass = slip(true, '#2f8a4a'); P.fail = slip(false, C.red);
  const B = tones('#c9a03c', .5, .75, 1, 1.25);
  P.post = paint(8, 16, B, (g, w, h) => { fill(g, w, h, B[3], B[2], B[1]); g.fillStyle = B[3]; g.fillRect(2, 0, 1.4, h); }, { grain: 5 });
  P.plate = paint(24, 28, ['#f6f1e4', '#d9cfb0', C.ink, B[1], B[2]], (g, w, h) => { g.fillStyle = B[1]; g.fillRect(0, 0, w, h); fill(g, w, h, '#f6f1e4', '#d9cfb0'); g.fillStyle = B[2]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h); }, { grain: 3, after: g => write(g, 'ε', 8, 6, C.ink, { size: 20, weight: 700 }) });
  P.rope = paint(8, 8, [C.red, '#a82418'], (g, w, h) => fill(g, w, h, C.red, '#a82418'), { grain: 6 });
  return made = pack(P, 128);
}

const dir = yaw => [Math.sin(yaw), Math.cos(yaw)], turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const MARKS = { true: [.62, 1.25, .62], false: [1.35, .66, .6], null: [1, 1, 1] };

export function word(text, { line = .014 } = {}) {
  const S = sheetOf(), at = S.at, P = puppet(S.map, { line }), root = new THREE.Group(), n = text.length, out = { x: 0, y: 0, z: 0 };
  const body = ch => crate(-LW / 2, LW / 2, 0, LH, -THICK / 2, THICK / 2, { Z: at[ch] ?? at.a, z: at[ch] ?? at.a, all: at.edge });
  const boot = crate(-.05, .05, 0, .055, -.035, .075, U);
  const letters = [...text].map((ch, i) => {
    const l = { ch, i, x: i * PITCH, z: 0, y: 0, face: 0, twist: 0, bob: 0, tilt: 0, lean: 0, up: 0, sit: 0, phase: i * 1.7, mark: null, hot: false, hop: null, feet: [{ x: 0, z: 0, lift: 0 }, { x: 0, z: 0, lift: 0 }], sx: 0, sz: 0, sf: 0 };
    l.body = P.add(body(ch), { line: true });
    l.boots = [0, 1].map(() => P.add(boot, { skin: at.boot, line: true }));
    l.legs = [0, 1].map(k => P.soft(4, (pos, uv, part) => {
      const f = l.feet[k], a = Math.cos(l.shown), b = -Math.sin(l.shown), s = k ? 1 : -1, hx = l.px + a * s * .1, hz = l.pz + b * s * .1, hy = l.py, w = .016, fy = l.y + f.lift + .05;
      const A = [hx - a * w, hy, hz - b * w], B = [hx + a * w, hy, hz + b * w], Cq = [f.x + a * w, fy, f.z + b * w], D = [f.x - a * w, fy, f.z - b * w];
      pos.set([...A, ...B, ...Cq, ...A, ...Cq, ...D, ...B, ...A, ...D, ...B, ...D, ...Cq]);
      for (let j = 0; j < uv.length; j += 2) { uv[j] = (part.skin[0] + part.skin[2]) / 2; uv[j + 1] = (part.skin[1] + part.skin[3]) / 2; }
    }, { skin: at.leg }));
    /* the arm that holds the corner of the one in front */
    if (i) l.arm = P.soft(4, (pos, uv, part) => {
      const p = letters[i - 1], a = [l.px - Math.cos(l.shown) * LW * .5, l.py + LH * .8, l.pz + Math.sin(l.shown) * LW * .5], b = [p.px + Math.cos(p.shown) * LW * .5, p.py + LH * .8, p.pz - Math.sin(p.shown) * LW * .5];
      const A = [a[0], a[1] - .02, a[2]], B = [b[0], b[1] - .02, b[2]], Cq = [b[0], b[1] + .02, b[2]], D = [a[0], a[1] + .02, a[2]];
      pos.set([...A, ...B, ...Cq, ...A, ...Cq, ...D, ...B, ...A, ...D, ...B, ...D, ...Cq]);
      for (let j = 0; j < uv.length; j += 2) { uv[j] = (part.skin[0] + part.skin[2]) / 2; uv[j + 1] = (part.skin[1] + part.skin[3]) / 2; }
    }, { skin: at.leg });
    return l;
  });
  const slip = P.add(card([-.08, 0, 0], [.08, 0, 0], [.08, .2, 0], [-.08, .2, 0], U, true), { skin: at.slip }).show(false);
  root.add(P.build());

  let ground = null, mode = null, goal = null, slots = null, done = null, pose = 'idle', watch = null, tick = -1, clock = 0, paper = false, stamped = null, heading = -Math.PI / 2, moved = true, base = 0;
  const end = ok => { const f = done; done = null; mode = null; f?.(ok); };
  const speed = o => (o?.run ? RUN : WALK);

  function settle() {
    for (const l of letters) { l.sx = l.x; l.sz = l.z; l.sf = l.face; for (const [k, f] of l.feet.entries()) { const a = Math.cos(l.face), b = -Math.sin(l.face), s = k ? 1 : -1; f.x = l.x + a * s * .1; f.z = l.z + b * s * .1; f.lift = 0; } }
    moved = true;
  }
  /** The chain: everybody keeps one pitch from the one who leads him, and turns his paper along the line between them. */
  function follow(back) {
    const order = back ? [...letters].reverse() : letters;
    for (let i = 1; i < n; i++) {
      const p = order[i - 1], l = order[i], dx = l.x - p.x, dz = l.z - p.z, d = Math.hypot(dx, dz) || 1;
      l.x = p.x + dx / d * PITCH; l.z = p.z + dz / d * PITCH;
    }
    for (let i = 0; i < n; i++) {
      const a = letters[Math.max(0, i - 1)], b = letters[Math.max(1, i)] ?? a;
      if (n > 1) letters[i].face = Math.atan2(a.x - b.x, a.z - b.z) + Math.PI / 2; else letters[i].face = heading + Math.PI / 2;
    }
  }
  const walkTo = (l, x, z, v, dt) => { const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt); if (d > 1e-4) { l.x += dx / d * s; l.z += dz / d * s; } return d - s < .005; };

  /* One pose, 16 times a second: bobbing, feet, whatever the mood of the word is. */
  function strike() {
    clock += 1 / POSES;
    letters.forEach((l, i) => {
      const t = clock * TAU, last = i === n - 1;
      let bob = Math.sin(t * .55 + l.phase) * .012, tilt = 0, lean = 0, sit = 0, up = 0;
      if (pose === 'wait') { const k = (clock * .35 + i * .37) % 1; tilt = k < .12 ? .22 : 0; bob += k > .5 && k < .56 ? .03 : 0; }
      else if (pose === 'frozen') { bob = 0; tilt = last ? -.34 : 0; up = last ? .03 : 0; }
      else if (pose === 'sit') { sit = 1; bob *= .4; }
      else if (pose === 'shrug') { const k = (clock * .6) % 1; up = k < .25 ? Math.sin(k / .25 * Math.PI) * .07 : 0; tilt = k < .25 ? (i % 2 ? .14 : -.14) : 0; }
      else if (pose === 'proud') { lean = -.2; up = .03; bob = Math.abs(Math.sin(t * 1.2 + i)) * .03; }
      else if (pose === 'wave') { tilt = Math.sin(t * 1.6 + i) * .2; up = .02; }
      else if (pose === 'show') { up = .05; lean = -.08; }
      else if (pose === 'peek') { lean = .28; }
      Object.assign(l, { bob, tilt, lean, sit, up });
      if (watch) { const want = Math.atan2(watch.x - l.x, watch.z - l.z), d = Math.atan2(Math.sin(want - l.face), Math.cos(want - l.face)); l.twist += (Math.max(-.7, Math.min(.7, Math.abs(d) > Math.PI / 2 ? 0 : d)) - l.twist) * .5; } else l.twist *= .5;
    });
    moved = true;
  }

  function draw() {
    for (const l of letters) {
      /* feet: each steps when the body has gone far enough from it, the two in turn */
      const walking = Math.hypot(l.x - l.sx, l.z - l.sz), a = Math.cos(l.face), b = -Math.sin(l.face);
      l.y = ground ? ground(l.x, l.z) : base;
      l.feet.forEach((f, k) => {
        const s = k ? 1 : -1, hx = l.x + a * s * .1, hz = l.z + b * s * .1, d = Math.hypot(hx - f.x, hz - f.z);
        if (l.sit > 0) { const [fx, fz] = dir(l.face); f.x = hx + fx * .2; f.z = hz + fz * .2; f.lift = .0; }
        else if (d > (k === l.step ? .16 : .3) || (d > .01 && !walking && tick % 2 === k)) { f.x = hx + (hx - f.x) / (d || 1) * (walking ? .1 : 0); f.z = hz + (hz - f.z) / (d || 1) * (walking ? .1 : 0); l.step = 1 - k; f.lift = walking ? .05 : 0; }
        else f.lift = Math.max(0, f.lift - .03);
        if (pose === 'frozen' && l.i === n - 1 && k) f.lift = .09;
      });
      l.sx = l.x; l.sz = l.z;
      const h = l.hop, hy = h ? h.y : 0, grow = l.hot ? 1.18 : 1;
      l.px = h ? h.x : l.x; l.pz = h ? h.z : l.z; l.shown = l.face + l.twist;
      l.py = l.y + (l.sit ? .07 : LEG) + l.bob + l.up + hy;
      l.body.put(l.px, l.py, l.pz, l.lean + (h ? h.lean : 0), l.shown, l.tilt, grow);
      const c = l.hot ? [1.22, 1.18, 1.02] : MARKS[l.mark];
      l.body.hue(...c);
      l.boots.forEach((p, k) => p.put(l.feet[k].x, l.y + l.feet[k].lift, l.feet[k].z, 0, l.shown + (l.sit ? 0 : -Math.PI / 2), 0));
      for (const p of l.legs) p.touch();
      l.arm?.show(!l.hop && !letters[l.i - 1].hop).touch();
    }
    const f = letters[0], [fx, fz] = dir(f.shown), high = pose === 'show';
    slip.show(paper).wear(stamped === 'pass' ? at.pass : stamped === 'fail' ? at.fail : at.slip)
      .put(f.px - Math.cos(f.shown) * (high ? .05 : LW / 2 + .07) + fx * .04, f.py + (high ? LH + .06 : LH * .3), f.pz + Math.sin(f.shown) * (high ? .05 : LW / 2 + .07) + fz * .04, 0, f.shown, high ? 0 : .12);
    P.flush(); moved = false;
  }

  const api = {
    root, text, letters, length: (n - 1) * PITCH + LW,
    get moving() { return !!mode || letters.some(l => l.hop); },
    place(x, z, yaw = heading, y = 0) {
      end(false); heading = yaw; base = y;
      const [dx, dz] = dir(yaw);
      letters.forEach((l, i) => { l.x = x - dx * i * PITCH; l.z = z - dz * i * PITCH; l.face = yaw + Math.PI / 2; l.hop = null; });
      settle(); draw();
      return api;
    },
    ground(fn) { ground = fn; moved = true; return api; },
    go(x, z, o = {}) { end(false); mode = 'chain'; goal = { x, z, v: speed(o), back: !!o.back }; return new Promise(r => { done = r; }); },
    front(x, z, faces, o = {}) {
      end(false); mode = 'slots';
      const rx = Math.cos(faces), rz = -Math.sin(faces);
      slots = letters.map((l, i) => ({ x: x + rx * (i - (n - 1) / 2) * PITCH, z: z + rz * (i - (n - 1) / 2) * PITCH, face: faces, v: speed(o) }));
      heading = faces - Math.PI / 2;
      return new Promise(r => { done = r; });
    },
    knock(i, to) {
      const l = letters[Math.max(0, Math.min(n - 1, i))];
      return new Promise(hit => { l.hop = { t: 0, to, hit, x: l.x, y: 0, z: l.z, lean: 0 }; });
    },
    ring(to) { return api.knock(n - 1, to); },
    pose(name) { pose = name || 'idle'; return api; },
    look(x, z) { watch = x == null ? null : { x, z }; return api; },
    paper(on) { paper = !!on; moved = true; return api; },
    stamp(kind) { stamped = kind || null; if (kind) paper = true; moved = true; return api; },
    mark(i, v) { if (letters[i]) letters[i].mark = v ?? null; moved = true; return api; },
    marks(list) { letters.forEach((l, i) => { l.mark = list?.[i] ?? null; }); moved = true; return api; },
    hot(i) { letters.forEach((l, k) => { l.hot = k === i; }); moved = true; return api; },
    at(i = 0, up = .2) { const l = letters[Math.max(0, Math.min(n - 1, i))]; out.x = l.px ?? l.x; out.y = (l.py ?? LEG) + LH + up; out.z = l.pz ?? l.z; return out; },
    update(dt, time) {
      if (mode === 'chain') {
        const lead = goal.back ? letters[n - 1] : letters[0], hx = goal.x - lead.x, hz = goal.z - lead.z, there = walkTo(lead, goal.x, goal.z, goal.v, dt);
        if (!goal.back && Math.hypot(hx, hz) > .01) heading = Math.atan2(hx, hz);
        follow(goal.back); moved = true;
        if (there) end(true);
      } else if (mode === 'slots') {
        let all = true;
        letters.forEach((l, i) => { const s = slots[i]; if (!walkTo(l, s.x, s.z, s.v, dt)) all = false; l.face = turnTo(l.face, s.face, Math.min(1, dt * 8)); if (Math.abs(Math.atan2(Math.sin(s.face - l.face), Math.cos(s.face - l.face))) > .02) all = false; });
        moved = true;
        if (all) { letters.forEach((l, i) => { l.face = slots[i].face; }); end(true); }
      }
      for (const l of letters) {
        const h = l.hop;
        if (!h) continue;
        /* up to the knocker in .16 s, a bonk, and back down in .2 */
        const was = h.t; h.t += dt;
        const k = h.t < .16 ? h.t / .16 : Math.max(0, 1 - (h.t - .16) / .2), e = k * k * (3 - 2 * k), [fx, fz] = dir(l.face), side = (l.x - h.to.x) * fx + (l.z - h.to.z) * fz < 0 ? -1 : 1;
        h.x = l.x + (h.to.x + fx * .07 * side - l.x) * e; h.z = l.z + (h.to.z + fz * .07 * side - l.z) * e; h.y = (h.to.y - LH * .75 - LEG - l.y) * e + Math.sin(k * Math.PI) * .08; h.lean = -.5 * side * e;
        if (was < .16 && h.t >= .16) h.hit(true);
        if (h.t >= .36) l.hop = null;
        moved = true;
      }
      const t = Math.floor(time * POSES);
      if (t !== tick) { tick = t; strike(); }
      if (moved) draw();
    },
    remove() { end(false); for (const l of letters) l.hop?.hit(false); root.removeFromParent(); P.dispose(); }
  };
  api.place(0, 0, heading);
  return api;
}

export function giant(text, size = 4) {
  const w = word(text, { line: .02 });
  w.root.scale.setScalar(size);
  return w;
}

/** The post that keeps a place in the queue for the word that has no letters: brass, a red cord, and a card with «ε». */
export function stanchion() {
  const S = sheetOf(), at = S.at, P = puppet(S.map), root = new THREE.Group();
  P.add(loft([[0, .15], [.03, .15], [.05, .035], [.86, .03], [.9, .05], [.94, .03]], 6), { skin: at.post, line: true });
  P.add(crate(-.11, .11, .95, 1.23, -.012, .012, { Z: at.plate, z: at.plate, all: at.edge }), { line: true });
  P.add(shape(tri => { for (let i = 0; i < 4; i++) { const p = k => [.03 + k * .09, .86 - Math.sin(k / 4 * Math.PI) * .2 - k * .1, 0], a = p(i), b = p(i + 1); tri([...a, 0, 0], [...b, 1, 0], [b[0], b[1] + .035, 0, 1, 1]); tri([...a, 0, 0], [b[0], b[1] + .035, 0, 1, 1], [a[0], a[1] + .035, 0, 0, 1]); tri([...b, 1, 0], [...a, 0, 0], [b[0], b[1] + .035, 0, 1, 1]); tri([a[0], a[1] + .035, 0, 0, 1], [b[0], b[1] + .035, 0, 1, 1], [...a, 0, 0]); } }, { flat: true }), { skin: at.rope });
  root.add(P.build()); P.flush();
  return { root, at: { get x() { return root.position.x; }, get y() { return root.position.y + 1.4; }, get z() { return root.position.z; } }, remove() { root.removeFromParent(); P.dispose(); } };
}
