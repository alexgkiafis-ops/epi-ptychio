/* Makes the three small fonts of this folder, from the drawings below. They are ours: no other font is copied into them.

     node src/ui/signs/make.mjs      writes signs.ttf and zero.ttf beside itself
     build() → { 'signs.ttf': Uint8Array, 'zero.ttf': … }      the same files in memory (test/ui.test.js checks that the folder holds exactly these)
     SIGNS                           every sign that signs.ttf holds, as one string

   signs.ttf: the signs of the course that Commissioner does not have (∈ ∉ ∅ ⊆ ∪ ≠ ≤ → ⇒ ℕ ∀ …). Left to the computer, each
   comes from whatever font it has: another weight, another height, and where the font lacks ≠ it is put together as «=/». They
   are drawn here with the measures of Commissioner's own = + − < (the same middle line, the same width, a thickness between its
   medium and its semibold). style.css makes them part of the family Commissioner, so every text of the game gets them without
   asking. One weight for all: a browser joins the faces of a family only when they are for the same weights, so a bold face of
   the signs would take the bold letters away from Commissioner.
   zero.ttf: four signs. The 0 of Handjet without the bar inside it: at the size of the 0 in q_0 that bar made it an 8. And a Δ with a
   point: Handjet's is flat on top, and small it was an O («ΟΙΟΟΙΑ» on the tolls). And ( ) with a deep
   bow: Handjet's have square corners, so (a ∪ b) read as [a ∪ b], and both are signs of the exam. It is the first family of --big (style.css).

   A sign is a few lines of a pen: stroke() gives the outline of a line that is t thick, with sharp corners, and clip() cuts its ends
   straight. Outlines may lie over each other. Everything is in thousandths of the letter's height (em), y up from the line. */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/* ---------- Drawing ---------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const unit = a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** Ink goes clockwise and a hole the other way, so that outlines lying over each other add up and a hole stays a hole. */
const ink = p => area(p) > 0 ? [...p].reverse() : p, hole = p => area(p) < 0 ? [...p].reverse() : p;

/** The outline of a pen line through these points, t thick. closed: a ring, so the result is its outside and its hole. */
function stroke(points, t, closed = false) {
  const n = points.length, h = t / 2, left = [], right = [];
  for (let i = 0; i < n; i++) {
    const p = points[i], a = points[i - 1] ?? (closed ? points[n - 1] : null), b = points[i + 1] ?? (closed ? points[0] : null);
    const d1 = a && unit(sub(p, a)), d2 = b && unit(sub(b, p)), n1 = d1 && [-d1[1], d1[0]], n2 = d2 && [-d2[1], d2[0]];
    /* At a corner the two edges meet in a point: a mitre. At an end the pen stops square. */
    const m = n1 && n2 ? unit(add(n1, n2)) : n1 ?? n2, k = n1 && n2 ? h / Math.max(.2, m[0] * n1[0] + m[1] * n1[1]) : h;
    left.push(add(p, mul(m, k))); right.push(sub(p, mul(m, k)));
  }
  if (!closed) return [ink([...left, ...right.reverse()])];
  const [out, inner] = Math.abs(area(left)) > Math.abs(area(right)) ? [left, right] : [right, left];
  return [ink(out), hole(inner)];
}
/** Points on a part of a circle or an oval, from angle a to angle b in degrees (0 right, 90 up), ends included. */
const arc = (cx, cy, rx, ry, a, b, steps = Math.max(2, Math.ceil(Math.abs(b - a) / 10))) =>
  Array.from({ length: steps + 1 }, (_, i) => { const v = (a + (b - a) * i / steps) * Math.PI / 180; return [cx + rx * Math.cos(v), cy + ry * Math.sin(v)]; });
