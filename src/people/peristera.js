/* What only Γιαγιά Περιστέρα wears and carries, the same sitting in the yard and on her feet in the country (docs/world.md):
   a knitted shawl that hangs in a point behind and in two ends in front, pinned with a small cog; a canvas apron over a long skirt;
   the belt of her trade, with a spanner and a screwdriver in its pouch; her hair in a knot with two spare needles through it; rolled
   socks and slippers with a pompom. And her knitting, which is drawn only while she knits.
     OUTFIT    { peristera: { before(x), make(x) } }, for EXTRA in wear.js. x: what an extra gets (people.js)
     STRIPES   the colours of the scarf, one for each region that is done
   The model gets work(n): the scarf has n stripes, 0 to 5. It is as long as it has got. */
import * as THREE from 'three';
import { fill } from '../engine/paint.js';
import { pose, shape } from '../engine/shapes.js';
import { INK } from '../engine/ink.js';
import { crate, paint } from '../world/kit.js';
import { TAU, lens, slab, tube } from './form.js';
import { ramp } from './heads.js';

export const STRIPES = ['#f08a6c', '#e8b030', '#9a6ac8', '#7cc4e8', '#2f4f9a'];
const PLUM = ramp('#7d44aa'), LILAC = '#c79ae8', CREAM = ramp('#f3e6c8'), SKIRT = ramp('#4a3274'), CANVAS = ramp('#e2ae48'), LEATHER = ramp('#8a5429');
const GOLD = '#f2c230', STEEL = ramp('#cfd4de'), RED = ramp('#e8472c'), WOOL = '#f6ecd2', HAIR = ramp('#e4e1ea'), YARN = ramp('#d8321f');
const cloth = (w, h, colours, draw, grain = 8) => paint(w, h, colours, draw, { grain });
const FIRST = 3;   /* the rows she had before the first stripe, in stripes */

/** A cape round the shoulders. rings: [y, rx, rz, cx, cz] from the hem up. hang(a) → metres the hem hangs lower at `a` of the way
    round: 0 is the back, .5 the front. */
function cape(rings, sides, hang) {
  const n = rings.length - 1, P = rings.map(([y, rx, rz = rx, cx = 0, cz = 0], j) => Array.from({ length: sides + 1 }, (_, i) => {
    const a = i / sides, g = a * TAU;
    return [cx - Math.sin(g) * rx, y - (j ? 0 : hang(a % 1)), cz - Math.cos(g) * rz, a, j / n];
  }));
  return shape(tri => { for (let j = 0; j < n; j++) for (let i = 0; i < sides; i++) { tri(P[j][i], P[j][i + 1], P[j + 1][i + 1]); tri(P[j][i], P[j + 1][i + 1], P[j + 1][i]); } });
}
/** A needle: a point, a shaft and a knob. It lies along y, the point at 0. */
const needle = (long, r = .009) => tube([[0, 0], [long - .055, r], [long - .03, r * 3.2], [long, 0]], 3);

