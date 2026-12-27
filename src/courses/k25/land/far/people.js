/* Everybody who lives in the far country and moves: the machines stand still, the people do not, and so one sees which of the two got stuck (docs/country.md).
   All who live on one side of the hill are one mesh. Five times a second, and only while that side is in the picture, each of them is posed: a few turns for each
   of his six parts, and then his corners go with their part. (On the card it was dearer: a weak computer worked out every pose for every corner in every frame.)

     p.folk(x, z, { act, yaw, long, coat, hat, size, y, small, until, step, draw })     in build() of a place (far/index.js makes the meshes with crowd())
       act     'stand' looks about   'work' bends down to the ground and up again   'wave' with one wing   'sit'   'pull' leans back into a rope
               'push' leans against something, all at the same time   'walk' `long` metres the way of yaw, turns, and comes back   'climb' `long` metres up and down
               'row' a boat of its own with somebody at the oars, `long` metres and back   'goat' feeds, and walks a little   'line' a basket on a rope, `long` metres down and up
               'cloth' what draw(put) makes, and it moves in the wind
       yaw     where he looks or goes, degrees: 0 south, 90 east, 180 north, 270 west       y: his feet, if not on the ground
       small   two pieces and no legs. By itself for whoever is more than 185 m from the hill and from the pier: he is four dots high
       until   a word of lit: he waits for that machine, and is gone when it goes again
     crowd(list, { bake, ground }) → { color, index, corners, box, each, pose(out, time, lit) }     pose writes all corners as they are at that time, x y z after each other.
                                                each: for herd() of engine/sieve.js, where the triangles of each are, his finer parts last, and in which box he stays
   He is a bird in a coat like everybody here: legs, a coat, two wings, a head with a beak, a hat for whoever works in the sun. Five pictures a second. */
