/* The rails of a regular expression on the ground (docs/places/plain.md, 4): every sign of the expression is a piece of track. A letter is a straight
   with its plate, ∪ opens into branches and closes again, * has a curve that goes back over it and a straight without a plate that passes it by.
   On the left the > , on the right the post with ΝΑΙ and ΟΧΙ. Whoever walks from the > to the end writes a word. It shows and it tells, what is right
   is for play to say. Without a picture, for the tests: track.js. Try it: ?place=k25/land-plain.

     const rails = createRails(game, tree, { id, x, z, face, y: 1, fit, board, post, miss, on, silent });   scene.add(rails.group)
     world.solids.push(...rails.solids);   spots: [...rails.spots, …]    rails.update(dt, time, who) in every frame
       tree       of src/theory/regex.js: parse('(b ∪ ba)*'). null: nothing lies there yet
       x, z       the > at the left end, on the axis of the line. From there it goes to the right of whoever looks towards face (π, the north, if not told)
       fit        metres it may be long (40). Longer ones are drawn smaller, down to a half. rails.fits: false when even that is too long, then nothing lies there
       board      where the expression is written, a surface of the place: { at: { x, y, z }, face, w, h, ground, ink, size, under: 'a small line below' }. or null
       post       true. tall: 2.9. It stands beside the end
       miss       null, or the path of a star, [] for the whole expression, [1] for its second part: it has no curve and nothing that passes it by. A socket with its wire stands at its end, the board has a «?» instead of *
       on         ready()  he stands at the >, the word begins (again)      take()  he has the cart, before ready() if he only walked up to it
                  step({ letter, i, word, path })   the plate goes down, the letter is read. word: what is written so far
                  back({ i, word })                 he went back to a fork and took another branch: the letters from i on are not read any more
                  end({ word, yes, why })           why: 'out' he is through · 'left' he is out and letters are left · 'stuck' every branch from here was tried
                                                    · 'short' all letters are read and there is no way out. Only 'out' is ΝΑΙ. The post is lit already
                  wrong({ kind, want, got, i })     'letter' a plate with another letter: it does not go down · 'dead' from here it does not go on, another branch does
                                                    · 'left' he is out too early, though the word can be done · 'away' a plate he cannot come to from here
                  hold({ lifted })   lay({ at, tree })   drop()      the end of the missing curve. at: before which part it closes
                  around({ path, i })               he went once more round the star at path (after its curve). past({ path })  he passed it by

   Walking   rails.walk('bba')  this word    rails.walk(null)  as he likes, every plate writes its letter    rails.rest()  no more reading
             rails.reading      null or { free, word, i, letter, ready, over }. letter: the one that is due, null when all are read: he goes on to the end
             It begins when he comes to the >, and again whenever he comes back there. rails.undo()  the last letter is not read any more
   The cart  rails.cart(true)   it stands at the >. Whoever comes to the > or presses E («Πάρε το βαγονέτο») has it, and it follows him. For each letter a wagon couples behind it
                                (a wheat, b passengers, the letter painted on it). cart(false): there is none. rails.pulling: he has it
             await rails.run('abb', { each, fast })   it goes alone, as far as the word goes → { word, yes, read, why, letter }. each(letter, i), fast: () => s.skipped
             rails.hurry()      whatever moves is there at once
   Building  rails.set(tree, { now })   other rails: what was there already stays, the rest grows     rails.tree  as it lies there now     rails.words  the expression as text
             rails.take()  rails.lay(at)  rails.drop()  rails.clear()   rails.held  rails.missing   what E does with a missing curve: «Πιάσε», then «Κλείσε εδώ τον γύρο»
             rails.may(yes)     sockets answer or not       rails.text()  rails.load(text)   the player's piece as one text, and back again
   Seen      rails.show(yes, { now })   all of it, or nothing     rails.dim(true | false | [{ path, part }…])   half there
             rails.lit(path | null)     this part of the expression shines, on the ground and on the board. While he reads it is where he is, unless told otherwise
             rails.hint({ path, part } | { socket: true } | null)   it blinks       rails.blame(the same)   it is red
             rails.sign('two\nlines')   the board on the post       rails.hang(word)   a ribbon beside the lamps      rails.light('yes' | 'no' | null)
             rails.label(text | null)   the small line below on the board
             part: 'sym' the straight with the plate (the only one that needs no part) · 'back' the curve · 'past' what passes it by · 'in' · 'out'
   Where     rails.where({ path, part } | { start: true } | { end: true } | { socket: true } | { close: at } | { cart: true })  → { x, y, z } or null
             rails.box  { x0, x1, z0, z1 } of the world      rails.frame  for game.frame()      rails.inside(x, z, m)
   How much room it takes, before it is built: room(tree) of track.js → { long, up, down } in metres from the axis: ab 14, .5, .5 · a ∪ b 13.8, 1.8, 1.8 ·
   a* 10, 2.9, 2.7 · (b ∪ ba)* 17.8, 4.1, 4 · b*a* 16.8, 2.9, 2.7. The post with its board wants 3.4 more at the end, on the side away from the reader */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { INK } from '../../../engine/ink.js';
