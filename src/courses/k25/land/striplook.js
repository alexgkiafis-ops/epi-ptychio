/* How a tape with a machine looks, and everything strip.js promises: the squares, the carriage, the board with the lines, the plates, the post. What happens
   on the tape is striphands.js. Here local x goes along the tape to the reader's right, local z is towards him, so tape and board are drawn as he sees them. */
import { circle } from '../../../engine/physics.js';
import { loft } from '../../../engine/shapes.js';
import { lay } from '../../../engine/writing.js';
import { sheet as canvas } from '../../../engine/paint.js';
import { maths } from '../../../ui/maths.js';
import { tape as paperTape } from '../../../ui/pieces.js';
import { pipe } from '../../../world/kit.js';
import { detail } from '../../../engine/pace.js';
import { C, INK, THREE, away, bar, ease, lamp, moving, pulse, rounded, sheet, stand, thing } from './tools.js';
import { BLANK, createTape, EDGE, key, named, rows, say } from './striphands.js';

const RISE = .07, FAR = 2.95, ROW = .43, PITCH = .47, SIZE = .345, COL = 4.75;   /* a square over the ground, from the tape to the board, a line, from one to the next, its letters, a column */
const STONE = { letter: '#fff0c8', blank: '#aab6d3', edge: '#e0a336', base: '#6d78a0', rail: '#e0a336' };
const GLOW = 'uniform vec3 tint; uniform float much; varying vec2 p; void main() { float k = max(0., 1. - length(p)); gl_FragColor = vec4(tint * k * k * much, 1.); }';
const glow = (tint, much) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tint: { value: new THREE.Color(tint) }, much: { value: much } }, vertexShader: 'varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: GLOW });
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
/** How wide a line of the board is at size 1, with the narrow brackets of rounded(). */
const wide = (p, text) => text.split(/([()])/).filter(Boolean).reduce((w, t) => w + (t === '(' || t === ')' ? .27 : lay(t, 1, (s, z) => { p.g.font = '700 64px Zero, Handjet, Commissioner, sans-serif'; return p.g.measureText(s).width * z / 64; }).w), 0);
/** The same from its left end, or up to its right end. */
const line = (p, text, x, y, most, { size = SIZE, ink = INK, right = false } = {}) => { const w = wide(p, text), z = Math.min(size, most / w); rounded(p, text, x + (right ? -1 : 1) * w * z / 2, y, { size: z, ink }); return w * z; };

const pad = canvas(8, 8).getContext('2d');
/** The squares behind the real ones: one picture, over and over. */
let far = null;
function painted() {
  if (far) return far;
  const c = canvas(64, 64), g = c.getContext('2d');
  g.fillStyle = STONE.base; g.fillRect(0, 0, 64, 64); g.fillStyle = STONE.blank; g.fillRect(3, 3, 58, 58);
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(19, 17); g.lineTo(19, 47); g.lineTo(45, 47); g.lineTo(45, 17); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return far = new THREE.MeshBasicMaterial({ map: t, fog: false });
}

