/* Heads: one recipe for each animal, and one for the only human, all made of the same pieces, so that all of them can blink, frown, talk and look at you.
     SPECIES            the names
     head(kind, o)      builds it. o: { S: metres for one head, C: colours, look, add(joint, shape, picture, matrix), base: where the head
                        joint is, seen from the chest }. Returns { joints, eyes, earK, open, tail, hands, feet, body, most }
   A recipe counts in heads: the skull is 1 high, stands on the head joint, and looks along +z. Its left is +x.
   The face is a picture of 96 × 48 wrapped round the skull, most of it in front (form.js, spread).
   A joint of a head hangs on the head: [x, y, z]. One that hangs on another joint of it says so: ['hair', x, y, z] (people.js). */
import { fill } from '../engine/paint.js';
import { pose, shape } from '../engine/shapes.js';
import { INK } from '../engine/ink.js';
import { mix, paint, tones } from '../world/kit.js';
import { RAD, TAU, disc, lens, slab, spread, stick, tube } from './form.js';
import { colour, miss } from './names.js';

const W = 96, H = 48, MOUTH = '#4a1220', TONGUE = '#e2708c', TOOTH = '#f6f0dc';
export const ramp = c => tones(colour(c), .56, .78, 1, 1.2);
/** What look.marks may hold. */
export const MARKS = ['bags', 'blush', 'freckles', 'scar', 'patch'];

/* What every recipe starts from. fur, alt: the coat and the paler part of it. eye: the ball. nose. beak: for birds.
   tail, hands, feet: what the body grows (people.js). hands 'wing': a bird, whose whole body is made by bird.js, where each has its own
   outline. lids, frown: the face at rest. open: how far the jaw drops, in degrees.
   perch: for a long face with its eyes at its sides, how many heads along the muzzle its glasses sit (wear.js).
   most: how many triangles it may have with all it wears (people.js). */
const BASE = { fur: '#c98a4b', alt: '#f1e6d2', eye: '#fbf8ee', nose: '#2a1c18', tail: null, hands: 'paw', feet: 'paw', lids: .16, frown: 0, open: 24, body: null, perch: 0, most: 700 };