import { circle } from '../../../engine/physics.js';
import { block, loft } from '../../../engine/shapes.js';
import { pipe } from '../../../world/kit.js';
import { SIZE } from './plan.js';
import { TINT, createLook, stroke } from './look.js';
import { TRACK, chain, close, closest, createNet, createWalk, node, pathOf, point, route, spell, within } from './track.js';

const MOST = 64, SPEED = 5.2, GAP = 1.42;   /* GAP: from one wagon to the next */
const clock = { value: 0 }, colour = c => new THREE.Color(c), ease = (now, to, dt, speed) => { const v = now + (to - now) * (1 - Math.exp(-dt * speed)); return Math.abs(v - to) < .002 ? to : v; };

/* All the track of one expression is one picture: sleepers, two rails, and between them points that say which way it goes.
   For each edge four numbers: how much is half there, how far it has grown, how strongly it glows, and in which colour. */
const ground = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  uniforms: { time: clock, state: { value: Array.from({ length: MOST }, () => new THREE.Vector4(0, 1, 0, 0)) }, alpha: { value: 1 }, dark: { value: colour(INK) }, brass: { value: colour(TINT.brass) }, hot: { value: colour(TINT.hot) }, bad: { value: colour(TINT.bad) } },
  vertexShader: `attribute vec3 at; attribute float ink, edge; uniform vec4 state[${MOST}]; varying vec3 p; varying float kind; varying vec4 st;
    void main() { p = at; kind = ink; st = state[int(edge + .5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float time, alpha; uniform vec3 dark, brass, hot, bad; varying vec3 p; varying float kind; varying vec4 st;
    void main() {
      if (p.x > st.y * p.z) discard;
      vec3 stone = vec3(.80, .66, .47), wood = vec3(.42, .25, .13), glow = st.w > .5 ? bad : hot;
      float u = abs(p.y), w = fwidth(p.x / .62), wu = fwidth(p.y), k = fract(p.x / .62), far = smoothstep(.35, .9, w);
      float sleeper = smoothstep(0., w, k) * (1. - smoothstep(.45, .45 + w, k)) * (1. - smoothstep(.39, .39 + wu, u));
      vec3 c = mix(stone, wood, mix(sleeper, .4, far));
      c = mix(c, glow, st.z * .8);
      float rail = smoothstep(.235 - wu, .235, u) * (1. - smoothstep(.335, .335 + wu, u)), rim = smoothstep(.205 - wu, .205, u) * (1. - smoothstep(.365, .365 + wu, u));
      c = mix(c, dark, rim * .85); c = mix(c, mix(vec3(1., .86, .5), vec3(1., 1., .9), st.z), rail);
      float s = (p.x + u * 1.1) / 1.24 - time * .75, q = fract(s), v = fwidth(s);
      float point = smoothstep(0., v, q) * (1. - smoothstep(.2, .2 + v, q)) * (1. - smoothstep(.17, .17 + wu, u)) * (1. - smoothstep(.4, 1., v));
      c = mix(c, mix(vec3(1., .78, .16), dark, st.z), point);
      if (kind > 1.5) c = mix(brass, glow, st.z);
      if (kind > .5 && kind < 1.5) c = dark;
      c = mix(c, mix(vec3(.82, .68, .5), vec3(.6, .46, .33), float(kind > .5 && kind < 1.5)), st.x * .8);
      gl_FragColor = vec4(c, alpha);
    }`
});