import { steps } from '../../../../engine/steps.js';
const TAU = Math.PI * 2, R = Math.PI / 180;
const COAT = ['#b8483e', '#3f6fae', '#f3e2cf', '#54406a', '#d59a3a', '#4f7d6a', '#7d4a52', '#e8a6a0'], HEAD = ['#6a6472', '#f2e8dc', '#8b6a52', '#4d4656', '#c9a27e'], BEAK = '#f0a23c', DARK = '#40323f', STRAW = '#ecc873';
/* which part of him: 0 body, 1 2 legs, 3 4 wings, 5 head */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/** A block that is wider or narrower above: [half width, half depth, z] below and above. */
function taper(put, limb, tint, y0, y1, [a, b, u = 0], [c, d, v = 0], x = 0, lid = true) {
  const l = [[x - a, y0, u + b], [x + a, y0, u + b], [x + a, y0, u - b], [x - a, y0, u - b]], h = [[x - c, y1, v + d], [x + c, y1, v + d], [x + c, y1, v - d], [x - c, y1, v - d]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (c + d < .01) put(limb, tint, l[i], l[j], h[0]); else { put(limb, tint, l[i], l[j], h[j]); put(limb, tint, l[i], h[j], h[i]); } }
  if (lid && c + d > .01) { put(limb, tint, h[0], h[1], h[2]); put(limb, tint, h[0], h[2], h[3]); }
}
function bird(put, { act, small, coat, head, hat }) {
  if (small) { taper(put, 0, coat, 0, 1.25, [.42, .36], [.3, .26], 0, false); taper(put, 5, head, 1.2, 1.8, [.24, .24], [.2, .2]); if (act === 'wave') taper(put, 4, coat, 1, 2.1, [.1, .1], [.14, .1], .4, false); return; }
  const sits = act === 'sit', low = sits ? 0 : .5;
  const { fine } = put;
  if (sits) for (const s of [-1, 1]) taper(fine, 0, BEAK, .06, .2, [.07, .34, .5], [.07, .34, .5], s * .16); else for (const s of [-1, 1]) taper(fine, s < 0 ? 1 : 2, BEAK, 0, .56, [.07, .11, .04], [.07, .07], s * .16, false);
  taper(put, 0, coat, low, low + .45, [.3, .3, .02], [.37, .33, .03], 0, false); taper(put, 0, coat, low + .45, low + .92, [.37, .33, .03], [.2, .19]);
  fine(0, DARK, [-.16, low + .34, -.24], [0, low + .06, -.72], [.16, low + .34, -.24]);   /* his tail */ fine(0, DARK, [.16, low + .34, -.24], [0, low + .06, -.72], [-.16, low + .34, -.24]);
  for (const s of [-1, 1]) taper(act === 'wave' && s > 0 ? put : fine, s < 0 ? 3 : 4, coat, low + .12, low + .86, [.05, .13, .06], [.07, .12], s * .4);
  taper(put, 5, head, low + .88, low + 1.32, [.19, .19, .02], [.15, .15, .02]);
  { const y = low + 1.08, q = [[-.08, y - .06, .2], [.08, y - .06, .2], [.08, y + .07, .2], [-.08, y + .07, .2]], t = [0, y - .05, .46]; for (let i = 0; i < 4; i++) fine(5, BEAK, q[i], q[(i + 1) % 4], t); }
  if (hat) { const y = low + 1.26, q = [[-.42, y, .42], [.42, y, .42], [.42, y, -.42], [-.42, y, -.42]]; put(5, STRAW, q[0], q[1], q[2]); put(5, STRAW, q[0], q[2], q[3]); fine(5, '#b98d4a', q[2], q[1], q[0]); fine(5, '#b98d4a', q[3], q[2], q[0]); taper(put, 5, STRAW, y, y + .2, [.2, .2], [.15, .15]); }
  if (act === 'work') { taper(put, 4, '#7d5a42', -.28, 1.9, [.035, .035, .34], [.035, .035, .2], .4, false); taper(put, 4, DARK, -.28, -.2, [.05, .2, .5], [.05, .2, .5], .4); }
}
function things(put, o) {
  if (o.act === 'row') {
    const l = [[0, 2.5], [.72, 1], [.8, -.6], [.55, -1.9]], q = (s, [a, b], y) => [s * a, y, b];
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const f = [q(s, l[i].map((v, k) => k ? v : v * .7), -.15), q(s, l[i + 1].map((v, k) => k ? v : v * .7), -.15), q(s, l[i + 1], .5 + (i === 2 ? .06 : 0)), q(s, l[i], i ? .5 : .74)]; if (s < 0) f.reverse(); put(0, i % 2 ? '#fff3e4' : '#f3e2d2', f[0], f[1], f[2]); put(0, '#fff3e4', f[0], f[2], f[3]); const g = [f[3], f[2], [f[2][0] * .82, .34, f[2][2]], [f[3][0] * .82, .34, f[3][2]]]; put(0, o.coat, ...(s > 0 ? [g[0], g[1], g[2]] : [g[2], g[1], g[0]])); put(0, '#a97852', ...(s > 0 ? [g[0], g[2], g[3]] : [g[3], g[2], g[0]])); }
    put(0, '#e2cdb8', [-.55, .5, -1.9], [.55, .5, -1.9], [.38, -.15, -1.9]); put(0, '#e2cdb8', [-.55, .5, -1.9], [.38, -.15, -1.9], [-.38, -.15, -1.9]);
    const sit = to => (_, tint, ...v) => to(0, tint, ...v.map(([x, y, z]) => [x, y + .3, -z - .2])); bird(Object.assign(sit(put), { fine: sit(put.fine) }), { ...o, act: 'sit' });   /* he looks where he comes from, as one does who rows */
    for (const s of [-1, 1]) { const v = (t, w) => [s * (.5 + t * 2.1), .72 - t * .82, .1 + w]; for (const k of [1, -1]) { const f = [v(0, -.05), v(1, -.14), v(1, .14), v(0, .05)]; if (k < 0) f.reverse(); put(s < 0 ? 3 : 4, '#c79a6a', f[0], f[1], f[2]); put(s < 0 ? 3 : 4, '#c79a6a', f[0], f[2], f[3]); } }
  } else if (o.act === 'goat') { taper(put, 0, o.coat, .42, .98, [.24, .5], [.2, .46]); for (const s of [-1, 1]) for (const z of [-1, 1]) taper(put.fine, s * z < 0 ? 1 : 2, DARK, 0, .5, [.06, .06, z * .34], [.06, .06, z * .34], s * .14, false); taper(put, 5, o.head, .8, 1.24, [.12, .2, .66], [.1, .14, .6]); for (const s of [-1, 1]) put.fine(5, DARK, [s * .1, 1.2, .56], [s * .05, 1.2, .6], [s * .16, 1.5, .34]); }
  else if (o.act === 'cloth') o.draw(put);
  else { taper(put, 0, '#b07a48', -1.3, 0, [.7, .7], [1, 1]); taper(put, 0, '#d9694a', 0, .5, [.8, .8], [.2, .2]); const w = .32; put([0, 0, 1], DARK, [-w, .3, 0], [w, .3, 0], [w, .4, 0]); put([0, 1, 1], DARK, [-w, .3, 0], [w, .4, 0], [-w, .4, 0]); }   /* the rope is held at limb 1 and drawn out */
}

