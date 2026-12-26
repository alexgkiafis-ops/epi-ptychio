/* Writing that is really on something: chalk on a blackboard, paint on the ground, a sign on a wall. It is a picture on a flat surface
   of the world, so it has perspective, stands still when the camera turns, and is hidden by whatever is in front of it. What only
   belongs to somebody or hangs over the world (what a mouth says) is a label of src/ui/labels.js.

   In a place it is game.writing({ … }), which also puts it into the scene (src/main.js, docs/engine.md «Γραφή πάνω στα πράγματα»).

   createWriting({ at, face, look, tilt, w, h, draw, text, … }) → { mesh, draw(fn), set(text), tint(colour), fade(k), show(yes), words, remove() }
     at          { x, y, z }, the middle of the surface. In game.writing, on: something that moves, and then at is a place on it
     face        where it looks, as a character does: 0 south, π/2 east. tilt: radians it leans back, like a lectern.
                 Or 'up': it lies on the ground, and look is where somebody looks who reads it upright (π, north, if not told)
     w, h        metres
     draw(pen)   writes on it. Everything in metres from the top left corner, x to the right and y down. It is called again for every
                 size the picture is kept in, so it only draws, and always the same
     text        instead of draw: these words, as large as they fit. set('…') changes them. The same words of the same size, for a
                 letter on many plates, are one picture. ink: their colour
     same        beside draw: a name for what it draws. Whatever has the same name, size and colours is one picture as well, until one of them calls draw(fn). Not with a canvas as ground
     tint, fade  the whole of it in another colour (white marks take any), and 0 to 1 how strong the marks are. Both cost nothing
     ground      null: only the marks are there, over whatever the surface looks like. A colour or a canvas: this is the surface itself,
                 which is cheaper than two on top of each other. Its pixels stay square
     worn        0 to 1: how much of the marks has been rubbed off, like chalk (.35) or paint that was walked on
     fine        pixels for a metre. If not told, as many as are of use, and never more than LONG on the long side
     lift        metres in front of the surface that is there already
     fog         true where the scene has fog
     words       [{ text, x, y, size }]: what is written now, x to the right and y up from the middle. For the tools, which cannot read a picture

   pen: text(words, x, y, { size = .3, ink, align = 'centre', wide, wrap, weight })   mathematics as everywhere (src/ui/maths.js), several
                        lines with \n. x, y is the middle of its capitals ('left', 'right': their edge). size: the height of the line, in
                        metres, a capital is .7 of it. wide: never wider than this, it gets smaller. wrap: it breaks into lines at this
                        width. → { w, h, size }
        ring(x, y, r, { line, ink, fill })            line([[x, y]…], { line, ink, dash, close, fill })
        arrow([[x, y]…], { line, ink, tip })          tip: how long its point is      box(x, y, w, h, { line, ink, fill })
        g                                             the canvas itself, one unit is a metre
   lay(words, size, measure)   where each piece of a line goes, without a canvas (test/writing.test.js)

   When it is painted: not when it is made, because a region has a hundred of them and the player waits, but at the last moment before it is seen, or line by
   line while the region is made ready (map.userData.paint, game/next.js). So whatever draw() asks for has to be there until then.

   How it stays readable. The picture is drawn again for every smaller size it is seen at, with lines that never get thinner than a
   pixel, and not shrunk: a word far away is drawn small, not blurred. It is sampled a little sharper than usual (SHARP), and more
   finely along the way it leans away (SLANT). Of a surface with nothing under the marks only the parts that have marks are there. */
import * as THREE from 'three';
import { glyph, signs } from '../ui/maths.js';
import { dice, sheet } from './paint.js';

