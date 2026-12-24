/* The edge of the land against the sky, as somebody sees it from one place: the line that a hand draws who draws the mountains. It is read from what
   stands there now, so it is right whatever is built at the horizon, and nothing here has to know what that is.

     ridge(meshes, eye, { yaw, side, floor, off }) → up(yaw)     how high the land reaches in that direction, in metres up for every metre away from the eye.
                    Angles as everywhere: 0 south, π/2 east. Only what lies within `side` degrees (90) of `yaw` is read, and beyond that its ends hold on
          meshes    each with geometry { attributes: { position }, index } and matrix, as a THREE.Mesh has them. eye: { x, y, z } in the same metres
          floor     how high it is where there is no land: 0, the horizon
          off       a list that hears what was taken off: { yaw, wide, high } in degrees

   The edge is the upper side of all the triangles. Triangles that share corners are one piece. A piece that spans WIDE degrees or more is land: hills, ranges,
   a bridge from hill to hill. A smaller one belongs to the land as long as it lies on it, as a wood or a field does. If it stands up from it, narrow and
   high, it is a tower, a mill, a house or a tree, and if there is sky under it, the arm of a crane or a cabin on its rope. That is taken off, and what is
   left there is the land behind it, not a guess.
   Plain arithmetic, once, some milliseconds. test/ridge.test.js makes its own mountains for it. */

const TURN = Math.PI * 2, N = 2880, HALF = N / 2;   /* the circle in eighths of a degree: in the middle of a sharp picture that is a step for every dot and a half */
const WIDE = 20 / 360 * N, TALL = .45;              /* TALL: what rises over the land by more than this part of its own width stands on it */
const turned = d => d > HALF ? d - N : d <= -HALF ? d + N : d;

