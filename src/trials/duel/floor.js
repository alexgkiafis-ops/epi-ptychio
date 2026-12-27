/* What one sees of the duel on the ground: the row with its frame, the tiles, his yellow line, his bracket, the four slabs of the moves, the two squares, the slabs of the levels and the board.
   It knows nothing of the game: show(match.show) is the whole picture, and it gets there by itself, tile by tile. Metres from the middle of the row, x east, z south.

     const f = await createFloor({ game, group, rest })
       show(s, snap)       this is how it is now. snap: at once, without a step between
       line(cells)         the yellow line on its way, anywhere between two cells      bracket(cut | null)   his bracket looks at this piece { p, q }, or is where it belongs again
       flash()             the ab and ba on the seams light up in turn
       update(dt)          every frame
     PLACES                where things are: south and north, the two squares, and levels, the four slabs */
import * as THREE from 'three';
import { batch, fades, flat } from '../../engine/batch.js';
import { block } from '../../engine/shapes.js';
import { room } from './rules.js';
import { BOARD, BOX, IN } from './words.js';

export const PLACES = { south: { x: 0, z: 2.7, yaw: Math.PI }, north: { x: 0, z: -2.7, yaw: 0 }, levels: [-2.25, -.75, .75, 2.25].map(x => ({ x, z: 4.7 })) };
/** The way round the row when they change squares, from the south to the north. d: −1 round its western end. */
export const round = d => [{ x: d * .9, z: 1.75 }, { x: d * 5.85, z: 1.75 }, { x: d * 5.85, z: -1.75 }, { x: d * .9, z: -1.75 }];
const LEFT = -4.2, STEP = .7, WIDE = 8.4, LETTER = .5, UP = .12;
const GROUND = { 1: '#262b36', 2: '#1f3a3d', 3: '#3a2630', 4: '#2c2a45' }, FRAME = { idle: '#5a6070', in: '#3fbf6f', out: '#e0503c' }, CREAM = '#f4efe0', A = '#f08a2e', B = '#3c8fe0', INK = { a: '#1b1208', b: '#0b1a2b' };
const SLABS = [[-3.3, -2.7], [-3.3, 2.7], [3.3, -2.7], [3.3, 2.7]];

/** The face of a tile. kind: 'plain' only its colour, 'full', 'rim' it is in y, 'ghost' it is not there yet. */
function face(c, pow, kind) {
  const w = pow ? 128 : 64, canvas = Object.assign(document.createElement('canvas'), { width: w, height: 64 }), g = canvas.getContext('2d'), tone = c === 'a' ? A : B, rim = kind === 'rim' || kind === 'thin';
  g.fillStyle = kind === 'ghost' ? '#20242e' : tone; g.fillRect(0, 0, w, 64);
  g.lineWidth = kind === 'ghost' ? 6 : rim ? 14 : 4; g.strokeStyle = kind === 'ghost' ? tone : rim ? CREAM : INK[c]; g.strokeRect(g.lineWidth / 2 - 1, g.lineWidth / 2 - 1, w - g.lineWidth + 2, 66 - g.lineWidth);
  if (kind !== 'plain' && kind !== 'thin') {
    g.fillStyle = kind === 'ghost' ? tone : INK[c]; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '800 58px Commissioner, sans-serif'; g.fillText(c, pow ? 42 : 32, c === 'a' ? 47 : 52);
    if (pow) { g.font = '800 36px Commissioner, sans-serif'; g.fillText('n', 74, 28); for (const x of [98, 108, 118]) g.fillRect(x - 3, 40, 6, 6); }
  }
  const t = new THREE.CanvasTexture(canvas); t.anisotropy = 4; return t;
}
/** A box of one by one, .08 high, that wears its picture on top and the lower edge of it on its sides. */
function plate() {
  const g = new THREE.BoxGeometry(1, .08, 1), uv = g.attributes.uv, n = g.attributes.normal, colour = [];
  for (let i = 0; i < uv.count; i++) { const top = n.getY(i) > .5, v = top ? 1 : .62; if (!top) uv.setXY(i, .5, .5 / 64); colour.push(v, v, v); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3)); return g;
}

/** Words without mathematics, as large as they fit, in the letters of the talk box: those of the boards have an i without a dot and a 3 like an a when they lie on the ground. */
const words = (text, w, h, ink = CREAM, most = .74) => ({ g }) => { let size = most; const font = () => { g.font = `700 ${size}px Commissioner, sans-serif`; }; font(); size = Math.min(size, size * w * .93 / g.measureText(text).width); font(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, w / 2, h / 2 + size * .34); };