/** docs/tech.md: the long side of the largest picture of a writing, and pixels for a metre where nobody asks. */
export const LONG = 1024, FINE = 170;
const FONT = 'Zero, Handjet, Commissioner, sans-serif', SHARP = -.7, SLANT = 4, LEAST = 16;   /* LEAST: the long side of the smallest picture */
const CAP = .7, ROW = 1.08;                                       /* parts of the size: a capital, and from one line to the next */
const LIFT = { sub: { size: .74, up: -.2 }, sup: { size: .74, up: .36 } }, UNIT = .051;   /* UNIT: one of the 20 units of a drawn sign (maths.js) */

/* ---------- Words ---------- */
const PATHS = new Map();
/** A sign that maths.js draws: { w, d }, w of its 20 units wide, or null. */
function drawn(c) {
  if (!PATHS.has(c)) { const m = /viewBox="0 0 ([\d.]+) 20".*? d="([^"]+)"/.exec(glyph(c) ?? ''); PATHS.set(c, m && { w: +m[1], d: m[2] }); }
  return PATHS.get(c);
}

/** One line of words: { w, bits: [{ t, x, up, size, w, sign, bar, head }] }. t: letters that stand together. up: metres over the line.
    measure(t, size) → how wide. */
export function lay(words, size, measure) {
  const bits = [];
  let x = 0;
  for (const s of signs(words)) {
    const l = LIFT[s.lift], k = size * (l?.size ?? 1), up = size * (l?.up ?? 0), sign = drawn(s.c), last = bits.at(-1);
    if (!sign && last && !last.sign && last.up === up && last.size === k && last.bar === !!s.bar && last.head === !!s.head) last.t += s.c;
    else bits.push({ t: s.c, x: 0, up, size: k, w: 0, sign, bar: !!s.bar, head: !!s.head });
  }
  /* What is below the line stands under what is above it only in print. Here they follow each other. */
  for (const b of bits) { b.x = x; b.w = b.sign ? (b.sign.w + 1) * UNIT * b.size : measure(b.t, b.size); x += b.w; }
  return { w: x, bits };
}

/** Words into lines no wider than `wide`. */
export function broken(words, size, wide, measure) {
  const out = [];
  for (const line of String(words).split('\n')) {
    let now = '';
    for (const word of line.split(' ')) {
      const next = now ? `${now} ${word}` : word;
      if (now && wide && lay(next, size, measure).w > wide) { out.push(now); now = word; } else now = next;
    }
    out.push(now);
  }
  return out;
}

/** The pen for one picture. k: its pixels for a metre. part: only the lines of words from part.from to part.to are really written, and what is drawn between them, in the same order as always;
    part.more: there was something after that. part.raw: somebody took the canvas itself, so nobody knows what he draws. */