export function ridge(meshes, eye, { yaw = 0, side = 90, floor = 0, off = null } = {}) {
  const S = Math.min(HALF - 1, Math.ceil(side / 360 * N)), middle = Math.round(yaw / TURN * N), size = 2 * S + 1, up = new Float64Array(size).fill(floor);
  const SIN = up.map((_, k) => Math.sin((k - S + middle) / N * TURN)), COS = up.map((_, k) => Math.cos((k - S + middle) / N * TURN));
  /* Whole meshes behind his back are not even opened. */
  const before = ({ geometry: { boundingSphere: b }, matrix: { elements: e } }) => { if (!b) return true; const { x, y, z } = b.center, dx = e[0] * x + e[4] * y + e[8] * z + e[12] - eye.x, dz = e[2] * x + e[6] * y + e[10] * z + e[14] - eye.z, d = Math.hypot(dx, dz); return d <= b.radius || Math.abs(turned(turned(Math.atan2(dx, dz) / TURN * N - middle))) < S + Math.asin(b.radius / d) / TURN * N; };
  const lists = meshes.filter(before).map(({ geometry: { attributes: { position }, index }, matrix }) => ({ p: position.array, idx: index?.array ?? null, e: matrix.elements, base: 0 })), count = lists.reduce((n, l) => n + l.p.length / 3, 0);

  /* Every corner as the eye has it: x and z away, y higher, D its direction in steps from the first one that is read. one: the first corner at the same place. */
  const X = new Float64Array(count), Y = new Float64Array(count), Z = new Float64Array(count), D = new Float64Array(count), one = new Int32Array(count);
  const room = 2 ** Math.ceil(Math.log2(count * 2 + 2)), table = new Int32Array(room).fill(-1);
  let n = 0;
  for (const l of lists) {
    const { p, e } = l; l.base = n;
    for (let i = 0; i < p.length; i += 3, n++) {
      const a = p[i], b = p[i + 1], c = p[i + 2], x = X[n] = e[0] * a + e[4] * b + e[8] * c + e[12] - eye.x, y = Y[n] = e[1] * a + e[5] * b + e[9] * c + e[13] - eye.y, z = Z[n] = e[2] * a + e[6] * b + e[10] * c + e[14] - eye.z;
      D[n] = turned(turned(Math.atan2(x, z) / TURN * N - middle)) + S;
      let h = Math.imul(Math.imul(Math.round(x * 16), 0x9e3779b1) ^ Math.round(y * 16), 0x85ebca6b) ^ Math.round(z * 16); h = Math.imul(h ^ h >>> 15, 0x9e3779b1);
      for (let s = (h ^ h >>> 13) & room - 1; ; s = s + 1 & room - 1) { const o = table[s]; if (o < 0) { table[s] = one[n] = n; break; } if (Math.abs(X[o] - x) + Math.abs(Y[o] - y) + Math.abs(Z[o] - z) < .02) { one[n] = o; break; } }
    }
  }
  /* The pieces, how far each goes to both sides (one that goes round behind the eye is wide in any case), and how high. */
  const of = one.slice(), root = i => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; };
  const each = fn => { for (const { p, idx, base } of lists) for (let t = 0, m = idx ? idx.length : p.length / 3; t < m; t += 3) if (idx) fn(base + idx[t], base + idx[t + 1], base + idx[t + 2]); else fn(base + t, base + t + 1, base + t + 2); };
  each((a, b, c) => { const r = root(a); of[root(b)] = r; of[root(c)] = r; });
  const lo = new Float64Array(count).fill(Infinity), hi = new Float64Array(count).fill(-Infinity), top = new Float64Array(count).fill(-Infinity);
  for (let i = 0; i < count; i++) { const r = root(i), h = Y[i] / Math.sqrt(X[i] * X[i] + Z[i] * Z[i]); lo[r] = Math.min(lo[r], D[i]); hi[r] = Math.max(hi[r], D[i]); top[r] = Math.max(top[r], h); }

  /** One edge of a triangle, drawn into `to`, whose first step is `first`: what is higher stays. low: the same for what is lower. Seen from the eye a straight edge is A sin + B cos. */
  function edge(i, j, to, first, low) {
    const flat = Z[i] * X[j] - X[i] * Z[j], a = D[i], b = D[j];
    if (!flat || b - a > HALF || a - b > HALF) return;   /* straight away from the eye, or behind it */
    const A = (Z[i] * Y[j] - Y[i] * Z[j]) / flat, B = (Y[i] * X[j] - X[i] * Y[j]) / flat, last = Math.min(first + to.length - 1, Math.floor(a > b ? a : b));
    for (let k = Math.max(first, Math.ceil(a > b ? b : a)); k <= last; k++) { const h = A * SIN[k] + B * COS[k]; if (h > to[k - first]) to[k - first] = h; if (low && h < low[k - first]) low[k - first] = h; }
  }
  const draw = (a, b, c, to, first, low) => { edge(a, b, to, first, low); edge(b, c, to, first, low); edge(c, a, to, first, low); };
  each((a, b, c) => { const r = root(a); if (hi[r] - lo[r] >= WIDE && lo[r] < size && hi[r] >= 0) draw(a, b, c, up, 0); });

  /* What is smaller, each by itself, as far as it is higher than the lowest land behind it. */
  const own = new Map(), lies = [];
  each((a, b, c) => {
    const r = root(a); if (hi[r] - lo[r] >= WIDE || lo[r] >= size || hi[r] < 0) return;
    let o = own.get(r);
    if (o === undefined) {
      const first = Math.max(0, Math.ceil(lo[r])), last = Math.min(size - 1, Math.floor(hi[r])); let least = Infinity;
      for (let k = first; k <= last; k++) if (up[k] < least) least = up[k];
      own.set(r, o = least < top[r] ? { first, to: new Float64Array(last - first + 1).fill(-Infinity), low: new Float64Array(last - first + 1).fill(Infinity) } : null);
    }
    if (o) draw(a, b, c, o.to, o.first, o.low);
  });
  for (const [r, o] of own) {
    if (!o) continue;
    const wide = hi[r] - lo[r]; let high = 0, air = 0;
    for (let k = 0; k < o.to.length; k++) { const land = up[o.first + k]; high = Math.max(high, (Math.atan(o.to[k]) - Math.atan(land)) / TURN * N); if (o.low[k] < Infinity) air += o.low[k] > land ? 1 : -1; }
    if (high > TALL * wide || air > 0) off?.push({ yaw: ((lo[r] + hi[r]) / 2 - S + middle) / N * 360, wide: wide / N * 360, high: high / N * 360 }); else if (high > 0) lies.push(o);
  }
  for (const { first, to } of lies) for (let k = 0; k < to.length; k++) if (to[k] > up[first + k]) up[first + k] = to[k];

  return yaw => { const k = Math.max(0, Math.min(size - 1, turned((yaw / TURN * N - middle) % N) + S)), i = Math.min(size - 2, Math.floor(k)); return up[i] + (up[i + 1] - up[i]) * (k - i); };
}
