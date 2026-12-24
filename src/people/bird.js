/* Whoever has wings is a bird all over, as the pigeon of the yard and its grandmother are: an egg of feathers with a breast in front and a
   tail behind, on thin legs, with a wing at each shoulder. Not a body with arms that was painted with feathers.
     BIRDS                 crow owl stork gull pigeon: what each is like, so that it is known from its outline alone
     plumage(x, G) → P     builds the body, the wings, the tail and the legs of person(look) with x.add. x: { add, B, C, look, draws, fan }, as
                           in wear.js. G: what it wears, from plume() there. B gets the measures of the egg (rx, rz, br, T, bulge, armX, armY,
                           armZ), so that whatever is put on a chest sits on this one. P: { joints, wing, sit, necked, down, behind, tuck, girth }:
                           necked: it made a neck. down: the degrees its tail points back. behind: how far the egg reaches behind its
                           middle. tuck: how short the tails of its coat are drawn when it sits (the joint skirt), 0 without a coat.
                           girth: the circle that holds the egg at its shoulders, for whoever walks into it
     rooted(r, P.wing)     hangs the upper end of each wing in the shoulder, once, right after the rig is made
     wings(j, P.wing)      makes the two wings follow the arms from now on, and returns { L(press), R(press) } to do it at once
     ends(P.wing, to)      where a wing really ends that is asked to end at a point: for what is carried with both (wear.js)
     girth(P.wing, y)      [half its width, half its depth, the middle of that] at a height of the chest, in what it wears
     armTo(B, to)          the arm of a pose whose wrist is at a point of the chest: a wing goes where one wants it
   The arm is still there, as joints with nothing on them (arm, fore, hand): a pose is written for an arm, and so is whatever a place does to
   somebody by itself, as the hall puts hands on a desk. A wing is one piece from the shoulder. It points to where the wrist of that arm is,
   and is as long as that is far, down to two thirds: a wing has no elbow, it folds. Hanging, it lies back along the body with its front edge
   turned in round the breast. Stretched out ahead that edge is on top, and raised to the side its face is to you. It is kept out of the
   body, of what is worn on it, of the head, and of whatever else is put into P.wing.round as [x, y, z, radius] (a bag). Only its upper end
   is in there, at the shoulder, whichever way it points: so it grows out of the bird and is not hung beside it.
   What it holds is in the wing, not beside it: the joint prop is the middle of the blade at GRIP of its length, and stays upright. The
   blade is swept back, so a wing that is stretched out ahead or presses something to the breast is turned until that place is where the
   wrist was asked to be: it lies on a desk with its lower edge, and what it holds is where a hand would hold it.
   Clothes go round the breast and the back and stop above the belly, closed on top, the hood lies on the back, and there are no trousers:
   socks and shoes. A coat has two tails below that, cut away in front for the legs and split behind for the tail. Feet are closed underneath. A stork's neck is a piece of its chest, and its head turns on top of it (heads.js). */
import * as THREE from 'three';
import { feathers, fill } from '../engine/paint.js';
import { pose, shape } from '../engine/shapes.js';
import { paint } from '../world/kit.js';
import { RAD, lens, tube } from './form.js';
import { ramp } from './heads.js';

const DARK = '#2a2a34', SLATE = '#4a4a58', WHITE = '#f6f3ea';
const scales = (g, w, h, c, from = 2) => feathers(g, w, h, c, 6, 5, from);
const quills = (g, w, from, to, c, step = 4) => { g.fillStyle = c; for (let x = step / 2; x < w; x += step) g.fillRect(x - .5, from, 1, to - from); };
const belly = (g, w, h, c, rx = .17, ry = .44, y = .6) => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h * y, w * rx, h * ry, 0, 0, Math.PI * 2); g.fill(); };

/* girth: half the width of the egg, in heads. slim: how much narrower than its build it is. deep: its depth against its width. breast: how
   far it stands out in front, rump: how far the end of it lies behind. top: how wide it still is under the head (an owl has no neck).
   neck: heads of neck that show (the stork's own): it stands on the egg, and the head turns on top of it.
   wing: [length, width, how far the tip is swept back], tail: [length and width in heights, degrees it points back from straight down].
   shank: the colour of the bare leg, thin: how thick, bare: how much of it above the knee has no feathers (long legs).
   coat, quill, fan(g, w, h, f, a): the feathers of the body, a wing and the tail, with f the coat and a its paler part, each
   [deep, dark, mid, light]. The top of a picture is the neck, the shoulder, the root. */