function createPen(g, k, colour, written, part = { from: 0, to: Infinity }, cache) {
  let line = 0; const mine = (lines = 0) => { const at = line; line += lines; part.more ||= at >= part.to; return at >= part.from && at < part.to; };
  const measure = (t, size) => { g.font = `700 ${size}px ${FONT}`; return g.measureText(t).width; }, thin = line => Math.max(line, 1.15 / k);
  /* Letters are measured at a size the browser likes. A font of .3 pixels, scaled up, is rounded to nothing. */
  const M = 64, wide = (t, size) => measure(t, M) * size / M;
  const trace = (points, close) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); };
  const finish = ({ line = .04, ink = colour, fill, dash }) => {
    if (!mine()) return;
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.setLineDash(dash ?? []); g.lineWidth = thin(line); g.strokeStyle = ink; g.stroke(); g.setLineDash([]); }
  };
  const pen = {
    get g() { part.raw = true; return g; },
    text(words, x, y, { size = .3, ink = colour, align = 'centre', wide: most = 0, wrap = 0, weight = 700 } = {}) {
      words = String(words ?? '');
      /* The pen works in metres. Only the strokes depend on the size of the picture. */
      const key = cache && JSON.stringify([words, size, most, wrap]);
      let plan = cache?.get(key);
      if (!plan) {
        const fit = () => { const lines = broken(words, size, wrap, wide).map(t => lay(t, size, wide)); return { lines, size, w: Math.max(...lines.map(l => l.w)) }; };
        plan = fit();
        if (most && plan.w > most) { size *= most / plan.w; plan = fit(); }
        cache?.set(key, plan);
      }
      const { lines, w } = plan; size = plan.size;
      const row = size * ROW, top = y - (lines.length - 1) * row / 2 + size * CAP / 2;
      written?.(words, x + (align === 'left' ? w / 2 : align === 'right' ? -w / 2 : 0), y, size);
      g.fillStyle = g.strokeStyle = ink; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.textBaseline = 'alphabetic';
      lines.forEach((l, i) => {
        const x0 = x - (align === 'left' ? 0 : align === 'right' ? l.w : l.w / 2);
        for (const b of l.bits) {
          if (!mine(1)) continue;
          const X = x0 + b.x, Y = top + i * row - b.up, em = b.size * k;
          if (b.sign) {
            const u = UNIT * b.size;
            g.save(); g.translate(X + u / 2, Y - 16.3 * u); g.scale(u, u); g.lineWidth = Math.max(2.1, 1.1 / (u * k)); g.stroke(new Path2D(b.sign.d)); g.restore();
          } else {
            g.save(); g.translate(X, Y); g.scale(1 / k, 1 / k); g.font = `${weight} ${em}px ${FONT}`; g.fillText(b.t, 0, 0);
            /* Small letters lose their thin parts to the grey between two pixels. */
            if (em < 15) { g.lineWidth = Math.min(.55, (15 - em) * .07); g.strokeText(b.t, 0, 0); }
            g.restore();
          }
          const bar = thin(.075 * b.size);
          if (b.bar) g.fillRect(X, Y - .87 * b.size, b.w, bar);
          if (b.head) g.fillRect(X, Y + .1 * b.size, b.w, bar);
        }
      });
      return { w, h: (lines.length - 1) * row + size, size };
    },
    line(points, o = {}) { g.lineCap = 'round'; g.lineJoin = 'round'; trace(points, o.close); finish(o); },
    ring(x, y, r, o = {}) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); finish(o); },
    box(x, y, w, h, o = {}) { g.lineJoin = 'miter'; g.beginPath(); g.rect(x, y, w, h); finish(o); },
    arrow(points, { line = .04, ink = colour, tip = Math.max(.16, line * 4.5) } = {}) {
      if (points.length < 2) return;
      const [x, y] = points.at(-1);
      /* The point leans the way the last bit of the line goes, seen from as far back as the point is long. */
      let i = points.length - 2;
      while (i > 0 && Math.hypot(points[i][0] - x, points[i][1] - y) < tip * .8) i--;
      const [px, py] = points[i], d = Math.hypot(x - px, y - py) || 1, dx = (x - px) / d, dy = (y - py) / d, half = Math.max(tip * .55, 2 / k);
      const body = points.filter(([a, b], j) => j < points.length - 1 && Math.hypot(a - x, b - y) > tip * .8);
      pen.line([...body, [x - dx * tip * .8, y - dy * tip * .8]], { line, ink });
      if (!mine()) return;
      trace([[x, y], [x - dx * tip - dy * half, y - dy * tip + dx * half], [x - dx * tip + dy * half, y - dy * tip - dx * half]], true);
      g.fillStyle = ink; g.fill();
    }
  };
  return pen;
}

/* ---------- The surface ---------- */

/** Kept out of the graphics card: these are drawn a few times, read back once and sent over. */
const brush = canvas => canvas.getContext('2d', { willReadFrequently: true });

/** Which way right, up and out of the surface are. */
export function axes(face = 0, look = Math.PI, tilt = 0) {
  if (face === 'up') { const s = Math.sin(look), c = Math.cos(look); return { right: [-c, 0, s], top: [s, 0, c], out: [0, 1, 0] }; }
  const s = Math.sin(face), c = Math.cos(face), st = Math.sin(tilt), ct = Math.cos(tilt);
  return { right: [c, 0, -s], top: [-s * st, ct, -c * st], out: [s * ct, st, c * ct] };
}