export function createStrip(game, machine, o = {}) {
  const { id = 'strip', at, face = 0, look = face, cells = 12, length = cells, size = 1.5, word = '', plain = false, loose = null, silent = false, on = {} } = o;
  const S = stand(at, face + Math.PI), { group } = S, k = size / 1.5, y0 = at.y ?? 0, near = new THREE.Group(), turn = look - face + Math.PI, names = machine?.names;
  const sounds = { move: 'disc', write: 'flip', erase: 'unmark', wrong: 'stuck', take: 'lift', lay: 'disc', drop: 'back', swap: 'switch', ...o.sounds };
  group.name = `strip ${id}`; group.add(near);
  const X = i => i * size, noise = (name, i, more) => { if (!silent && name) { const p = S.world(X(i), 0, 0); game.sound?.(name, { x: p.x, z: p.z, ...more }); } };
  let quiet = false, shown = { signs: true, cells: true, board: true, post: true, ...o.show }, hint = null, blamed = null, wipes = false;
  const tell = (name, e) => { if (!quiet) on[name]?.(e); };

  const tape = createTape(machine, { loose, plain, word, on: {
    changed() { dirty = true; tell('changed'); },
    ready() { noise(sounds.move, tape.c.head); tell('ready'); },
    move(e) { if (!quiet) noise(sounds.move, e.to, { gain: .6 }); tell('move', e); },
    write(e) { if (!quiet && e.sign !== e.was) noise(e.sign === BLANK ? sounds.erase : sounds.write, e.at); pop = { i: e.at, t: 1 }; tell('write', e); },
    wrong(e) { noise(sounds.wrong, tape.c.head); shake = 1; tell('wrong', e); },
    gap(e) { learn(e.line); tell('gap', e); },
    halt(e) { lights = e.yes === null ? null : e.yes ? 'yes' : 'no'; if (!quiet) noise(e.yes === false ? 'no' : 'yes', tape.c.head, { delay: .35 }); tell('halt', e); },
    take(e) { noise(sounds.take, 0); tell('take', e); }, lift(e) { noise(sounds.take, 0); if (same(blamed, e.line)) blamed = null; tell('lift', e); },
    lay(e) { noise(sounds.lay, 0); tell('lay', e); }, drop() { noise(sounds.drop, 0); tell('drop'); }, swap(e) { noise(sounds.swap, 0); lights = null; tell('swap', e); }
  } });
  let dirty = true, pop = null, shake = 0, lights = null;

  /* ---------- The squares ---------- */
  const H = size * .47, base = [];
  for (let i = 0; i < cells; i++) base.push([bar(X(i) - H, X(i) + H, 0, RISE * .8, -H, H, 'y'), STONE.base]);
  for (const s of [-1, 1]) for (let a = -size / 2; a < X(length) - size / 2; a += 15) { const b = Math.min(a + 15, X(length) - size / 2); base.push([bar(a, b, 0, RISE * 1.3, s * size * .53 - .05 * k, s * size * .53 + .05 * k, 'y'), STONE.rail]); }
  group.add(thing(base, .018));
  const G = size * .9, squares = Array.from({ length: cells }, (_, i) => ({ i, words: null, sign: game.writing({ on: near, at: { x: X(i), y: RISE * .8, z: 0 }, face: 'up', look: turn, w: G, h: G, fine: Math.min(150, 110 / k), ink: INK, ground: '#ffffff', text: '' }) }));
  if (length > cells) {
    const n = length - cells, g = new THREE.PlaneGeometry(n * size, size).rotateX(-Math.PI / 2), uv = g.attributes.uv, a = turn - Math.PI, m = new THREE.Mesh(g, painted());
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, uv.getY(i));
    if (Math.abs(Math.sin(a)) > .5) { /* letters along the tape */ const p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getZ(i) / size + .5, (p.getX(i) + n * size / 2) / size); painted().map.wrapT = THREE.RepeatWrapping; }
    m.position.set(X(cells) - size / 2 + n * size / 2, .035, 0); m.name = 'tape'; group.add(m);
  }

  /* ---------- The head: a golden frame, and the carriage over it ---------- */
  const F = size * .5, fr = .07 * k, frame = moving([[bar(-F, F, 0, .05, -F, -F + fr, 'y'), C.hot], [bar(-F, F, 0, .05, F - fr, F, 'y'), C.hot], [bar(-F, -F + fr, 0, .05, -F, F, 'y'), C.hot], [bar(F - fr, F, 0, .05, -F, F, 'y'), C.hot]], .016);
  near.add(frame);
  const car = new THREE.Group(), e = .8, TOP = 2.3;
  car.add(thing([
    ...[-1, 1].flatMap(s => [[bar(-.98, -.34, .1, .24, s * e - .07, s * e + .07), C.dark], [bar(-.72, -.6, .24, TOP, s * e - .05, s * e + .05, 'yY'), C.brass], [loft([[-.05, .13], [.05, .13]].map(([h, r]) => [h + .13, r, r, -.86, s * e + s * .08]), 8), C.iron], [loft([[-.05, .13], [.05, .13]].map(([h, r]) => [h + .13, r, r, -.46, s * e + s * .08]), 8), C.iron]]),
    [bar(-.75, -.57, TOP, TOP + .12, -e - .08, e + .08), C.brass], [bar(-.6, .08, TOP + .01, TOP + .1, -.05, .05), C.brass], [bar(-.02, .02, 1.75, TOP, -.02, .02, 'yY'), INK, { line: false }],
    [loft([[.95, .1], [1.0, .27], [1.08, .29], [1.12, .2]], 10), '#8f5a1c'], [loft([[1.12, .19], [1.26, .24], [1.46, .24], [1.56, .17]], 10), '#ffe45e', { lit: false }], [loft([[1.56, .24], [1.62, .25], [1.72, .12], [1.77, .05]], 10), '#8f5a1c']]));
  const brow = new THREE.Group(); brow.position.set(-.3, TOP + .12, 0); brow.rotation.y = turn - Math.PI; car.add(brow);
  brow.add(thing([[bar(-.92, .92, 0, .5, -.06, .03), C.dark]]));
  const state = sheet(game, brow, { at: { x: 0, y: .25, z: .03 }, w: 1.74, h: .42, ground: C.cream, text: '' });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow('#ffb52e', .55)), star = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow('#ffcf55', .9));
  pool.position.y = .03; pool.scale.setScalar(3.4); pool.renderOrder = 3; star.position.y = 1.34; star.renderOrder = 4; car.add(pool, star);
  car.scale.setScalar(k); group.add(car); car.visible = false;
  let there = !!o.lantern, hx = plain ? 0 : 1, going = null;

  /* ---------- The board ---------- */
  const list = machine ? rows(machine, loose) : [], B = o.board === null || !list.length ? null : { columns: list.length > 7 ? 2 : 1, scale: Math.max(.6, k), ...o.board }, plates = loose?.plates ?? [];
  const only = list.find(r => r.loose)?.only ?? null, PW = only ? .6 : 1.76, PH = .4, board = new THREE.Group(), written = new Set(), slots = [];
  let every = true, BW = 0, BH = 0, LOW = plates.length ? 1.42 : .7, face2 = 0, foot3 = null, boardStand = null;
  function learn(l) { if (l && !written.has(key(l))) { written.add(key(l)); dirty = true; } }
  if (B) {
    const n = Math.ceil(list.length / B.columns), head = B.head ? .5 : 0;
    BW = Math.max(B.columns * COL + (B.columns + 1) * .16, plates.length * (PW + (only ? .35 : .12)) + 1.1); const CW = (BW - (B.columns + 1) * .16) / B.columns; BH = n * PITCH + .5 + head;
    const dx = X(0) - size * .4 + BW * B.scale / 2, at0 = B.x === undefined ? S.world(dx, 0, -FAR * Math.max(.55, k)) : { x: B.x, y: B.y ?? y0, z: B.z };
    face2 = B.face ?? face + Math.PI; boardStand = stand({ ...at0, y: at0.y ?? y0 }, face2);
    board.position.set(0, 0, 0); boardStand.group.name = `board ${id}`; boardStand.group.scale.setScalar(B.scale); boardStand.group.add(board);
    const parts = [[bar(-BW / 2, BW / 2, LOW, LOW + BH, -.16, -.02), C.slate], [bar(-BW / 2 - .12, BW / 2 + .12, LOW + BH, LOW + BH + .14, -.24, .1), C.brass], [bar(-BW / 2 - .12, BW / 2 + .12, LOW - .12, LOW, -.24, .1), C.brass]];
    for (const s of [-1, 1]) parts.push([bar(s * (BW / 2 + .06) - .08, s * (BW / 2 + .06) + .08, 0, LOW + BH, -.2, .02, 'yY'), C.wood], [bar(s * (BW / 2 + .06) - .2, s * (BW / 2 + .06) + .2, 0, .14, -.42, .24, 'y'), C.wood]);
    if (B.columns > 1) parts.push([bar(-.03, .03, LOW + .4, LOW + BH - head - .04, -.02, .02), C.dark]);
    if (plates.length) parts.push([bar(-BW / 2, BW / 2, LOW - .74, LOW - .68, -.2, .22), C.plank], [bar(-BW / 2, BW / 2, LOW - .68, LOW - .12, -.22, -.16), C.wood], ...[-.3, .3].map(f => [bar(BW * f - .05, BW * f + .05, 0, LOW - .74, -.12, 0, 'yY'), C.wood]));
    boardStand.group.add(thing(parts, .025)); 
    if (B.head) sheet(game, board, { at: { x: 0, y: LOW + BH - .3, z: -.02 }, w: BW - .3, h: .42, ground: C.slate, ink: C.cream, draw: p => p.text(B.head, (BW - .3) / 2, .21, { size: .36, wide: BW - .5, ink: C.cream }) });
    sheet(game, board, { at: { x: 0, y: LOW + .22, z: -.02 }, w: BW - .3, h: .32, ground: C.slate, draw: p => p.text('Στο ▷ πάντα →', (BW - .3) / 2, .16, { size: .27, ink: '#c9cdea' }) });
    list.forEach((r, i) => {
      const c = Math.floor(i / n), x = (c - (B.columns - 1) / 2) * (CW + .16), y = LOW + BH - head - .1 - ROW / 2 - i % n * PITCH, w = CW;
      Object.assign(r, { x, y, tint: '' });
      if (r.loose) {
        const left = `δ(${named(names, r.line[0])}, ${r.line[1]}) =${only ? ` (${named(names, only)},` : ''}`; r.px = Math.min(w / 2 - PW / 2 - (only ? .2 : .06), -w / 2 + .2 + wide({ g: pad }, left) * SIZE + PW / 2);
        r.sign = sheet(game, board, { at: { x, y, z: -.02 }, w, h: ROW, ground: '#ffffff', draw: p => {
          const right = w / 2 + r.px - PW / 2 - .06;
          line(p, left, .12, ROW / 2, right - .14); if (only) line(p, ')', w / 2 + r.px + PW / 2 + .04, ROW / 2, .2);
          p.box(w / 2 + r.px - PW / 2, .02, PW, ROW - .04, { line: .025, fill: '#23284a' }); p.text('?', w / 2 + r.px, ROW / 2, { size: .36, ink: C.hot });
        } });
        slots.push(r);
      } else r.sign = sheet(game, board, { at: { x, y, z: -.02 }, w, h: ROW, ground: '#ffffff', text: null, draw: p => line(p, say(names, [...r.line, r.p, r.b]), .12, ROW / 2, w - .24) }); r.w = w;
    });
  }
  /* The lines say what the machine says now: after a swap every ΝΑΙ in them is a ΟΧΙ. */
  let swapped = false;
  function rewrite() { swapped = tape.swapped; for (const r of list) if (!r.loose && (r.p === 'yes' || r.p === 'no')) { const m = tape.machine.moves.find(m => same(m, r.line)); r.sign.draw(p => line(p, say(names, m), .12, ROW / 2, r.w - .24)); } for (const q of stock) q.paint(); }

  /* ---------- Plates ---------- */
  const words = i => { const [p, b] = plates[i], q = tape.swapped ? p === 'yes' ? 'no' : p === 'no' ? 'yes' : p : p; return only ? b : `(${named(names, q)}, ${b})`; };
  function slab(i) {
    const g = moving([[bar(-PW / 2 + .02, PW / 2 - .02, -PH / 2 + .01, PH / 2 - .01, 0, .06, 'z'), C.brass]], .02);
    const sign = sheet(game, g, { at: { x: 0, y: 0, z: .06 }, w: PW - .06, h: PH - .05, fine: 160, ground: '#ffffff', draw: () => {} });
    const q = { g, sign, paint: () => sign.draw(p => { if (only) p.text(words(i), (PW - .06) / 2, (PH - .05) / 2, { size: .42 }); else rounded(p, words(i), (PW - .06) / 2, (PH - .05) / 2, { size: SIZE * .96, wide: PW - .16 }); }) };
    q.paint(); return q;
  }
  const gapW = PW + (only ? .35 : .12), stock = B ? plates.map((_, i) => { const q = slab(i), home = { x: -BW / 2 + .5 + PW / 2 + i * gapW, y: LOW - .44, z: .06 }; q.g.rotation.x = -.16; board.add(q.g); return Object.assign(q, { i, home, now: { ...home } }); }) : [];
  let load = null, wire = null;
  const unload = () => { if (load && game.hero?.carrying === load) game.hero.carry(null); load = null; };
  function carry() {
    const h = tape.held;
    if (h === null) return unload();
    if (load?.plate === h) return;
    unload();
    const g = new THREE.Group(), q = slab(h); q.g.rotation.x = -Math.PI / 2 + .35; q.g.position.y = .05; g.add(q.g); g.scale.setScalar(only ? .95 : .7); g.plate = h; load = g; game.hero?.carry(g, { weight: .3 });
  }
  if (B && slots.length && (loose.wire ?? loose.lies == null)) {
    const r = slots[0], x = r.x + r.px, top = LOW + BH + .3, g = new THREE.Group();
    g.add(thing([[pipe([[x, r.y, 0, .035], [x, r.y + .05, .2, .035], [x + .08, (r.y + top) / 2, .24, .035], [x + .02, top, .16, .035], [x, top + .06, -.2, .035], [x, top - .1, -.36, .035], [x, .1, -.4, .035]], 5, [0, 0, 1, 1]), '#d5472e'], [loft([[-.04, .1], [.05, .1]].map(([h, q]) => [r.y + h, q, q, x, .05]), 8), INK]], .016));
    board.add(g); wire = { g, t: 0, gone: false };
  }

  /* ---------- The post ---------- */
  const P = o.post === null || !machine ? null : { tall: 3.5, ...o.post }, tags = {};
  let post = null, sign = null, signed = null;
  if (P) {
    const auto = boardStand && P.x === undefined ? boardStand.world((-BW / 2 - 1.1) * B.scale * 1, 0, .1) : S.world(-size * 1.4, 0, -FAR * .7 * k), side = P.x === undefined ? auto : P;
    post = stand({ x: side.x, y: P.y ?? y0, z: side.z }, P.face ?? (boardStand ? face2 : face + Math.PI)); post.group.scale.setScalar(Math.max(.6, k)); post.group.name = `post ${id}`;
    if (boardStand && P.x === undefined) { const l = boardStand.world(BW / 2 * B.scale + 1.25 * k, 0, .1), q = S.world(0, 0, 0), r = boardStand.world((-BW / 2) * B.scale - 1.25 * k, 0, .1), a = Math.hypot(l.x - q.x, l.z - q.z) < Math.hypot(r.x - q.x, r.z - q.z) ? l : r; post.group.position.set(a.x, P.y ?? y0, a.z); post = { ...post, world: stand({ x: a.x, y: P.y ?? y0, z: a.z }, post.face).world }; }
    post.group.add(thing([[loft([[0, .24], [.12, .24], [.16, .1], [P.tall, .085]], 8), '#5b3f63'], [loft([[P.tall - .02, .16], [P.tall + .1, .2], [P.tall + .22, .02]], 8), C.brass]]));
    for (const [v, y] of [['yes', P.tall - .4], ['no', P.tall - 1.05]]) {
      const g = new THREE.Group(); g.position.set(0, y, .1); post.group.add(g);
      g.add(thing([[bar(-.72, .72, -.3, .3, -.08, .06), '#5b3f63']]));
      tags[v] = { g, y, k: 0, lamp: lamp(game, g, { x: 0, y: 0, z: .07, w: 1.3, h: .5, words: v === 'yes' ? 'ΝΑΙ' : 'ΟΧΙ', yes: v === 'yes' }) };
    }
  }

  /* ---------- What E does ---------- */
  const spots = [], tapeSpot = { id: `${id}-tape`, x: at.x, z: at.z, y: y0, w: size * .8, d: size * .8, reach: size * .5, verb: '', title: 'πλάκα', when: () => tapeDoes !== null, do: () => { const t = tapeDoes; if (t?.wipe !== undefined) erase(t.wipe); else tape.act(); } };
  let tapeDoes = null, hero = { x: 1e9, z: 0 };
  spots.push(tapeSpot);
  function erase(i) { const was = tape.sign(i); tape.write(i, plain ? ' ' : BLANK); noise(sounds.erase, i); pop = { i, t: 1 }; tell('erase', { at: i, sign: was }); }
  if (B && plates.length) {
    const area = { y: y0, w: .4, d: .4, reach: 1.15 }, spot = (x, more) => { const p = boardStand.world(x * B.scale, 0, .75 * B.scale); spots.push({ ...area, x: p.x, z: p.z, ...more }); };
    for (const q of stock) spot(q.home.x, { id: `${id}-plate-${q.i}`, reach: Math.max(.8, Math.min(1.15, gapW * .8)), verb: 'Πιάσε', title: () => `Πλακέτα ${words(q.i)}`, when: () => board.visible && tape.allowed.plates && tape.held === null && tape.laid !== q.i, do: () => { tape.take(q.i); } });
    for (const r of slots) {
      /* The place for it is beside the shelf, so that E never means two things. */
      const x = Math.max(r.x + r.px * .5, stock.at(-1).home.x + PW / 2 + .9);
      spot(Math.min(x, BW / 2 - .3), { id: `${id}-slot-${r.key.replace(' ', '-')}`, reach: 1.5, verb: () => tape.held !== null ? 'Βάλε' : 'Σήκωσε', title: () => tape.held !== null ? 'Πλακέτα στη γραμμή' : 'Πλακέτα από τη γραμμή', when: () => board.visible && tape.allowed.plates && (tape.held !== null || tape.lies(r.line) !== null), do: () => { tape.held !== null ? tape.lay(r.line) : tape.lift(r.line); } });
      r.spot = spots.at(-1);
    }
  }
  if (post) { const p = post.world(0, 0, .5); spots.push({ id: `${id}-swap`, x: p.x, z: p.z, y: y0, w: .4, d: .4, reach: 1.3, verb: 'Άλλαξε', title: 'Λάμπες ΝΑΙ και ΟΧΙ', when: () => tape.allowed.swap && tape.held === null, do: () => { tape.swap(); } }); }

  /* ---------- The carriage at work ---------- */
  let ends = null, speed = 2, wait = 0, passed = false;
  function finish(end) { const f = ends; if (!f) return; ends = null; f({ end, state: tape.c.state, yes: tape.halted ? { yes: true, no: false }[tape.c.state] ?? true : null, steps: tape.steps }); }
  const HOME = plain ? 0 : 1, runOn = () => Math.max(length, cells) + 3;
  function run(w = tape.word, { speed: v = 2, after = 0, fast = () => false } = {}) {
    finish('stopped'); there = true; lights = null; passed = false; quiet = after > 0; tape.start(w); dirty = true;
    for (let i = 0; i < Math.min(after, 400) && tape.advance(); i++); quiet = false;
    if (after) { hx = Math.min(tape.c.head, runOn()); passed = tape.c.head >= cells; }
    speed = v; wait = after ? 0 : -.35;
    if (fast()) { for (let i = 0; i < 400 && tape.advance() && tape.c.head < runOn(); i++); hx = Math.min(tape.c.head, runOn()); }
    return new Promise(ok => { ends = ok; if (tape.halted) finish('halted'); });
  }
  function work(dt) {
    if (!ends) return;
    if (tape.halted) return finish('halted');
    if (wait < 0 && Math.abs(hx - tape.c.head) > .4) return;   /* it goes home first */
    wait += dt;
    for (let n = 0; ends && wait >= 1 / speed && n < 6; n++) {
      wait -= 1 / speed;
      if (tape.c.head > runOn()) { if (!tape.due) { finish('gap'); break; } noise(sounds.move, length, { gain: .5 }); continue; }   /* it goes on for ever, and so does its sound */
      learnNow();
      if (!tape.advance()) { finish(tape.halted ? 'halted' : 'gap'); break; }
      if (!passed && tape.c.head >= cells) { passed = true; tell('far', { word: tape.word }); }
      if (tape.halted) finish('halted');
    }
  }
  const learnNow = () => { if (!every) learn(tape.due?.line); };

  /* ---------- The panel ---------- */
  let paper = null;
  function panel() {
    if (paper) return paper;
    const box = document.createElement('div'), t = paperTape('', { name: 'Ταινία' }), text = document.createElement('div');
    box.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:.35rem;max-width:100%'; text.className = 'piece'; text.style.cssText = 'flex-wrap:wrap;justify-content:center;column-gap:.55rem;row-gap:.1rem;font-weight:700;line-height:1.45;max-width:min(52rem,94vw)';
    box.append(t, text); let whole = false;
    box.all = (yes = true) => { whole = yes; box.fresh(); return box; };
    const short = c => c.replace(/⊔{5,}(⊔\u0332)/, '⊔⊔ … $1');
    box.fresh = () => { t.set(tape.signs, tape.c.head, named(names, tape.c.state)); const tr = tape.trace, some = whole ? tr : tr.slice(document.querySelector('[data-hands=touch]') ? -1 : -2), cut = some.length < tr.length; text.innerHTML = some.map((c, i) => `<span style="white-space:nowrap">${i || cut ? '<span style="opacity:.75">⊢</span> ' : ''}${maths(short(c))}</span>`).join(' '); };
    box.fresh();
    return paper = box;
  }

  /* ---------- Every frame ---------- */
  function dress(time) {
    const c = tape.c, blink = pulse(time), foot = tape.foot, working = !!ends || foot?.ready;
    const head = there || foot && !foot.over ? c.head : null, due = working ? tape.due?.line ?? (tape.gap ? [c.state, tape.sign(c.head)] : null) : null;
    if (due && !every) learn(due);
    for (const q of squares) {
      const s = tape.sign(q.i), blank = s === BLANK || s === ' ', words = (blank || s === EDGE) && !shown.signs ? '' : s === ' ' ? '' : s;
      if (q.words !== words) q.sign.set(q.words = words);
      let tint = s === EDGE && shown.signs ? STONE.edge : blank || s === EDGE ? STONE.blank : STONE.letter;
      if (hint?.square === q.i && blink > .5 || foot && !foot.ready && q.i === HOME && blink > .4 || foot?.told && q.i === c.head && blink > .4 || pop?.i === q.i && pop.t > .5) tint = C.hot;
      if (q.tint !== tint) q.sign.tint(q.tint = tint);
    }
    for (const r of list) {
      const seen = every || written.has(r.key), lit = same(due, r.line), h = same(hint?.line, r.line), bad = same(blamed, r.line);
      r.sign.show(seen);
      const tint = bad ? '#ff9a84' : lit ? C.hot : h && blink > .5 ? '#ffe680' : r.loose ? '#f3e2ff' : C.cream;
      if (r.tint !== tint) r.sign.tint(r.tint = tint);
    }
    for (const v in tags) { const have = tape.answers.includes(v); tags[v].want = have ? 1 : 0; tags[v].lamp.light(lights === v); }
    frame.visible = head !== null && head < cells + 1;
    const say = named(names, c.state); if (state.words[0]?.text !== say) state.set(say);
  }
  
  function update(dt, time, who = game.hero) {
    hero = who; dt = Math.min(dt, .1);
    const d = away(who, at), i = me.at(who.x, who.z);
    near.visible = d < 34 + X(cells); 
    if (tape.foot) { const off = i === null ? 0 : 1 - Math.abs((along(who.x, who.z) / size) - i) * 2; tape.feel(i, off * 1.6); }
    work(dt);
    /* E on the tape */
    tapeDoes = null;
    if (i !== null) {
      const c = tape.c, due = tape.due, s = tape.sign(i);
      if (tape.foot?.ready && !tape.over && i === c.head && due) { if (!due.way) { tapeDoes = {}; tapeSpot.verb = due.same ? 'Τέλειωσε' : due.sign === BLANK ? 'Γράψε ⊔' : `Γράψε ${due.sign}`; } }
      else if (wipes && (wipes === true || wipes.includes(i)) && s !== BLANK && s !== ' ' && s !== EDGE) { tapeDoes = { wipe: i }; tapeSpot.verb = `Σβήσε το ${s}`; }
      if (tapeDoes) { const p = S.world(X(i), 0, 0); tapeSpot.x = p.x; tapeSpot.z = p.z; }
    }
    /* the head */
    const to = Math.min(tape.c.head, runOn()), v = Math.max(speed * 1.35, Math.abs(to - hx) * 3, 3) * dt;
    hx += Math.max(-v, Math.min(v, to - hx));
    shake = Math.max(0, shake - dt * 2.2); if (pop && (pop.t -= dt * 2.2) <= 0) pop = null;
    frame.position.set(X(tape.foot ? tape.c.head : hx) + Math.sin(shake * 30) * .06 * shake, RISE * .8, 0);
    car.visible = there; if (there) { car.position.x = X(hx); const w = S.world(X(hx), 0, 0), far = Math.hypot(who.x - w.x, who.z - w.z); star.scale.setScalar(Math.max(1.5, far * .06)); star.rotation.y = Math.atan2(who.x - w.x, who.z - w.z) - S.face; brow.visible = far < 60 * detail.reach; }
    if (dirty) { dirty = false; if (tape.swapped !== swapped) rewrite(); if (tape.held !== (load?.plate ?? null)) carry(); if (paper?.isConnected !== false) paper?.fresh(); }
    dress(time);
    if (boardStand) {
      const close = away(who, boardStand.world(0, 0, 0)) < 30 && shown.board; board.visible = close;
      const blink = pulse(time);
      for (const q of stock) {
        const slot = slots.find(r => tape.lies(r.line) === q.i), held = tape.held === q.i, t = slot ? { x: slot.x + slot.px, y: slot.y, z: -.01 } : q.home, h = hint === 'shelf' || hint?.plate === q.i || slot && same(hint?.line, slot.line);
        q.g.visible = !held && (!slot || every || written.has(slot.key));
        for (const a of ['x', 'y', 'z']) q.now[a] = held && slots[0] ? { x: slots[0].x + slots[0].px, y: slots[0].y, z: .6 }[a] : ease(q.now[a], t[a], dt, 11);
        q.g.position.set(q.now.x, q.now.y, q.now.z + (h ? .05 + .06 * blink : 0)); q.g.rotation.x = slot ? 0 : -.16;
        const tint = slot && same(blamed, slot.line) ? C.bad : h && blink > .5 ? '#ffe680' : '#ffffff'; if (q.tint !== tint) q.sign.tint(q.tint = tint);
      }
      if (wire && !wire.gone) { if (tape.laid !== null || wire.t > 0) { wire.t += dt; wire.g.position.set(0, -4 * wire.t * wire.t, wire.t * .5); wire.g.rotation.x = wire.t * .5; if (wire.t > 1) { wire.gone = true; wire.g.visible = false; } } wire.g.visible = !wire.gone && (every || slots.some(r => written.has(r.key))); }
    }
    for (const v in tags) { const t = tags[v]; t.k = ease(t.k, t.want, dt, 6); t.g.visible = t.k > .02 && shown.post; t.g.scale.setScalar(Math.max(.02, t.k)); t.lamp.update(dt, time); }
  }
  const along = (x, z) => { const c = Math.cos(S.face), s = Math.sin(S.face); return (x - at.x) * c - (z - at.z) * s; }, across = (x, z) => { const c = Math.cos(S.face), s = Math.sin(S.face); return (x - at.x) * s + (z - at.z) * c; };

  const mid = S.world(X(cells / 2 - .5), 0, 0), solids = [];
  { const w = X(cells), q = S.solid(X((cells - 1) / 2), 0, w, size, RISE * .8, { cam: false, tag: 'tape' }); solids.push(q); }
  const outer = [];
  if (boardStand) { outer.push(boardStand.group); solids.push(boardStand.solid(0, -.1, (BW + .3) * B.scale, .4, (LOW + BH) * B.scale)); }
  if (post) { outer.push(post.group); const p = post.world(0, 0, 0); solids.push(circle(p.x, p.z, .24, y0, y0 + P.tall, { cam: false, tag: 'post' })); }
  const all = new THREE.Group(); all.name = `strip ${id}`; all.add(group, ...outer);

  const me = {
    group: all, solids, spots, update, tape,
    set(w = '') { finish('stopped'); tape.start(w); lights = null; passed = false; dirty = true; return me; },
    write(i, s) { tape.write(i, s); noise(s === BLANK || s === ' ' ? sounds.erase : sounds.write, i); pop = { i, t: 1 }; return me; }, wipe(w) { wipes = w; return me; }, get word() { return tape.word; },
    show(q) { Object.assign(shown, q); near.visible = shown.cells; if (post) post.group.visible = shown.post; return me; },
    lines(w) { if (w === 'all') every = true; else { every = false; if (w === 'none') written.clear(); else { written.clear(); for (const l of w) written.add(key(l)); } } return me; }, get written() { return every ? 'all' : list.filter(r => written.has(r.key)).map(r => r.line); },
    hint(h) { hint = h ?? null; return me; }, blame(l) { if (l && !same(l, blamed) && !silent) noise('blame', 0); blamed = l ?? null; return me; }, get blamed() { return blamed; },
    walk(w) { finish('stopped'); there = false; lights = null; tape.walk(w); return me; }, rest() { tape.rest(); return me; }, act: () => tape.act(), get due() { return tape.due; }, get foot() { return tape.foot; },
    may(q) { tape.may(q); return me; }, take: i => tape.take(i), lay: l => tape.lay(l), lift: l => tape.lift(l), drop: () => tape.drop(), swap: y => tape.swap(y), get held() { return tape.held; }, get laid() { return tape.laid; }, get swapped() { return tape.swapped; },
    text: () => tape.text(), load(t) { tape.load(t); blamed = null; for (const q of stock) { const s = slots.find(r => tape.lies(r.line) === q.i); Object.assign(q.now, s ? { x: s.x + s.px, y: s.y, z: -.01 } : q.home); } if (wire && tape.laid !== null) { wire.gone = true; wire.g.visible = false; } dirty = true; return me; },
    lantern(yes = true) { finish('stopped'); there = !!yes; if (yes) { tape.rest(); hx = tape.c.head; } return me; }, get lit() { return there; },
    home() { finish('stopped'); tape.start(tape.word); lights = null; passed = false; dirty = true; return me; }, run, stop() { finish('stopped'); return me; }, get running() { return !!ends; },
    step() { there = true; learnNow(); const e = tape.advance(); dirty = true; if (e && !passed && tape.c.head >= cells) { passed = true; tell('far', { word: tape.word }); } return e; }, speed(v) { speed = v; return me; },
    get now() { const c = tape.c; return { state: c.state, name: named(names, c.state), tape: tape.signs, head: c.head, steps: tape.steps, halted: tape.halted, gap: tape.gap, line: tape.due?.line ?? null }; }, get machine() { return tape.machine; }, get trace() { return [...tape.trace]; },
    light(v) { lights = v ?? null; return me; },
    sign(text) {
      if (!post || text === signed) return me; signed = text; sign?.g.removeFromParent(); sign?.w.remove(); sign = null; if (!text) return me;
      const lines = String(text).split('\n'), w = 2.3, h = Math.min(P.tall - 1.6, lines.length * .34 + .2), y = P.tall - 1.5 - h / 2, g = thing([[bar(-w / 2 - .06, w / 2 + .06, y - h / 2 - .06, y + h / 2 + .06, .02, .1), C.wood]]), row = (h - .16) / lines.length;
      post.group.add(g); sign = { g, w: sheet(game, post.group, { at: { x: 0, y, z: .1 }, w, h, ground: C.cream, draw: p => lines.forEach((l, i) => p.text(l, w / 2, .08 + row * (i + .5), { size: Math.min(.3, row * .95), wide: w - .16 })) }) };
      return me;
    },
    get paper() { return panel(); },
    where(q = 'head') {
      if (q === 'head') return S.world(X(Math.min(hx, length)), 1.2, 0); if (q.square !== undefined) return S.world(X(q.square), 1, 0);
      if (q === 'post' && post) return post.world(0, P.tall + .5, 0); if (!boardStand) return S.world(0, 1, 0);
      const w = (x, y) => boardStand.world(x * B.scale, y * B.scale, .3);
      if (q === 'shelf') return stock.length ? w(stock[(stock.length - 1) >> 1].home.x, LOW) : w(0, LOW); if (q.plate !== undefined) return w(stock[q.plate]?.home.x ?? 0, LOW);
      const r = q.line && list.find(r => same(r.line, q.line)); return r ? w(r.x + (r.px ?? 0), r.y + .35) : w(0, LOW + BH + .5);
    },
    get frame() { const a = S.world(X(2), 0, 0), c = boardStand ? boardStand.world(0, 0, 0) : a, n = { x: a.x + (c.x - a.x) * .45, z: a.z + (c.z - a.z) * .45 }; return { yaw: face, pitch: .4, up: 2.9 * Math.max(.6, k), reach: Math.max(5, 9.8 * k), across: Math.max(6, 12.5 * k), about: { x: n.x, z: n.z, k: .55 } }; },
    at(x, z) { if (Math.abs(across(x, z)) > size * .5) return null; const i = Math.round(along(x, z) / size); return i < 0 || i >= length ? null : i; },
    inside: (x, z, m = 0) => Math.abs(across(x, z)) < size / 2 + m && along(x, z) > -size / 2 - m && along(x, z) < X(cells) - size / 2 + m, square: i => S.world(X(i), 0, 0), length: X(length), get middle() { return mid; }
  };
  if (o.lines) me.lines(o.lines); if (o.sign) me.sign(o.sign);
  if (loose?.lies != null) me.load(tape.text());
  return me;
}