const shade = ([, ny, nz]) => { const k = .74 + .26 * Math.max(0, ny) + .08 * nz; return [k, k * .98, k * 1.02]; };
function thing(parts, line = .02) { const b = batch(shade), m = flat(); for (const [s, tint, o] of parts) b.add(s, m, { tint, line: true, ...o }); return b.build({ line }); }
const bar = (x0, x1, y0, y1, z0, z1, tint, o) => [block(x0, x1, y0, y1, z0, z1, { size: 0 }), tint, o];
const wheels = [-.33, .33].flatMap(x => [-.3, .3].map(z => bar(x - .13, x + .13, .03, .29, z - .05, z + .05, '#3a2a3c')));
/* Every wagon looks along x. The letter is on both sides, a cream plate for each. */
const MODELS = {
  cart: () => thing([...wheels, bar(-.52, .52, .26, .38, -.4, .4, '#a4552e'), bar(-.07, .07, .38, .82, -.07, .07, '#5d3a12'), [pipe([[-.42, .98, 0, .035], [.42, .78, 0, .035]], 5, [0, 0, 1, 1]), TINT.brass], bar(-.47, -.37, .92, 1.04, -.24, .24, '#5d3a12'), bar(.37, .47, .72, .84, -.24, .24, '#5d3a12')]),
  a: () => thing([...wheels, bar(-.58, .58, .26, .36, -.4, .4, '#5d3a12'), bar(-.56, .56, .36, .86, -.38, .38, '#a4552e'), [loft([[.84, .5], [1.02, .42], [1.17, .22], [1.23, .04]], 9), '#ffc93c']]),
  b: () => thing([...wheels, bar(-.58, .58, .26, .36, -.4, .4, '#1f3b3a'), bar(-.56, .56, .36, 1.12, -.37, .37, '#2f7d74'), bar(-.62, .62, 1.12, 1.23, -.44, .44, '#f6e7c1'), ...[-.36, 0, .36].map(x => bar(x - .12, x + .12, .84, 1.05, -.385, .385, '#ffe9a0', { lit: false, line: false }))])
};