/** How large the pictures are: { k: pixels for a metre, sizes: [[w, h]…] }, each half of the one before it. */
export function sizes(w, h, fine = 0) {
  const k = Math.min(fine || FINE, LONG / Math.max(w, h)), out = [[Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]];
  while (Math.max(...out.at(-1)) > LEAST) out.push(out.at(-1).map(v => Math.max(1, v >> 1)));
  return { k: out[0][0] / w, sizes: out };
}

let speck = null;
/** Little holes, for chalk. One pattern for all. */
function specks() {
  if (speck) return speck;
  speck = sheet(128, 128);
  const g = brush(speck), rnd = dice(77);
  g.fillStyle = '#000';
  for (let i = 0; i < 2600; i++) { g.globalAlpha = .35 + .65 * rnd(); g.fillRect(rnd() * 128, rnd() * 128, 1 + rnd(), 1); }
  return speck;
}

/** Rectangles [x0, y0, x1, y1], as parts of 1, that together hold everything that is not clear in a picture. */
export function patches(alpha, w, h, nx, ny) {
  const out = [];
  for (let j = 0; j < ny; j++) {
    let from = -1;
    for (let i = 0; i <= nx; i++) {
      let any = false;
      /* a pixel more on every side, because the next larger picture has marks where this one rounds them away */
      if (i < nx) for (let y = Math.max(0, Math.floor(j * h / ny) - 1); y < Math.min(h, Math.ceil((j + 1) * h / ny) + 1) && !any; y++) for (let x = Math.max(0, Math.floor(i * w / nx) - 1); x < Math.min(w, Math.ceil((i + 1) * w / nx) + 1); x++) if (alpha(x, y)) { any = true; break; }
      if (any && from < 0) from = i;
      if (!any && from >= 0) { out.push([from / nx, j / ny, i / nx, (j + 1) / ny]); from = -1; }
    }
  }
  return out;
}

/** Where marks are drawn before they go onto their ground. One for each measure, for all of them: it is used at once. */
const desks = new Map();
let busy = false;   /* somebody is drawing: a picture that is asked for meanwhile takes a desk of its own */
function desk(w, h) {
  const up = v => 2 ** Math.ceil(Math.log2(v)), key = `${up(w)} ${up(h)}`;
  if (!desks.has(key)) desks.set(key, sheet(up(w), up(h)));
  return desks.get(key);
}

/** The picture of a writing, in all its sizes: { map, words, list, wet, draw(fn), paint(one), free(), users }. wet: not painted yet, so nobody knows what of it
    is clear. users: whoever wears it is told when it changes. */