export const POSTS = [-2.6, 2.6];
export async function createFloor({ game, group, rest }) {
  const plain = flat(), paint = (c, more) => new THREE.MeshBasicMaterial({ color: c, fog: false, ...more }), mesh = (g, m, x = 0, y = 0, z = 0, on = group) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); on.add(o); return o; };
  const slab = (w, d, y, m, x = 0, z = 0) => mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m, x, y, z);
  const write = o => game.writing({ on: group, lift: 0, ...o }), lies = (x, z, w, h, o) => write({ at: { x, y: .055, z }, face: 'up', w, h, ...o });

  /* ---------- What never changes ---------- */
  const b = batch(([, ny]) => { const v = .7 + .3 * ny; return [v, v, v]; }), put = (x0, x1, z0, z1, y, tint, y0 = 0) => b.add(block(x0, x1, y0, y, z0, z1, { size: 0, skip: 'y' }), plain, { tint });
  for (const [x0, x1, z0, z1] of [[-6.28, 6.28, -6.28, -6.2], [-6.28, 6.28, 6.2, 6.28], [-6.28, -6.2, -6.2, 6.2], [6.2, 6.28, -6.2, 6.2]]) put(x0, x1, z0, z1, .03, '#efe6d0');
  put(-4.4, 4.4, -.5, .5, .03, '#171a22'); for (let j = 1; j < 12; j++) put(LEFT + STEP * j - .012, LEFT + STEP * j + .012, -.4, .4, .034, '#2c3140');
  for (const [x, z] of SLABS) put(x - 1.5, x + 1.5, z - .6, z + .6, .032, '#323846');
  /* Whoever comes in from behind has the back of the board right before the lens: there it is gone, as the easel is. */
  const back = batch(([, ny]) => { const v = .7 + .3 * ny; return [v, v, v]; }), wood = flat(); for (const x of POSTS) back.add(block(x - .07, x + .07, 0, 3.8, -5.02, -4.92, { size: 0 }), wood, { tint: '#4a4038', line: true });
  back.add(block(-3.26, 3.26, 2.24, 3.96, -4.98, -4.91, { size: 0 }), wood, { tint: '#6b4a2e', line: true });
  group.add(b.build(), fades(back.build(), 3.6, 5.4)); await rest();
  const ground = slab(12.4, 12.4, .02, paint(GROUND[1])), halves = [[-2.2, A], [2.2, B]].map(([x, c]) => slab(4.4, 1, .036, paint(c, { transparent: true, opacity: .13, depthWrite: false }), x));
  /* The way they go when they change squares. */
  const d = batch(), way = []; for (const s of [-1, 1]) { const p = round(s); for (let i = 0; i < 3; i++) { const q = p[i], e = p[i + 1], l = Math.hypot(e.x - q.x, e.z - q.z), a = Math.atan2(e.x - q.x, e.z - q.z); for (let t = .2; t < l - .2; t += .55) way.push([q.x + (e.x - q.x) * (t + .15) / l, q.z + (e.z - q.z) * (t + .15) / l, a]); } }
  for (const [x, z, a] of way) d.add(block(-.04, .04, 0, .03, -.15, .15, { size: 0, skip: 'y' }), plain, { tint: '#efe6d0', at: new THREE.Matrix4().makeRotationY(a).setPosition(x, .012, z) });
  const dashes = d.build(); dashes.visible = false; group.add(dashes); await rest();

  /* ---------- What is written ---------- */
  const feet = pen => { pen.box(.03, .03, 1.34, 1.34, { line: .05, ink: '#efe6d0' }); for (const x of [.47, .93]) { for (const [a, l] of [[-.55, .24], [0, .3], [.55, .24]]) pen.line([[x, .84], [x + Math.sin(a) * l, .84 - Math.cos(a) * l]], { line: .055, ink: '#efe6d0' }); pen.line([[x, .84], [x, .98]], { line: .055, ink: '#efe6d0' }); } };
  lies(PLACES.south.x, PLACES.south.z, 1.4, 1.4, { draw: feet, same: 'duel feet' }); lies(PLACES.north.x, PLACES.north.z, 1.4, 1.4, { draw: feet, same: 'duel feet', look: 0 });
  lies(-1.3, 2.7, .6, .6, { ground: A, ink: INK.a, text: 'a' }); lies(1.3, 2.7, .6, .6, { ground: B, ink: INK.b, text: 'b' }); const power = lies(0, 1.75, .6, .6, { ground: '#cdb98f', ink: '#1c1208', text: 'ⁿ' }); await rest();
  const moves = SLABS.map(([x, z]) => lies(x, z, 2.9, 1.14, { draw: () => {} })), digits = PLACES.levels.map((p, k) => lies(p.x, p.z, 1, 1, { ground: '#4a546e', text: `${k + 1}` }));
  const chalk = { south: lies(0, 3.75, 2.6, .5, { draw: () => {} }), north: lies(1.25, -2.7, .9, .9, { draw: () => {} }) }, called = new THREE.Group(); group.add(called);
  const name = game.writing({ on: called, at: { x: 0, y: .055, z: 1.02 }, face: 'up', lift: 0, w: 1.9, h: .72, draw: () => {} });
  const signs = { idle: slab(1.5, 1, .05, paint('#3a4050'), 5.37), ...Object.fromEntries([['in', '✓', [IN], '#06240f'], ['out', '✗', ['ΔΕΝ', IN], '#2b0803']].map(([k, sign, say, ink]) => [k, lies(5.37, 0, 1.5, 1, { ground: FRAME[k], draw: pen => {
    pen.text(sign, .75, say.length > 1 ? .2 : .32, { size: say.length > 1 ? .42 : .64, ink }); say.forEach((l, i) => { const { g } = pen; g.fillStyle = ink; g.font = '800 .3px Commissioner, sans-serif'; g.textAlign = 'center'; g.fillText(l, .75, 1.86 - say.length * .48 + i * .29 - (say.length > 1 ? .22 : .5)); }); } })])) };
  const board = write({ at: { x: 0, y: 3.1, z: -4.9 }, w: 6.4, h: 1.6, ground: '#1e3a34', draw: () => {} }), sheet = k => pen => { const [a, l, c] = BOARD[k]; pen.text(a, 3.2, .3, { size: .4, wide: 6.1 }); pen.text(l, 3.2, .82, { size: .5, wide: 6.1, ink: '#ffe9a8' }); pen.text(c, 3.2, 1.33, { size: .38, wide: 6.1 }); }; await rest();

  /* ---------- What moves ---------- */
  const edge = batch(), white = flat(); for (const [x0, x1, z0, z1] of [[-4.52, 4.52, -.62, -.5], [-4.52, 4.52, .5, .62], [-4.52, -4.4, -.5, .5], [4.4, 4.52, -.5, .5]]) edge.add(block(x0, x1, 0, .05, z0, z1, { size: 0, skip: 'y' }), white); group.add(edge.build());
  const rim = slab(3.16, 1.36, .036, paint(CREAM)), lit = slab(3, 1.2, .044, paint('#46506a')), ruler = mesh(new THREE.BoxGeometry(.1, .1, 1.6), paint('#ffe14d'), 0, .06);
  const cream = paint(CREAM), posts = [0, 1].map(() => mesh(new THREE.BoxGeometry(.08, .8, .08), cream, 0, .4, -.46)), bar = mesh(new THREE.BoxGeometry(1, .1, .08), cream, 0, .8, -.46), over = new THREE.Group(); group.add(over);
  const often = game.writing({ on: over, at: { x: 0, y: 1.02, z: -.44 }, w: .8, h: .4, ground: '#1c1208', draw: () => {} });
  const faces = new Map(), body = plate(), dress = (c, pow, kind) => { const key = c + pow + kind; if (!faces.has(key)) faces.set(key, flat(face(c, pow, kind))); return faces.get(key); }, tiles = new Map(), spare = [];
  /* On the last level a small plate stands on every seam and says what is counted there: ab or ba. */
  const plates = ['ab', 'ba'].map(s => { const c = Object.assign(document.createElement('canvas'), { width: 128, height: 72 }), g = c.getContext('2d'); g.fillStyle = CREAM; g.fillRect(0, 0, 128, 72); g.lineWidth = 8; g.strokeStyle = '#1c1208'; g.strokeRect(4, 4, 120, 64); g.fillStyle = '#1c1208'; g.textAlign = 'center'; g.font = '800 58px Commissioner, sans-serif'; g.fillText(s, 64, 55); const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.6, .34), paint('#ffffff', { map: new THREE.CanvasTexture(c) }), 12); m.frustumCulled = false; group.add(m); return m; });
  const M = new THREE.Matrix4(), dim = new THREE.Color('#ffffff'), hot = new THREE.Color('#ffc42b'); for (const m of plates) for (let i = 0; i < 12; i++) m.setColorAt(i, dim);
  for (const c of 'ab') for (const k of ['full', 'rim', 'ghost']) dress(c, false, k); await rest();

  let now = null, looked = null, lineAt = null, seams = [], lights = Infinity;
  const at = { rule: 0, from: 0, to: 0, high: 0 }, want = { rule: null, from: 0, to: 0, high: 0 };
  const step = s => { const n = room(s.cells.map(c => c.pow ? 'A' : 'a').join('')); return n > 12 ? WIDE / n : STEP; };
  /* What costs a picture is painted only when it says something else. */
  const last = {}, changed = (key, v) => { const t = JSON.stringify(v); if (last[key] === t) return false; last[key] = t; return true; };

  function show(s, snap = false) {
    now = s; const one = step(s);
    ground.material.color.set(GROUND[s.level]); for (const h of halves) h.visible = s.level % 2 === 1;
    if (changed('board', s.board)) board.draw(sheet(s.board));
    s.slabs.forEach((t, k) => { if (changed(`slab${k}`, [t, s.turned > k])) moves[k].draw(pen => { const [a, z] = t.split(' · '), two = z && t.length > 9; if (t.endsWith(BOX)) { pen.text(t.slice(0, -BOX.length), 1.12, .57, { size: .72 }); pen.box(1.68, .25, .62, .62, { line: .06, ink: CREAM }); } else if (two && !/\^/.test(z)) { words(a, 2.9, .56, CREAM, .5)(pen); pen.g.save(); pen.g.translate(0, .52); words(z, 2.9, .56, CREAM, .5)(pen); pen.g.restore(); } else if (two) { pen.text(a, 1.45, .3, { size: .46, wide: 2.8 }); pen.text(z, 1.45, .8, { size: .5, wide: 2.8 }); } else if (/\^/.test(t)) pen.text(t, 1.45, .57, { size: .72, wide: 2.75 }); else words(t, 2.9, 1.14)(pen); if (s.turned > k) pen.box(.03, .03, 2.84, 1.08, { line: .04, ink: '#3fbf6f' }); }); });
    lit.visible = rim.visible = s.light > 0; if (s.light) { const [x, z] = SLABS[s.light - 1]; rim.position.set(x, .036, z); lit.position.set(x, .044, z); }
    digits.forEach((w, k) => { w.set(s.won.includes(k + 1) ? `${k + 1} ✓` : `${k + 1}`).tint(s.level === k + 1 ? '#ffffff' : '#a8a8b4'); });
    const strokes = (k, a, b, far, x0, y0) => pen => { for (let i = 0; i < Math.min(k, 15); i++) { const five = Math.floor(i / 5), n = i % 5, x = x0 + n * a + (far ? five * 5.6 * a : 0), y = y0 + (far ? 0 : five * (b + .06)); pen.line(n === 4 ? [[x - 3.7 * a, y + b * .9], [x - .3 * a, y + b * .1]] : [[x, y], [x + .02, y + b]], { line: .045, ink: '#fff' }); } };
    if (changed('south', [s.side, s.marks])) { const you = s.side === 'south'; chalk.south.draw(strokes(you ? s.marks.you : s.marks.him, .15, .36, true, .1, .07)); chalk.north.draw(strokes(you ? s.marks.him : s.marks.you, .16, .22, false, .1, .05)); }
    white.color.set(FRAME[s.frame]); for (const k of ['idle', 'in', 'out']) if (k === 'idle') signs.idle.visible = s.frame === k; else signs[k].show(s.frame === k);
    power.show(s.power); dashes.visible = s.both;
    want.rule = s.line === null ? null : LEFT + STEP * s.line; if (s.n !== null && changed('n', s.n)) name.draw(words(`n = ${s.n}`, 1.9, .72, '#ffe14d', .8)); if (snap || want.rule === null) at.rule = want.rule ?? LEFT; lineAt = null;
    if (s.bar) { want.from = LEFT + one * s.bar.from; want.to = LEFT + one * s.bar.to; want.high = 1; if (changed('bar', s.bar.text)) often.draw(words(s.bar.text, .8, .4, CREAM, .42)); } else want.high = 0;
    looked = null; if (snap) Object.assign(at, { from: want.from, to: want.to, high: want.high });

    /* The tiles. The same tile stays the same, and goes to where it is now. */
    const here = new Set(); let x = LEFT; seams = [];
    s.cells.forEach((c, i) => {
      const w = one * (c.pow ? 2 : 1), kind = c.ghost ? 'ghost' : c.at === 'y' ? one < LETTER ? 'thin' : 'rim' : one < LETTER ? 'plain' : 'full'; let t = tiles.get(c.id); here.add(c.id);
      if (!t) { t = spare.pop() ?? { mesh: mesh(body, null) }; tiles.set(c.id, t); t.new = true; t.k = snap ? 1 : 0; t.mesh.visible = true; }
      t.x = x + w / 2; t.w = w - .1 * Math.min(1, one / STEP); t.y = c.at === 'y' ? UP : s.locked ? 0 : .02; t.mesh.material = dress(c.c, c.pow, kind);
      if (t.new || snap) { t.mesh.position.set(t.x, .07 + t.y, 0); t.mesh.scale.set(t.w, 1, .6); t.new = false; }
      if (s.level === 4 && i && s.cells[i - 1].c !== c.c) seams.push([x, c.c === 'b']);
      x += w;
    });
    for (const [id, t] of tiles) if (!here.has(id)) { t.mesh.visible = false; tiles.delete(id); spare.push(t); }
    /* They change all the time, so the one with number i is number i >> 1 of its kind. */
    plates.forEach((m, k) => { const mine = seams.filter(([, ab]) => ab === !k), wide = Math.min(1, one / STEP); m.count = mine.length; mine.forEach(([x], i) => m.setMatrixAt(i, M.makeScale(wide, wide, 1).setPosition(x, .36, -.33))); m.instanceMatrix.needsUpdate = true; });
    if (snap) update(0);
  }
  function update(dt) {
    if (!now) return;
    const ease = k => 1 - Math.exp(-dt * k), e = ease(14), f = ease(20);
    for (const t of tiles.values()) { const p = t.mesh.position; p.x += (t.x - p.x) * e; p.y += (.07 + t.y - p.y) * f; t.k = Math.min(1, t.k + dt * 7); const k = t.k < 1 ? .3 + .7 * t.k + .25 * Math.sin(t.k * Math.PI) : 1; t.mesh.scale.x += (t.w * k - t.mesh.scale.x) * (t.k < 1 ? 1 : e); t.mesh.scale.z = .6 * k; }
    const r = lineAt ?? want.rule; ruler.visible = r !== null; name.show(r !== null && lineAt === null); if (r !== null) { at.rule += (r - at.rule) * (lineAt === null ? e : 1); ruler.position.x = at.rule; /* Before the row, where no bracket stands, and beside the head of whoever stands in the middle. */ called.position.x = at.rule + (at.rule < -.4 ? -1 : 1.2); }
    const { from, to, high } = looked ?? want; at.from += (from - at.from) * f; at.to += (to - at.to) * f; at.high += (high - at.high) * ease(high > at.high ? 24 : 16);
    const up = at.high > .02, y = (1 - at.high) * 1.4, a = at.from + .02, z = Math.max(a + .1, at.to - .02); for (const [i, p] of posts.entries()) { p.visible = up; p.position.set(i ? z : a, .4 + y, -.46); } bar.visible = up; bar.position.set((a + z) / 2, .8 + y, -.46); bar.scale.x = z - a + .08;
    over.position.set((a + z) / 2, y, 0); often.show(up && !looked && !!now.bar);
    if (lights < 12) { lights += dt * 2.5; const on = lights < 12 && seams.length ? Math.floor(lights) % seams.length : -1; seams.forEach(([, ab], i) => plates[ab ? 0 : 1].setColorAt(i >> 1, i === on ? hot : dim)); for (const m of plates) m.instanceColor.needsUpdate = true; }
  }
  return {
    show, update, get now() { return now; },
    line(cells) { lineAt = LEFT + STEP * cells; },
    bracket(c) { const one = now ? step(now) : STEP; looked = c && { from: LEFT + one * c.p, to: LEFT + one * c.q, high: .62 }; },
    flash() { lights = 0; }
  };
}