/** Everybody of one side. */
export function crowd(list, o) { return steps(gathered(list, o)); }
/** The same, a few of them at a time, for whoever builds a place while somebody plays next door. */
export function* gathered(list, { bake, ground }) {
  const color = [], index = [], body = [], part = [], all = [], each = [], box = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
  for (const [n, who] of list.entries()) { if (n && !(n % 8)) yield; one(who, n); }
  function one({ x, z, y = ground(x, z), act = 'stand', yaw = 0, long = 0, coat, head, hat = act === 'work', size = 1.25, small = Math.min(Math.hypot(x - 80, z), Math.hypot(x + 60, z)) > 185, until = '', step, draw }, n) {
    const k = Math.abs(Math.sin(x * 12.9 + z * 78.2 + n) * 43758.5) % 1, a = yaw * R, s = size * (.94 + k * .14), runs = act === 'walk' || act === 'goat', rise = runs && long ? (ground(x + Math.sin(a) * long, z + Math.cos(a) * long) - ground(x, z)) / long : 0;
    const known = new Map(), from = part.length, first = index.length, later = [], into = list => (limb, tint, ...v) => {
      const [p, q, r] = v, e = q.map((b, i) => b - p[i]), f = r.map((b, i) => b - p[i]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...m) || 1, u = m.map(b => b / l);
      const light = bake([u[0] * Math.cos(a) + u[2] * Math.sin(a), u[1], -u[0] * Math.sin(a) + u[2] * Math.cos(a)]), t = rgb(tint).map((b, i) => b * light[i]);
      v.forEach((b, i) => { const w = limb[i] ?? limb, key = [w, ...b, ...t].map(c => Math.round(c * 200)).join(); let at = known.get(key); if (at === undefined) { known.set(key, at = part.length); part.push(w); body.push(...b.map(c => c * s)); color.push(...t); } list.push(at); });
    }, put = Object.assign(into(index), { fine: into(later) });   /* fine: what is less than a third of a metre wide of him. It comes after the rest, and where that is less than a dot it is left out (engine/sieve.js) */
    (act === 'row' || act === 'goat' || act === 'line' || act === 'cloth' ? things : bird)(put, { act, small, coat: coat ?? COAT[Math.floor(k * 97) % COAT.length], head: head ?? HEAD[Math.floor(k * 31) % HEAD.length], hat, draw });
    const own = index.length - first; for (const i of later) index.push(i);
    const o = { x, y, z, act, yaw: a, long, s, until, rise, phase: step ?? k * 7, from, to: part.length }; all.push(o);
    /* the box he never leaves: as far as he reaches with a hoe or his furthest corner is (an oar, the edge of a sheet), and as far as he walks, climbs or is let down. test/sieve.test.js */
    let wide = 1.8 * s, deep = -.6 * s, tall = 2.3 * s; for (let i = from; i < part.length; i++) { const [a, b, d] = [body[i * 3], body[i * 3 + 1], body[i * 3 + 2]]; wide = Math.max(wide, Math.hypot(a, d)); deep = Math.min(deep, b); tall = Math.max(tall, b); }
    const far = wide + .7 + (runs || act === 'row' ? long : 0), up = act === 'climb' ? long : 0, down = act === 'line' ? long : 0;
    const low = [x - far, y + deep - down + Math.min(0, rise * long), z - far], high = [x + far, y + tall + up + Math.max(0, rise * long), z + far];
    low.forEach((v, i) => { box[i * 2] = Math.min(box[i * 2], v); }); high.forEach((v, i) => { box[i * 2 + 1] = Math.max(box[i * 2 + 1], v); }); each.push({ from: first, mid: first + own, to: index.length, wide: .3 * s, box: [...low, ...high] });
  }
  const M = Array.from({ length: 6 }, () => new Float64Array(12));
  return { color, index, corners: part.length, box, each, pose(out, time, lit = {}) { const t = Math.floor(time * 5) / 5; for (const o of all) if (!o.until || !lit[o.until]) place(o, t, M, out, body, part); else for (let i = o.from; i < o.to; i++) { out[i * 3] = o.x; out[i * 3 + 1] = o.y; out[i * 3 + 2] = o.z; } } };
}