export const BIRDS = {
  crow: { girth: .5, deep: 1.08, breast: .5, rump: .5, top: .38, wing: [1.06, .92, 1.25], tail: [.23, .072, 64], shank: '#5e5a68', thin: 1,
    coat(g, w, h, f, a) { fill(g, w, h, f[3], f[2], f[1]); belly(g, w, h, a[1], .13, .36); scales(g, w, h, f[0]); },
    quill(g, w, h, f, a) { fill(g, w, h, f[3], f[2], f[1], f[0]); scales(g, w, h * .46, a[1]); g.fillStyle = f[0]; g.fillRect(0, h * .46, w, 1.6); g.fillRect(0, h * .84, w, h); quills(g, w, h * .5, h, f[0]); },
    fan(g, w, h, f) { fill(g, w, h, f[2], f[1], f[0]); quills(g, w, 2, h, f[0]); } },
  owl: { girth: .6, deep: .94, breast: .45, rump: .3, top: .66, wing: [1.08, 1.12, .6], tail: [.11, .1, 46], shank: '#d9a03a', thin: 1.25,
    coat(g, w, h, f, a) {
      fill(g, w, h, f[3], f[2], f[1]); scales(g, w, h, f[1]); belly(g, w, h, a[2], .2, .5, .56);
      g.fillStyle = f[1]; for (let y = 6, r = 0; y < h - 2; y += 5, r++) for (let x = w / 2 - 9 + (r % 2 ? 3 : 0); x < w / 2 + 10; x += 6) g.fillRect(x, y, 1.6, 3);
    },
    quill(g, w, h, f, a) {
      fill(g, w, h, f[3], f[2], f[1]); g.fillStyle = a[2]; for (let y = 4, r = 0; y < h * .46; y += 5, r++) for (let x = r % 2 ? 1 : 4; x < w; x += 6) g.fillRect(x, y, 2, 2);
      for (let y = h * .5; y < h; y += 5) { g.fillStyle = a[1]; g.fillRect(0, y, w, 2); g.fillStyle = f[0]; g.fillRect(0, y + 2, w, 1); }
    },
    fan(g, w, h, f, a) { fill(g, w, h, f[2], f[1]); for (let y = 3; y < h; y += 4) { g.fillStyle = a[1]; g.fillRect(0, y, w, 1.6); } } },
  stork: { girth: .5, slim: .88, deep: 1.12, breast: .55, rump: .45, top: .36, neck: .55, wing: [1.12, .96, 1.1], tail: [.1, .07, 56], shank: '#d8432a', thin: .74, bare: .66,
    coat(g, w, h, f) { fill(g, w, h, f[3], f[3], f[2]); scales(g, w, h, f[2]); },
    quill(g, w, h, f) { fill(g, w, h, f[3], f[3], f[2]); scales(g, w, h * .44, f[2]); g.fillStyle = DARK; g.fillRect(0, h * .46, w, h); quills(g, w, h * .5, h, SLATE); },
    fan(g, w, h) { fill(g, w, h, DARK, DARK); quills(g, w, 2, h, SLATE); } },
  gull: { girth: .52, deep: 1.16, breast: 1, rump: .5, top: .4, wing: [1.08, .96, 1.3], tail: [.12, .08, 60], shank: '#f0a23a', thin: 1,
    coat(g, w, h, f, a) { fill(g, w, h, f[3], f[3], f[2]); scales(g, w, h, f[2]); g.fillStyle = a[2]; g.fillRect(0, 0, w * .2, h * .62); g.fillRect(w * .8, 0, w * .2, h * .62); },
    quill(g, w, h, f, a) {
      fill(g, w, h, a[3], a[2], a[2]); scales(g, w, h * .5, a[1]); g.fillStyle = f[3]; g.fillRect(0, h * .6, w, 1.6); g.fillStyle = DARK; g.fillRect(0, h * .68, w, h);
      g.fillStyle = f[3]; for (let x = 2; x < w; x += 6) g.fillRect(x, h * .84, 2, 2);
    },
    fan(g, w, h, f, a) { fill(g, w, h, f[3], f[3], f[2]); quills(g, w, 2, h, a[2]); } },
  pigeon: { girth: .52, deep: 1.08, breast: .8, rump: .45, top: .4, wing: [1, 1, 1.1], tail: [.15, .088, 62], shank: '#ee8a63', thin: 1,
    coat(g, w, h, f, a) { fill(g, w, h, f[3], f[2], f[1]); belly(g, w, h, a[2]); scales(g, w, h, f[1]); },
    quill(g, w, h, f) { fill(g, w, h, f[3], f[2], f[2]); scales(g, w, h * .42, f[1]); g.fillStyle = f[0]; g.fillRect(0, h * .44, w, 2.4); g.fillRect(0, h * .58, w, 2.4); g.fillRect(0, h * .78, w, h); quills(g, w, h * .68, h * .78, f[1]); },
    fan(g, w, h, f, a) { fill(g, w, h, f[2], f[2]); g.fillStyle = f[0]; g.fillRect(0, h * .56, w, h * .28); g.fillStyle = a[2]; g.fillRect(0, h * .84, w, h); } }
};