function kit(o, R) {
  const { S, C, add } = o, u = v => v * S, scaled = rings => rings.map(r => r.map(u));
  const k = { C, S, eyes: [], joints: {}, earK: [0, 0], draw: [], skin: null, perch: R.perch };
  const fx = a => spread(.5 + a) * W, fy = v => (1 - v) * H;

  /** rings: [y, rx, rz, cx, cz]. The face is painted when everything else is known. spin 0: an edge runs down the middle of the face, and not a flat panel. */
  k.skull = (rings, { sides = 10, warp, shut = false, spin = .5 } = {}) => { k.skin = tube(scaled(rings), sides, { face: true, spin, ends: [shut, true], warp }); k.top = rings[rings.length - 1][0]; };
  k.face = draw => k.draw.push(draw);

  /** A muzzle or a beak: rings [z, rx, ry, cx, cy] forwards from (y, z), tipped down by pitch degrees.
      top: its colours. nose: how much of its length the nose takes, from the tip, and on top only unless `whole`. */
  k.snout = (y, z, pitch, rings, { sides = 6, spin = .5, top = C.alt, tip = R.nose, nose = .3, whole = false, draw, joint = 'head', warp } = {}) => {
    k.muzzle = [y, z, pitch, rings[0][2] ?? rings[0][1], rings];
    const pic = paint(24, 16, [...top, tip, mix(tip, '#ffffff', .35), INK, TOOTH], (g, w, h) => {
      fill(g, w, h, top[2], top[2], top[3]);
      g.fillStyle = top[1]; g.fillRect(0, 0, w * .26, h); g.fillRect(w * .74, 0, w * .26, h);
      /* the nose sits on top of the tip only: any wider and it reads as an open mouth */
      if (nose) { g.fillStyle = tip; whole ? g.fillRect(0, 0, w, h * nose) : g.fillRect(w * .4, 0, w * .2, h * nose); g.fillStyle = mix(tip, '#ffffff', .35); g.fillRect(w * .44, 1, w * .08, 1); }
      draw?.(g, w, h);
    }, { grain: 6 });
    add(joint, tube(scaled(rings), sides, { axis: 'z', ends: [false, true], spin, warp }), pic, pose(0, u(y), u(z), 0, 1, pitch * RAD));
    /* under the nose: where a moustache goes */
    const [lz, , ry, , cy = 0] = rings[rings.length - 1], ly = cy - ry * .6, c = Math.cos(pitch * RAD), s = Math.sin(pitch * RAD);
    k.lip = [0, u(y + ly * c - lz * s), u(z + ly * s + lz * c)];
  };

  /** The lower jaw: it hangs under the muzzle, or at: [y, z, pitch]. Its top is the inside of the mouth. teeth: how many show. */
  k.jaw = (rings, { sides = 6, spin = .5, skin = C.alt, teeth = 0, tongue = true, at = null, low = .7 } = {}) => {
    const [my, mz, tip, deep, upper] = k.muzzle ?? [0, 0, 0, 0], drop = deep * low;
    const [y, z, pitch] = at ?? [my - drop * Math.cos(tip * RAD), mz - drop * Math.sin(tip * RAD), tip];
    /* A shut mouth is shut: the lower lip is lifted to meet the upper one all the way to the tip. */
    const under = at => { let i = 1; while (i + 1 < upper.length && upper[i][0] < at) i++; const [z0, , r0, , c0 = 0] = upper[i - 1], [z1, , r1, , c1 = 0] = upper[i], f = Math.max(0, Math.min(1, (at - z0) / (z1 - z0))); return c0 - r0 + (c1 - r1 - c0 + r0) * f; };
    if (!at) rings = rings.map(([rz, rx, ry, cx = 0, cy = 0], i) => [rz, rx, ry, cx, i ? Math.max(cy, under(rz) + drop - ry + .015) : cy]);
    const pic = paint(24, 16, [...skin, MOUTH, TONGUE, TOOTH, INK], (g, w, h) => {
      fill(g, w, h, skin[1], skin[2], skin[2]);
      g.fillStyle = MOUTH; g.fillRect(w * .39, h * .4, w * .22, h); g.fillRect(w * .37, 0, 1.2, h); g.fillRect(w * .63 - 1.2, 0, 1.2, h);
      if (tongue) { g.fillStyle = TONGUE; g.beginPath(); g.ellipse(w / 2, h * .74, w * .08, h * .3, 0, 0, TAU); g.fill(); }
      g.fillStyle = TOOTH; for (let i = 0; i < teeth; i++) g.fillRect(w * (.4 + .2 * (i + .5) / teeth) - 1, 0, 2, 3.4);
    }, { grain: 6 });
    k.joints.jaw = [0, u(y), u(z)];
    add('jaw', tube(scaled(rings), sides, { axis: 'z', ends: [false, true], spin }), pic, pose(0, 0, 0, 0, 1, pitch * RAD));
  };

  /** Two eyes. a: how far round from the nose (.25 is the side of the head). v: how far up the skull. r, ry: size.
      front: 0 flat on the skin, 1 straight ahead. pupil: its size in eyes, px and py squeeze it into a slit or a bar.
      slant: degrees, outer corners up. lid: colour. at: [x, y, z, nx, ny, nz] of the left eye instead of a and v.
      socket: a colour. An eye that is turned ahead stands off a round head at its outer edge: this closes it behind, in feathers, so
      that nobody looks into the back of it. bulge: how far the ball and its lid stand out, 1 as usual. An eye at the side of a head
      is on its outline when it is seen half from in front: flatter, it is a part of that outline and not a tuft on it. flush: it lies flat
      on one side of the skull, which is wide enough for all of it, and close: nobody sees it from behind. */
  k.eye = ({ a = .1, v = .6, r = .1, ry = r, front = .45, down = 0, pupil = .46, px = 1, py = 1, white = R.eye, slant = 0, lid = C.fur[1], at = null, shine = true, socket = null, bulge = 1, flush = false }) => {
    const ball = paint(16, 16, [white, mix(white, '#3a2a4a', .28), INK, '#ffffff'], (g, w, h) => {
      g.fillStyle = INK; g.fillRect(0, 0, w, h);
      g.fillStyle = mix(white, '#3a2a4a', .28); g.beginPath(); g.arc(8, 8, 6.4, 0, TAU); g.fill();
      g.fillStyle = white; g.beginPath(); g.arc(8, 8.9, 6, 0, TAU); g.fill();
    }, { grain: 3, after: g => { if (!pupil && shine) { g.fillStyle = '#ffffff'; g.fillRect(5, 4, 2, 2); } } });
    const dot = paint(8, 8, [INK, '#ffffff'], (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); }, { grain: 0, after: g => { g.fillStyle = '#ffffff'; g.fillRect(2, 1, 2, 2); } });
    const cover = paint(16, 16, [lid, mix(lid, INK, .45), INK], (g, w, h) => { fill(g, w, h, lid, lid, mix(lid, INK, .45)); g.fillStyle = INK; g.fillRect(0, h - 3.4, w, 3.4); }, { grain: 5 });
    for (const side of [1, -1]) {
      const s = side > 0 ? 'L' : 'R', spot = at ? { p: [u(at[0]) * side, u(at[1]), u(at[2])], n: [at[3] * side, at[4], at[5]] } : k.skin.at(.5 + side * a, v);
      const m = stick(spot, u(flush ? .004 : .012), { front, down, turn: side * slant * RAD }), e = m.elements, turn = m.clone().setPosition(0, 0, 0);
      const c = [e[12], e[13], e[14]], X = [e[0], e[1], e[2]], Y = [e[4], e[5], e[6]], Z = [e[8], e[9], e[10]];
      add('head', disc(u(r), u(ry), 8, u(r * .22 * bulge)), ball, m);
      if (socket) add('head', disc(u(r * 1.05), u(ry * 1.05), 8), k.plain(socket, 8, 8), m.clone().multiply(pose(0, 0, -u(.004), Math.PI)));
      if (pupil) add('pup' + s, disc(u(r * pupil * px), u(ry * pupil * py), 6), dot, turn.clone().setPosition(Z[0] * u(r * .27 * bulge), Z[1] * u(r * .27 * bulge), Z[2] * u(r * .27 * bulge)));
      add('lid' + s, disc(u(r * 1.1), u(ry * 1.1), 8, u(r * .3 * bulge)), cover, turn.clone().setPosition(...Z.map(z => z * u(r * (flush ? .06 : .1)))));
      k.joints['pup' + s] = k.joints['lid' + s] = c;
      k.eyes.push({ s, side, c, X, Y, Z, r: u(ry), room: u(r * (1 - pupil * px) * .8), a: at ? null : side * a, v });
    }
  };

  /** Two ears on joints of their own. shape(side) → a shape that grows from the joint. rest: [rx, ry, rz] for the left one.
      move: [forwards, outwards] when they prick up, in radians. */
  k.ears = (a, v, shape, picture, { rest = [0, 0, 0], move = [.25, .3], at = null } = {}) => {
    for (const side of [1, -1]) {
      const s = side > 0 ? 'L' : 'R', p = at ? [u(at[0]) * side, u(at[1]), u(at[2])] : k.skin.at(.5 + side * a, v).p;
      k.joints['ear' + s] = p;
      add('ear' + s, shape(side), picture, pose(0, 0, 0, rest[1] * side, 1, rest[0], rest[2] * side));
    }
    k.earK = move;
  };
  k.leaf = (h, w, d = w * .35, sides = 4) => () => tube(scaled([[-.04, w * .7, d], [h * .45, w, d], [h, w * .12, d * .3]]), sides, { ends: [false, true] });
  k.inner = (fur = C.fur, inside = '#e8a0a8') => paint(16, 16, [...fur, inside, mix(inside, INK, .3)], (g, w, h) => {
    fill(g, w, h, fur[3], fur[2], fur[1]);
    g.fillStyle = mix(inside, INK, .3); g.beginPath(); g.moveTo(w * .28, h); g.lineTo(w * .5, 1); g.lineTo(w * .72, h); g.fill();
    g.fillStyle = inside; g.beginPath(); g.moveTo(w * .36, h); g.lineTo(w * .5, 4); g.lineTo(w * .64, h); g.fill();
  }, { grain: 6 });
  /** Two brows on joints of their own, so that they move with the mood (people.js). a, v: where on the skull. w, h: half their size.
      tilt: degrees, outer ends down. */
  k.brow = (a, v, w, h, colour, tilt = 0) => {
    const pic = k.plain(colour, 8, 8);
    for (const side of [1, -1]) {
      const s = side > 0 ? 'L' : 'R', m = stick(k.skin.at(.5 + side * a, v), u(.03), { front: .4, turn: -side * tilt * RAD }), e = m.elements;
      k.joints['brow' + s] = [e[12], e[13], e[14]];
      add('brow' + s, lens(u(w), u(h), 4, u(.04), u(.012)), pic, m.clone().setPosition(0, 0, 0));
    }
  };
  k.plain = (c, w = 12, h = 12) => { const t = Array.isArray(c) ? c : ramp(c); return paint(w, h, t, (g, a, b) => fill(g, a, b, t[3], t[2], t[1]), { grain: 7 }); };
  /** Anything else, counted in heads. */
  k.put = (joint, shape, picture, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(joint, shape, picture, pose(u(x), u(y), u(z), ry, 1, rx, rz));
  k.both = (joint, shape, picture, x, y, z, rx = 0, ry = 0, rz = 0) => { for (const s of [1, -1]) k.put(joint, shape(s), picture, x * s, y, z, rx, ry * s, rz * s); };
  k.cone = (h, r, sides = 4, lean = 0, bend = 0) => tube(scaled([[0, r, r], [h * .5, r * .62, r * .62, bend * .4, lean * .4], [h, r * .06, r * .06, bend, lean]]), sides, { ends: [false, true] });
  k.tube = (rings, sides, opt) => tube(scaled(rings), sides, opt);
  k.fx = fx; k.fy = fy; k.u = u;

  k.finish = () => {
    const f = C.fur, marks = [o.look.marks ?? []].flat();
    const pic = paint(W, H, [...f, ...C.alt, INK, '#ffffff', '#e8799b', '#6a5a78', ...(R.colours ?? []), ...(k.colours ?? [])], (g, w, h) => {
      fill(g, w, h, f[3], f[2], f[2], f[1]);
      for (const d of k.draw) d(g, fx, fy, w, h);
      /* a shadow where each eye sits, so that it is set into the head and not stuck on it. clean: a face of flat paint, where every shade is put on purpose */
      if (!k.clean) for (const e of k.eyes) if (e.a !== null) { g.fillStyle = f[0]; g.globalAlpha = .55; g.beginPath(); g.ellipse(fx(e.a), fy(e.v) + 1, e.r / S * 62, e.r / S * 50, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
      const eyes = k.eyes.filter(e => e.a !== null);
      for (const e of eyes) {
        const x = fx(e.a), y = fy(e.v), r = e.r / S * 48;
        if (marks.includes('bags')) { g.strokeStyle = '#6a5a78'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y + 1, r + 2.6, .5, Math.PI - .5); g.stroke(); }
        if (marks.includes('blush')) { g.fillStyle = '#e8799b'; g.globalAlpha = .7; g.beginPath(); g.ellipse(x + e.side * 5, y + r + 5, 4.5, 2.4, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
        if (marks.includes('freckles')) { g.fillStyle = f[0]; for (const [dx, dy] of [[2, 3], [5, 5], [7, 2.6], [4, 7.4]]) g.fillRect(x + e.side * dx - .6, y + r + dy, 1.3, 1.3); }
        if (marks.includes('scar') && e.side > 0) { g.strokeStyle = '#e8799b'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 3, y - r - 5); g.lineTo(x + 4, y + r + 6); g.stroke(); }
      }
      if (marks.includes('patch') && eyes[0]) { g.fillStyle = C.alt[2]; g.beginPath(); g.ellipse(fx(eyes[0].a) + 2, fy(eyes[0].v) - 1, 11, 12, .3, 0, TAU); g.fill(); }
    }, { grain: 9 });
    add('head', k.skin, pic);
  };
  return k;
}

/* ---------- The animals ---------- */
/* Each: what it is like (over BASE), and make(k, C, look), which puts the head together. */
const stripes = (g, fx, fy, colour, list) => { g.fillStyle = colour; for (const [a, v, len, wide = 1.6] of list) { g.beginPath(); g.moveTo(fx(a) - wide, fy(v)); g.lineTo(fx(a) + wide, fy(v)); g.lineTo(fx(a), fy(v) + len); g.fill(); } };
const whiskers = (g, fx, fy, v, colour = '#ffffff') => { g.strokeStyle = colour; g.lineWidth = .8; for (const s of [-1, 1]) for (const d of [-3, 0, 3]) { g.beginPath(); g.moveTo(fx(s * .07), fy(v)); g.lineTo(fx(s * .2), fy(v) + d); g.stroke(); } };
const muzzle = (g, fx, fy, colour, v = .3, rx = 15, ry = 9) => { g.fillStyle = colour; g.beginPath(); g.ellipse(fx(0), fy(v), rx, ry, 0, 0, TAU); g.fill(); };

/* A patch of the lower face for a head whose face is two planes: from the line of the mouth down, `wide` of the way round to each side. on(a, v): a point of the skin, seen from the jaw. */
const chin = (on, top, wide) => shape(tri => {   /* two faces, as the skin under it has */
  const row = v => [-wide, 0, wide].map((a, i) => [...on(a, v), i / 2, v === top ? 1 : 0]), [a, b, c] = row(top), [d, e, f] = row(top - .12);
  tri(d, e, b); tri(d, b, a); tri(e, f, c); tri(e, c, b);
});

/* Hair as a drawing has it: a shell over the skull whose lower edge is cut into locks, all one piece. rim, top: two rings of points round the head, [x, y, z], the lower one first, both from the back of
   the head round by its right. tip: the top of the shell. locks[i]: where the lock that hangs between rim[i] and rim[i + 1] ends, or nothing where the hair is drawn back and lies close. under(p): that
   point of the rim on the skin, where a lock begins beneath the shell: so each lock is a wedge, closed, with a black line round it. */
const shell = (rim, top, tip, locks, under) => shape(tri => {
  const n = rim.length, at = (p, i, v) => [...p, i / n, v];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = at(rim[i], i, .4), b = at(rim[j], i + 1, .4), c = at(top[j], i + 1, .8), d = at(top[i], i, .8);
    tri(a, b, c); tri(a, c, d); tri(d, c, at(tip, i + .5, 1));
    if (!locks[i]) continue;
    const t = at(locks[i], i + .5, 0), qa = at(under(rim[i]), i, .4), qb = at(under(rim[j]), i + 1, .4);
    tri(b, a, t); tri(qa, qb, t); tri(a, qa, t); tri(qb, b, t);
  }
});
/* One lock by itself: a blade from `from` to its point at `to`, `wide` to each side and `deep` through where it begins, lifted by `bow` half way along. out: the way off the head there. */
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const blade = (from, to, out, wide, deep, bow = 0) => shape(tri => {
  const d = to.map((v, i) => v - from[i]), t = unit(d), lean = out[0] * t[0] + out[1] * t[1] + out[2] * t[2], o = unit(out.map((v, i) => v - t[i] * lean)), s = [o[1] * t[2] - o[2] * t[1], o[2] * t[0] - o[0] * t[2], o[0] * t[1] - o[1] * t[0]];
  const ring = (along, w, h, lift, v) => [[w, 0], [0, h], [-w, 0], [0, -h * .5]].map(([a, b], i) => [...from.map((c, n) => c + d[n] * along + s[n] * a + o[n] * (b + lift)), i % 2 ? .5 : i / 2, v]);
  const A = ring(0, wide, deep, 0, 1), B = ring(.52, wide * .68, deep * .8, bow, .45), end = [...to, .5, 0];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(A[i], A[j], B[j]); tri(A[i], B[j], B[i]); tri(B[i], B[j], end); }
});