function createPicture({ w, h, ink, ground, worn, fine }, draw) {
  const { sizes: all } = sizes(w, h, fine), clear = !ground, levels = all.map(([a, b]) => sheet(a, b)), words = [], users = new Set();
  const map = new THREE.CanvasTexture(levels[0]);
  map.mipmaps = levels; map.generateMipmaps = false; map.name = 'writing';
  map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.anisotropy = SLANT;
  /* The edge of a mark is half a mark over nothing, and nothing is black. So its colour comes with its strength already in it. */
  map.premultiplyAlpha = clear;
  const whole = [[0, 0, 1, 1]], me = { map, get words() { me.paint(); return words; }, users, list: whole, wet: false, gone: false };
  const note = (text, x, y, size) => { words.push({ text, x: x - w / 2, y: h / 2 - y, size }); };
  /** One of its sizes. some: only so many lines of words of it, and next time it goes on from there → true: all of it is painted. A letter costs a millisecond where there is no graphics card
      the first time it is seen in a size, and a note has sixty: that would be a moment one feels. */
  const cache = new Map();
  function size(i, some = Infinity) {
    const c = levels[i], p = half ?? { layer: clear ? null : busy || some < Infinity ? sheet(c.width, c.height) : desk(c.width, c.height), from: 0 }, { layer, from } = p, g = brush(layer ?? c), s = c.width / w, was = busy, part = { from, to: from + some, more: false, raw: false };
    half = null;
    if (!i && !from) words.length = 0;
    if (!from) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); }
    g.save(); g.scale(s, c.height / h);
    busy = true;
    try { draw?.(createPen(g, s, ink, i || from ? null : note, part, cache)); } finally { busy = was; g.restore(); }
    if (part.raw && some < Infinity) return size(i);
    if (part.more) { half = { layer, from: part.to }; return false; }
    if (worn && i < 3) { g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = worn / (1 + i * .7); g.fillStyle = g.createPattern(specks(), 'repeat'); g.fillRect(0, 0, c.width, c.height); g.restore(); }
    if (!layer) return true;
    const q = brush(c);
    if (typeof ground === 'string') { q.fillStyle = ground; q.fillRect(0, 0, c.width, c.height); } else { q.imageSmoothingEnabled = i > 1; q.drawImage(ground, 0, 0, c.width, c.height); }
    q.drawImage(layer, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
    return true;
  }
  /** All that is left, or only the next line of words of the next size. true: that was the last. */
  function paint(one) {
    while (at < levels.length) { if (size(at, one ? 1 : Infinity)) at++; if (one && at < levels.length) return false; }
    at = 0; cache.clear();
    if (clear) {
      const c = levels.find(c => Math.max(c.width, c.height) <= 256) ?? levels[0], d = brush(c).getImageData(0, 0, c.width, c.height).data;
      me.list = patches((x, y) => d[(y * c.width + x) * 4 + 3] > 0, c.width, c.height, Math.max(1, Math.min(24, c.width >> 3)), Math.max(1, Math.min(24, c.height >> 3)));
    }
    map.needsUpdate = true;
    return true;
  }
  let asked = 0, at = 0, half = null;   /* half: a size that is not finished */
  me.draw = fn => { cache.clear(); draw = fn; me.wet = true; asked++; at = 0; half = null; me.list = whole; for (const tell of users) tell(); };
  me.paint = map.userData.paint = one => {
    if (!me.wet || me.gone) return true;
    if (!paint(one)) return false;
    me.wet = false; for (const tell of users) tell();
    /* The letters may not have come yet: a browser fetches the ones for Greek, for signs and for our 0 when they are first asked for. */
    const font = `700 32px ${FONT}`, now = asked, fonts = globalThis.document?.fonts, all = words.map(t => t.text).join('');
    if (all && fonts && !fonts.check(font, all)) fonts.load(font, all).then(() => { if (!me.gone && now === asked && !me.wet) { paint(); for (const tell of users) tell(); } }, () => {});
    return true;
  };
  me.free = () => { me.gone = true; map.dispose(); };
  me.draw(draw);
  return me;
}

/* The same word on ten plates is one picture. When nobody wears it any more it is kept for a while: plates turn over and back again. */
const shared = new Map(), IDLE = 24;
function borrow(o, text, draw = null) {
  const key = JSON.stringify([text, !!draw, o.w, o.h, o.ink, o.ground, o.worn, o.fine]);
  let p = shared.get(key);
  shared.delete(key);
  p ??= Object.assign(createPicture(o, draw ?? (pen => { pen.text(text, o.w / 2, o.h / 2, { size: o.h / (text.split("\n").length * ROW + .08), wide: o.w * .92 }); })), { shared: true });
  shared.set(key, p);
  if (shared.size > IDLE) for (const [k, q] of shared) { if (shared.size <= IDLE) break; if (q !== p && !q.users.size) { shared.delete(k); q.free(); } }
  return p;
}