/** The radii and the middle of a stack of rings [y, rx, rz, cx, cz] at a height: [rx, rz, cz], or null above and below it. */
function across(rings, y) {
  if (y < rings[0][0] || y > rings[rings.length - 1][0]) return null;
  let i = 1; while (i + 1 < rings.length && rings[i][0] < y) i++;
  const a = rings[i - 1], b = rings[i], k = (y - a[0]) / (b[0] - a[0] || 1);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[4] + (b[4] - a[4]) * k];
}

export function plumage({ add, B, C, look, draws = [], fan = true }, G) {
  const P = BIRDS[look.species] ?? BIRDS.pigeon, f = C.fur, a = C.alt, { H, S } = B, colours = [...f, ...a, DARK, SLATE, WHITE];
  const feather = (w, h, draw, grain = 8) => paint(w, h, colours, (g, x, y) => draw(g, x, y, f, a), { grain });

  /* ---------- The egg ---------- */
  const A = Math.max(B.rx * 1.08 * (P.slim ?? 1), S * P.girth), D = A * P.deep, T = P.neck ? Math.max(Math.min(B.T, B.headY - P.neck * S), .3 * (H - B.hipY)) : B.T;
  const drop = Math.min(B.thigh * .5, A * .5), bulge = A * .24 * P.breast, back = A * P.rump * .5, wide = Math.min(.94, P.top + .3);
  const egg = [[-drop, A * .4, D * .4, 0, -back], [T * .08, A * .97, D * .95, 0, -back * .3], [T * .56, A * .95, D * .92, 0, bulge],
    [T * .86, A * wide, D * wide * .96, 0, bulge * .4], [T * 1.02, A * P.top, D * P.top, 0, 0]];
  /* a tie, a lanyard or a strap on bare feathers is drawn on them, as on the pigeon of the yard */
  const worn = G.garment ? [] : draws;
  add('chest', tube(egg, 8, { spin: .5 }), paint(64, 40, worn.length ? [...colours, ...G.colours] : colours, (g, w, h) => { P.coat(g, w, h, f, a); for (const d of worn) d(g, w, h, f, a); }, { grain: 8 }));
  /* a long neck grows out of the egg, thick below, with a bend in it, up into the head: it never leaves the body, whatever the head does */
  const necked = !!P.neck && B.headY - T > S * .2;
  if (necked) {
    const up = B.headY + S * .06, n = up - T * .9, r = S * .125;
    add('chest', tube([[T * .9, A * P.top * .92, D * P.top * .9, 0, bulge * .1], [T * .9 + n * .42, r * 1.2, r * 1.26, 0, -S * .035], [up, r, r, 0, B.headZ]], 6, { ends: [false, false] }),
      feather(8, 12, (g, w, h) => fill(g, w, h, f[3], f[3], f[2]), 6));
  }

  /* ---------- What it wears: round the breast and the back, down to a hem above the belly. A coat goes on down past the legs ---------- */
  let tuck = 0;
  const gap = G.garment ? A * .05 + .008 : 0, hem = T * .2, low = across(egg, hem), skin = egg.slice(2).map(([y, rx, rz, cx, cz]) => [y, rx + gap, rz + gap, cx, cz]);
  if (G.garment) {
    add('chest', tube([[hem, (low[0] + gap) * 1.05, (low[1] + gap) * 1.05, 0, low[2]], skin[0], skin[1], [T * 1.04, A * (P.top + .08), D * (P.top + .08), 0, 0]], 8, { spin: .5, ends: [false, true] }), G.garment);
    /* A coat does not go round the legs of a bird: it is cut away in front, where they are, and split behind, where the tail comes out.
       What hangs below its hem is two tails, one at each side, of cloth with a thickness. They have a joint of their own (skirt), at
       the hem: whoever sits draws them up, so that they end where the egg does and not in the seat (tuck, people.js) */
    if (G.tails) {
      const long = hem + drop + B.thigh * G.tails.part * .5, thick = .018, top = [.014, (low[0] + gap) * 1.07, (low[1] + gap) * 1.07, low[2]], end = [-long, (A + gap) * 1.1, (D + gap) * 1.1, -back * .5];
      /* a corner of a tail: `deg` round from the back, `down` of its length below the hem, on its outer or its inner face */
      const at = (deg, down, inner) => { const k = Math.max(0, down), m = i => top[i] + (end[i] - top[i]) * k; return [-Math.sin(deg * RAD) * (m(1) - inner * thick), (down ? m(0) : top[0]) - hem, m(3) - Math.cos(deg * RAD) * (m(2) - inner * thick), deg / 360, 1 - k]; };
      /* each ends in a point, and is cut away to the front: [degrees, how far down] */
      for (const part of [[[22.5, .78], [67.5, 1], [112.5, .2]], [[247.5, .2], [292.5, 1], [337.5, .78]]]) add('skirt', shape(tri => {
        /* a face, turned so that it is seen from the side `out` points to */
        const face = (a, b, c, d, out) => { const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0) { tri(a, b, c); tri(a, c, d); } else { tri(a, c, b); tri(a, d, c); } };
        for (let i = 0; i < 2; i++) {
          const [[g, u], [h, v]] = [part[i], part[i + 1]], mid = (g + h) / 2 * RAD, out = [-Math.sin(mid), 0, -Math.cos(mid)];
          face(at(g, u, 0), at(h, v, 0), at(h, 0, 0), at(g, 0, 0), out); face(at(g, u, 1), at(h, v, 1), at(h, 0, 1), at(g, 0, 1), out.map(c => -c));
          face(at(g, u, 0), at(h, v, 0), at(h, v, 1), at(g, u, 1), [0, -1, 0]);
        }
        for (const [[g, u], turn] of [[part[0], -90], [part[2], 90]]) face(at(g, u, 0), at(g, u, 1), at(g, 0, 1), at(g, 0, 0), [-Math.sin((g + turn) * RAD), 0, -Math.cos((g + turn) * RAD)]);
      }), G.tails.pic);
      tuck = (hem + drop * .8) / long;
    }
    /* the hood lies on the back, a soft bag as wide as the neck, and follows the slope of it */
    if (G.hood) {
      const hi = across(egg, T * .98), lo = across(egg, T * .6), zh = hi[2] - hi[1] - gap, zl = lo[2] - lo[1] - gap;
      add('chest', lens(A * .66, Math.hypot(T * .38, zh - zl) * .4, 8, D * .3, 0), G.hood, pose(0, T * .84, zh + (zl - zh) * .37 - D * .02, Math.PI, 1, -Math.atan2(zh - zl, T * .38)));
    }
  }
  /* what keeps a wing out: the egg in what it wears, and the head on it */
  const solid = [egg[0], G.garment && G.tails ? [hem, (A + gap) * 1.08, (D + gap) * 1.06, 0, low[2]] : [egg[1][0], egg[1][1] + gap, egg[1][2] + gap, 0, egg[1][4]], ...skin, [T * 1.02, A * P.top + gap, D * P.top + gap, 0, 0]];

  /* ---------- Wings: one piece each, from the shoulder to the tips of the feathers ---------- */
  const armY = T * .76, [sx, , sz] = across(egg, armY), reach = B.ua + B.fa + B.hand * .5;
  const len = Math.min(reach * .92, (armY + drop) * 1.3) * P.wing[0], w = len * .29 * P.wing[1], t = w * .3, sweep = w * P.wing[2];
  const blade = tube([[-len, t * .16, w * .13, 0, -sweep], [-len * .66, t * .76, w * .7, 0, -sweep * .5], [-len * .22, t, w, 0, -sweep * .06], [len * .04, t * .6, w * .5, 0, 0]], 6, { ends: [false, true] });
  /* where its middle is at GRIP, behind the straight line from the shoulder: what it holds is there */
  const swept = sweep * (.5 + .5 * (GRIP - .66) / .34);
  const quill = feather(24, 28, P.quill);
  for (const s of ['L', 'R']) add('wing' + s, blade, quill);

  /* ---------- The tail, a fan behind ---------- */
  const [tl, tw, down] = P.tail, l = tl * H, fw = tw * H, rump = across(egg, -drop * .5);
  if (fan) add('tail', tube([[-l, fw * .9, fw * .07], [-l * .7, fw, fw * .12], [0, fw * .46, fw * .3]], 5, { ends: [true, false] }), feather(16, 12, P.fan), pose(0, 0, 0, 0, 1, down * RAD));

  /* ---------- Legs: a drumstick of feathers, a thin shank, and a sock in a shoe or the bare foot ---------- */
  const lr = B.lr, sh = H * .019 * P.thin, bone = ramp(P.shank), fl = B.footL * (G.shod ? 1.12 : 1.1), fwd = B.footW, web = look.species === 'gull' ? 1.6 : 1.2;
  const drum = feather(16, 12, (g, x, y) => { fill(g, x, y, f[3], f[2], f[1]); scales(g, x, y, f[1]); }), shank = paint(8, 8, bone, (g, x, y) => fill(g, x, y, bone[3], bone[2], bone[1]), { grain: 6 });
  const toes = G.shod ? null : paint(24, 12, bone, (g, x, y) => { fill(g, x, y, bone[3], bone[2], bone[1]); g.fillStyle = bone[0]; for (const u of [.3, .5, .7]) g.fillRect(x * u - .6, 0, 1.2, y); }, { grain: 6 });
  for (const s of ['L', 'R']) {
    if (P.bare) add('leg' + s, tube([[-B.thigh, sh * 1.2], [-B.thigh * (1 - P.bare), sh * 1.3]], 4, { ends: [false, false] }), shank);
    add('leg' + s, tube([[-B.thigh * (1 - (P.bare ?? 0)), sh * 1.25], [-B.thigh * .2 * (1 - (P.bare ?? 0)), lr * 1.02]], 5, { ends: [false, false] }), drum);
    add('shin' + s, tube([[-B.shin, sh * .92], [0, sh * 1.12]], 4, { ends: [false, false] }), shank);
    if (G.shod) {
      add('shin' + s, tube([[-B.shin - B.ankle * .2, sh * 1.7], [-B.shin * .54, sh * 1.95]], 5, { ends: [false, false] }), G.sock);
      add('foot' + s, tube([[-B.ankle, fwd, fl * .5, 0, fl * .28], [-B.ankle * .35, fwd * 1.05, fl * .52, 0, fl * .3], [B.ankle * .3, fwd * .7, fl * .3, 0, fl * .08]], 5), G.foot);
    } else add('foot' + s, tube([[-B.ankle, fwd * web, fl * .56, 0, fl * .36], [-B.ankle * .6, fwd * web * .92, fl * .52, 0, fl * .34], [B.ankle * .1, sh * 1.3, sh * 1.3, 0, 0]], 5), toes);
  }

  /* what is put on a chest (wear.js) sits on this one */
  Object.assign(B, { rx: A, rz: D, br: A * Math.max(.8, wide), T, bulge, armX: Math.max(sx, (A + gap) * .9) + t * .4, armY, armZ: sz });
  const joints = fan ? { tail: ['chest', 0, -drop * .5, rump[2] - rump[1] * .7], tip: ['tail', 0, 0, 0] } : {};
  if (tuck) joints.skirt = ['chest', 0, hem, 0];
  for (const [s, side] of [['L', 1], ['R', -1]]) Object.assign(joints, { ['wing' + s]: ['chest', side * B.armX, armY, sz], ['root' + s]: ['wing' + s, 0, 0, 0], ['prop' + s]: ['chest', side * B.armX, armY - len * GRIP, sz - swept] });
  /* how far it reaches: behind its middle, in front of it, and to each side with its wings */
  const behind = D * .95 + back * .3 + gap, ahead = D * .92 + bulge + gap, half = B.armX + t;
  return {
    joints, necked, sit: drop * .9, down, behind, tuck, girth: Math.max(half, ahead),
    wing: { at: [B.armX, armY, sz], root: sx + gap - t * .1 - B.armX, end: -len * .1, ua: B.ua, fa: B.fa, len, wide: w, thick: t, swept, solid, round: [[0, B.headY + S * .5, B.headZ + S * .04, S * .5]] }
  };
}