const P = {};
function pictures() {
  if (P.shawl) return P;
  P.blouse = cloth(64, 40, [...CREAM, ...CANVAS, ...PLUM, ...LEATHER, GOLD, INK], (g, w, h) => {
    fill(g, w, h, CREAM[3], CREAM[2], CREAM[2], CREAM[1]);
    g.fillStyle = PLUM[2]; for (let y = 3; y < h; y += 6) for (let x = (y % 12 ? 2 : 6); x < w; x += 8) g.fillRect(x, y, 1.4, 1.4);
    /* the bib of the apron, and its straps over the shoulders */
    g.fillStyle = CANVAS[2]; g.fillRect(w / 2 - 12, 13, 24, h); g.fillRect(w / 2 - 12, 0, 3, 14); g.fillRect(w / 2 + 9, 0, 3, 14);
    g.fillStyle = CANVAS[3]; g.fillRect(w / 2 - 12, 13, 24, 1.6);
    g.fillStyle = CANVAS[0]; for (let y = 16; y < h; y += 3) { g.fillRect(w / 2 - 11, y, 1, 1.6); g.fillRect(w / 2 + 10, y, 1, 1.6); }
    /* her belt, with its buckle */
    g.fillStyle = LEATHER[3]; g.fillRect(0, h - 9, w, 9); g.fillStyle = LEATHER[1]; g.fillRect(0, h - 9, w, 1.4); g.fillRect(0, h - 1.6, w, 1.6);
    g.fillStyle = GOLD; g.fillRect(w / 2 - 3, h - 9, 6, 9); g.fillStyle = LEATHER[0]; g.fillRect(w / 2 - 1.2, h - 7, 2.4, 5);
  });
  P.shawl = cloth(72, 24, [...PLUM, LILAC, ...CREAM], (g, w, h) => {
    fill(g, w, h, PLUM[3], PLUM[2], PLUM[2], PLUM[1]);
    g.strokeStyle = LILAC; g.lineWidth = 1.2; for (const y of [5, 10, 15]) { g.beginPath(); for (let x = 0; x <= w; x += 3) g.lineTo(x, y + (x / 3 % 2 ? 1.5 : -1.5)); g.stroke(); }
    /* the border, and the fringe that hangs from it */
    g.fillStyle = PLUM[0]; g.fillRect(0, h - 5.4, w, 1); g.fillStyle = CREAM[3]; g.fillRect(0, h - 4.4, w, 1.8); g.fillStyle = CREAM[2]; for (let x = 0; x < w; x += 3) g.fillRect(x, h - 2.6, 1.6, 2.6);
  });
  P.skirt = cloth(80, 32, [...SKIRT, ...CANVAS, LILAC, INK, '#7a5a34'], (g, w, h) => {
    fill(g, w, h, SKIRT[3], SKIRT[2], SKIRT[2], SKIRT[1]);
    g.fillStyle = SKIRT[1]; for (let x = 4; x < w; x += 8) g.fillRect(x - .6, 6, 1.2, h);
    g.fillStyle = LILAC; for (let y = 5; y < h - 5; y += 6) for (let x = (y % 12 ? 0 : 4); x < w; x += 8) g.fillRect(x + 1, y, 1.4, 1.4);
    g.fillRect(0, h - 4, w, 1.4);
    /* the apron: canvas with a stitched edge, round at its corners, and what the workshop left on it */
    g.fillStyle = CANVAS[2]; g.beginPath(); g.roundRect(w / 2 - 13, -4, 26, h - 3, 5); g.fill();
    g.fillStyle = CANVAS[3]; g.fillRect(w / 2 - 11, 0, 22, 3);
    g.strokeStyle = CANVAS[0]; g.lineWidth = 1; g.setLineDash([2, 1.6]); g.beginPath(); g.roundRect(w / 2 - 11, -4, 22, h - 7, 4); g.stroke(); g.setLineDash([]);
    g.fillStyle = CANVAS[1]; g.fillRect(w / 2 - 7, 9, 14, 1.2); g.fillRect(w / 2 - 7, 9, 1.2, 9); g.fillRect(w / 2 + 5.8, 9, 1.2, 9); g.fillRect(w / 2 - 7, 17, 14, 1.2);
    g.fillStyle = '#7a5a34'; g.fillRect(w / 2 + 6, 21, 3, 2); g.fillRect(w / 2 - 9, 5, 2, 1.6);
  });
  P.pouch = cloth(16, 12, [...LEATHER, GOLD], (g, w, h) => { fill(g, w, h, LEATHER[3], LEATHER[2], LEATHER[1]); g.fillStyle = LEATHER[0]; g.fillRect(0, 3.4, w, 1.2); g.fillStyle = GOLD; for (let x = 2; x < w; x += 4) g.fillRect(x, 5.4, 1.4, 1.4); }, 7);
  /* a spanner: the dark gap between its jaws is paint, and at this size nobody can tell */
  P.spanner = cloth(16, 24, [...STEEL, INK], (g, w, h) => { fill(g, w, h, STEEL[3], STEEL[2], STEEL[1]); g.fillStyle = STEEL[3]; g.fillRect(1, 0, 2, h); g.fillRect(9, 0, 2, h); g.fillStyle = INK; g.fillRect(w * .5 - 1.6, 0, 3.2, 5.4); g.fillRect(w - 1.6, 0, 1.6, 5.4); g.fillRect(0, 0, 1.6, 5.4); }, 4);
  P.driver = cloth(8, 12, [...RED, GOLD], (g, w, h) => { fill(g, w, h, RED[3], RED[2], RED[1]); g.fillStyle = GOLD; g.fillRect(0, 3, w, 2); g.fillStyle = RED[0]; g.fillRect(0, h - 2, w, 2); }, 4);
  P.cog = cloth(8, 8, [GOLD, '#a8741a', '#fff0a8'], (g, w, h) => { g.fillStyle = '#a8741a'; g.fillRect(0, 0, w, h); g.fillStyle = GOLD; g.beginPath(); g.arc(4, 4, 3.4, 0, TAU); g.fill(); g.fillStyle = '#a8741a'; g.beginPath(); g.arc(4, 4, 1.3, 0, TAU); g.fill(); g.fillStyle = '#fff0a8'; g.fillRect(2, 1.4, 2, 1); }, 0);
  P.bun = cloth(24, 12, [...HAIR, '#9a95ac'], (g, w, h) => { fill(g, w, h, HAIR[3], HAIR[2], HAIR[2]); g.strokeStyle = '#9a95ac'; g.lineWidth = 1; for (let x = -4; x < w; x += 4) { g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 5, h / 2, x + 2, 0); g.stroke(); } }, 5);
  const pin = (name, c) => { P[name] = cloth(4, 24, [...STEEL, ...c], (g, w, h) => { fill(g, w, h, STEEL[3], STEEL[2]); g.fillStyle = c[2]; g.fillRect(0, 0, w, 5); g.fillStyle = c[3]; g.fillRect(0, 1, 1.4, 2); }, 3); };
  pin('pinA', RED); pin('pinB', ramp(GOLD));
  P.sock = cloth(16, 12, ['#f0a23a', '#e8861e', '#b8641a', ...CREAM, RED[2]], (g, w, h) => {
    fill(g, w, h, '#f0a23a', '#e8861e', '#b8641a');
    g.fillStyle = CREAM[3]; g.fillRect(0, 5, w, h); g.fillStyle = CREAM[1]; g.fillRect(0, 5, w, 1.2); for (let x = 1; x < w; x += 3) g.fillRect(x, 7, 1, h); g.fillStyle = RED[2]; g.fillRect(0, 7.4, w, 1.2);
  }, 6);
  P.pom = cloth(8, 8, [WOOL, '#d9c9a0', '#ffffff'], (g, w, h) => fill(g, w, h, '#ffffff', WOOL, '#d9c9a0'), 12);
  /* The scarf in all its lengths, side by side: the first rows are red, as her grandchild's tie is, then a stripe for each region.
     What was knitted first hangs lowest. */
  P.scarf = paint(96, 60, [...STRIPES, ...STRIPES.map(c => ramp(c)[1]), WOOL, YARN[2], YARN[1]], (g, w, h) => {
    for (let n = 0; n <= 5; n++) {
      const x = n * 16, rows = n + 1, unit = h / (n + FIRST);
      for (let r = 0; r < rows; r++) {
        const c = r === rows - 1 ? null : STRIPES[n - 1 - r], y = r * unit, each = c ? unit : unit * FIRST;
        g.fillStyle = c ?? YARN[2]; g.fillRect(x, y, 16, each + 1);
        g.fillStyle = c ? ramp(c)[1] : YARN[1]; for (let yy = y + 2; yy < y + each - 1; yy += 3) for (let xx = x + (Math.round(yy) % 2 ? 1 : 3); xx < x + 15; xx += 4) g.fillRect(xx, yy, 2, 1);
        if (!c) { g.fillStyle = WOOL; g.fillRect(x, y + each - 4.4, 16, 1.6); g.fillRect(x, y + each * .4, 16, 1.2); }
      }
      g.fillStyle = WOOL; for (let xx = x; xx < x + 16; xx += 2) g.fillRect(xx, 0, 1, 1.6);   /* the stitches on the needle */
    }
  }, { grain: 4 });
  return P;
}

