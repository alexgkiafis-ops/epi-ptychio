/* What one sees of the duel on the ground: the row with its frame, the tiles, his yellow line, his bracket, the machine, the two squares, the slabs of the levels and the board.
   It knows nothing of the game: show(match.show) is the whole picture, and it gets there by itself, tile by tile. Metres from the middle of the row, x east, z south.

     const f = await createFloor({ game, group, rest })
       show(s, snap)       this is how it is now. snap: at once, without a step between
       move(edge, t)       the light on its way from one circle to the next
       flash()             the ab and ba on the seams light up in turn
       update(dt)          every frame
     PLACES                where things are: south and north, the two squares, and levels, the six slabs */
import * as THREE from 'three';
import { batch, fades, flat } from '../../engine/batch.js';
import { block } from '../../engine/shapes.js';
import { ROOM, room } from './rules.js';
import { createCircles } from './circles.js';
import { BOARD, MIDDLE } from './words.js';

export const PLACES = { keys: { x: -4.13, z: -1.98, yaw: 0, step: .58, reach: .83 }, south: { x: 0, z: 2.7, yaw: Math.PI }, north: { x: 0, z: -3.27, yaw: 0 }, levels: [-2.25, -.75, .75, 2.25, 3.75, 5.25].map(x => ({ x, z: 4.7 })) };
/** The way round the row when they change squares, from the south to the north. d: −1 round its western end. */
export const round = d => [{ x: d * .9, z: 1.75 }, { x: d * 5.85, z: 1.75 }, { x: d * 5.85, z: -2.58 }, { x: d * .9, z: -2.58 }];
const LEFT = -4.2, STEP = .7, WIDE = 8.4, LETTER = .5, UP = .12;
const GROUND = { 1: '#262b36', 2: '#1f3a3d', 3: '#3a2630', 4: '#2c2a45', 5: '#253d38', 6: '#253d38' }, FRAME = { gold: '#ffcb36', idle: '#5a6070', in: '#3fbf6f', out: '#e0503c' }, CREAM = '#f4efe0', A = '#f08a2e', B = '#3c8fe0', INK = { a: '#1b1208', b: '#0b1a2b' };
/** The face of a tile. kind: 'plain' only its colour, 'full', 'rim' it is in y, 'ghost' it is not there yet. */
function face(c, pow, kind) {
  const w = pow ? 128 : 64, canvas = Object.assign(document.createElement('canvas'), { width: w, height: 64 }), g = canvas.getContext('2d'), tone = c === 'a' ? A : B, rim = kind === 'rim' || kind === 'thin';
  g.fillStyle = (kind === 'ghost' || kind === 'empty') ? '#20242e' : tone; g.fillRect(0, 0, w, 64);
  g.lineWidth = (kind === 'ghost' || kind === 'empty') ? 6 : rim ? 14 : 4; g.strokeStyle = (kind === 'ghost' || kind === 'empty') ? tone : rim ? CREAM : INK[c]; g.strokeRect(g.lineWidth / 2 - 1, g.lineWidth / 2 - 1, w - g.lineWidth + 2, 66 - g.lineWidth);
  if (kind !== 'empty' && kind !== 'plain' && kind !== 'thin') {
    g.fillStyle = (kind === 'ghost' || kind === 'empty') ? tone : INK[c]; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '800 58px Commissioner, sans-serif'; g.fillText(c, pow ? 42 : 32, c === 'a' ? 47 : 52);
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

/* The dark floor ends right behind his feet. He is in black: in front of the light paper one sees all of him, also from high above on a phone. */
const NORTH = -4;
export const POSTS = [-2.6, 2.6];
export async function createFloor({ game, group, rest }) {
  const plain = flat(), paint = (c, more) => new THREE.MeshBasicMaterial({ color: c, fog: false, ...more }), mesh = (g, m, x = 0, y = 0, z = 0, on = group) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); on.add(o); return o; };
  const slab = (w, d, y, m, x = 0, z = 0) => mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m, x, y, z);
  const write = o => game.writing({ on: group, lift: 0, ...o }), lies = (x, z, w, h, o) => write({ at: { x, y: .055, z }, face: 'up', w, h, ...o });

  /* ---------- What never changes ---------- */
  const b = batch(([, ny]) => { const v = .7 + .3 * ny; return [v, v, v]; }), put = (x0, x1, z0, z1, y, tint, y0 = 0) => b.add(block(x0, x1, y0, y, z0, z1, { size: 0, skip: 'y' }), plain, { tint });
  for (const [x0, x1, z0, z1] of [[-6.28, 6.28, -6.28, -6.2], [-6.28, 6.28, 6.2, 6.28], [-6.28, -6.2, -6.2, 6.2], [6.2, 6.28, -6.2, 6.2]]) put(x0, x1, z0, z1, .03, '#efe6d0');
  put(-4.4, 4.4, -.5, .5, .03, '#171a22'); for (let j = 1; j < 12; j++) put(LEFT + STEP * j - .012, LEFT + STEP * j + .012, -.4, .4, .034, '#2c3140');
  /* Whoever comes in from behind has the back of the board right before the lens: there it is gone, as the easel is. */
  const back = batch(([, ny]) => { const v = .7 + .3 * ny; return [v, v, v]; }), wood = flat(); for (const x of POSTS) back.add(block(x - .07, x + .07, 0, 3.8, -5.02, -4.92, { size: 0 }), wood, { tint: '#4a4038', line: true });
  back.add(block(-3.26, 3.26, 2.24, 3.96, -4.98, -4.91, { size: 0 }), wood, { tint: '#6b4a2e', line: true });
  group.add(b.build(), fades(back.build(), 3.6, 5.4)); await rest();
  const ground = slab(12.4, 6.2 - NORTH, .02, paint(GROUND[1]), 0, (6.2 + NORTH) / 2), halves = [[-2.2, A], [2.2, B]].map(([x, c]) => slab(4.4, 1, .036, paint(c, { transparent: true, opacity: .13, depthWrite: false }), x));
  /* The way they go when they change squares. */
  const d = batch(), way = []; for (const s of [-1, 1]) { const p = round(s); for (let i = 0; i < 3; i++) { const q = p[i], e = p[i + 1], l = Math.hypot(e.x - q.x, e.z - q.z), a = Math.atan2(e.x - q.x, e.z - q.z); for (let t = .2; t < l - .2; t += .55) way.push([q.x + (e.x - q.x) * (t + .15) / l, q.z + (e.z - q.z) * (t + .15) / l, a]); } }
  for (const [x, z, a] of way) d.add(block(-.04, .04, 0, .03, -.15, .15, { size: 0, skip: 'y' }), plain, { tint: '#efe6d0', at: new THREE.Matrix4().makeRotationY(a).setPosition(x, .012, z) });
  const dashes = d.build(); dashes.visible = false; group.add(dashes); await rest();

  /* ---------- What is written ---------- */
  const feet = pen => { pen.box(.03, .03, 1.34, 1.34, { line: .05, ink: '#efe6d0' }); for (const x of [.47, .93]) { for (const [a, l] of [[-.55, .24], [0, .3], [.55, .24]]) pen.line([[x, .84], [x + Math.sin(a) * l, .84 - Math.cos(a) * l]], { line: .055, ink: '#efe6d0' }); pen.line([[x, .84], [x, .98]], { line: .055, ink: '#efe6d0' }); } };
  const home = lies(PLACES.south.x, PLACES.south.z, 1.4, 1.4, { draw: feet, same: 'duel feet' }); const square = lies(PLACES.north.x, PLACES.north.z, 1.4, 1.4, { draw: feet, same: 'duel feet', look: 0 });
  lies(-1.3, 2.7, .6, .6, { ground: A, ink: INK.a, text: 'a' }); lies(1.3, 2.7, .6, .6, { ground: B, ink: INK.b, text: 'b' }); const power = lies(0, 1.75, .6, .6, { ground: '#cdb98f', ink: '#1c1208', text: 'ⁿ' }); await rest();
  const digits = PLACES.levels.map((p, k) => lies(p.x, p.z, 1, 1, { ground: '#4a546e', text: `${k + 1}` }));
  /* These two arrive together, at the maker's invitation. The sign still has four boxes. */
  let loss = 0, extra = false, fall = 0, red = 0, lit = null;
  function drop() {
    for (const w of digits.slice(4)) {
      w.show(extra);
      if (w.mesh) { w.mesh.matrix.elements[13] = .055 + .68 * fall ** 2; w.mesh.matrixWorldNeedsUpdate = true; }
    }
  }
  function prompt(side, time) {
    const next = side && (side === 'south' ? home : square);
    if (lit !== next) { lit?.tint('#ffffff'); lit = next; }
    if (lit) lit.tint(time % 1 < .5 ? '#ffdb24' : '#ffffff');
  }
  const chalk = { south: lies(0, 3.75, 2.6, .5, { draw: () => {} }), north: lies(1.25, -3.27, .9, .9, { draw: () => {} }) };
  const signs = Object.fromEntries(['in', 'out', 'gold'].map(k => [k, lies(4.99, 0, .86, 1, { ground: FRAME[k], text: k === 'gold' ? '★' : k === 'in' ? '✓' : '✗', ink: '#171a22' })]));
  const board = write({ at: { x: 0, y: 3.1, z: -4.9 }, w: 6.4, h: 1.6, ground: '#1e3a34', draw: () => {} }), sheet = k => pen => { const [a, c] = BOARD[k]; const split = [null, ' Όσα', ' Τα a', ' κι από', ' τόσες', ' Ζυγό', ' Όσα'][k], i = a.lastIndexOf(split);
    if (portrait) { pen.text(String(k), 3.2, .8, { size: 1.4 }); return; }
    pen.text(a.slice(0, i), 3.2, .32, { size: .36, wide: 6.2 }); pen.text(a.slice(i + 1), 3.2, .76, { size: .39, wide: 6.2 }); pen.text(c, 3.2, 1.22, { size: .4, wide: 6.1, ink: '#ffe9a8' }); }; await rest();

  /* ---------- What moves ---------- */
  const edge = batch(), white = flat(); for (const [x0, x1, z0, z1] of [[-4.52, 4.52, -.62, -.5], [-4.52, 4.52, .5, .62], [-4.52, -4.4, -.5, .5], [4.4, 4.52, -.5, .5]]) edge.add(block(x0, x1, 0, .05, z0, z1, { size: 0, skip: 'y' }), white); group.add(edge.build());
  const sheets = [1, 2, 3, 4].map(k => write({ at: { x: -2.6, y: 2 - .45 * k, z: -4.89 }, w: .3, h: .4, ground: CREAM, text: '✓', ink: '#292430' }));
  /* A single wash of light follows his words. Nothing underneath it has to change colour or move. */
  const glow = paint('#ffe14d', { transparent: true, depthWrite: false });
  const circles = createCircles({ group, paint, mesh, glow }); await rest();
  const outlines = {
    circles: [circles.halo], light: [circles.halo], board: [mesh(new THREE.PlaneGeometry(6.66, 1.86), glow, 0, 3.1, -4.905)],
    row: [slab(9.12, 1.32, .052, glow)], keys: [-1.3, 1.3].map(x => slab(.86, .86, .045, glow, x, 2.7))
  };
  function highlight(topic, strength) {
    glow.opacity = topic === 'row' ? strength * .64 : strength;
    for (const k in outlines) for (const part of outlines[k]) part.visible = !!outlines[topic]?.includes(part);
  }
  highlight('', 0);
  const ruler = mesh(new THREE.BoxGeometry(.08, .1, 1.77), paint('#ffe14d'), 0, .06, -.085);
  /* On the far edge a standing bracket hides the arrows and even the lamp. Lay it over the near lip, like the one under the strip. */
  const cream = paint(CREAM), posts = [0, 1].map(() => mesh(new THREE.BoxGeometry(.07, .06, .29), cream)), bar = mesh(new THREE.BoxGeometry(1, .06, .07), cream);
  const faces = new Map(), body = plate(), dress = (c, pow, kind) => { const key = c + pow + kind; if (!faces.has(key)) faces.set(key, flat(face(c, pow, kind))); return faces.get(key); }, tiles = new Map(), spare = [];
  for (const c of 'ab') for (const k of ['full', 'rim', 'ghost']) dress(c, false, k); await rest();

  /* His hands go to the near edge of his own keyboard. Each cap sinks and springs back, even for two identical letters. */
  const desk = new THREE.Group(), caps = [];
  group.add(desk); desk.position.set(PLACES.keys.x, 0, PLACES.keys.z + PLACES.keys.reach);
  mesh(new THREE.BoxGeometry(1.8, .87, .8), paint('#443832'), 0, .435, 0, desk);
  for (const [i, key] of ['left', 'right', 'big'].entries()) {
    const cap = mesh(body, i === 2 ? paint(FRAME.gold) : dress('ab'[i], false, 'full').clone(), (i - 1) * PLACES.keys.step, .97, 0, desk);
    if (i === 2) mesh(new THREE.CircleGeometry(.32, 3).rotateX(-Math.PI / 2), paint('#251a16'), 0, .041, 0, cap);
    cap.scale.set(.54, 2, .68); caps.push({ cap, key });
  }
  let stroke = 0;
  let portrait = globalThis.innerWidth < globalThis.innerHeight, blink = 0, target;
  let now = null, marks = [], lights = Infinity;
  const at = { rule: null, start: 0, end: 0, from: 0, to: 0, high: 0 }, want = { rule: null, start: 0, end: 0, from: 0, to: 0, high: 0 };
  const step = s => { const n = room(s.cells.map(c => c.pow ? 'A' : 'a').join('')); return n > 12 ? WIDE / n : STEP; };
  /* What costs a picture is painted only when it says something else. */
  const last = {}, changed = (key, v) => { const t = JSON.stringify(v); if (last[key] === t) return false; last[key] = t; return true; };

  /* A full row can show twelve tiles plus letters lifting out. Draw each kind of face in one pass. */
  const pools = new Map(), matrix = new THREE.Matrix4();
  const takeTile = () => spare.pop() ?? { position: new THREE.Vector3(), scale: new THREE.Vector3() };
  function drawTile({ material, position, scale }) {
    let pool = pools.get(material);
    if (!pool) {
      pool = new THREE.InstancedMesh(body, material, 2 * ROOM);
      pool.frustumCulled = false; pool.count = 0; pools.set(material, pool); group.add(pool);
    }
    pool.setMatrixAt(pool.count++, matrix.makeScale(scale.x, scale.y, scale.z).setPosition(position));
  }
  /* A lifted tile leaves its outline in place immediately. Finish the lift before the next key,
     even if it puts that very letter back. The moving letters share their faces with the row. */
  const lifted = [];
  function lift(dt, finish = false) {
    for (const t of lifted) {
      t.k = Math.min(1, t.k + dt * 5);
      const f = 1 - t.k * t.k;
      t.scale.set(t.w * f, f, .6 * f);
      t.position.y = .2 + .42 * t.k;
      if (finish || !f) spare.push(t);
    }
    if (finish || lifted[0]?.k === 1) lifted.length = 0;
  }
  function show(s, snap = false) {
    if (snap || s.times !== now?.times || !s.bar) lift(0, true);
    const removing = !snap && now?.times === 1 && s.times === 0;
    const opening = !snap && now?.cells.some(c => c.pow) && !s.cells.some(c => c.pow) && s.cells.length && s.locked;
    /* Divide each wide tile where it actually lies. The little tiles then spread as the neighbouring runs move aside. */
    const spans = [];
    if (opening) {
      let x = LEFT;
      for (const tile of now.cells) {
        const width = STEP * (tile.pow ? 2 : 1), count = tile.pow ? s.n : 1;
        for (let j = 0; j < count; j++) spans.push({ x: x + (j + .5) * width / count, w: (width - .1) / count });
        x += width;
      }
    }
    if (snap && (!s.won.includes(4) || s.level !== 4)) { extra = s.won.includes(4); fall = 0; drop(); }
    const beforeRun = now?.middle;
    now = s; const one = step(s);
    ground.material.color.set(GROUND[s.level]);
    if (s.opening === 'paint' && !desk.visible) desk.scale.y = .001;
    desk.visible = s.opening === 'paint' || s.opening === 'check' || s.opening === 'return';
    stroke = 0;
    /* The verdict about the word stays in the strip. The whole row celebrates the player's win. */
    const gold = s.machine.banner?.tone === 'gold', frame = gold ? 'gold' : s.frame;
    halves.forEach((h, i) => {
      h.visible = gold || !s.machine.fixed && (s.level === 1 && s.stage === 5 || s.level === 3);
      h.material.color.set(gold ? FRAME.gold : i ? B : A); h.material.opacity = gold ? .62 : .13;
    });
    if (changed('board', s.level)) board.draw(sheet(s.level));
    sheets.forEach((l, j) => l.show(s.won.includes(j + 1))); circles.show(s, snap);
    digits.forEach((w, k) => { if (k < 4) w.show(s.won.includes(1)); w.set(s.won.includes(k + 1) ? `${k + 1} ✓` : `${k + 1}`).tint(s.level === k + 1 ? '#ffffff' : '#a8a8b4'); });
    const strokes = (k, a, b, far, x0, y0) => pen => { for (let i = 0; i < Math.min(k, 15); i++) { const five = Math.floor(i / 5), n = i % 5, x = x0 + n * a + (far ? five * 5.6 * a : 0), y = y0 + (far ? 0 : five * (b + .06)); pen.line(n === 4 ? [[x - 3.7 * a, y + b * .9], [x - .3 * a, y + b * .1]] : [[x, y], [x + .02, y + b]], { line: .045, ink: '#fff' }); } };
    if (changed('south', [s.side, s.marks])) { const you = s.side === 'south'; chalk.south.draw(strokes(you ? s.marks.you : s.marks.him, .15, .36, true, .1, .07)); chalk.north.draw(strokes(you ? s.marks.him : s.marks.you, .16, .22, false, .1, .05)); }
    loss = 0; red = 0; white.color.set(FRAME[frame]);
    for (const [k, sign] of Object.entries(signs)) { sign.tint('#ffffff'); sign.show(frame === k); }
    power.show(s.power); dashes.visible = s.both;
    want.rule = s.line === null ? null : LEFT + STEP * s.line;
    if (snap || want.rule === null || at.rule === null) {
      at.rule = want.rule; ruler.scale.z = snap || !s.locked ? 1 : .01;
    }
    if (s.bar) {
      want.from = LEFT + one * s.bar.from; want.to = LEFT + one * s.bar.to;
      if (!want.high) { at.from = want.from; at.to = want.to; }
      want.high = 1;
    } else at.high = want.high = 0;
    if (snap) Object.assign(at, { from: want.from, to: want.to, high: want.high });

    /* The tiles. The same tile stays the same, and goes to where it is now. */
    const here = new Set(); let x = LEFT, before = ''; marks = [];
    s.cells.forEach((c, i) => {
      const w = one * (c.pow ? 2 : 1), kind = c.empty ? 'empty' : c.ghost ? 'ghost' : c.at === 'y' ? one < LETTER ? 'thin' : 'rim' : one < LETTER ? 'plain' : 'full'; let t = tiles.get(c.id); here.add(c.id);
      if (!t) { t = takeTile(); tiles.set(c.id, t); t.new = true; t.k = snap ? 1 : 0; }
      if (removing && c.empty && !t.new) {
        const up = takeTile();
        up.material = t.material; up.position.copy(t.position);
        up.k = 0; up.w = t.w; lifted.push(up);
      }
      t.x = x + w / 2; t.w = w - .1 * Math.min(1, one / STEP); t.y = c.at === 'y' ? UP : s.locked ? 0 : .02; t.material = dress(c.c, c.pow, kind);
      if (t.new || snap) { t.position.set(t.x, .075 + t.y + (snap ? 0 : .35), 0); t.scale.set(t.w, 1, .6); t.new = false; }
      if (spans[i]) { t.k = 1; t.position.set(spans[i].x, .075, 0); t.scale.set(spans[i].w, 1, .6); }
      if (!c.empty) { if (s.level === 4 && before && before !== c.c) marks.push({ x, text: before + c.c }); before = c.c; }
      x += w;
    });
    if (s.bar) marks.push({ sign: 'left', text: '−' }, { sign: 'right', text: '+' }, { count: true, text: s.bar.text });
    if (s.middle) {
      want.start = LEFT + one * s.middle.from; want.end = LEFT + one * s.middle.to;
      if (snap || !beforeRun) { at.start = want.start; at.end = want.end; }
      marks.push({ text: MIDDLE });
    }
    for (const [id, t] of tiles) if (!here.has(id)) { tiles.delete(id); spare.push(t); }
    update(0);
  }
  function update(dt) {
    if (!now) return;
    const ease = k => 1 - Math.exp(-dt * k), e = ease(16), f = ease(20);
    if (desk.visible) {
      desk.scale.y = Math.max(.001, Math.min(1, desk.scale.y + (now.opening === 'return' ? -dt * 3 : dt * 3)));
      stroke += dt;
      for (const { cap, key } of caps) {
        const press = now.key === key ? Math.sin(Math.PI * Math.min(1, stroke / .38)) : 0;
        cap.position.y = .97 - .1 * press;
        cap.material.color.set(key === 'big' ? FRAME.gold : '#ffffff').multiplyScalar(1 + 1.8 * press);
      }
    }
    if (lifted.length) lift(dt);
    for (const pool of pools.values()) pool.count = 0;
    for (const t of lifted) drawTile(t);
    for (const t of tiles.values()) {
      const p = t.position; p.x += (t.x - p.x) * e;
      t.k = Math.min(1, t.k + dt * 6);
      /* Let the suffix slide out from under a copy before it lands. */
      p.y += (.075 + t.y + (t.k < .55 ? .32 : 0) - p.y) * f;
      const k = t.k < 1 ? .2 + .8 * t.k + .22 * Math.sin(t.k * Math.PI) : 1;
      t.scale.x += (t.w * k - t.scale.x) * (t.k < 1 ? 1 : e); t.scale.z = .6 * k;
      drawTile(t);
    }
    for (const pool of pools.values()) {
      pool.visible = pool.count > 0;
      if (pool.visible) pool.instanceMatrix.needsUpdate = true;
    }
    if (loss > 0) {
      loss = Math.max(0, loss - dt);
      const part = loss ? Math.floor((2.25 - loss) * 4) % 3 : -1;
      signs.gold.tint(part === 0 ? '#ffe14d' : '#ffffff'); circles.blink(part);
    }
    if (red > 0) {
      red = Math.max(0, red - dt);
      const flash = red % .42 > .21;
      white.color.set(flash ? '#ffab92' : FRAME.out); signs.out.tint(flash ? '#ff673b' : '#ffffff');
    }
    if (fall > 0) { fall = Math.max(0, fall - dt * 3); drop(); }
    at.start += (want.start - at.start) * e; at.end += (want.end - at.end) * e;
    if (at.rule !== null) at.rule += (want.rule - at.rule) * e;
    circles.update(dt);
    ruler.visible = at.rule !== null; if (ruler.visible) { ruler.position.x = at.rule; ruler.scale.z += (1 - ruler.scale.z) * f; }
    const { from, to, high } = want; at.from += (from - at.from) * f; at.to += (to - at.to) * f; at.high += (high - at.high) * ease(high > at.high ? 24 : 16);
    const up = at.high > .02, y = (1 - at.high) * .24, a = at.from + .02, z = Math.max(a + .1, at.to - .02);
    for (const [i, p] of posts.entries()) { p.visible = up; p.position.set(i ? z : a, .23 + y, .43); }
    bar.visible = up; bar.position.set((a + z) / 2, .23 + y, .57); bar.scale.x = z - a + .07;
    if (blink > 0) {
      blink = Math.max(0, blink - dt);
      if (target === ruler) ruler.material.color.set(blink % .55 > .28 ? '#ffffff' : '#ffe14d');
      else target.tint(blink > 0 ? '#ffd233' : '#ffffff');
    }
    if (portrait !== (globalThis.innerWidth < globalThis.innerHeight)) {
      portrait = !portrait; board.draw(sheet(now.level)); show(now);
    }
    if (lights < 12) lights += dt * 2.5;
  }
  /* The flag is upright on the screen. Its right edge follows the north tip of the line even during a camera move. */
  const point = new THREE.Vector3(), pin = new THREE.Vector3();
  function project() {
    if (!now?.line || portrait || !game.view.camera?.isCamera) return null;
    return group.localToWorld(point.set(at.rule - .04, .11, -.97)).project(game.view.camera);
  }
  /* Keeping the small seam plates upright lets the same two letters be read on both screens. */
  function labels() {
    if (!game.view.camera?.isCamera) return [];
    for (const [i, mark] of marks.entries()) {
      if (mark.sign || mark.count) {
        const x = mark.count ? (at.from + at.to) / 2 : mark.sign === 'left' ? at.from : at.to;
        const pos = group.localToWorld(pin.set(x, .23, .59)).project(game.view.camera);
        mark.u = pos.x; mark.v = pos.y; continue;
      }
      if (mark.text === MIDDLE) {
        const a = group.localToWorld(pin.set(at.start + .11, .26, -.4)).project(game.view.camera).x;
        const b = group.localToWorld(pin.set(at.end - .04, .26, -.4)).project(game.view.camera);
        mark.u = (a + b.x) / 2; mark.v = b.y; mark.width = b.x - a; continue;
      }
      const v = group.localToWorld(pin.set(mark.x, .43, -.32)).project(game.view.camera);
      mark.u = v.x; mark.v = v.y; mark.hot = lights < 12 && Math.floor(lights) % marks.length === i;
    }
    return marks;
  }
  return {
    prompt, get extra() { return extra; },
    unlock() { if (extra) return false; extra = true; fall = 1; drop(); return true; },
    reject() { red = .84; },
    show, update, project, labels, highlight, get now() { return now; }, get radius() { return circles.depth; },
    move: circles.move, mine: circles.mine,
    flash(what) {
      if (what === 'loop') return circles.pulse();
      if (what === 'mine') return circles.mine();
      if (what === 'loss') { loss = 2.25; return; }
      if (!what) { lights = 0; return; }
      if (target === ruler) ruler.material.color.set('#ffe14d'); else target?.tint('#ffffff');
      target = { rule: ruler, feet: square, sheet: sheets[0], board }[what]; blink = what === 'board' ? .6 : 1.1;
    }
  };
}