/* ---------- How a wing follows an arm ---------- */
const BACK = 20 * RAD;   /* a wing that hangs lies back along the body, by so much */
const GRIP = .84;        /* what it holds is so far along it */
const FOLD = .66;        /* and so short it gets when the hand of the arm is near the shoulder: a wing folds */
const WRAP = [Math.sin(26 * RAD), Math.cos(26 * RAD)];   /* how far a wing is turned round the body it lies on */
const SNUG = .5, PRESS = -.5;   /* how much of its thickness its middle keeps off the body: it lies in the feathers. Or presses into them, to hold */
const E = new THREE.Vector3(), W = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m4 = new THREE.Matrix4();
const smooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/* Which way a wing goes whose arm has its wrist at W, seen from the shoulder: into d. Returns how long it is then. */
function turn(M, side, snug = SNUG) {
  const [sx, sy, sz] = M.at, x0 = side * sx, len = M.len * Math.max(FOLD, Math.min(1, W.length() / (M.len * GRIP)));
  d.copy(W).normalize();
  /* hanging, it lies back */
  const hang = Math.max(0, -d.y) ** 2 * BACK, c = Math.cos(hang), sn = Math.sin(hang), y = d.y * c - d.z * sn, z = d.y * sn + d.z * c;
  d.y = y; d.z = z;
  /* out of the body and of the head: whatever part of it is inside is pushed out sideways, and the wing goes there */
  for (let pass = 0; pass < 2; pass++) for (const k of [.36, .6, .84, 1]) {
    p.set(x0, sy, sz).addScaledVector(d, len * k);
    const r = across(M.solid, p.y);
    if (r) {
      const u = p.x / (r[0] + M.thick * snug), v = (p.z - r[2]) / (r[1] + M.thick * snug), q = u * u + v * v;
      if (q < 1) { const g = q < 1e-4 ? 0 : 1 / Math.sqrt(q); if (g) { p.x *= g; p.z = r[2] + (p.z - r[2]) * g; } else p.x = side * (r[0] + M.thick); d.set(p.x - x0, p.y - sy, p.z - sz).normalize(); }
    }
    for (const [hx, hy, hz, hr] of M.round) {
      const far = Math.hypot(p.x - hx, p.y - hy, p.z - hz);
      if (far < hr && far > 1e-4) { p.set(hx + (p.x - hx) * hr / far, hy + (p.y - hy) * hr / far, hz + (p.z - hz) * hr / far); d.set(p.x - x0, p.y - sy, p.z - sz).normalize(); }
    }
  }
  return len;
}

