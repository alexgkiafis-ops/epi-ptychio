/* The machine on the floor. The light follows the same curves used to draw the arrows.
   The rings and the strips are instances. Only a change of arrows repaints the strips or their letters. */
import * as THREE from 'three';
import { LOOP, NOPE, START, YES, flag, plate } from './words.js';

const Z = -1.45, yellow = '#ffe14d', cream = '#f4efe0', ink = '#161923', tones = { a: '#f08a2e', b: '#3c8fe0', yes: '#3fbf6f', no: '#e0503c', green: '#82efa4', grey: cream, gold: yellow };
const flat = g => g.rotateX(-Math.PI / 2), circle = () => flat(new THREE.CircleGeometry(1, 24)), ring = inner => flat(new THREE.RingGeometry(inner, 1, 28));
const smooth = t => t * t * (3 - 2 * t);
export function createCircles({ group, lies, write, paint, mesh }) {
  const M = new THREE.Matrix4(), tint = new THREE.Color();
  function pool(g, n, material = paint('#ffffff')) {
    const o = new THREE.InstancedMesh(g, material, n); o.frustumCulled = false; o.count = 0; group.add(o); return o;
  }
  function put(o, x, z, y, w, h, color, angle = 0) {
    M.makeScale(w, 1, h).premultiply(turn.makeRotationY(-angle)).setPosition(x, y, z);
    o.setMatrixAt(o.count, M); o.setColorAt(o.count++, tint.set(color));
  }
  const turn = new THREE.Matrix4(), done = (...list) => { for (const o of list) { o.visible = !!o.count; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } };
  const rings = pool(ring(.85), 13), inner = pool(ring(.84), 5), lamps = pool(circle(), 13), light = mesh(circle(), paint(yellow)), back = mesh(ring(.91), paint('#ffffff'));
  const strokes = pool(flat(new THREE.PlaneGeometry(1, 1)), 960), tips = pool(flat(new THREE.CircleGeometry(1, 3)), 54);
  const letters = [...'ab'].map(c => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 48, height: 48 }), g = canvas.getContext('2d');
    g.font = '800 44px Commissioner, sans-serif'; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.fillText(c, 24, 38);
    return pool(flat(new THREE.PlaneGeometry(1, 1)), 13, paint('#ffffff', { map: new THREE.CanvasTexture(canvas), transparent: true }));
  });
  const sign = (x, z, w, h, ground = ink, color = cream) => lies(x, z, w, h, { ground, ink: color, draw: () => {} });
  const number = sign(-5, -2.05, 1.65, .4, ink, yellow), start = sign(0, Z, .65, .24), tag = sign(0, -2.15, .8, .24, cream, ink);
  const limit = sign(0, -.72, .95, .25, yellow, ink), answer = sign(0, Z, .47, .24, null, ink);
  const labels = Array.from({ length: 5 }, () => sign(0, -.89, 1.6, .32));
  const banner = write({ at: { x: 0, y: 1.5, z: Z }, w: 4.6, h: .5, ground: ink, draw: () => {} });
  let m, s, radius, key, last = '', pulse = 0, flash = 0, age = 1, birth = 0;
  const x = i => (i - (m.n + 1) / 2) * s;
  /* Bring arrows right up to a circle's rim. Only the light travels the rest of the way, to its centre. */
  function point(a, t, travel = false) {
    const left = x(a.from), right = x(a.to), d = Math.sign(right - left);
    if (!d) {
      const u = travel ? Math.max(0, Math.min(1, (t - .2) / .6)) : t, angle = (u - .5) * 4.8, f = travel ? Math.min(1, t * 5, (1 - t) * 5) : 1;
      return [left + .21 * Math.sin(angle) * f, Z - (radius + .04 + .18 * Math.cos(angle)) * f];
    }
    const arc = Math.abs(a.from - a.to) > 1, pair = m.arrows.some(b => b !== a && (b.from === a.to && b.to === a.from || b.from === a.from && b.to === a.to));
    const offset = pair ? (m.n === 2 && !m.real ? a.c === 'a' ? -.12 : .12 : d * .12) : 0;
    const inset = travel ? 0 : radius * (pair ? .91 : 1);
    return [left + (right - left) * t + inset * d * (1 - 2 * t), Z + (arc ? -.5 * Math.sin(Math.PI * t) : offset * (travel ? Math.sin(Math.PI * t) : 1))];
  }
  /* The just-painted arrow comes last in each pool. Reveal only the part behind the light.
     The next picture may come from E, so restore all the instances even after a fraction of a step. */
  let trail, painting = false;
  function showTrail(f) {
    if (!trail) return;
    const { start, length, a, end, tipsEnd, letter, lettersEnd } = trail;
    const to = Math.max(0, Math.min(1, f));
    strokes.count = start + Math.ceil(length * to);
    if (length === 1) {
      const [x0, z0] = point(a, 0), [x1, z1] = point(a, to);
      strokes.count = start;
      put(strokes, (x0 + x1) / 2, (z0 + z1) / 2, .063, Math.hypot(x1 - x0, z1 - z0) + .012, .07, tones[a.c], Math.atan2(z1 - z0, x1 - x0));
      strokes.instanceMatrix.needsUpdate = true;
    }
    tips.count = tipsEnd - (to < 1 ? 1 : 0);
    letter.count = lettersEnd - (to < .5 ? 1 : 0);
    if (to === 1) strokes.count = end;
    painting = to < 1;
  }
  function draw() {
    trail = null;
    for (const o of [strokes, tips, ...letters]) o.count = 0;
    if (m.n) put(tips, m.real ? 0 : x(1) - radius - .14, m.real ? Z - .49 : Z, .06, .12, .12, cream, m.real ? Math.PI / 2 : 0);
    for (const a of m.arrows) {
      const start = strokes.count, self = a.from === a.to, twin = self && m.arrows.find(b => b !== a && b.from === a.from && b.to === a.to);
      const n = self ? 16 : Math.abs(a.to - a.from) > 1 ? 12 : 1;
      let [u, v] = point(a, 0);
      for (let j = 1; j <= n; j++) {
        const [p, q] = point(a, j / n), angle = Math.atan2(q - v, p - u), length = Math.hypot(p - u, q - v);
        if (!twin || (a.c === 'a') === (j <= n / 2)) {
          if (a.edge || twin?.edge) put(strokes, (u + p) / 2, (v + q) / 2, .055, length + .025, .115, '#ffffff', angle);
          put(strokes, (u + p) / 2, (v + q) / 2, .063, length + .012, .07, tones[a.c], angle);
          if (j === n || twin && j === n / 2) put(tips, p - .06 * Math.cos(angle), q - .06 * Math.sin(angle), .069, .11, .13, tones[a.c], angle);
        }
        u = p; v = q;
      }
      const [cx, cz] = point(a, .5), pos = self ? (twin && a.c === 'a' ? -.32 : .32) : 0;
      const letter = letters[a.c === 'a' ? 0 : 1];
      put(letter, cx + pos, cz + (self ? .09 : cz > Z ? .17 : -.17), .075, .23, .23, tones[a.c]);
      if (!a.edge && !twin) trail = { start, length: strokes.count - start, a, end: strokes.count, tipsEnd: tips.count, letter, lettersEnd: letter.count };
      else trail = null;
    }
    done(strokes, tips, ...letters);
  }
  /* Writing has its own fixed basis (the top of the letters points north). Move that basis, not the unused position. */
  const place = (o, u, v, y = .085, size = 1) => {
    if (!o.mesh) return;
    o.mesh.matrix.makeRotationX(-Math.PI / 2).scale(new THREE.Vector3(size, size, size)).setPosition(u, y, v);
    o.mesh.matrixWorldNeedsUpdate = true;
  };
  function show(state, snap) {
    if (painting) showTrail(1);
    const prev = m; m = state.machine;
    const n = m.n; s = m.real ? 1.7 : Math.min(1.2, 8.4 / n); radius = Math.min(.36, .3 * s);
    if (prev?.n !== n || snap) { age = snap ? 1 : 0; birth = n || 0; }
    if (m.loop && (!prev?.loop || m.at === m.loop.circle && state.read)) flash = .24;
    const now = JSON.stringify([n, m.real, m.arrows]);
    if (now !== key) { key = now; draw(); }
    const text = JSON.stringify([n, m.real, m.loop, m.banner, m.circles, state.line]);
    if (last !== text) {
      last = text; number.set(plate(n)); start.show(!!n); tag.show(!!m.loop); limit.show(!!state.line); banner.show(!!m.banner);
      if (n) { start.set(START); place(start, m.real ? 0 : x(1) - radius - .6, m.real ? -2.14 : Z); }
      if (m.loop) { tag.set(LOOP); place(tag, (x(m.loop.circle) + x(m.loop.q === n && !m.real ? n : m.loop.circle)) / 2, -2.18); }
      if (state.line) { limit.set(flag(state.line)); place(limit, -4.2 + .7 * state.line, -.78); }
      if (m.banner) { const { text, tone } = m.banner; banner.draw(pen => pen.text(text, 2.3, .25, { size: .34, wide: 4.45, ink: tones[tone] })); }
      inner.count = lamps.count = 0; answer.show(false);
      for (const l of labels) l.show(false);
      m.circles.forEach(({ label, says, lamp }, j) => {
        const u = x(j + 1), word = says === 'yes' ? YES : NOPE;
        if (lamp) {
          put(lamps, u, Z, .072, radius * .85, radius * .85, tones[says]);
          answer.show(true); answer.set(word); place(answer, u, Z, .082, radius / .36);
        }
        if (label || n === 2 && m.circles.every(c => c.says)) {
          if (says === 'yes') put(inner, u, Z, .076, radius * .72, radius * .72, tones.yes);
          const l = labels[j]; l.show(true); place(l, u, -.89, .085, label ? 1 : .68);
          l.draw(p => { if (label) p.text(label, .8, .08, { size: .16, wide: 1.56 }); p.text(word, .8, label ? .235 : .16, { size: label ? .16 : .29, ink: tones[says] }); });
        }
      });
      done(lamps, inner);
    }
    back.visible = !!m.loop; if (m.loop) back.position.set(x(m.loop.circle), .081, Z);
    light.visible = !!m.at && !m.circles[m.at - 1].lamp;
    if (light.visible) { light.position.set(x(m.at), .1, Z); light.scale.setScalar(Math.min(.26, .22 * s)); }
    update(0);
  }
  function update(dt) {
    if (!m) return;
    if (age <= birth * .06 + .2 || !dt) {
      age += dt; rings.count = 0;
      for (let i = 0; i < m.n; i++) {
        const k = Math.min(1, Math.max(0, (age - i * .06) / .16)), r = radius * (smooth(k) + .1 * Math.sin(Math.PI * k));
        put(rings, x(i + 1), Z, .052, r, r, cream);
      }
      done(rings);
    }
    if (pulse > 0) { pulse = Math.max(0, pulse - dt); const c = new THREE.Color(cream).lerp(tint.set(yellow), Math.sin(2 * Math.PI * pulse)); for (let i = 0; i < rings.count; i++) rings.setColorAt(i, c); rings.instanceColor.needsUpdate = true; }
    if (flash > 0) flash = Math.max(0, flash - dt);
    if (back.visible) back.scale.setScalar(radius + .09 + .075 * Math.sin(Math.PI * flash / .24));
  }
  function move(a, t) {
    const b = m.arrows.find(b => b.from === a.from && b.c === a.c) ?? a, k = smooth(t);
    const [u, v] = point(b, k, true);
    if (a.fresh && trail?.a.from === a.from && trail.a.c === a.c) {
      const margin = a.from === a.to ? .2 : radius / Math.abs(x(a.to) - x(a.from));
      showTrail((k - margin) / (1 - 2 * margin));
    }
    light.position.set(u, .1, v);
  }
  return { show, update, move, mine() { pulse = .5; } };
}