let drawing = false;   /* a picture is being painted in the middle of a frame */
export function createWriting({ at = { x: 0, y: 0, z: 0 }, face = 0, look = Math.PI, tilt = 0, w = 1, h = 1, draw = null, text = null, same = null, ink = '#fff2cf', ground = null, worn = 0, fine = 0, lift = .012, tint = '#ffffff', fog = false } = {}) {
  if (!Number.isFinite(at.x + at.y + at.z)) console.warn('A writing needs at: { x, y, z }.');
  const o = { w, h, ink, ground, worn, fine }, { right, top, out } = axes(face, look, tilt), clear = !ground, colour = new THREE.Color(tint);
  const material = new THREE.MeshBasicMaterial({ fog, ...clear && { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  material.name = 'writing';
  material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `diffuseColor *= texture2D(map, vMapUv, ${SHARP.toFixed(2)});`)
      .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor * gl_FragColor.a, fogFactor'));
  };
  material.customProgramCacheKey = () => 'writing';
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.name = 'writing'; mesh.matrixAutoUpdate = false; if (clear || typeof ground === 'string') mesh.userData.plate = clear ? null : ground;   /* what is left of it from afar (statue.js) */
  mesh.matrix.set(right[0], top[0], out[0], at.x + out[0] * lift, right[1], top[1], out[1], at.y + out[1] * lift, right[2], top[2], out[2], at.z + out[2] * lift, 0, 0, 0, 1);

  let picture = null, strength = 1, gone = false, late = false;
  /* What has not been painted yet is never left out: so all that is there is painted for the first picture of a place, behind the curtain. A shape cannot
     change while it is being drawn. The whole of the surface looks the same as only the parts with marks. */
  mesh.onBeforeRender = () => { if (!picture?.wet) return; drawing = true; try { picture.paint(); } catch (e) { console.error(e); } finally { drawing = false; } };
  mesh.onAfterRender = () => { if (late) spread(); };
  const told = () => { if (drawing) late = true; else spread(); };
  function spread() {
    late = false;
    mesh.frustumCulled = !picture.wet;
    const pos = [], uv = [], g = new THREE.BufferGeometry();
    for (const [x0, y0, x1, y1] of picture.list) for (const [u, v] of [[x0, y1], [x1, y1], [x1, y0], [x0, y1], [x1, y0], [x0, y0]]) { pos.push((u - .5) * w, (.5 - v) * h, 0); uv.push(u, 1 - v); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(w, h) / 2);
    mesh.geometry.dispose(); mesh.geometry = g;
  }
  function put(next) {
    if (next === picture) return;
    drop(); picture = next; picture.users.add(told); material.map = picture.map; spread();
  }
  function drop() { if (picture) { picture.users.delete(told); if (!picture.shared) picture.free(); picture = null; } }
  const colours = () => { material.color.copy(colour); if (clear) { material.color.multiplyScalar(strength); material.opacity = strength; } };
  const me = {
    mesh, get words() { return picture?.words ?? []; }, get tinted() { return '#' + colour.getHexString(); },
    draw(fn) { if (gone) return me; text = null; if (picture && !picture.shared) picture.draw(fn); else put(createPicture(o, fn)); return me; },
    set(t) { t = String(t ?? ''); if (!gone && t !== text) { text = t; if (typeof (ground ?? '') === 'string') put(borrow(o, t)); else console.warn('A writing on a canvas of its own takes draw(), not set().'); } return me; },
    tint(c) { colour.set(c); colours(); return me; },
    fade(k) { strength = Math.max(0, Math.min(1, k)); colours(); return me; },
    show(yes = true) { mesh.visible = !!yes; return me; },
    remove() { if (gone) return; gone = true; mesh.removeFromParent(); mesh.geometry.dispose(); material.dispose(); drop(); }
  };
  colours();
  if (text !== null) { const t = text; text = null; me.set(t); } else put(same === null ? createPicture(o, draw) : borrow(o, same, draw));
  return me;
}