/** Where the left wing really ends if its arm is asked to end at `to`, both [to its left, up, forwards] on the chest: the body may be in the way.
    press: it holds something against the body, and sinks into the feathers there (the habit of wear.js says so too). */
export function ends(M, to, press = false) {
  W.set(to[0] - M.at[0], to[1] - M.at[1], to[2] - M.at[2]);
  const far = W.length(), most = (M.ua + M.fa) * .999;
  if (far > most) W.multiplyScalar(most / far);
  const len = turn(M, 1, press ? PRESS : SNUG) * GRIP;
  return [M.at[0] + d.x * len, M.at[1] + d.y * len, M.at[2] + d.z * len];
}

/** The arm [forwards, out, elbow, 0] of poses.js whose wrist is at `to`, [to its left, up, forwards] on the chest, for the left side: the
    right one takes the same with x the other way round. B: the measures. A wing asked for like this goes where one wants it. */
export function armTo(B, to) {
  const { ua, fa } = B, s = [to[0] - B.armX, to[1] - B.armY, to[2] - B.armZ], far = Math.max(.02, Math.min(Math.hypot(...s), (ua + fa) * .999)), bend = Math.acos(Math.max(-1, Math.min(1, (far * far - ua * ua - fa * fa) / (2 * ua * fa))));
  const P = ua + fa * Math.cos(bend), Q = fa * Math.sin(bend), out = Math.asin(Math.max(-1, Math.min(1, s[0] / P)));
  return [(Math.atan2(s[2], -s[1]) - Math.atan2(Q, P * Math.cos(out))) / RAD, out / RAD, bend / RAD, 0];
}