const ring = (cx, cy, rx, ry, t) => stroke(arc(cx, cy, rx, ry, 0, 360, 40).slice(0, -1), t, true);
const box = (x0, y0, x1, y1) => ink([[x0, y0], [x0, y1], [x1, y1], [x1, y0]]);
/** What is left of an outline on the side of a straight cut where ax + by ≤ c. */
function clip(p, a, b, c) {
  const out = [], side = q => a * q[0] + b * q[1] - c;
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length], s = side(q), e = side(r);
    if (s <= 0) out.push(q);
    if (s < 0 && e > 0 || s > 0 && e < 0) out.push(add(q, mul(sub(r, q), s / (s - e))));
  });
  return out;
}
const within = (shapes, { left = -1e4, right = 1e4, bottom = -1e4, top = 1e4 }) => shapes.map(p => clip(clip(clip(clip(p, -1, 0, -left), 1, 0, right), 0, -1, -bottom), 0, 1, top));
const flipX = (shapes, about) => shapes.map(p => p.map(([x, y]) => [2 * about - x, y]).reverse()), flipY = (shapes, about) => shapes.map(p => p.map(([x, y]) => [x, 2 * about - y]).reverse());
const turned = shapes => shapes.map(p => p.map(([x, y]) => [y, x]).reverse());   /* about the line x = y: what lay along the line stands up */
const moved = (shapes, dx, dy) => shapes.map(p => p.map(([x, y]) => [x + dx, y + dy]));
/** A band between two slanted edges, hollow: the doubled stroke of ℕ and ℤ. from, to: the ends of its left edge. wide: across. s: its line. */
function band(from, to, wide, s) {
  const out = [from, add(from, [wide, 0]), add(to, [wide, 0]), to], d = unit(sub(to, from)), lean = s / Math.abs(d[1]), up = Math.sign(to[1] - from[1]);
  const run = (to[0] - from[0]) / (to[1] - from[1]), a = [from[0] + lean + run * s * up, from[1] + s * up], b = [to[0] + lean - run * s * up, to[1] - s * up];
  return [ink(out), hole([a, add(a, [wide - 2 * lean, 0]), add(b, [wide - 2 * lean, 0]), b])];
}

/* ---------- The signs ---------- */
/* Commissioner, medium: = and − are 94 thick, stand between 58 and 514 and are 572 wide; their middle line is 301 up; a capital is 713 high. */
const AX = 301, CAP = 713, L = 58, R = 514, WIDE = 572;

/** Two strokes that meet in a point: >, with the outside of its point at (tip, 0). Each stroke goes `back` to the left and `half` to its side. */
function point(tip, back, half, pen) {
  const reach = pen / 2 / Math.sin(Math.atan2(half, back));
  return stroke([[tip - reach - back, half], [tip - reach, 0], [tip - reach - back, -half]], pen);
}

