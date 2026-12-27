/* The machine on the floor. The light follows the same curves used to draw the arrows.
   The rings and the strips are instances. Only a change of arrows repaints the strips or their letters. */
import { column, depth, path } from './paths.js';
import * as THREE from 'three';

const Z = -1.73, yellow = '#ffe14d', cream = '#f4efe0', tones = { a: '#f08a2e', b: '#3c8fe0', yes: '#3fbf6f', no: '#e0503c' };
const flat = g => g.rotateX(-Math.PI / 2), circle = () => flat(new THREE.CircleGeometry(1, 24)), ring = inner => flat(new THREE.RingGeometry(inner, 1, 28));
const smooth = t => t * t * (3 - 2 * t);
export function createCircles({ group, paint, mesh, glow }) {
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
  /* The introduction lights the outside of each ring, leaving its answer and the travelling light intact. */
  const halo = pool(ring(.72), 4, glow);
  halo.visible = false;
  const strokes = pool(flat(new THREE.PlaneGeometry(1, 1)), 960), tips = pool(flat(new THREE.CircleGeometry(1, 3)), 54);
  /* Small writing laid flat is illegible in portrait. Use colour here and put the words in the strip. */
  let growth = null;
  let m, s, height, radius, key, last = '', pulse = 0, flash = 0, age = 1, birth = 0;
  const z = i => m.fixed ? -1.65 + depth(m.n, i) * 1.48 : Z;
  const x = i => m.fixed ? column(m.n, i) * s : (i - (m.n + 1) / 2) * s;
  /* Bring arrows right up to a circle's rim. Only the light travels the rest of the way, to its centre. */
  function point(a, t, travel = false) {
    if (m.fixed) {
      const [u, v] = path(m.n, a, t, travel);
      return [u * s, -1.65 + v * 1.48];
    }
    const left = x(a.from), right = x(a.to), d = Math.sign(right - left);
    if (!d) {
      const u = travel ? Math.max(0, Math.min(1, (t - .2) / .6)) : t, angle = (u - .5) * 4.8, f = travel ? Math.min(1, t * 5, (1 - t) * 5) : 1;
      return [left + .21 * Math.sin(angle) * f, Z - (radius + .04 + .18 * Math.cos(angle)) * f];
    }
    const arc = Math.abs(a.from - a.to) > 1, pair = m.arrows.some(b => b !== a && (b.from === a.to && b.to === a.from || b.from === a.from && b.to === a.to));
    const offset = pair ? (m.n === 2 && !m.real && !m.arrows.some(b => b.from === a.to && b.to === a.from) ? a.c === 'a' ? -.12 : .12 : d * .12) : 0;
    const inset = travel ? 0 : radius * (pair ? .91 : 1);
    return [left + (right - left) * t + inset * d * (1 - 2 * t), Z + (arc ? -.63 * Math.sin(Math.PI * t) : offset * (travel ? Math.sin(Math.PI * t) : 1))];
  }
  /* The just-painted arrow comes last in each pool. Reveal only the part behind the light.
     The next picture may come from E, so restore all the instances even after a fraction of a step. */
  let trail, painting = false;
  function showTrail(f) {
    if (!trail) return;
    const { start, length, a, end, tipsEnd } = trail;
    const to = Math.max(0, Math.min(1, f));
    strokes.count = start + Math.ceil(length * to);
    if (length === 1) {
      const [x0, z0] = point(a, 0), [x1, z1] = point(a, to);
      strokes.count = start;
      put(strokes, (x0 + x1) / 2, (z0 + z1) / 2, .063, Math.hypot(x1 - x0, z1 - z0) + .012, .07, tones[a.c], Math.atan2(z1 - z0, x1 - x0));
      strokes.instanceMatrix.needsUpdate = true;
    }
    tips.count = tipsEnd - (to < 1 ? 1 : 0);
    if (to === 1) strokes.count = end;
    painting = to < 1;
  }
  function draw() {
    trail = null;
    for (const o of [strokes, tips]) o.count = 0;
    if (m.n) put(tips, m.real ? 0 : x(1) - radius - .14, m.real ? Z - .62 : z(1), .06, .12, .12, cream, m.real ? Math.PI / 2 : 0);
    for (const a of m.arrows) {
      const start = strokes.count, self = a.from === a.to, twin = self && m.arrows.find(b => b !== a && b.from === a.from && b.to === a.to);
      const n = self ? 16 : Math.abs(a.to - a.from) > 1 && (!m.fixed || z(a.from) === z(a.to)) ? 12 : 1;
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
      if (!a.edge && !twin) trail = { start, length: strokes.count - start, a, end: strokes.count, tipsEnd: tips.count };
      else trail = null;
    }
    done(strokes, tips);
  }
  function show(state, snap) {
    if (painting) showTrail(1);
    const prev = m; m = state.machine;
    /* The phone sees the floor from higher up. It takes less depth to match a tile there. */
    height = m.fixed ? .29 : globalThis.innerWidth < globalThis.innerHeight ? .405 : globalThis.innerHeight <= 500 ? .412 : .45;
    const n = m.n; s = m.fixed ? 1.5 : m.real ? 1.7 : Math.min(1.55, 10.6 / n); radius = Math.min(height, .35 * s);
    if (state.intro) {
      /* First the whole machine, and later only the circle where the light is. */
      halo.count = 0;
      for (let i = 1; i <= n; i++) if (state.intro === 1 || state.intro === 3 || i === m.at) put(halo, x(i), z(i), .051, radius + .11, height + .11, '#ffffff');
      halo.instanceMatrix.needsUpdate = true; halo.instanceColor.needsUpdate = true;
    }
    if (prev?.n !== n || snap) { age = snap ? 1 : 0; birth = n || 0;
      growth = !snap && (state.growing || state.demo || m.fixed && prev?.fixed) && prev?.n && n ? prev.n : null; }
    if (m.loop && (!prev?.loop || m.at === m.loop.circle && state.read)) flash = .24;
    const now = JSON.stringify([height, n, m.real, m.arrows]);
    if (now !== key) { key = now; draw(); }
    const text = JSON.stringify([height, n, m.real, m.loop, m.banner, m.circles, state.line]);
    if (last !== text) {
      last = text;
      inner.count = lamps.count = 0;
      m.circles.forEach(({ label, says, lamp }, j) => {
        const u = x(j + 1);
        if (lamp) put(lamps, u, z(j + 1), .072, radius * .85, height * .85, tones[says]);
        if (label || n === 2 && m.circles.every(c => c.says)) put(inner, u, Z, .076, radius * .72, height * .72, tones[says]);
      });
      done(lamps, inner);
    }
    back.material.color.set('#ffffff'); back.visible = !!m.loop; if (m.loop) back.position.set(x(m.loop.circle), .081, z(m.loop.circle));
    light.visible = !!m.at && (m.tracing || !m.circles[m.at - 1].lamp);
    if (light.visible) { light.position.set(x(m.at), .1, z(m.at)); light.scale.setScalar(m.fixed ? .21 : Math.min(.26, .22 * s)); }
    update(0);
  }
  function update(dt) {
    if (!m) return;
    if (age <= birth * .06 + .2 || !dt) {
      age += dt; rings.count = 0;
      const f = smooth(Math.min(1, age / .2));
      /* The count changes on the very frame the new ring appears. The arrow rides with ring one. */
      const shift = growth ? (m.n - growth) * s * (1 - f) / (m.fixed ? 4 : 2) : 0;
      tips.position.x = strokes.position.x = shift;
      if (m.fixed && m.at) light.position.x = x(m.at) + shift;
      for (let i = 0; i < m.n; i++) {
        const fresh = m.fixed ? i % (m.n / 2) === m.n / 2 - 1 : i >= growth;
        const left = growth ? fresh ? 1 - f : 0 : Math.max(0, 1 - (age - i * .06) / .16);
        put(rings, x(i + 1) + shift, z(i + 1), .052 + .52 * left ** 2, radius, height, m.circles[i].says ? tones[m.circles[i].says] : cream);
      }
      done(rings);
    }
    if (pulse > 0) {
      pulse = Math.max(0, pulse - dt);
      const flash = Math.sin(2 * Math.PI * pulse);
      for (let i = 0; i < rings.count; i++) {
        const c = m.fixed && m.circles[i]?.says;
        rings.setColorAt(i, new THREE.Color(c ? tones[c] : cream).lerp(tint.set(yellow), flash));
      }
      rings.instanceColor.needsUpdate = true;
    }
    if (flash > 0) flash = Math.max(0, flash - dt);
    if (back.visible) back.scale.setScalar(radius + .09 + .075 * Math.sin(Math.PI * flash / .24));
  }
  function move(a, t) {
    if (a.spring) { light.position.x = x(a.from) + .75 * Math.sin(Math.PI * t); return; }
    const b = m.arrows.find(b => b.from === a.from && b.c === a.c) ?? a, k = smooth(t);
    const [u, v] = point(b, k, true);
    if (a.fresh && trail?.a.from === a.from && trail.a.c === a.c) {
      const margin = a.from === a.to ? .2 : radius / Math.abs(x(a.to) - x(a.from));
      showTrail((k - margin) / (1 - 2 * margin));
    }
    light.position.set(u, .1, v);
  }
  function blink(part) {
    if (m.at && lamps.count) { lamps.setColorAt(0, tint.set(part === 1 ? yellow : tones[m.circles[m.at - 1].says])); lamps.instanceColor.needsUpdate = true; }
    back.material.color.set(part === 2 ? yellow : '#ffffff');
  }
  return { show, update, move, blink, halo, pulse() { flash = .24; }, get depth() { return height; }, mine() { pulse = .5; } };
}