/** How wide and deep a bird is at a height of its chest, in what it wears: [half its width, half its depth, where the middle of that is]. */
export function girth(M, y) { const s = M.solid; return across(s, Math.max(s[0][0], Math.min(s[s.length - 1][0], y))); }

/** The upper end of each wing follows a joint of its own (root) that stays in the shoulder, whatever the wing does: it grows out of what the bird wears there, and all
    the rest of it lies outside. r: the rig */
export function rooted({ joints, body, line }, M) {
  const names = Object.keys(joints);
  for (const s of ['L', 'R']) {
    const wing = names.indexOf('wing' + s), root = names.indexOf('root' + s), y0 = body.skeleton.boneInverses[wing].elements[13];
    for (const { geometry: { attributes: { position: p, skinIndex: k } } } of [body, line]) for (let i = 0; i < p.count; i++) if (k.getX(i) === wing && p.getY(i) + y0 > M.end) k.setX(i, root);
  }
}

export function wings(j, M) {
  const out = {};
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const wing = j['wing' + s], root = j['root' + s], prop = j['prop' + s], arm = j['arm' + s].quaternion, fore = j['fore' + s].quaternion, was = new Float64Array(9).fill(NaN), [sx, sy, sz] = M.at;
    const aim = (press = false) => {
      /* asked every time the picture is drawn: nothing to do, and nothing made, while the arm has not moved */
      if (was[0] === arm.x && was[1] === arm.y && was[2] === arm.z && was[3] === arm.w && was[4] === fore.x && was[5] === fore.y && was[6] === fore.z && was[7] === fore.w && was[8] === +press) return;
      was[0] = arm.x; was[1] = arm.y; was[2] = arm.z; was[3] = arm.w; was[4] = fore.x; was[5] = fore.y; was[6] = fore.z; was[7] = fore.w; was[8] = +press;
      /* where the wrist of the arm is, seen from the shoulder */
      E.set(0, -M.ua, 0).applyQuaternion(arm); W.set(0, -M.fa, 0).applyQuaternion(fore).applyQuaternion(arm).add(E);
      const len = turn(M, side, press ? PRESS : SNUG);
      /* hanging, its front edge leads and is turned in a little, round the body, so that its face shows from in front too. Stretched out
         ahead, that edge is on top. Raised to the side, its whole face is to you */
      const k = smooth(.26, .66, side * d.x), low = smooth(.45, .95, -d.y), h = (1 - k) * low;
      Y.copy(d).negate(); Z.set(-side * (.6 * k + WRAP[0] * h), 1 - h, WRAP[1] * h); Z.addScaledVector(Y, -Z.dot(Y));
      if (Z.lengthSq() < 1e-6) Z.set(0, 1, 0).addScaledVector(Y, -Y.y);
      Z.normalize();
      /* A wing is swept back, so its middle at GRIP is behind the line it lies on. Stretched out ahead, or holding something to the
         body, it is turned by that much: the place where a hand would be is then where the wrist of the arm is, and not under it */
      const c = M.swept, far = len * GRIP, turnBy = (press ? 1 : (1 - k) * (1 - low)) * Math.asin(Math.min(.7, c / far)), cos = Math.cos(turnBy), sin = Math.sin(turnBy);
      if (turnBy > 1e-4) { p.copy(Y); Y.multiplyScalar(cos).addScaledVector(Z, -sin); Z.multiplyScalar(cos).addScaledVector(p, sin); }
      X.crossVectors(Y, Z);
      wing.quaternion.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); wing.scale.y = len * cos / M.len;
      /* and its upper end stays in the shoulder, whichever way it goes */
      root.position.set(X.x, Y.x / wing.scale.y, Z.x).multiplyScalar(side * M.root);
      /* what it holds is in the middle of the blade there */
      prop.position.set(side * sx, sy, sz).addScaledVector(Y, -far * cos).addScaledVector(Z, -c);
    };
    const usual = wing.updateMatrix;
    wing.updateMatrix = function () { aim(!!was[8]); usual.call(this); };
    out[s] = aim;
  }
  return out;
}