export function createRails(game, tree, { id = 'rails', x = 0, z = 0, face = Math.PI, y = 0, fit = 40, board = null, post = true, miss = null, on = {}, silent = false } = {}) {
  const missPath = miss, missing = missPath !== null, whole = tree;   /* whole: with the star that is not there */
  let closed = null, held = false, allowed = true, net, look, shape = null, walk = null, seen = true, k = 1;
  const now = () => missing ? close(whole, missPath, closed) : tree;
  const tell = (what, ...a) => on[what]?.(...a), noise = (what, p, o) => { if (!silent) game.sound?.(what, { ...p && { x: p.x, z: p.z }, ...o }); };
  const up = (p, h) => { const w = net.world(p.x, p.y); return { x: w.x, y: y + h, z: w.z }; };

  net = createNet(now(), { x, z, face, fit });
  /* The post, the plates, the socket and the end that is held are those of the automata (look.js). */
  const size = () => ({ rail: SIZE.rail, head: SIZE.head, plate: TRACK.plate * Math.max(net.s, .68), socket: SIZE.socket, dash: SIZE.dash, ask: SIZE.ask });
  const tail = () => { const q = pathOf(missPath), n = net.nodes[(net.spans[q] ?? net.spans[''])[1]]; return n; };
  function socketAt() { const n = tail(), a = { x: n.x + .1, y: n.y - 1.05 }; return { ...a, deg: 330, pts: [[a.x - .22, a.y - .34], [a.x - .62, a.y - .72]], ask: { x: a.x - .92, y: a.y - .98 }, pole: { x: a.x + 1.6, y: a.y - 3.6, h: 3.4 } }; }
  const stand = () => ({ x: net.nodes[net.end].x + 1.35 * net.s, y: -1.25 });
  const fake = { face, s: 1, r: 1.7, y, size: size(), states: [], post: post ? { ...stand(), face: face + Math.PI, tall: 2.9, ...typeof post === 'object' ? post : {} } : null, box: { x: 0, y: 0, w: 1, h: 1 }, world: (px, py) => net.world(px, py), disc: () => null, socket: () => socketAt() };
  look = createLook(game, fake);
  const group = look.group; group.position.set(x, y, z); group.name = 'rails';
  const pillar = [...group.children].find(o => fake.post && Math.abs(o.position.x - fake.post.x) < 1e-6 && Math.abs(o.position.z - fake.post.y) < 1e-6);

  /* ---------- The track ---------- */
  const m = ground(), mesh = new THREE.Mesh(new THREE.BufferGeometry(), m), S = m.uniforms.state.value, grown = new Map(), asks = [];
  mesh.position.y = .02; mesh.renderOrder = 1; mesh.frustumCulled = false; group.add(mesh);
  function lie(at) {
    const old = grown.size && !at ? new Set(grown.keys()) : null, parts = [], s = net.s, half = TRACK.wide / 2 * s;
    const add = (pts, wide, edge, long, o) => parts.push({ g: stroke(pts, wide, { edge: .075, ...o }), edge, long, plain: !!o });
    net.edges.forEach((e, i) => add(e.pts, half * 2, i, e.length));
    if (net.edges.length) add([[-1.15, -.6], [-.35, 0], [-1.15, .6]].map(p => p.map(v => v * s)), .3 * s, MOST - 1, 1e3, { edge: .07 });
    const pos = [], ats = [], ink = [], edge = [];
    for (const layer of [1, 0]) for (const { g, edge: i, long, plain } of parts) {
      const a = g.attributes, n = a.position.count;
      for (let v = 0; v < n; v++) if (a.ink.array[v] === layer) { pos.push(a.position.array[v * 3], layer ? 0 : .004, a.position.array[v * 3 + 2]); ats.push(a.at.array[v * 2] / (plain ? 1 : s), a.at.array[v * 2 + 1] / s, long / (plain ? 1 : s) + .2); ink.push(layer ? 1 : plain ? 2 : 0); edge.push(i); }
    }
    for (const p of parts) p.g.dispose();
    const g = new THREE.BufferGeometry(); mesh.geometry.dispose(); mesh.geometry = g;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(ats, 3)); g.setAttribute('ink', new THREE.Float32BufferAttribute(ink, 1)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
    grown.clear();
    net.edges.forEach((e, i) => { const was = !old || old.has(e.key); grown.set(e.key, i); S[i].set(0, was ? 1 : 0, 0, 0); });
    S[MOST - 1].set(0, 1, 0, 0);
    /* The plates lie on it, the n-th is always the same one: when the line gets longer it slides. */
    fake.size.plate = size().plate; const used = new Set(); let n = 0;
    for (const e of net.edges) if (e.letter !== null) { const p = look.plate(`${n++}`, e.letter), fresh = !p.lies; used.add(p); p.lies = true; p.to = e.plate; p.edge = e; p.lift ??= p.g.position; if (at || fresh) { p.x = e.plate.x; p.z = e.plate.y; } if (at) p.now(); }
    for (const p of look.plates.values()) if (!used.has(p)) { p.lies = false; p.edge = null; if (at) p.now(); }
    for (const a of asks.splice(0)) a.remove();
    for (const q of net.gaps) asks.push(game.writing({ on: group, face: 'up', look: Math.PI, at: { x: q.x, y: .03, z: q.y }, w: 1.2, h: 1.2, draw: p => { p.ring(.6, .6, .46, { line: .08, ink: INK, fill: TINT.hot }); p.text('?', .6, .6, { size: .8, ink: INK }); } }));
    if (pillar && post === true) { const q = stand(); pillar.position.set(q.x, 0, q.y); }
    if (missing) { const o = look.socket('miss', '*'); o.empty = closed === null && !held; }
    write(true);
  }
  function relay(at = false) { net = createNet(now(), { x, z, face, fit }); if (!net.fits) net = createNet(null, { x, z, face, fit }); fake.box = { x: (net.box.x0 + net.box.x1) / 2, y: (net.box.y0 + net.box.y1) / 2, w: net.box.x1 - net.box.x0, h: net.box.y1 - net.box.y0 }; if (walk) rest(); lie(at); solid(); }

  /* ---------- The board ---------- */
  let paper = null, under = board?.under ?? null, lit, told, drawn = null;
  const words = () => missing ? spell(closed === null ? whole : now(), { ask: closed === null ? missPath : null }) : spell(now());
  function write(force) {
    if (!board) return;
    const shine = told !== undefined ? told : lit ?? null, key = `${shine} ${under}`;
    if (!force && key === drawn) return;
    drawn = key;
    const { w = 5, h = 1.2, size: large = .8, ink = '#fff2cf', ground = '#2f4a45' } = board, list = seen ? words() : [], one = under ? h * .62 : h;
    const draw = p => {
      const none = 'rgba(0,0,0,0)', space = o => o.text.trim() !== o.text ? .24 : 0;
      const wide = (o, s) => p.text(o.text.trim(), -99, -99, { size: s, ink: none, align: 'left' }).w + s * (space(o) * 2 + .04), total = s => list.reduce((n, o) => n + wide(o, s), 0);
      let s = large; const t = total(s); if (t > w * .94) s *= w * .94 / t;
      let left = (w - total(s)) / 2;
      const at = list.map(o => { const l = wide(o, s), a = left; left += l; return { o, a, l }; });
      for (const { o, a, l } of at) if (shine !== null && within(o.path, shine)) p.box(a - .01, one / 2 - s * .56, l + .02, s * 1.12, { fill: TINT.hot, ink: TINT.hot, line: .001 });
      for (const { o, a } of at) p.text(o.text.trim(), a + s * (space(o) + .02), one / 2, { size: s, align: 'left', ink: shine !== null && within(o.path, shine) ? INK : o.text === '?' ? TINT.hot : ink });
      if (under) p.text(under, w / 2, h * .8, { size: h * .25, wide: w * .94, ink });
    };
    if (paper) paper.draw(draw); else paper = game.writing({ at: board.at, face: board.face ?? 0, w, h, ground, ink, fine: board.fine ?? 0, ...board.on && { on: board.on }, draw });
  }

  /* ---------- The missing curve ---------- */
  const inner = () => node(whole, missPath)?.[1], places = () => { const c = inner(); return c?.[0] === 'cat' ? c.length - 1 : 1; };
  /** Where the curve can be closed: before each of the parts. */
  function closeAt(i) { const q = pathOf(missPath), was = net.spans, bare = createNet(close(whole, missPath, null), { x, z, face, fit }), p = q === '' ? String(i) : `${q}.${i}`, s = (places() > 1 ? bare.spans[p] : bare.spans[q]) ?? was['']; return bare.nodes[s[0]]; }
  function take() {
    if (!missing || held) return false;
    const lifted = closed !== null; closed = null; held = true; blamed = null; relay(); noise(lifted ? 'lift' : 'unplug', where({ socket: true })); tell('hold', { lifted }); return true;
  }
  function lay(i) { if (!held || i < 0 || i >= places()) return false; held = false; closed = i; relay(); noise('lay-a', up(closeAt(i), 0)); tell('lay', { at: i, tree: now() }); return true; }
  function drop() { if (!held) return false; held = false; relay(); noise('back', where({ socket: true })); tell('drop'); return true; }

  /* ---------- The cart and what couples behind it ---------- */
  const train = { on: false, pulling: false, s: 0, way: null, plates: [], list: [], pool: new Map(), going: null, no: 0 };
  function wagon(kind, i) {
    const key = `${kind} ${i}`;
    if (train.pool.has(key)) return train.pool.get(key);
    const first = [...train.pool.values()].find(o => o.kind === kind), g = first ? first.body.clone() : (MODELS[kind] ?? MODELS.a)(), o = { kind, body: g, g: new THREE.Group(), k: 0, on: false };
    g.traverse(q => { q.matrixAutoUpdate = true; }); o.g.add(g); group.add(o.g);
    if (kind !== 'cart') for (const side of [0, Math.PI]) game.writing({ on: o.g, at: { x: 0, y: .6, z: side ? -.4 : .4 }, face: side, w: .46, h: .46, ground: TINT.cream, lift: .02, draw: p => { p.box(.02, .02, .42, .42, { line: .035, ink: INK }); p.text(kind, .23, .23, { size: .46, ink: INK }); } });
    train.pool.set(key, o);
    return o;
  }
  const START = -.1;
  function rack(way, s) { train.way = way; train.s = s; }
  function pull(dt) {
    const T = train;
    for (const o of T.pool.values()) o.on = false;
    if (T.on) {
      const way = T.way ?? { pts: [[0, 0], [net.nodes[net.end].x || 1, 0]], plates: [] }, n = Math.min(12, T.letters?.length ?? 0), g = GAP * net.s;
      const put = (o, s) => { const p = point(way.pts, s); o.on = true; o.g.position.set(p.x, .03, p.y); o.g.rotation.y = Math.atan2(-p.dy, p.dx) + (o.kind === 'cart' ? Math.sin(clock.value * 30) * .05 * T.no : 0); };
      put(wagon('cart', 0), T.s);
      const count = {};
      for (let i = 0; i < n; i++) { const l = T.letters[i], c = count[l] = (count[l] ?? -1) + 1; put(wagon(l === 'b' ? 'b' : l === 'a' ? 'a' : l, c), T.s - g * (i + 1)); }
    }
    T.no = Math.max(0, T.no - dt * 1.4);
    for (const o of T.pool.values()) { o.k = ease(o.k, o.on ? 1 : 0, dt, 14); o.g.visible = o.k > .02 && seen; o.g.scale.setScalar(Math.max(.01, o.k * net.s)); }
  }

  /* ---------- Walking ---------- */
  let hinted = null, blamed = null, dims = false, light = null;
  const steps = {
    ready() { light = null; train.letters = ''; if (train.on && !train.pulling) { train.pulling = true; noise('lever', where({ start: true })); tell('take'); } noise('disc', where({ start: true })); tell('ready'); },
    step(e) { train.letters = word(); noise(e.letter, where({ path: e.path })); if (train.on) noise('couple', where({ path: e.path })); tell('step', e); },
    back(e) { train.letters = word(); tell('back', e); },
    around(e) { tell('around', e); }, past(e) { tell('past', e); },
    wrong(e) { if (e.path) shake(e.path); noise('stuck'); tell('wrong', e); },
    end(e) { light = e.yes ? 'yes' : 'no'; noise(e.yes ? 'yes' : 'no', null, { delay: .35 }); tell('end', e); }
  };
  const word = () => { const l = walk?.levels ?? []; return l.slice(1).map(o => o.edge.letter).join(''); };
  const shake = path => { for (const p of look.plates.values()) if (p.edge?.path === path) p.shake = 1; };
  function begin(w) { finishRun(); light = null; train.letters = ''; rack(null, START); walk = net.edges.length ? createWalk(net, { word: w, tree: now(), on: steps }) : null; }
  function rest() { walk = null; lit = null; light = null; finishRun(); train.letters = ''; rack(null, START); }

  /* ---------- Alone ---------- */
  function finishRun() { const g = train.going; train.going = null; g?.done(); }
  async function run(w, { each, fast } = {}) {
    walk = null; finishRun(); light = null; train.on = true; train.letters = '';
    const r = route(net, w), way = chain(r.edges), last = r.edges.at(-1), quick = () => !!fast?.();
    const stop = !way.pts.length ? 0 : r.yes || r.why === 'left' ? way.length - .5 : r.halt ? way.length - last.length + last.at - 1.15 * net.s : way.length;
    rack(way, START);
    const go = to => new Promise(done => { train.going = { to, done }; });
    if (!quick()) await go(START + .01);
    let i = 0;
    for (const s of way.plates.slice(0, r.read.length)) {
      if (!quick()) await go(s); else train.s = s;
      train.letters = r.read.slice(0, ++i); lit = r.edges.filter(e => e.letter !== null)[i - 1].path;
      noise(r.read[i - 1], up(point(way.pts, s), 0)); noise('couple', up(point(way.pts, s), 0));
      await each?.(r.read[i - 1], i - 1);
    }
    if (!quick()) await go(stop); else train.s = stop;
    if (!r.yes) { train.no = 1; noise('stuck'); if (r.halt) { lit = last.path; shake(last.path); } }
    light = r.yes ? 'yes' : 'no'; noise(light, null, { delay: quick() ? 0 : .15 });
    return { word: w, yes: r.yes, read: r.read, why: r.why, letter: r.letter };
  }

  /* ---------- Where things are ---------- */
  function where({ path, part = 'sym', start, end, socket, close: i, cart } = {}) {
    if (start) return up(net.nodes[net.start], .4);
    if (end) return up(net.nodes[net.end], .4);
    if (cart) { const p = train.on && point(train.way?.pts ?? [[0, 0], [1, 0]], train.s); return p ? up(p, 1.2) : null; }
    if (socket) return missing ? up(socketAt(), .75) : null;
    if (i !== undefined) return missing ? up(closeAt(i), .3) : null;
    const e = net.find(path, part ?? 'sym');
    return e ? up(e.plate ?? point(e.pts, e.length / 2), .5) : null;
  }

  /* ---------- What E does ---------- */
  const spots = [{ id: `${id}-cart`, x, z, y, w: .8, d: .8, reach: 1.7, verb: 'Πάρε', title: 'Το βαγονέτο', when: () => train.on && !train.pulling && !train.going && seen && !!walk, do: () => { walk?.feel(x, z); } }];
  if (missing) {
    const s = where({ socket: true });
    spots.push({ id: `${id}-socket`, x: s.x, z: s.z, y, w: .5, d: .5, reach: 1, verb: () => closed === null ? 'Πιάσε' : 'Σήκωσε', title: 'Ο γύρος που λείπει', when: () => allowed && !held && seen, do: take });
    for (let i = 0; i < places(); i++) { const c = where({ close: i }); spots.push({ id: `${id}-close-${i}`, x: c.x, z: c.z, y, w: .9, d: .9, reach: 1.3, verb: 'Κλείσε εδώ', title: 'Ο γύρος αρχίζει από εδώ', when: () => held, do: () => { lay(i); } }); }
  }
  const solids = [];
  function solid() { solids.length = 0; if (fake.post) { const q = pillar ? { x: pillar.position.x, y: pillar.position.z } : fake.post, w = net.world(q.x, q.y); solids.push(circle(w.x, w.z, .22, y, y + 2.9, { cam: false, tag: 'post' })); } }

  /* ---------- Every frame ---------- */
  const has = (o, e) => !!o && !o.socket && ((o.part ?? 'sym') === e.part && (o.part === 'in' || o.part === 'out' || pathOf(o.path) === e.path));
  let reelAt = 0;
  function update(dt, time, who) {
    clock.value = time;
    const c = net.world((net.box.x0 + net.box.x1) / 2, (net.box.y0 + net.box.y1) / 2), far = who ? Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - (net.box.x1 - net.box.x0) / 2) : 0, blink = .5 + .5 * Math.sin(time * 6.5);
    if (walk && who && (!train.on || train.pulling || Math.hypot(who.x - x, who.z - z) < 1.2)) {
      walk.feel(who.x, who.z);
      if (walk && train.on && train.pulling && walk.reading.ready) {
        /* It comes behind him: it goes where he has been, not where he might go. */
        const t = walk.track(who.x, who.z), to = Math.max(START, t.s - 1.25 * net.s);
        if (!train.way || !walk.reading.over) rack(t, Math.abs(to - train.s) > 4 ? to : train.s + Math.max(-7 * dt, Math.min(7 * dt, to - train.s)));
      }
    }
    const g = train.going;
    if (g) { train.s = Math.min(g.to, train.s + dt * SPEED * net.s); if (train.s >= g.to) { train.going = null; g.done(); } }
    const R = walk?.reading, last = walk?.levels?.at(-1)?.edge ?? null, h = held && who;
    if (R) lit = last?.path ?? null;
    write();
    const shine = told !== undefined ? told : null;
    k = ease(k, seen ? 1 : 0, dt, 9); m.uniforms.alpha.value = k; mesh.visible = k > .01 && far < 95;
    net.edges.forEach((e, i) => {
      const v = S[i], dim = dims === true || Array.isArray(dims) && dims.some(o => has(o, e)), here = e === last || train.going && e.letter !== null && e.path === lit, bad = has(blamed, e) || blamed?.path !== undefined && blamed.part === 'back' && e.part === 'past' && e.path === pathOf(blamed.path), hint = has(hinted, e);
      v.x = ease(v.x, dim && !hint && !here ? 1 : 0, dt, 8); if (v.y < 1) v.y = Math.min(1, v.y + dt / .55);
      const much = bad ? .65 + .35 * blink : hint ? .25 + .75 * blink : here ? .75 : shine !== null && within(e.path, shine) ? .7 : 0;
      v.z = ease(v.z, much, dt, 12); if (much) v.w = bad ? 1 : 0;
    });
    for (const p of look.plates.values()) {
      const e = p.edge; p.on = seen; p.down = !!e && e === last;
      p.glow = !e ? null : has(blamed, e) ? '#ff8a70' : e === last || has(hinted, e) && blink > .5 ? TINT.hot : null; p.dim = dims === true || Array.isArray(dims) && e && dims.some(o => has(o, e)) ? 1 : 0;
    }
    for (const a of asks) a.show(seen);
    if (missing) {
      const o = look.socket('miss', '*'); o.on = seen; o.to = closed !== null; o.empty = closed === null && !held; o.lit = hinted?.socket || allowed ? .72 + .28 * blink : .4;
      o.glow = blamed?.socket ? '#ff6a50' : held || hinted?.socket && blink > .5 ? '#ffe98a' : null;
      if (h) {
        const p = net.page(who.x, who.z), over = Array.from({ length: places() }, (_, i) => closeAt(i)).find(q => Math.hypot(q.x - p.x, q.y - p.y) < 1.5), a = tail();
        if (over) { const t = createNet(['star', ['sym', 'a']], { fit: 1e9 }).edges.find(e => e.part === 'back').pts, w = a.x - over.x; look.reel.set(t.map(([px, py]) => [over.x + (px - TRACK.lead - TRACK.sym) + (px > TRACK.lead + TRACK.sym / 2 ? w : TRACK.sym), over.y + py]), true); }
        else { const s = socketAt(); look.reel.set(Math.hypot(p.x - s.x, p.y - s.y) < .5 ? null : [[s.x, s.y], [(s.x + p.x) / 2, (s.y + p.y) / 2 - .3], [p.x, p.y]]); const d = Math.floor(Math.hypot(p.x - s.x, p.y - s.y) / 1.2); if (d > reelAt) noise('reel', who); reelAt = d; }
      } else { look.reel.set(null); reelAt = 0; }
    }
    look.post.light = light; look.post.on = seen && !!fake.post;
    pull(dt); look.update(dt, time, Math.min(far, 94)); group.visible = far < 110; look.near.visible = far < 50;
  }

  const me = {
    group, solids, spots, update, get net() { return net; }, get fits() { return net.fits && net.edges.length > 0; },
    get tree() { return now(); }, get words() { return words().map(o => o.text).join(''); },
    get box() { const { x0, x1, y0, y1 } = net.box, a = net.world(x0, y0), b = net.world(x1, y1); return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }; },
    /* walked */
    walk(w = null) { begin(w); return me; }, rest() { rest(); return me; }, undo: () => !!walk?.undo(), get reading() { return walk?.reading ?? null; },
    cart(yes = true) { train.on = yes; train.pulling = false; if (!yes) finishRun(); rack(null, START); train.letters = ''; return me; }, get pulling() { return train.on && train.pulling; }, run,
    hurry() { const g = train.going; if (g) { train.s = g.to; finishRun(); } for (const v of S) v.y = 1; for (const p of look.plates.values()) p.now(); return me; },
    /* built */
    set(t, { now: at = false } = {}) { tree = t; blamed = hinted = null; relay(at); return me; },
    take, lay, drop, clear() { held = false; closed = null; blamed = null; relay(true); return me; }, get held() { return held; }, get missing() { return missing && closed === null; }, may(yes) { allowed = !!yes; return me; },
    text: () => JSON.stringify({ at: closed }),
    load(t) { let v = null; try { v = JSON.parse(t); } catch { /* a text that was cut off is no text */ } held = false; closed = missing && Number.isInteger(v?.at) && v.at >= 0 && v.at < places() ? v.at : null; relay(true); return me; },
    /* seen */
    show(yes, { now: at = false } = {}) { seen = yes; if (at) { k = yes ? 1 : 0; } write(true); return me; },
    dim(o) { dims = o; return me; }, lit(p) { told = p === null || p === undefined ? undefined : pathOf(p); return me; }, hint(o) { hinted = o ?? null; return me; },
    blame(o) { if (o && JSON.stringify(o) !== JSON.stringify(blamed)) noise('blame', where(o)); blamed = o ?? null; return me; },
    sign(t) { look.post.sign(t ?? null); return me; }, hang(w) { look.post.hang(w === '' ? 'ε' : w); return me; }, light(what) { light = what ?? null; return me; }, label(t) { under = t ?? null; write(); return me; },
    /* where */
    where, inside: (wx, wz, r = 0) => { const p = net.page(wx, wz), b = net.box; return p.x > b.x0 - r && p.x < b.x1 + r && p.y > b.y0 - r && p.y < b.y1 + r; },
    get frame() { const b = net.box, w = b.x1 - b.x0, c = net.world((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2 + 1); return { yaw: face, pitch: .95, reach: 11, across: Math.max(8, Math.min(17, w)), about: { x: c.x, z: c.z, k: .5 } }; }
  };
  relay(true);
  return me;
}