const M = new THREE.Vector3(), R = new THREE.Vector3(), LONG = .74, SQUAT = .36;

export const OUTFIT = { peristera: {
  before(x) {
    const p = pictures(), { B } = x;
    Object.assign(x.own, { torso: true, skirt: true, thigh: true, shin: p.sock });
    Object.assign(x.joints, { skirt: ['hips', 0, 0, 0], work: [null, 0, B.hipY, B.rz * 1.5], tick: ['work', 0, 0, 0], scarf: ['work', 0, 0, 0] });
    x.work = ['knit', 'give'];
  },
  make(x) {
    const p = pictures(), { B, add, k } = x, { T, rx, rz, br, bulge, S } = B, len = B.thigh + B.shin * .22, hip = Math.PI * .2;
    /* ---------- From the neck to the hem ---------- */
    /* what the shawl hides of her is not there: the blouse ends inside it, and her belt is the lowest part of it */
    add('chest', tube([[-.02, rx * 1.07, rz * 1.07, 0, bulge * .5], [T * .2, rx * 1.04, rz * 1.04, 0, bulge], [T * .6, rx * .9, rz * .9, 0, bulge * .6]], 10, { spin: .5, ends: [false, false] }), p.blouse);
    add('skirt', tube([[-len, rx * 1.26, rz * 1.3], [-len * .45, rx * 1.17, rz * 1.2, 0, bulge * .3], [.03, rx * .98, rz * .98, 0, bulge * .5]], 10, { spin: .5, ends: [false, false], warp: (i, j) => j ? 1 : i % 2 ? 1.05 : .96 }), p.skirt);
    /* her trade, at her right hip: the pouch hangs from the belt, and the tools stand in it */
    const at = (dx, y, out, lean = 0, roll = 0) => pose(-Math.sin(hip) * rx * out + dx, y, Math.cos(hip) * rz * out + dx * .7, -hip, 1, lean, roll);
    add('chest', slab(.16, .14, .07, { taper: 1.12 }), p.pouch, at(0, -.14, 1.22, -.1));
    add('chest', tube([[0, .017, .009], [.17, .017, .009], [.25, .052, .01]], 4, { spin: .5, ends: [false, true] }), p.spanner, at(.035, -.06, 1.26, -.06, -.16));
    add('chest', tube([[0, .021], [.1, .024]], 4, { ends: [false, true] }), p.driver, at(-.04, -.03, 1.27, -.1, .12));
    /* ---------- The shawl ---------- */
    const wide = Math.max(br, rx), hang = a => .16 * Math.max(0, 1 - Math.min(a, 1 - a) / .14) + .12 * Math.max(0, 1 - Math.abs(Math.abs(a - .5) - .1) / .07);
    add('chest', cape([[T * .44, wide * 1.2, rz * 1.26, 0, bulge * .6], [T * .62, wide * 1.13, rz * 1.16, 0, bulge * .4], [T * .82, br * 1.1, br * .98], [T * 1.02, br * .6, br * .58]], 10, hang), p.shawl);
    add('chest', lens(.04, .04, 4, .018, .004), p.cog, pose(0, T * .9, br * .84, 0, 1, -.6, Math.PI / 4));
    /* ---------- Her head: the knot, and the spare needles through it ---------- */
    const top = k.skin.at(0, .9).p, knot = [0, top[1] + S * .05, top[2] - S * .02];
    add('head', tube([[-S * .18, 0], [-S * .05, S * .26], [S * .12, S * .22], [S * .21, 0]], 5), p.bun, pose(...knot, 0, 1, -.7));
    for (const s of [1, -1]) add('head', needle(S * 1.05), s > 0 ? p.pinA : p.pinB, pose(knot[0] - s * S * .22, knot[1] - S * .15, knot[2] + s * S * .03, 0, 1, -.26 * s - .12, -s * .62));
    /* ---------- Her feet ---------- */
    for (const s of ['L', 'R']) add('foot' + s, tube([[0, 0], [.03, .036], [.06, 0]], 4), p.pom, pose(0, -B.ankle * .15, B.footL * .34));
    /* ---------- The knitting: one needle carries the rows, the other goes through them ---------- */
    x.late('work', needle(.4, .008), p.pinA, pose(.12, -.06, 0, 0, 1, 0, .95));
    x.late('tick', needle(.4, .008), p.pinB, pose(-.12, -.06, .015, 0, 1, 0, -.95));
    x.late('scarf', crate(-.14, .14, -LONG, 0, -.008, .008, { Z: [0, 0, 1 / 6, 1], z: [1 / 6, 0, 0, 1], all: [.02, 0, .04, 1] }), p.scarf, pose(0, .0, 0));

    let rows = 0;
    x.after.push((j, s, name, extra, root) => {
      /* sitting, the skirt lies round her on the seat */
      const sit = Math.max(0, Math.min(1, s.sit));
      j.skirt.scale.set(1 + .06 * sit, 1 - (1 - SQUAT) * sit, 1 - .06 * sit);
      if (!x.work.includes(name)) return;
      /* the work is between her hands, and hangs straight down whatever they do. While one hand is busy, the other has it */
      root.updateMatrixWorld(true);
      M.setFromMatrixPosition(j.propR.matrixWorld);
      if (name === 'knit') M.add(R.setFromMatrixPosition(j.propL.matrixWorld)).multiplyScalar(.5);
      root.worldToLocal(M);
      j.work.position.copy(M); j.work.position.y += .05; if (name !== 'knit') j.work.position.x += .08;
      /* one needle goes in and out of the other */
      j.tick.rotation.z = name === 'knit' ? (s.aL[3] - 44) * .03 : 0; j.tick.position.y = name === 'knit' ? (s.aL[3] - 44) * .004 : 0;
      j.scarf.rotation.x = -.12; j.scarf.scale.y = (FIRST + rows) / (FIRST + 5);
    });
    x.ready = r => {
      /* The scarf is one piece: its picture moves along to the one with that many stripes. */
      const i = Object.keys(r.joints).indexOf('scarf'), uv = r.body.geometry.attributes.uv, skin = r.body.geometry.attributes.skinIndex, own = [];
      for (let v = 0; v < uv.count; v++) if (skin.getX(v) === i) own.push([v, uv.getX(v)]);
      const step = Math.max(...own.map(o => o[1])) - Math.min(...own.map(o => o[1]));
      return { work(n) { rows = Math.max(0, Math.min(5, Math.round(n))); for (const [v, u] of own) uv.setX(v, u + rows * step); uv.needsUpdate = true; } };
    };
  }
} };