/** t: how thick the pen is. Commissioner's own = is 94 thick in medium, 112 in semibold. */
function signs(t) {
  const thin = t * .8, hair = t * .56, grow = (t - 94) * .6, g = {};
  const put = (c, wide, ...shapes) => { g[c] = { wide: Math.round(wide), shapes: shapes.flat().filter(p => p.length > 2) }; };
  const slash = (x0, y0, x1, y1) => stroke([[x0, y0], [x1, y1]], thin);

  /* = with a stroke through it */
  const top = AX + 162 + grow, low = AX - 162 - grow;
  put('≠', WIDE, [box(L + 4, top - t, R - 4, top), box(L + 4, low, R - 4, low + t)], slash(196, 28, 376, 574));
  /* < over a line, and the same turned round */
  const less = [...moved(within(flipX(point(R - L, R - L + 80, 262, t), (R - L) / 2), { right: R - L }), L, 440), box(L, 34, R, 34 + t)];
  put('≤', WIDE, less); put('≥', WIDE, flipX(less, WIDE / 2));
  /* ∈: a round back, two arms and the bar. ⊂ is the same without the bar. Both again over a line. */
  const cup = (y0, y1, right) => { const r = (y1 - y0 - t) / 2, cx = L + t / 2 + r, cy = (y0 + y1) / 2; return stroke([[right, cy + r], ...arc(cx, cy, r, r, 90, 270), [right, cy - r]], t); };
  const E = 508, member = [...cup(32, 570, E), box(L + t / 2, AX - t / 2, E, AX + t / 2)];
  put('∈', E + L, member); put('∉', E + L, member, slash(180, -46, 386, 648));
  put('⊂', E + L, cup(32, 570, E)); put('⊃', E + L, flipX(cup(32, 570, E), (E + L) / 2));
  const part = [...cup(196, 626, E), box(L, 34, E, 34 + t)];
  put('⊆', E + L, part); put('⊇', E + L, flipX(part, (E + L) / 2));
  /* ∪ stands on the line, ∩ hangs from the same height */
  const r = (R - L - t) / 2, union = stroke([[L + t / 2, 566], ...arc((L + R) / 2, r + t / 2 - 10, r, r, 180, 360), [R - t / 2, 566]], t);
  put('∪', WIDE, union); put('∩', WIDE, flipY(union, 283));
  const and = moved(within(turned(point(566, 640, (R - L) / 2 - t * .1, t)), { bottom: 0 }), (L + R) / 2, 0);
  put('∧', WIDE, and); put('∨', WIDE, flipY(and, 283));
  /* ∅: a ring with a stroke through it, longer than the ring is wide */
  put('∅', 660, ring(330, 336, 280 - t / 2, 280 - t / 2, t), slash(126, -18, 534, 690));
  /* ∘ and ◦: the small ring of «the one and then the other» */
  const small = ring(190, AX + 6, 132 - hair * .6, 132 - hair * .6, hair * 1.2);
  put('∘', 380, small); put('◦', 380, small);
  put('◎', 760, ring(380, 318, 300 - hair / 2, 300 - hair / 2, hair), ring(380, 318, 160 - hair / 2, 160 - hair / 2, hair));
  put('∖', 470, [ink([[36, 690], [36 + t * 1.12, 690], [434, -40], [434 - t * 1.12, -40]])]);
  put('⊢', 610, [box(70, 24, 70 + t, 616), box(70, 320 - t / 2, 548, 320 + t / 2)]);
  put('⊔', 590, stroke([[70 + t / 2, 478], [70 + t / 2, t / 2], [520 - t / 2, t / 2], [520 - t / 2, 478]], t));
  put('▷', 620, stroke([[78 + thin / 2, 76], [78 + thin / 2, 592], [548 - thin, 334]], thin, true));
  /* ∀ is an A on its head, ∃ an E that looks back */
  const foot = -50 - t * .2, spread = 292 - t * .58, at = y => spread * (y - foot) / (CAP + 10 - foot);
  put('∀', 700, within(stroke([[350 - spread, CAP + 10], [350, foot], [350 + spread, CAP + 10]], t * 1.04), { top: CAP, bottom: 0 }), [box(350 - at(470), 470, 350 + at(470), 470 + thin * 1.1)]);
  put('∃', 594, [box(510 - t * 1.14, 0, 510, CAP), box(64, CAP - t, 510, CAP), box(64, 0, 510, t), box(104, 362 - t / 2, 510, 362 + t / 2)]);
  /* √: a tick, a stroke down and a long one up */
  put('√', 640, within(stroke([[10, 318], [150, 392], [262, -70], [640, 930]], thin * 1.05), { left: 36, bottom: 0, top: 800 }));
  put('✓', 760, within(stroke([[30, 400], [256, 30], [730, 760]], t * 1.05), { left: 50, top: 690, bottom: 40 }));
  const angle = moved(within(flipX(point(0, 190, 520, thin), 0), { top: 458, bottom: -458 }), 100, 322);
  put('⟨', 380, angle); put('⟩', 380, flipX(angle, 190));

  /* Arrows. The head is two strokes that meet in a point; a double arrow has two shafts that end inside the head. */
  const arrow = (from, tip) => [box(from, AX - t / 2, tip - t * .9, AX + t / 2), ...moved(point(tip, 196, 176, t), 0, AX)];
  const double = (from, tip) => { const end = tip - thin / 2 / Math.sin(Math.atan2(236, 216)) - 96 * 216 / 236;
    return [box(from, AX + 96 - thin / 2, end, AX + 96 + thin / 2), box(from, AX - 96 - thin / 2, end, AX - 96 + thin / 2), ...moved(point(tip, 216, 236, thin), 0, AX)]; };
  put('→', 860, arrow(70, 790)); put('←', 860, flipX(arrow(70, 790), 430));
  put('⇒', 900, double(70, 830)); put('⇐', 900, flipX(double(70, 830), 450));
  put('⇔', 1040, double(520, 970), flipX(double(520, 970), 520));
  const up = moved(turned(moved(arrow(70, 760), 0, -AX)), 270, -90);   /* → stood on its end */
  put('↑', 540, up); put('↓', 540, flipY(up, 325));

  /* ℕ ℤ ℚ ℝ: capitals with one stroke doubled, as they are written on a board */
  put('ℕ', 760, [box(84, 0, 84 + hair, CAP), box(676 - hair, 0, 676, CAP)], band([84, CAP], [676 - 176, 0], 176, hair));
  put('ℤ', 690, [box(52, CAP - thin, 638, CAP), box(52, 0, 638, thin)], band([52, 0], [638 - 196, CAP], 196, hair));
  const bowl = (CAP - 356) / 2 - hair / 2, mid = CAP - hair / 2 - bowl;
  put('ℝ', 700, stroke([[84 + hair / 2, hair / 2], [84 + hair / 2, CAP - hair / 2], [234 - hair / 2, CAP - hair / 2], [234 - hair / 2, hair / 2]], hair, true),
    stroke([[234 - hair, CAP - hair / 2], ...arc(420, mid, bowl, bowl, 90, -90, 14), [234 - hair, mid - bowl]], hair),
    within(stroke([[330, 400], [640, -40]], thin * 1.1), { bottom: 0, top: 356 }));
  put('ℚ', 800, ring(400, 357, 354 - hair / 2, 369 - hair / 2, hair), [box(196, 80, 196 + hair, 634)], within(stroke([[452, 150], [760, -160]], thin), { bottom: -150 }));
  return g;
}
/** Every sign of the two signs fonts. */
const PEN = 102;
export const SIGNS = Object.keys(signs(PEN)).join('');