const ANIMALS = {
  dog: { fur: '#c8894a', alt: '#f3e3c4', tail: 'wag', make(k, C) {
    k.skull([[-.04, .3, .28], [.2, .5, .42, 0, .02], [.56, .52, .44, 0, .02], [.86, .38, .34], [1, .12, .12]]);
    k.face((g, fx, fy) => { muzzle(g, fx, fy, C.alt[3], .34, 13, 12); g.fillStyle = C.alt[3]; g.fillRect(fx(0) - 2.4, fy(.95), 4.8, fy(.34) - fy(.95)); });
    k.eye({ a: .1, v: .6, r: .1 });
    k.snout(.29, .3, 6, [[0, .25, .2], [.3, .2, .165, 0, -.01], [.41, .12, .1, 0, .02]], { nose: .34 });
    k.jaw([[0, .19, .08], [.3, .155, .07], [.38, .08, .04]]);
    k.ears(.27, .74, () => k.tube([[-.54, .08, .04], [-.27, .18, .07], [.04, .13, .08]], 5, { ends: [true, false] }), k.plain([C.fur[0], C.fur[0], C.fur[1], C.fur[1]]), { rest: [0, 0, .5], move: [-.1, .4] });
  } },

  bulldog: { fur: '#c79a62', alt: '#f4ead8', tail: 'stub', lids: .34, frown: .12, open: 20, make(k, C) {
    k.skull([[-.04, .36, .3], [.2, .58, .44, 0, .02], [.55, .58, .45, 0, .02], [.85, .42, .35], [1, .1, .1]]);
    k.face((g, fx, fy) => {
      muzzle(g, fx, fy, C.alt[3], .3, 20, 13); g.fillStyle = C.alt[3]; g.fillRect(fx(0) - 3, fy(.98), 6, 30);
      g.strokeStyle = C.fur[0]; g.lineWidth = 1.3; for (const v of [.8, .88]) { g.beginPath(); g.moveTo(fx(-.06), fy(v)); g.quadraticCurveTo(fx(0), fy(v) + 2.4, fx(.06), fy(v)); g.stroke(); }
    });
    k.eye({ a: .125, v: .62, r: .095, slant: -14 });
    k.snout(.26, .34, 2, [[0, .38, .25], [.16, .37, .24, 0, -.03], [.23, .2, .12, 0, .04]], { nose: .42, draw: (g, w, h) => { g.fillStyle = C.alt[1]; g.fillRect(w * .13, h * .5, w * .16, h); g.fillRect(w * .71, h * .5, w * .16, h); } });
    k.jaw([[0, .3, .1], [.2, .31, .1], [.31, .2, .07]], { teeth: 2, tongue: false, low: .8 });
    k.ears(.3, .9, () => k.cone(.2, .13, 4, .09), k.inner(C.fur, C.fur[0]), { rest: [.5, 0, -.5] });
  } },

  cat: { fur: '#8f8f9a', alt: '#eeeae2', eye: '#d6dc4a', nose: '#e8799b', tail: 'long', lids: .24, open: 18, make(k, C, look) {
    k.skull([[-.04, .26, .25], [.2, .5, .4, 0, .02], [.52, .5, .42, 0, .02], [.86, .36, .33], [1, .1, .1]], { warp: (i, j) => j === 1 && (i === 2 || i === 7) ? 1.16 : 1 });
    k.face((g, fx, fy) => {
      if (look.pattern !== 'plain') { stripes(g, fx, fy, C.fur[0], [[-.05, 1, 9], [0, 1, 11], [.05, 1, 9], [-.2, .62, 3, 6], [.2, .62, 3, 6], [-.21, .46, 3, 5], [.21, .46, 3, 5]]); g.fillStyle = C.fur[0]; for (const x of [6, 14, 22, 74, 82, 90]) g.fillRect(x, 4, 2.4, 30); }
      muzzle(g, fx, fy, C.alt[3], .3, 12, 8); whiskers(g, fx, fy, .3);
    });
    k.eye({ a: .105, v: .58, r: .11, ry: .1, px: .34, py: 1.5, pupil: .5, slant: 8 });
    k.snout(.3, .37, 0, [[0, .2, .13], [.09, .16, .11], [.14, .06, .05, 0, .03]], { nose: .5 });
    k.jaw([[0, .13, .05], [.1, .11, .05], [.14, .05, .03]]);
    k.ears(.19, .87, () => k.cone(.38, .19, 4, -.02), k.inner(), { rest: [0, 0, -.2] });
  } },

  goat: { fur: '#e6dcc6', alt: '#f8f3e6', eye: '#e9c53e', nose: '#6a4a4a', tail: 'stub', hands: 'hoof', feet: 'hoof', lids: .2, open: 22, perch: .2, colours: ['#8a7a66', '#b8a68c', '#5e5246'], make(k, C) {
    const horn = ramp('#9c8a70');
    k.skull([[-.04, .2, .24], [.2, .31, .36, 0, .04], [.55, .35, .4, 0, .04], [.86, .27, .3], [1, .08, .1]]);
    k.eye({ a: .17, v: .62, r: .1, front: .2, px: 1.5, py: .36, pupil: .5 });
    k.snout(.36, .3, 30, [[0, .23, .2], [.3, .18, .16], [.54, .15, .12], [.6, .08, .07]], { nose: .16, whole: false });
    k.jaw([[0, .15, .06], [.5, .11, .05], [.58, .05, .03]], { teeth: 2 });
    k.put('jaw', k.cone(.34, .075, 4, .05), k.plain(C.fur), 0, -.05, .36, Math.PI - .5);
    k.both('head', s => k.cone(.52, .085, 4, -.3, s * .06), k.plain(horn, 8, 16), .12, .93, .02, -.2, 0, -.2);
    k.ears(.27, .72, k.leaf(.34, .1), k.inner(), { rest: [0, 0, -1.75], move: [.1, .25] });
  } },

  owl: { fur: '#8c6c4a', alt: '#ecdcb8', eye: '#f4b21c', nose: '#d9a03a', hands: 'wing', feet: 'claw', tail: 'fan', lids: .3, open: 30, make(k, C) {
    /* eight sides: the eyes lie flat on the two that look half ahead and half aside, so that they are seen from in front and from the side,
       and nothing of them stands off the head for whoever is behind it */
    k.skull([[-.04, .325, .29], [.2, .574, .453], [.64, .617, .484], [.86, .43, .365], [1, .12, .115]], { sides: 8 });
    k.face((g, fx, fy) => {
      for (const s of [-1, 1]) { g.fillStyle = C.fur[0]; g.beginPath(); g.ellipse(fx(s * .121), fy(.46), 17, 16, 0, 0, TAU); g.fill(); g.fillStyle = C.alt[2]; g.beginPath(); g.ellipse(fx(s * .121), fy(.46), 15, 14, 0, 0, TAU); g.fill(); }
      g.fillStyle = C.fur[0]; g.beginPath(); g.moveTo(fx(-.07), fy(.98)); g.lineTo(fx(0), fy(.6)); g.lineTo(fx(.07), fy(.98)); g.fill();
      g.fillStyle = C.fur[3]; for (let i = 0; i < 26; i++) g.fillRect((i * 37) % 96, 2 + (i * 13) % 12, 2, 1.4);
    });
    k.eye({ a: .121, v: .46, r: .17, pupil: .56, front: 0, lid: C.fur[1], bulge: .4, flush: true });
    k.snout(.4, .4, 62, [[0, .1, .085], [.13, .075, .07], [.22, .015, .02]], { top: ramp('#d9a03a'), nose: 0 });
    k.jaw([[0, .06, .03], [.1, .04, .03], [.15, .01, .01]], { skin: ramp('#b9822a'), tongue: false });
    k.ears(.2, .9, () => k.cone(.26, .1, 4, -.04, .05), k.plain(C.fur), { rest: [0, 0, -.5], move: [0, .3] });
  } },

  frog: { fur: '#74b23e', alt: '#ece6a8', eye: '#edc93a', hands: 'web', feet: 'web', lids: .12, open: 30, make(k, C) {
    k.skull([[-.04, .4, .3], [.18, .63, .45, 0, .04], [.48, .62, .45, 0, .04], [.76, .42, .33], [.88, .12, .1]]);
    k.face((g, fx, fy, w) => {
      g.fillStyle = C.alt[2]; g.fillRect(0, fy(.3), w, 30); g.fillStyle = C.fur[0]; g.fillRect(0, fy(.31), w, 1.6);
      for (const s of [-1, 1]) g.fillRect(fx(s * .03) - 1, fy(.52), 2, 1.6);
      g.fillStyle = C.fur[1]; for (const [x, y, r] of [[30, 6, 3], [62, 9, 2.4], [12, 12, 2.6], [84, 7, 3], [46, 4, 2]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    });
    k.both('head', () => k.tube([[0, .21, .19], [.16, .19, .18], [.25, .07, .07]], 6, { ends: [false, true] }), k.plain(C.fur), .3, .66, .1);
    k.eye({ at: [.3, .8, .29, .12, .1, 1], r: .14, px: 1.3, py: .42, pupil: .52, front: 0 });
    k.jaw([[0, .5, .12, 0, -.1], [.36, .6, .13, 0, -.1], [.53, .42, .1, 0, -.09]], { sides: 8, at: [.3, -.05, 0] });
  } },

  tortoise: { fur: '#a3ab5e', alt: '#dcd9a2', tail: 'stub', feet: 'claw', lids: .5, open: 20, body: 'shell', make(k, C) {
    k.skull([[-.5, .17, .17], [-.08, .2, .22, 0, .03], [.3, .33, .4, 0, .1], [.68, .32, .4, 0, .1], [.92, .2, .26, 0, .08], [1, .06, .08, 0, .06]], { sides: 8 });
    k.face((g, fx, fy, w) => {
      g.strokeStyle = C.fur[1]; g.lineWidth = 1.2; for (const v of [.08, .16, .24, .31]) { g.beginPath(); g.moveTo(0, fy(v)); g.lineTo(w, fy(v) + 1); g.stroke(); }
      g.fillStyle = C.fur[1]; for (let i = 0; i < 9; i++) g.fillRect(8 + (i * 29) % 80, 1 + (i * 5) % 9, 5, 3);
    });
    k.eye({ a: .135, v: .7, r: .09, front: .3, pupil: .5 });
    k.snout(.42, .42, 14, [[0, .25, .17], [.16, .2, .13], [.25, .09, .06, 0, -.04]], { top: C.fur, tip: C.fur[0], nose: .2, whole: true });
    k.jaw([[0, .2, .06], [.16, .17, .05], [.23, .08, .03]], { skin: C.alt, tongue: false });
  } },

  hedgehog: { fur: '#dcbc90', alt: '#f2e2c4', eye: '#20140e', tail: null, lids: .1, open: 20, colours: ['#4a3222', '#6a4a30', '#a8845a'], make(k, C) {
    const spiny = i => i < 3 || i > 6;
    k.skull([[-.04, .28, .26], [.2, .5, .44], [.55, .54, .48], [.85, .42, .38], [1, .13, .13]], { warp: (i, j) => j > 0 && spiny(i) ? ((i + j) % 2 ? 1.34 : .92) : 1 });
    k.face((g, fx, fy, w, h) => {
      g.fillStyle = '#6a4a30'; g.fillRect(0, 0, fx(-.17), h); g.fillRect(fx(.17), 0, w, h); g.fillRect(0, 0, w, fy(.82));
      g.fillStyle = '#4a3222'; for (let i = 0; i < 60; i++) { const x = (i * 41) % 96, y = (i * 17) % 48; if (x < fx(-.18) || x > fx(.18) || y < fy(.84)) g.fillRect(x, y, 1.4, 4); }
      g.fillStyle = '#a8845a'; for (let i = 0; i < 40; i++) { const x = (i * 29 + 7) % 96, y = (i * 23) % 48; if (x < fx(-.19) || x > fx(.19) || y < fy(.86)) g.fillRect(x, y, 1.2, 3); }
    });
    for (const [x, y, z, rx] of [[0, .96, .06, .5], [-.2, .9, -.08, .2], [.2, .9, -.08, .2], [0, .86, -.3, -.5], [-.3, .66, -.3, -.9], [.3, .66, -.3, -.9]]) k.put('head', k.cone(.3, .1, 3), k.plain(['#4a3222', '#4a3222', '#6a4a30', '#a8845a'], 8, 12), x, y, z, rx, 0, -x * 2);
    k.eye({ a: .1, v: .5, r: .062, pupil: 0, lid: '#dcbc90' });
    k.snout(.27, .36, 8, [[0, .21, .18], [.3, .1, .09], [.44, .05, .05]], { nose: .26, whole: true });
    k.jaw([[0, .12, .05], [.28, .07, .04], [.35, .03, .02]]);
    k.ears(.2, .72, () => lens(k.u(.1), k.u(.1), 6, k.u(.03), k.u(.03)), k.plain(C.fur), { rest: [0, .3, 0] });
  } },

  fox: { fur: '#dc742c', alt: '#f8f0e2', eye: '#f0c040', tail: 'bushy', lids: .36, frown: .14, open: 22, colours: ['#2a1c18'], make(k, C) {
    k.skull([[-.04, .26, .25], [.18, .5, .38, 0, .03], [.5, .47, .4, 0, .03], [.85, .3, .3], [1, .08, .08]], { warp: (i, j) => j === 1 && (i === 2 || i === 7) ? 1.2 : 1 });
    k.face((g, fx, fy) => { for (const s of [-1, 1]) { g.fillStyle = C.alt[3]; g.beginPath(); g.moveTo(fx(s * .03), fy(.5)); g.lineTo(fx(s * .3), fy(.42)); g.lineTo(fx(s * .26), fy(.02)); g.lineTo(fx(0), fy(.02)); g.fill(); } });
    k.eye({ a: .105, v: .6, r: .1, ry: .085, px: .5, py: 1.3, slant: 18 });
    k.snout(.3, .3, 8, [[0, .2, .16], [.32, .11, .09], [.52, .05, .05]], { top: [C.fur[1], C.fur[2], C.fur[2], C.fur[3]], nose: .2, whole: true, draw: (g, w, h) => { g.fillStyle = C.alt[3]; g.fillRect(w * .13, 0, w * .2, h); g.fillRect(w * .67, 0, w * .2, h); } });
    k.jaw([[0, .13, .05], [.3, .08, .04], [.43, .03, .02]]);
    k.ears(.17, .86, () => k.cone(.44, .18, 4, -.02), paint(16, 16, [...C.fur, '#2a1c18', '#f8f0e2'], (g, w, h) => { fill(g, w, h, C.fur[2], C.fur[2]); g.fillStyle = '#f8f0e2'; g.beginPath(); g.moveTo(w * .34, h); g.lineTo(w * .5, 6); g.lineTo(w * .66, h); g.fill(); g.fillStyle = '#2a1c18'; g.fillRect(0, 0, w, 5); }, { grain: 5 }), { rest: [0, 0, -.18] });
  } },

  rabbit: { fur: '#b9b0a6', alt: '#f6f1ea', eye: '#3a2418', nose: '#e8799b', tail: 'puff', lids: .08, open: 18, make(k, C, look) {
    k.skull([[-.04, .26, .25], [.2, .47, .4, 0, .03], [.55, .43, .4, 0, .02], [.86, .3, .3], [1, .1, .1]]);
    k.face((g, fx, fy) => muzzle(g, fx, fy, C.alt[3], .28, 15, 9));
    k.eye({ a: .135, v: .6, r: .1, front: .3, pupil: .66 });
    k.snout(.3, .37, 0, [[0, .23, .16], [.12, .19, .13], [.18, .07, .05, 0, .04]], { nose: .4, draw: (g, w) => { g.fillStyle = INK; g.fillRect(w / 2 - .5, 5, 1, 6); } });
    k.put('head', slab(k.u(.1), k.u(.1), k.u(.03)), k.plain('#f6f0dc', 8, 8), 0, .13, .5);
    k.jaw([[0, .13, .05], [.12, .1, .05], [.17, .04, .03]]);
    k.ears(.09, .94, k.leaf(.8, .1, .05), k.inner(), { rest: look.ears === 'flop' ? [.25, 0, -2.5] : [-.08, 0, -.12], move: look.ears === 'flop' ? [0, -.25] : [.2, .4] });
  } },

  crow: { fur: '#34364c', alt: '#5a5f86', eye: '#f4f4f0', nose: '#3a3a44', hands: 'wing', feet: 'claw', tail: 'fan', lids: .1, open: 28, perch: .4, make(k, C) {
    /* A round skull, as the pigeon's is: the back of it goes up in a curve and in to the neck. Its eyes are large, low enough to be
       under the band of a hat, and lie flat on the two of its eight sides that look half ahead and half aside: both are seen from in
       front, one from the side, whole, and none stands off the head for whoever is behind it */
    const beak = ramp('#565664');
    k.skull([[-.04, .28, .257], [.2, .444, .422], [.64, .476, .463, 0, .02], [.87, .35, .345, 0, .01], [1, .108, .103]], { sides: 8 });
    k.face((g, fx, fy) => { g.fillStyle = C.alt[3]; for (let i = 0; i < 22; i++) g.fillRect((i * 37) % 96, (i * 11) % 40, 3, 1.2); });
    k.eye({ a: .125, v: .5, r: .115, front: 0, pupil: .5, bulge: .4, flush: true });
    k.snout(.38, .34, 12, [[0, .17, .16], [.3, .12, .11], [.64, .02, .03, 0, -.05]], { top: beak, nose: 0 });
    k.jaw([[0, .12, .05], [.3, .08, .04], [.52, .01, .01]], { skin: beak, tongue: true });
  } },

  fish: { fur: '#f28a1e', alt: '#fbd9a0', eye: '#fbf8ee', nose: '#c85a12', hands: 'paw', lids: 0, open: 26, body: 'bowl', make(k, C) {
    k.skull([[.5, .17, .14], [.72, .28, .22, 0, .02], [1.06, .27, .22, 0, .02], [1.26, .1, .1]], { sides: 8 });
    k.face((g, fx, fy, w) => { g.strokeStyle = C.fur[1]; g.lineWidth = 1; for (let y = 4; y < 48; y += 6) for (let x = (y % 12 ? 0 : 4); x < w; x += 8) { g.beginPath(); g.arc(x, y, 4, .2, Math.PI - .2); g.stroke(); } g.fillStyle = C.alt[2]; g.fillRect(fx(-.12), fy(.36), fx(.12) - fx(-.12), 20); });
    k.eye({ a: .17, v: .62, r: .1, front: .2, pupil: .5 });
    k.snout(.84, .2, 0, [[0, .11, .09], [.1, .1, .08], [.12, .05, .04]], { top: ramp('#e86a4a'), tip: MOUTH, nose: .3, whole: true });
    k.jaw([[0, .09, .04], [.1, .08, .035], [.13, .03, .02]], { skin: ramp('#e86a4a'), tongue: false });
    k.ears(.25, .45, () => lens(k.u(.16), k.u(.1), 5, k.u(.02), k.u(.02)), k.plain(C.alt), { rest: [0, 1.2, 0], move: [0, .5] });
    k.put('head', lens(k.u(.07), k.u(.2), 5, k.u(.02), k.u(.02)), k.plain(C.alt), 0, 1.24, -.04, 0, Math.PI / 2);
  } },

  /* look.pattern 'gentle': the one who teaches. Short blunt horns, no ring, a forelock, and brows that can be surprised. */
  bull: { fur: '#5c3d2c', alt: '#dcbc92', nose: '#3a2420', tail: 'rope', hands: 'hoof', feet: 'hoof', lids: .3, frown: .3, open: 20, perch: .16, make(k, C, look) {
    const horn = ramp('#e4d8b8'), gentle = look.pattern === 'gentle';
    k.skull([[-.04, .34, .3], [.2, .5, .42, 0, .03], [.55, .52, .42, 0, .02], [.85, .42, .36], [1, .14, .12]]);
    k.face((g, fx, fy) => { g.fillStyle = C.fur[0]; g.fillRect(fx(-.1), 0, fx(.1) - fx(-.1), 8); });
    k.eye({ a: .125, v: .63, r: .08 });
    k.snout(.2, .3, 10, [[0, .35, .26], [.3, .31, .23], [.43, .2, .15, 0, -.02]], { nose: .3, whole: true, draw: (g, w) => { g.fillStyle = INK; g.fillRect(w * .36, 1.4, 2, 2); g.fillRect(w * .58, 1.4, 2, 2); } });
    k.jaw([[0, .27, .08], [.3, .25, .07], [.41, .12, .04]]);
    if (gentle) { k.brow(.125, .8, .13, .04, C.fur[0], 4); k.put('head', k.cone(.26, .2, 3, .12), k.plain([C.fur[0], C.fur[0], C.fur[1], C.fur[1]]), 0, .9, .2, .9); }
    else k.put('head', lens(k.u(.1), k.u(.1), 6, k.u(.02), k.u(.02)), paint(8, 8, ['#f2c230', '#b8842a', '#3a2420'], (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2420'; g.beginPath(); g.arc(4, 4, 2.2, 0, TAU); g.fill(); }, { grain: 0 }), 0, .06, .74);
    k.both('head', s => gentle ? k.cone(.3, .12, 3, 0, s * .16) : k.cone(.46, .11, 4, 0, s * .34), k.plain(horn, 8, 16), .3, .8, 0, 0, 0, gentle ? -1.15 : -.9);
    k.ears(.3, .68, k.leaf(.26, .09, .032, gentle ? 3 : 4), k.inner(), { rest: [0, 0, -1.9], move: [.1, .2] });
  } },

  stork: { fur: '#f2f0e8', alt: '#fbfaf4', nose: '#d8432a', hands: 'wing', feet: 'claw', tail: 'fan', lids: .34, open: 16, colours: ['#2a2a34'], make(k, C, look) {
    /* asleep, for good (look.face.lids 1): the black round his eye is gone with the eye. A pale lid in a black patch is a wide open eye for whoever is some metres
       away. What is left is one thick dark line on a white head, as with everybody else */
    const beak = ramp('#dc4a2c'), asleep = look.face?.lids === 1;
    /* its neck belongs to its body (bird.js), so that it stays there when the head drops: this is the head on top of it, closed below */
    k.skull([[-.14, .1, .1], [.12, .3, .3], [.52, .37, .39, 0, .02], [.86, .27, .29], [1, .08, .08]], { sides: 8, shut: true });
    if (asleep) k.eye({ a: .16, v: .6, r: .13, front: 0, pupil: 0, shine: false, lid: C.fur[2], bulge: .3, flush: true });
    else {
      k.face((g, fx, fy) => { for (const s of [-1, 1]) { g.fillStyle = '#2a2a34'; g.beginPath(); g.ellipse(fx(s * .16) + s * 2, fy(.6), 11, 9, 0, 0, TAU); g.fill(); } });
      k.eye({ a: .16, v: .6, r: .105, front: .3, pupil: .46, socket: '#2a2a34', bulge: .6 });
    }
    k.snout(.46, .32, 16, [[0, .12, .11], [.55, .07, .06], [1.15, .015, .015]], { top: beak, nose: 0 });
    k.jaw([[0, .08, .04], [.55, .05, .03], [1.02, .01, .01]], { skin: beak, tongue: false });
    k.both('head', s => k.cone(.2, .05, 3, -.12, 0), k.plain(C.fur), .05, .95, -.12, -.9);
  } },

  mouse: { fur: '#a9a39c', alt: '#f3ece4', eye: '#20140e', nose: '#e8799b', tail: 'thin', lids: .06, open: 18, make(k, C) {
    k.skull([[-.04, .26, .25], [.2, .44, .4, 0, .02], [.55, .44, .4], [.86, .3, .3], [1, .1, .1]]);
    k.face((g, fx, fy) => { muzzle(g, fx, fy, C.alt[3], .3, 12, 8); whiskers(g, fx, fy, .3); });
    k.eye({ a: .11, v: .58, r: .075, pupil: 0 });
    k.snout(.3, .33, 5, [[0, .2, .16], [.24, .11, .09], [.37, .05, .05]], { nose: .24, whole: true });
    k.put('head', slab(k.u(.07), k.u(.08), k.u(.02)), k.plain('#f6f0dc', 8, 8), 0, .17, .56);
    k.jaw([[0, .12, .05], [.22, .07, .04], [.29, .03, .02]]);
    k.ears(.2, .86, () => lens(k.u(.27), k.u(.27), 7, k.u(.04), k.u(.04)), paint(16, 16, [...C.fur, '#e8a0a8', '#c8808c'], (g, w, h) => { g.fillStyle = C.fur[1]; g.fillRect(0, 0, w, h); g.fillStyle = '#c8808c'; g.beginPath(); g.arc(8, 8, 6, 0, TAU); g.fill(); g.fillStyle = '#e8a0a8'; g.beginPath(); g.arc(8, 8.6, 5, 0, TAU); g.fill(); }, { grain: 5 }), { rest: [0, .25, -.25], at: [.34, .86, 0], move: [.1, .2] });
  } },

  pig: { fur: '#f0a9a0', alt: '#f8cfc6', nose: '#e07a7e', tail: 'curl', hands: 'hoof', feet: 'hoof', lids: .22, open: 22, make(k, C) {
    k.skull([[-.04, .32, .28], [.2, .52, .43, 0, .02], [.55, .52, .44, 0, .02], [.86, .38, .34], [1, .1, .1]]);
    k.eye({ a: .115, v: .63, r: .075 });
    k.snout(.3, .36, 0, [[0, .22, .18], [.2, .21, .17], [.2, .08, .06]], { sides: 8, top: C.fur, nose: .5, whole: true, draw: (g, w) => { g.fillStyle = '#8a3a44'; g.fillRect(w * .2, 1, 2.4, 3.4); g.fillRect(w * .72, 1, 2.4, 3.4); } });
    k.jaw([[0, .17, .06], [.18, .16, .06], [.24, .08, .04]]);
    k.ears(.24, .88, () => k.cone(.3, .16, 4, .16), k.inner(C.fur, '#e07a7e'), { rest: [.5, 0, -.5] });
  } },

  sheep: { fur: '#f3eee0', alt: '#4a3c38', eye: '#e9c53e', nose: '#2a1c18', tail: 'puff', hands: 'hoof', feet: 'hoof', lids: .26, open: 20, perch: .14, make(k, C) {
    k.skull([[-.04, .3, .28], [.2, .52, .46], [.55, .56, .5], [.85, .46, .42], [1, .16, .16]], { warp: (i, j) => j > 0 && (i < 3 || i > 6 || j > 2) ? ((i + j) % 2 ? 1.1 : .97) : 1 });
    k.face((g, fx, fy) => {
      g.fillStyle = C.alt[2]; g.beginPath(); g.ellipse(fx(0), fy(.42), fx(.19) - fx(0), 17, 0, 0, TAU); g.fill();
      g.fillStyle = C.fur[1]; for (let i = 0; i < 40; i++) { const x = (i * 41) % 96, y = (i * 17) % 48; if (Math.abs(x - 48) > 26 || y < 10) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI); g.fill(); } }
    });
    k.eye({ a: .13, v: .58, r: .09, front: .3, px: 1.5, py: .36, pupil: .5, lid: '#4a3c38' });
    k.snout(.34, .34, 24, [[0, .2, .18], [.26, .16, .14], [.4, .1, .09]], { top: C.alt, nose: .2, whole: true });
    k.jaw([[0, .13, .05], [.3, .1, .05], [.4, .04, .03]], { skin: C.alt });
    k.ears(.27, .64, k.leaf(.3, .1), k.plain(C.alt), { rest: [0, 0, -1.8], move: [.1, .25] });
  } },

  bear: { fur: '#7c5436', alt: '#d9b88c', tail: 'stub', lids: .2, open: 22, make(k, C) {
    k.skull([[-.04, .32, .3], [.2, .52, .45, 0, .02], [.55, .54, .46, 0, .02], [.86, .4, .36], [1, .12, .12]]);
    k.face((g, fx, fy) => muzzle(g, fx, fy, C.alt[2], .32, 13, 10));
    k.eye({ a: .1, v: .64, r: .07 });
    k.snout(.28, .36, 4, [[0, .24, .19], [.2, .2, .16], [.3, .11, .09, 0, .02]], { nose: .4 });
    k.jaw([[0, .17, .07], [.2, .14, .06], [.28, .07, .04]]);
    k.ears(.19, .9, () => lens(k.u(.15), k.u(.15), 6, k.u(.05), k.u(.05)), k.inner(C.fur, C.alt[2]), { rest: [0, .2, -.3], move: [.1, .15] });
  } },

  donkey: { fur: '#8d8c94', alt: '#eee9e0', tail: 'rope', hands: 'hoof', feet: 'hoof', lids: .42, open: 26, perch: .22, colours: ['#3a3640'], make(k, C) {
    k.skull([[-.04, .22, .24], [.2, .34, .37, 0, .04], [.55, .38, .41, 0, .04], [.86, .28, .31], [1, .08, .1]]);
    k.face((g, fx, fy) => { g.fillStyle = '#3a3640'; g.fillRect(fx(0) - 3, 0, 6, fy(.72)); for (const s of [-1, 1]) { g.fillStyle = C.alt[3]; g.beginPath(); g.ellipse(fx(s * .15), fy(.62), 9, 8, 0, 0, TAU); g.fill(); } });
    k.eye({ a: .15, v: .62, r: .095, front: .25, pupil: .5 });
    k.snout(.36, .3, 32, [[0, .24, .21], [.34, .2, .18], [.6, .2, .17], [.68, .1, .09]], { nose: .26, whole: true, tip: '#4a444e', draw: (g, w) => { g.fillStyle = INK; g.fillRect(w * .34, 1.4, 2, 2.4); g.fillRect(w * .6, 1.4, 2, 2.4); } });
    k.jaw([[0, .16, .06], [.54, .15, .06], [.64, .07, .03]], { teeth: 4 });
    k.put('head', k.cone(.3, .1, 3, -.1), k.plain('#3a3640'), 0, .9, -.14, -.5);
    k.ears(.14, .92, k.leaf(.74, .11, .05), k.inner(C.fur, C.alt[1]), { rest: [-.1, 0, -.42], move: [.2, .4] });
  } },

  /* The player's own kind: a round grey head, a green shimmer at the neck, orange eyes, a short soft beak with its white saddle. */
  pigeon: { fur: '#a0a3b0', alt: '#dcdce0', eye: '#ff9d1e', nose: '#d99a74', hands: 'wing', feet: 'claw', tail: 'fan', lids: .16, open: 26, colours: ['#6e9a8a', '#8f7ab0'], make(k, C) {
    const beak = ramp('#c98a68');
    k.skull([[-.04, .3, .3], [.2, .45, .43], [.55, .46, .46, 0, .02], [.86, .33, .34], [1, .1, .1]]);
    k.face((g, fx, fy, w, h) => { g.fillStyle = '#8f7ab0'; g.fillRect(0, h - 5, w, 5); g.fillStyle = '#6e9a8a'; g.fillRect(0, h - 9, w, 4); g.fillStyle = C.alt[2]; for (let i = 0; i < 18; i++) g.fillRect((i * 37) % 96, (i * 11) % 34, 3, 1.2); });
    k.eye({ a: .125, v: .6, r: .1, front: .5, pupil: .5 });
    k.snout(.4, .36, 22, [[0, .12, .1], [.2, .085, .07], [.36, .015, .02, 0, -.04]], { top: beak, nose: 0 });
    k.put('head', lens(k.u(.1), k.u(.05), 6, k.u(.05), k.u(.01)), k.plain('#f4f1f0', 8, 8), 0, .5, .44);
    k.jaw([[0, .09, .04], [.2, .06, .03], [.3, .01, .01]], { skin: beak });
  } },

  gull: { fur: '#f4f2ea', alt: '#9aa2ae', nose: '#f0b21e', hands: 'wing', feet: 'web', tail: 'fan', lids: .3, frown: .3, open: 30, perch: .12, make(k, C, look) {
    const bill = ramp('#f0b21e');
    k.skull([[-.04, .26, .26], [.2, .42, .42], [.55, .43, .45, 0, .02], [.86, .31, .33], [1, .1, .1]]);
    /* a white eye on a white head needs a rim: grey, as the back of a gull is. Not under shades, which are larger than the eye, not the rim */
    if (![look.extras ?? []].flat().includes('shades')) k.face((g, fx, fy) => { for (const s of [-1, 1]) { g.fillStyle = C.alt[1]; g.beginPath(); g.ellipse(fx(s * .16), fy(.62), 8.4, 7.4, 0, 0, TAU); g.fill(); } });
    k.eye({ a: .16, v: .62, r: .095, front: .26, pupil: .48, lid: '#9aa2ae', socket: C.alt[1], bulge: .6 });
    k.snout(.4, .34, 10, [[0, .15, .13], [.3, .12, .1], [.5, .1, .09, 0, -.02], [.6, .02, .03, 0, -.09]], { top: bill, nose: 0, draw: (g, w, h) => { g.fillStyle = '#d8321f'; g.fillRect(0, 2, w * .22, 4); g.fillRect(w * .78, 2, w * .22, 4); } });
    k.jaw([[0, .11, .04], [.3, .09, .04], [.5, .02, .02]], { skin: bill });
  } },

  /* The only human, who makes the game (cast.js). Where the others are round, his face is two planes that meet along his nose, with an eye lying flat in each: a cut stone, as an old game
     drew its hero. Hair is what the others have fur for, and his is drawn as a comic draws it: painted close on the skull where it is combed back to be tied, and over that a shell that stands off
     his brow and ends in locks: one before each ear down to his jaw, a short one over each eye, and three by themselves that fall from a parting at his right, the longest between his eyes. No
     edge of it runs straight round his head. look.hair: its colour. The tail of it is an extra (wear.js, ponytail). Brows that carry the mood, a nose that is one edge, and a mouth that is one
     line with a corner turned up, which is a piece of its own (`smirk`) and goes when he is sorry: a patch of chin hangs on his jaw before something dark, and lets it show when it drops. */
  human: { fur: '#efc19a', alt: '#f7d7b4', hands: 'hand', lids: .38, frown: .1, open: 12, most: 900, make(k, C, look) {
    /* MOUTH_AT, WIDE: where the mouth is, up the skull and round it. k.rim: his glasses (wear.js), in heads: half as wide as the corners of one are apart, how high for that, how far under his
       eyes, turned out by so many radians, how thin its rim is, and how much of that the rim has below */
    const hair = ramp(look.hair ?? '#4a3430'), f = C.fur, u = k.u, MOUTH_AT = .19, WIDE = .036, LIP = '#5c2a2c';
    k.colours = [...hair, MOUTH, TONGUE, LIP]; k.clean = true;
    k.rim = { wide: .18, high: .72, low: .025, wrap: .16, thin: .42, under: .45 };
    k.skull([[-.02, .13, .13, 0, .17], [.13, .3, .3, 0, .05], [.36, .42, .4, 0, .01], [.62, .445, .44], [.85, .36, .38, 0, -.01], [1, .1, .1, 0, -.01]], { sides: 8, spin: 0, shut: true });
    k.face((g, fx, fy, w, h) => {
      /* skin in flat paint, as a drawing has it: one tone, the shade of his hair on his brow, and of his jaw on his throat */
      g.fillStyle = f[2]; g.fillRect(0, 0, w, h); g.fillStyle = f[1]; g.fillRect(0, fy(.075), w, h);
      g.beginPath(); g.moveTo(fx(-.2), fy(.7)); for (const [a, v] of [[-.2, .6], [-.15, .615], [-.11, .59], [-.06, .62], [-.02, .575], [.03, .62], [.09, .6], [.14, .625], [.2, .6], [.2, .7]]) g.lineTo(fx(a), fy(v)); g.fill();
      /* hair: all of the crown, and behind a line that goes down before each ear and round under it */
      g.fillStyle = hair[2]; g.fillRect(0, 0, w, fy(.66));
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(fx(s * .11), fy(.66)); g.lineTo(fx(s * .19), fy(.56)); g.lineTo(fx(s * .2), fy(.36)); g.lineTo(fx(s * .245), fy(.32)); g.lineTo(fx(s * .3), fy(.2)); g.lineTo(fx(s * .5), fy(.13)); g.lineTo(fx(s * .5), 0); g.fill(); }
      /* combed back to where it is tied: strokes that rise towards the back of the head */
      g.lineWidth = 1; for (const s of [-1, 1]) for (const [v, c] of [[.6, 3], [.52, 0], [.44, 3], [.36, 0], [.27, 1], [.74, 0], [.84, 3], [.92, 0]]) { g.strokeStyle = hair[c]; g.beginPath(); g.moveTo(fx(s * .215), fy(v - .05)); g.lineTo(fx(s * .5), fy(v + .1)); g.stroke(); }
      /* the mouth: one row of dots above the patch of chin (below), and what is dark behind the patch */
      const x0 = Math.round(fx(-WIDE)), x1 = Math.round(fx(WIDE)), y = Math.floor(fy(MOUTH_AT));
      g.fillStyle = MOUTH; g.fillRect(x0, y + 1, x1 - x0, 4); g.fillStyle = TONGUE; g.fillRect(x0 + 2, y + 3, x1 - x0 - 4, 2); g.fillStyle = LIP; g.fillRect(x0, y, x1 - x0, 1);
    });
    k.eye({ a: .0625, v: .44, r: .1, ry: .08, front: 0, pupil: .6, px: .92, py: 1.12, slant: 7, bulge: .3, flush: true });
    k.brow(.066, .548, .135, .023, [hair[0], hair[0], hair[1], hair[1]], -8);
    k.snout(.355, .372, 28, [[0, .055, .085], [.115, .012, .016, 0, -.012]], { sides: 3, top: [f[0], f[1], f[2], f[3]], nose: 0 });
    /* the patch of chin: it lies on the two planes of the face, a hair above them. And the corner of his mouth, on the left plane */
    const skin = (a, v, from) => { const q = k.skin.at(.5 + a, v); return q.p.map((c, i) => c + q.n[i] * u(.006) - from[i]); }, hinge = k.joints.jaw = [0, u(.2), u(-.1)];
    k.put('jaw', chin((a, v) => skin(a, v, hinge), MOUTH_AT, WIDE * 1.5), k.plain([f[2], f[2], f[2], f[2]], 8, 8));
    const corner = k.joints.smirk = skin(WIDE, MOUTH_AT + .02, [0, 0, 0]), tick = (a, v) => [...skin(WIDE + a, MOUTH_AT + v, corner), .5, .5];
    k.put('smirk', shape(tri => { tri(tick(-.012, .014), tick(.007, .014), tick(.01, .042)); tri(tick(-.012, .014), tick(.01, .042), tick(.002, .038)); }), k.plain([LIP, LIP, LIP, LIP], 8, 8));
    k.both('head', () => lens(u(.04), u(.075), 5, u(.03), u(.01)), k.plain([f[0], f[1], f[1], f[2]], 8, 8), .44, .4, -.04, 0, 1.3);
    /* The shell of hair. A point of it is `lift` heads off the skull, straight out. Round the back it begins inside the skull, so there is no edge where hair comes out of hair. RIM: [how far round,
       how far up the skull, lift] for the corners of its lower edge, from the back of the head round by his right: closer together before each ear, where a narrow lock hangs. TOP: the lift of the
       ring above each of them */
    const mop = paint(32, 24, hair, (g, w, h) => {
      fill(g, w, h, hair[2], hair[3], hair[2], hair[2], hair[1]); g.fillStyle = hair[0]; for (let x = 1; x < w; x += 4) g.fillRect(x, h * .5, 1, h);
      g.strokeStyle = hair[3]; g.lineWidth = 1.4; g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, 7 + (x / 4 % 2 ? 1.5 : -1.5)); g.stroke();
    }, { grain: 6 });
    const on = (a, v, lift = 0) => { const p = k.skin.at(a, v).p, r = Math.hypot(p[0], p[2]) || 1, far = 1 + u(lift) / r; return [p[0] * far, p[1], p[2] * far]; }, at = (...p) => p.map(u);
    const RIM = [[0, .6, -.03], [.125, .6, -.02], [.25, .6, .04], [.31, .62, .06], [.375, .66, .075], [.5, .71, .07], [.625, .66, .075], [.69, .62, .06], [.75, .6, .04], [.875, .6, -.02]], TOP = [.035, .045, .065, .075, .085, .09, .085, .075, .065, .045];
    const rim = RIM.map(p => on(...p)), top = RIM.map(([a], i) => on(a, .82, TOP[i]));
    k.put('head', shell(rim, top, at(0, 1.075, -.06), [, , , at(-.42, .18, .21), on(.42, .6, .04), on(.6, .57, .045), at(.42, .15, .21)], p => [p[0] * .86, p[1], p[2] * .86]), mop);
    /* and the locks that lie on it: three from the parting, the longest first, and one at the crown that would not be tied back. One, and lying back: two that stand are a pair of horns when he bows his head */
    const lock = k.plain(hair, 8, 12);
    for (const [from, to, wide, deep, bow] of [[on(.455, .8, .07), on(.515, .5, .05), .11, .045, .03], [on(.44, .79, .06), on(.36, .59, .05), .09, .04, .02], [on(.49, .82, .07), on(.615, .585, .05), .1, .04, .03],
      [on(.46, .9), at(-.03, 1.1, -.37), .1, .045, .03]]) {
      const mid = from.map((c, i) => (c + to[i]) / 2); k.put('head', blade(from, to, [mid[0], Math.hypot(mid[0], mid[2]) * .5, mid[2]], u(wide), u(deep), u(bow)), lock);
    }
  } }
};

export const SPECIES = Object.keys(ANIMALS);

/** An animal before anybody has chosen its colours. One that does not exist is a dog, and the console says so. */
export const coat = (kind = 'dog') => ({ ...BASE, ...(ANIMALS[kind] ?? (miss('species', kind, SPECIES), ANIMALS.dog)) });

export function head(kind, o) {
  const R = coat(kind), k = kit(o, R);
  if (o.look.eye) R.eye = colour(o.look.eye);
  if (o.look.nose) R.nose = colour(o.look.nose);
  R.make(k, o.C, o.look);
  k.finish();
  return { joints: k.joints, eyes: k.eyes, earK: k.earK, top: k.top * o.S, skin: k.skin, kit: k, ...R };
}