/* A part of him is a matrix of three rows and four columns. Leaning back turns z and y about [z0, y0], a wing goes up when x and y turn about [x0, y0], a head looks round about its neck. */
const still = m => { m.fill(0); m[0] = m[5] = m[10] = 1; };
const row = (m, a, b, c, s, u, v) => { for (let i = 0; i < 4; i++) { const p = m[a + i] - (i === 3 ? u : 0), q = m[b + i] - (i === 3 ? v : 0); m[a + i] = c * p - s * q + (i === 3 ? u : 0); m[b + i] = s * p + c * q + (i === 3 ? v : 0); } };
const lean = (m, a, z0, y0) => row(m, 8, 4, Math.cos(a), Math.sin(a), z0, y0), lift = (m, a, x0, y0) => row(m, 0, 4, Math.cos(a), Math.sin(a), x0, y0), spin = (m, a) => row(m, 0, 8, Math.cos(a), Math.sin(a), 0, 0);
const wrap = (d, l) => ((d % l) + l) % l;
function place(o, t, M, out, body, part) {
  const { act, long: L, s, phase: p } = o, sway = Math.floor(t * 5 + p) % 2 ? 1 : -1; let yaw = o.yaw, gz = 0, gy = 0, own = 0; M.forEach(still);
  const [trunk, left, right, wingL, wingR, head] = M;
  if (act === 'stand') { const l = Math.sin(t * .5 + p * 3); if (Math.abs(l) > .3) yaw += .5 * Math.floor(l * 1.99); spin(head, .5 * Math.sin(t * .9 + p)); }
  else if (act === 'work') { const w = Math.max(0, Math.sin(t * 2.6 + p * 2)); for (const m of [wingL, wingR]) lean(m, .5 - w, .1, 1.35 * s); for (const m of [trunk, wingL, wingR, head]) lean(m, -.16 - .62 * w, 0, .55 * s); }
  else if (act === 'wave') lift(wingR, 2.3 + .5 * Math.sin(t * 7 + p), .36 * s, 1.3 * s);
  else if (act === 'sit') spin(head, .6 * Math.sin(t * .7 + p * 2));
  else if (act === 'pull') { const w = .5 + .5 * Math.sin(t * 2.2 + p); for (const m of [wingL, wingR]) lean(m, 1.5, 0, 1.3 * s); for (const m of M) lean(m, .16 + .3 * w, 0, 0); gz = -.35 * w; }
  else if (act === 'push') { const w = .5 + .5 * Math.sin(t * 1.9); for (const m of [wingL, wingR]) lean(m, 1.4, .1 * s, 1.2 * s); for (const m of [trunk, wingL, wingR, head]) lean(m, -.4 - .22 * w, 0, .1); gz = .4 * w; }
  else if (act === 'walk') { const d = wrap(t * 1.25 + p * 9, 2 * L), back = d > L, at = back ? 2 * L - d : d; if (back) yaw += Math.PI; gz = back ? -at : at; gy = at * o.rise + (sway > 0 ? .04 * s : 0); lean(left, .5 * sway, 0, .56 * s); lean(right, -.5 * sway, 0, .56 * s); lean(wingL, -.4 * sway, 0, 1.3 * s); lean(wingR, .4 * sway, 0, 1.3 * s); }
  else if (act === 'climb') { const d = wrap(t * .8 + p * 9, 2 * L); gy = d > L ? 2 * L - d : d; left[7] = .08 * sway; right[7] = -.08 * sway; lean(wingL, 2.6 - .35 * sway, 0, 1.3 * s); lean(wingR, 2.6 + .35 * sway, 0, 1.3 * s); }
  else if (act === 'row') { const d = wrap(t * .75 + p * 9, 2 * L), back = d > L, w = Math.sin(t * 2.4 + p) * .45, u = Math.max(0, Math.cos(t * 2.4 + p)) * .25; if (back) yaw += Math.PI; gz = back ? d - 2 * L : d; gy = .05 * Math.sin(t * 1.7 + p); wingL[8] = w; wingR[8] = -w; wingL[4] = -u; wingR[4] = u; }
  else if (act === 'goat') { const d = wrap(t * .3 + p * 3, 2 * L), back = d > L, at = back ? 2 * L - d : d; if (back) yaw += Math.PI; gz = back ? -at : at; gy = at * o.rise; lean(left, .12 * sway, 0, .5 * s); lean(right, -.12 * sway, 0, .5 * s); if ((t * .06 + p) % 1 < .5) lean(head, -.9, .45 * s, .85 * s); }
  else if (act === 'line') trunk[7] = -L * (.5 - .5 * Math.cos(t * .22 + p));
  else own = 1;
  /* Pushing the bus or hauling on the rope, they lean from the ankles. Keep both soles planted
     as the hips move forward and back, even in this picture of a leg with no knee. */
  if (act === 'push' || act === 'pull') {
    left[9] += gz / (.56 * s); left[11] -= gz; right[9] = left[9]; right[11] = left[11];
  }
  const c = Math.cos(yaw), n = Math.sin(yaw);
  for (let i = o.from; i < o.to; i++) {
    const m = M[part[i]], k = i * 3, a = body[k], b = body[k + 1], d = body[k + 2], x = m[0] * a + m[1] * b + m[2] * d + m[3], y = m[4] * a + m[5] * b + m[6] * d + m[7]; let z = m[8] * a + m[9] * b + m[10] * d + m[11] + gz;
    if (own) z += (.12 + .1 * Math.sin(t * 2.3 + a * .7 + b * .5)) * Math.min(3, -b);
    out[k] = x * c + z * n + o.x; out[k + 1] = y + gy + o.y; out[k + 2] = z * c - x * n + o.z;
  }
}