/* The 0 of Handjet is its O with a bar inside. This is that O: the same measures, 850 to the em, and nothing inside. */
const BOW = stroke(arc(322, 275, 232, 400, 112, 248, 14), 92);
const ZERO = { '0': { wide: 350, shapes: [ink([[85, -15], [265, -15], [265, 35], [315, 35], [315, 515], [265, 515], [265, 565], [85, 565], [85, 515], [35, 515], [35, 35], [85, 35]]), hole([[115, 65], [235, 65], [235, 485], [115, 485]])] },
  'Δ': { wide: 440, shapes: [ink([[15, 0], [15, 60], [170, 565], [270, 565], [425, 60], [425, 0]]), hole([[118, 80], [322, 80], [220, 430]])] },
  '(': { wide: 320, shapes: BOW }, ')': { wide: 320, shapes: flipX(BOW, 160) } };

/* ---------- The file ---------- */
const bytes = (...parts) => { const all = parts.flat(Infinity); return Uint8Array.from(all); };
const u16 = v => [v >> 8 & 255, v & 255], u32 = v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255], i16 = v => u16(v & 0xffff), tag = s => [...s].map(c => c.charCodeAt(0));
const padded = b => { const out = new Uint8Array(Math.ceil(b.length / 4) * 4); out.set(b); return out; };
const sum = b => { let s = 0; const v = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < b.length; i += 4) s = (s + v.getUint32(i)) >>> 0; return s; };

