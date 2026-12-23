/* The bag of the pigeon: a strap across its chest with a bronze pigeon for a buckle, a leather pouch behind its left hip, where whoever
   plays always sees it, and in it a corner for every envelope that is left. They are ordinary parts of the pigeon (pigeon.js), the last
   ones, so the bag costs no object of its own: with n envelopes only the first of its triangles are drawn.
     pouch()      [[shape, picture], …] around its own middle, mouth up, front towards +z. The last ENVELOPES of them are the envelopes
     bagParts()   the same on the pigeon, with the strap and the buckle, in the axes of its torso */
import { fill, paint } from '../engine/paint.js';
import { placed, pose, shape } from '../engine/shapes.js';
import { crate } from '../world/kit.js';

const TAU = Math.PI * 2, ALL = [0, 0, 1, 1];
/* The body it goes round: rings of the torso in pigeon.js, and how that leans. */
const BODY = [[-.62, .03], [-.52, .17, .13], [-.3, .33, .29], [-.05, .44, .41], [.18, .46, .45], [.38, .38, .38], [.52, .24, .24]], LEANS = pose(0, .3, 0, 0, 1, .62);
function girth(y) {
  const i = Math.max(1, BODY.findIndex(r => r[0] > y)), a = BODY[i - 1], b = BODY[i], k = (y - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, (a[2] ?? a[1]) + ((b[2] ?? b[1]) - (a[2] ?? a[1])) * k];
}
/* The strap goes round the body in a slanted loop: over the right shoulder, under the left wing. a: 0 behind, TAU / 4 to its right. */
const HIGH = .3, LOW = -.2, SHOULDER = TAU * .3;
const height = a => (HIGH + LOW) / 2 + (HIGH - LOW) / 2 * Math.cos(a - SHOULDER);
const point = (a, dy, out) => { const y = height(a) + dy, [rx, rz] = girth(y); return [-Math.sin(a) * (rx + out), y, -Math.cos(a) * (rz + out)]; };
const strap = () => shape(tri => {
  const n = 20, W = .05;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 1) / n * TAU, u = i % 2, v = 1 - u;
    const p = [[a, -W, .03, u, 0], [b, -W, .03, v, 0], [b, W, .03, v, 1], [a, W, .03, u, 1]].map(([t, dy, out, s, r]) => [...point(t, dy, out), s, r]);
    tri(p[0], p[1], p[2]); tri(p[0], p[2], p[3]);
  }
});

const leather = ['#4a2a16', '#6b3f20', '#8a5429', '#a86c36', '#c68b4c'];
const art = () => ({
  strap: paint(12, 6, leather, (g, w, h) => { fill(g, w, h, '#a86c36', '#8a5429', '#6b3f20'); g.fillStyle = '#c68b4c'; g.fillRect(0, 1, w, .8); g.fillRect(0, h - 1.8, w, .8); }, { grain: 8 }),
  front: paint(30, 22, leather, (g, w, h) => {
    fill(g, w, h, '#a86c36', '#8a5429', '#6b3f20');
    /* The flap, folded back so that the envelopes stick out. */
    g.fillStyle = '#4a2a16'; g.fillRect(0, h * .42, w, 1.2); g.fillStyle = '#c68b4c'; g.fillRect(1, 1, w - 2, .9);
    for (let x = 2; x < w - 1; x += 3) g.fillRect(x, h - 2.6, 1.4, .8);
    g.fillStyle = '#4a2a16'; g.fillRect(0, h - 1.2, w, 1.2);
  }, { grain: 10 }),
  side: paint(8, 22, leather, (g, w, h) => fill(g, w, h, '#8a5429', '#6b3f20', '#4a2a16'), { grain: 8 }),
  bronze: paint(12, 12, ['#6b4312', '#a9701f', '#d99a35', '#ffd98a'], (g, w, h) => { fill(g, w, h, '#ffd98a', '#d99a35', '#a9701f'); }, { grain: 10 }),
  paper: paint(8, 10, ['#c9ab74', '#fff6df', '#ffffff'], (g, w, h) => { g.fillStyle = '#fff6df'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9ab74'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h * .75); g.lineTo(w / 2, h * .35); g.lineTo(w, h * .75); g.stroke(); }, { grain: 4 }),
  wax: paint(6, 6, ['#a81f16', '#d8321f', '#f58a6a'], (g, w, h) => fill(g, w, h, '#f58a6a', '#d8321f', '#a81f16'))
});

/* The buckle: a small pigeon seen from its side, in one flat piece that stands out from the strap. */
const OUTLINE = [[-.13, -.01], [-.05, -.07], [.05, -.07], [.1, -.01], [.155, .035], [.1, .085], [.055, .07], [.02, .01], [-.06, .02], [-.14, .055]];
const buckle = () => shape(tri => {
  const D = .035, v = (p, z) => [p[0], p[1], z, (p[0] + .16) / .32, (p[1] + .1) / .2], n = OUTLINE.length, mid = [0, -.025];
  OUTLINE.forEach((p, i) => { const q = OUTLINE[(i + 1) % n]; tri(v(mid, D * 1.5), v(p, D), v(q, D)); tri(v(p, 0), v(q, 0), v(q, D)); tri(v(p, 0), v(q, D), v(p, D)); });
}, { flat: true });

/* An envelope standing in the bag, of which only the upper part shows. */
const letter = (x, z, tall, w, turn) => placed(crate(-w / 2, w / 2, -.04, tall, -.006, .006, { Z: ALL, z: ALL, Y: ALL }), pose(x, 0, z, 0, 1, 0, turn));

export const ENVELOPES = 12;
const W = .29, H = .4, D = .085, MOUTH = H / 2 - .02;
let pictures = null;

export function pouch() {
  const P = pictures ??= art(), parts = [
    [crate(-W, W, -H / 2, H / 2, D - .02, D, { all: ALL }), P.front],
    [crate(-W, W, -H / 2, H / 2 - .05, -D, D - .02, { x: ALL, X: ALL, y: ALL, z: ALL }), P.side],
    /* The thirteenth, apart from the rest, and its wax. */
    [letter(W - .07, .045, MOUTH + .2, .13, -.12), P.paper],
    [placed(crate(-.045, .045, -.045, .045, 0, .02, { all: ALL }), pose(W - .085, MOUTH + .09, .05, 0, 1, 0, .78)), P.wax]
  ];
  /* Two rows of six. The back row stands higher, and the first to leave is the last one drawn. */
  for (let i = 0; i < ENVELOPES; i++) {
    const back = i < 6, k = i % 6;
    parts.push([letter(-W + .055 + k * .078, back ? -.05 : 0, MOUTH + (back ? .23 : .13) + .025 * ((i * 5) % 3 - 1), .115, .09 * ((i * 7) % 3 - 1)), P.paper]);
  }
  return parts;
}

export function bagParts() {
  const all = pouch(), P = pictures, chest = point(TAU * .41, 0, .035);
  /* Where the pouch hangs, and which way it faces: outwards, behind the left hip. */
  const hang = pose(.4, -.05, -.38, Math.PI - .66, 1, -.1);
  return [
    [placed(strap(), LEANS), P.strap],
    [placed(placed(buckle(), pose(chest[0], chest[1], chest[2], -.57, 1.4, 0, .45)), LEANS), P.bronze],
    ...all.map(([s, picture]) => [placed(s, hang), picture])
  ];
}