/** One TrueType font. glyphs: { sign: { wide, shapes } }. up, down: how far a line of it reaches above and below the line of writing. */
function font({ family, weight = 400, em = 1000, up, down, cap, high, glyphs }) {
  const codes = Object.keys(glyphs).map(c => c.codePointAt(0)).sort((a, b) => a - b), style = 'Regular', bold = false;
  /* Glyph 0 is the one for what is missing, and it is empty: the next family draws that. */
  const list = [{ wide: Math.round(em / 2), shapes: [] }, ...codes.map(c => glyphs[String.fromCodePoint(c)])];
  const data = list.map(({ shapes }) => {
    const rings = shapes.map(p => p.map(([x, y]) => [Math.round(x), Math.round(y)]).filter((q, i, a) => { const b = a[(i + 1) % a.length]; return q[0] !== b[0] || q[1] !== b[1]; })).filter(p => p.length > 2);
    const points = rings.flat();
    if (!points.length) return { glyf: new Uint8Array(0), n: 0, rings: 0, box: [0, 0, 0, 0] };
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]), around = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const ends = []; let at = -1;
    for (const r of rings) ends.push(at += r.length);
    /* Each point is a step from the one before: one byte where that is enough. Bit 6 of the first says that outlines may overlap. */
    const flags = [], dx = [], dy = []; let px = 0, py = 0;
    points.forEach(([x, y], i) => {
      let f = 1 | (i ? 0 : 64);
      for (const [d, short, same, to] of [[x - px, 2, 16, dx], [y - py, 4, 32, dy]]) {
        if (d === 0) f |= same; else if (Math.abs(d) < 256) { f |= short | (d > 0 ? same : 0); to.push(Math.abs(d)); } else to.push(...i16(d));
      }
      flags.push(f); px = x; py = y;
    });
    return { glyf: padded(bytes(i16(rings.length), around.map(i16), ends.map(u16), u16(0), flags, dx, dy)), n: points.length, rings: rings.length, box: around };
  });
  const drawn = data.filter(d => d.n), all = k => drawn.map(d => d.box[k]), wides = list.map(g => g.wide);
  const x0 = Math.min(...all(0)), y0 = Math.min(...all(1)), x1 = Math.max(...all(2)), y1 = Math.max(...all(3));
  const loca = []; let off = 0;
  for (const d of data) { loca.push(u32(off)); off += d.glyf.length; }
  loca.push(u32(off));

  /* Which sign is which glyph: runs of signs that follow each other, and the end mark the format asks for. */
  const runs = [];
  codes.forEach((c, i) => { const last = runs.at(-1); if (last && last.to === c - 1) last.to = c; else runs.push({ from: c, to: c, delta: (i + 1 - c) & 0xffff }); });
  runs.push({ from: 0xffff, to: 0xffff, delta: 1 });
  const seg = runs.length, pow = 2 ** Math.floor(Math.log2(seg)), sub4 = [u16(4), u16(16 + seg * 8), u16(0), u16(seg * 2), u16(pow * 2), u16(Math.log2(pow)), u16(seg * 2 - pow * 2),
    runs.map(r => u16(r.to)), u16(0), runs.map(r => u16(r.from)), runs.map(r => u16(r.delta)), runs.map(() => u16(0))];
  const text = s => [...s].flatMap(c => u16(c.charCodeAt(0))), full = style === 'Regular' ? family : `${family} ${style}`;
  const names = [[1, family], [2, style], [3, `${full}; epi-ptychio`], [4, full], [5, 'Version 1.0'], [6, full.replace(/\s+/g, '-')]].map(([id, s]) => [id, text(s)]);
  let at = 0;
  const records = names.map(([id, s]) => { const r = [u16(3), u16(1), u16(0x409), u16(id), u16(s.length), u16(at)]; at += s.length; return r; });
  const lsb = data.map(d => d.box[0]), rsb = list.map((g, i) => g.wide - data[i].box[2]).filter((_, i) => data[i].n);
  const tables = {
    'OS/2': bytes(u16(4), i16(Math.round(wides.reduce((a, b) => a + b, 0) / wides.length)), u16(weight), u16(5), u16(0),
      [650, 600, 0, 75, 650, 600, 0, 350, 50, 300].map(v => i16(Math.round(v * em / 1000))), i16(0), [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      u32(codes[0] < 128 ? 1 : 0), u32(codes.some(c => c > 0x2100) ? 0x60 | 0x2008 : 0), u32(0), u32(0), tag('EPTY'), u16(bold ? 0xa0 : 0xc0), u16(codes[0]), u16(codes.at(-1)),
      i16(up), i16(-down), i16(0), u16(up), u16(down), u32(1), u32(0), i16(high), i16(cap), u16(0), u16(32), u16(0)),
    cmap: bytes(u16(0), u16(1), u16(3), u16(1), u32(12), sub4),
    gasp: bytes(u16(1), u16(1), u16(0xffff), u16(0x000a)),
    glyf: bytes(...data.map(d => [...d.glyf])),
    head: bytes(u16(1), u16(0), u32(0x10000), u32(0), u32(0x5f0f3cf5), u16(0x000b), u16(em), [0, 0, 0, 0, 0xd0, 0, 0, 0], [0, 0, 0, 0, 0xd0, 0, 0, 0], i16(x0), i16(y0), i16(x1), i16(y1), u16(bold ? 1 : 0), u16(8), i16(2), i16(1), i16(0)),
    hhea: bytes(u32(0x10000), i16(up), i16(-down), i16(0), u16(Math.max(...wides)), i16(Math.min(...lsb.filter((_, i) => data[i].n))), i16(Math.min(...rsb)), i16(x1), i16(1), i16(0), i16(0), [0, 0, 0, 0, 0, 0, 0, 0], i16(0), u16(list.length)),
    hmtx: bytes(list.map((g, i) => [u16(g.wide), i16(lsb[i])])),
    loca: bytes(loca),
    maxp: bytes(u32(0x10000), u16(list.length), u16(Math.max(...data.map(d => d.n))), u16(Math.max(...data.map(d => d.rings))), u16(0), u16(0), u16(2), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0)),
    name: bytes(u16(0), u16(names.length), u16(6 + 12 * names.length), records, names.map(n => n[1])),
    post: bytes(u32(0x30000), u32(0), i16(-Math.round(em * .1)), i16(Math.round(em * .05)), u32(0), u32(0), u32(0), u32(0), u32(0))
  };
  const tags = Object.keys(tables).sort(), n = tags.length, top = 2 ** Math.floor(Math.log2(n));
  let where = 12 + 16 * n;
  const dir = [], body = [];
  for (const name of tags) { const b = padded(tables[name]); dir.push(tag(name), u32(sum(b)), u32(where), u32(tables[name].length)); body.push([...b]); where += b.length; }
  const file = bytes(u32(0x10000), u16(n), u16(top * 16), u16(Math.log2(top)), u16(n * 16 - top * 16), dir, body);
  /* The file says of itself what it adds up to. That number stands in the table called head. */
  const head = 12 + 16 * n + tags.slice(0, tags.indexOf('head')).reduce((s, name) => s + padded(tables[name]).length, 0);
  file.set(u32((0xb1b0afba - sum(file)) >>> 0), head + 8);
  return file;
}

export function build() {
  const text = { em: 1000, up: 1017, down: 206, cap: CAP, high: 505 };   /* a line of Commissioner, so that a sign never makes its line taller */
  return {
    'signs.ttf': font({ family: 'Epi Signs', weight: 500, ...text, glyphs: signs(PEN) }),
    'zero.ttf': font({ family: 'Epi Zero', weight: 700, em: 850, up: 750, down: 200, cap: 565, high: 425, glyphs: ZERO })
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, file] of Object.entries(build())) { await writeFile(new URL(name, import.meta.url), file); console.log(`${name}  ${file.length} bytes`); }
}
