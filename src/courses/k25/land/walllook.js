/* How the wall with the lamps looks, and everything wall.js promises. What burns and what differs is rows.js. Lamps, their rings and their light are three
   instanced things, so a wall of six rows is no heavier than one lamp. */
import { loft } from '../../../engine/shapes.js';
import { show } from '../../../theory/words.js';
import { button, row } from '../../../ui/pieces.js';
import { createLever } from './lever.js';
import { C, INK, THREE, away, bar, ease, lying, moving, pulse, sheet, stand, thing } from './tools.js';
import { against, createRows, together } from './rows.js';

const COL = .95, ROW = .6, LEFT = 3.5, MINE = 2.17, OTHER = 1.6, FIRST = 2.95, R = .2;   /* a column, a row, the names, how high: his row, the second one, the lowest of the list */
const LIT = new THREE.Color('#ffe45e'), OUT = new THREE.Color('#2a3056'), GOLD = new THREE.Color('#ffc21f'), DULL = new THREE.Color('#11152f'), BAD = new THREE.Color('#ff5a3c'), WHITE = new THREE.Color('#fffbe0');

export function createWall(game, { id = 'wall', at, face = 0, words, rows, from = 'diagonal', mine = 'Η δική σου', room = 0, small = false, lever = false, silent = false, on = {} }) {
  const S = stand(at, face), { group } = S, s = small ? .55 : 1, k0 = Math.max(words.length, small ? 0 : room), n0 = Math.max(rows.length, k0, room), W = LEFT + k0 * COL + .5, TOP = FIRST + n0 * ROW, all = (n0 + 3) * k0;
  group.name = `wall ${id}`; group.scale.setScalar(s);
  const put = (x, y, z) => S.world(x * s, y * s, z * s), noise = (name, more) => { if (!silent) game.sound?.(name, { x: at.x, z: at.z, ...more }); };
  const colX = i => -W / 2 + .2 + LEFT + (i + .5) * COL;
  let cfg = { words, rows, from }, data, may = false, hint = null, blamed = null, lit = 0, dirty = true, flips = false, second = null, joined = false, probing = null, pop = null;
  const tellFlip = e => { pop = { i: e.i, t: 1 }; if (blamed?.i === e.i) blamed = null; noise('switch', { rate: e.on ? 1.1 : .9 }); on.flip?.(e); };
  const make = () => { data = createRows(cfg, { on: { changed() { dirty = true; on.changed?.(); }, flip: tellFlip } }); };
  make();

  /* ---------- What stands still ---------- */
  group.add(thing([
    [bar(-W / 2, W / 2, .98, TOP + .62, -.02, .06), C.slate], [bar(-W / 2 - .12, W / 2 + .12, TOP + .62, TOP + .78, -.04, .2), C.brass], [bar(-W / 2 - .12, -W / 2, 0, TOP + .62, -.04, .16, 'yY'), C.brass], [bar(W / 2, W / 2 + .12, 0, TOP + .62, -.04, .16, 'yY'), C.brass],
    [bar(-W / 2, W / 2, FIRST - ROW / 2 - .16, FIRST - ROW / 2 - .1, .06, .12), C.brass],
    [bar(-W / 2, W / 2, 0, .82, 0, .34, 'y'), C.steel], [bar(-W / 2, W / 2, .82, .92, 0, .42), C.brass]]));
  const head = sheet(game, group, { at: { x: colX((k0 - 1) / 2), y: TOP + .24, z: .06 }, w: k0 * COL, h: .6, ink: C.cream, ground: C.slate, draw: () => {} });
  const label = (y, ink) => { const g = new THREE.Group(); g.position.set(-W / 2 + .15 + LEFT / 2, y, .06); group.add(g); const o = { g, words: null, w: sheet(game, g, { at: { x: 0, y: 0, z: 0 }, w: LEFT - .1, h: ROW - .1, ground: C.slate, ink, draw: () => {} }) }; o.set = (n, t) => { const key = `${n}|${t}`; if (key === o.words) return; o.words = key; const w = LEFT - .1, h = ROW - .1; o.w.draw(p => { p.box(0, 0, w, h, { line: 0, fill: C.slate }); if (n !== null) { p.box(.04, .06, .5, h - .12, { line: 0, fill: C.brass }); p.text(String(n), .29, h / 2, { size: .42, ink: INK }); } p.text(t, w - .08, h / 2, { size: .36, align: 'right', ink, wide: w - (n === null ? .15 : .75) }); }); }; return o; };
  const names = Array.from({ length: n0 }, () => label(0, C.cream)), own = label(MINE, C.hot), two = label(OTHER, C.hot);

  /* ---------- Lamps ---------- */
  const shape = (p, tint) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); const c = p.nor.reduce((a, v, i) => (i % 3 === 0 && a.push(...Array(3).fill(tint ? .72 + .28 * Math.max(0, p.nor[i + 1] * .6 + p.nor[i + 2] * .7) : 1)), a), []); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const many = (g, m, order = 0) => { const i = new THREE.InstancedMesh(g, m, all); i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let j = 0; j < all; j++) i.setColorAt(j, WHITE); i.frustumCulled = false; i.renderOrder = order; group.add(i); return i; };
  const bulbs = many(shape(lying(loft([[0, R], [.06, R * .92], [.12, R * .5], [.13, .02]], 10), 0, 0, 0), true), new THREE.MeshBasicMaterial({ vertexColors: true })), rings = many(shape(lying(loft([[0, R + .075], [.035, R + .06]], 12), 0, 0, 0), true), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const auras = many(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 p; void main() { float k = max(0., 1. - length(p)); gl_FragColor = vec4(vec3(1., .72, .2) * k * k * .55, 1.); }' }), 4);
  const M = new THREE.Matrix4(), tint = new THREE.Color();
  /** How every row stands now: y moves, k is how much of it is there. */
  let hung = [];
  const seat = i => TOP - (i + .5) * ROW + .02;
  function hang(now = true) {
    const list = data.rows;
    hung = list.map((r, i) => { const was = hung.find(h => h.id === (r.id ?? r.name + r.bits)); return { id: r.id ?? r.name + r.bits, r, i, y: now || !was ? seat(i) : was.y, k: now ? 1 : was ? 1 : 0 }; });
    names.forEach((l, i) => { const h = hung[i]; l.g.visible = !!h; if (h) { h.label = l; l.set(h.r.n, h.r.name); } });
    head.draw(p => { p.box(0, 0, k0 * COL, .6, { line: 0, fill: C.slate }); data.words.forEach((w, i) => p.text(show(w), (i + .5) * COL, .3, { size: .5, ink: C.cream, wide: COL * .95 })); });
    own.set(null, mine); dirty = true;
  }

  /* ---------- Switches ---------- */
  const keys = Array.from({ length: k0 }, (_, i) => { const g = moving([[bar(-.045, .045, 0, .26, -.045, .045), INK, { line: false }], [loft([[.2, .05], [.24, .1], [.36, .1], [.4, .05]], 8), '#e2452b']], .016), x = colX(i); g.position.set(x, .92, .22); group.add(g); return { g, x, tilt: .5 }; });
  const feet = (a, b) => { const g = b > a ? thing(keys.slice(a, b).map(q => [bar(q.x - .17, q.x + .17, .9, .95, .1, .36), C.iron])) : new THREE.Group(); group.add(g); return g; }, few = words.length, rest0 = (feet(0, few), feet(few, k0));
  const spots = keys.map((q, i) => { const p = put(q.x, 0, 1.05); return { id: `${id}-${i}`, x: p.x, z: p.z, y: at.y ?? 0, w: .3, d: .3, reach: Math.max(.55, .75 * s), verb: () => data.bits[i] === '1' ? 'Σβήσε' : 'Άναψε', title: () => `Λάμπα κάτω από το ${show(data.words[i] ?? '')}`, when: () => i < data.words.length && lit > 0 && (may === true || Array.isArray(may) && may.includes(i)), do: () => { data.flip(i); } }; });
  const arm = lever && createLever(game, { id: `${id}-lever`, at: put(W / 2 + .85, 0, .55), face, title: 'Μοχλός του τοίχου', when: () => lit > 0 && (lever === true || lever()), do: () => { on.pull?.(); } });
  const both = arm ? new THREE.Group() : group; if (arm) { both.name = `wall ${id}`; both.add(group, arm.group); spots.push(...arm.spots); }   /* the lever knows its own place in the world, so it is not inside the wall */

  /* ---------- Things that take time ---------- */
  const waits = [], rest = secs => new Promise(ok => waits.push({ secs, ok }));
  let turnNo = 0;
  const busy = async f => { const me = ++turnNo; return f(() => me === turnNo); };

  function draw(time) {
    let j = 0;
    const blink = pulse(time), one = (x, y, k, burns, gold, look) => {
      const z = .06; M.makeScale(k, k, 1).setPosition(x, y, z + .035); bulbs.setMatrixAt(j, M); bulbs.setColorAt(j, look === 'bad' ? tint.copy(burns ? LIT : OUT).lerp(BAD, .35 + .5 * blink) : look === 'hot' ? tint.copy(burns ? LIT : OUT).lerp(WHITE, .7 * blink) : burns ? LIT : OUT);
      const w = look ? 1.12 + .1 * blink : gold ? 1.1 : 1; M.makeScale(k * w, k * w, 1).setPosition(x, y, z); rings.setMatrixAt(j, M); rings.setColorAt(j, look === 'bad' ? BAD : gold || look === 'hot' ? GOLD : DULL);
      const a = burns ? k * 1.15 : 0; M.makeScale(a, a, 1).setPosition(x, y, z + .18); auras.setMatrixAt(j, M); j++;
    };
    const n = data.words.length;
    for (const h of hung) {
      const alive = h.i < lit;
      for (let i = 0; i < n; i++) one(colX(i), h.y, h.k, alive && h.r.bits[i] === '1', i === h.i && alive, blamed?.i === i && h.i === i ? 'bad' : probing && probing.k === h.i && probing.i === i || hint && (hint.i === i && h.i === i) ? 'hot' : null);
    }
    const bits = joined ? together(data.bits, second ?? data.other) : data.bits;
    for (let i = 0; i < n; i++) one(colX(i), own.y ?? MINE, lit ? 1 + (pop?.i === i ? .35 * pop.t : 0) : 1, lit > 0 && bits[i] === '1', false, blamed?.i === i ? 'bad' : probing?.i === i || hint?.i === i ? 'hot' : null);
    if (second && !joined) for (let i = 0; i < n; i++) one(colX(i), OTHER, two.k ?? 1, second[i] === '1', false, null);
    for (const m of [bulbs, rings, auras]) { m.count = j; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }

  hang();
  let close = true;
  const me = {
    group: both, spots, solids: [S.solid(0, .2 * s, (W + .24) * s, .5 * s, (TOP + .7) * s), ...arm ? arm.solids : []], get lever() { return arm || null; },
    get bits() { return data.bits; }, get rows() { return data.rows; }, get words() { return data.words; }, get golden() { return data.golden; }, get second() { return second; }, get joined() { return joined; },
    set(b) { data.set(b); return me; }, clear() { blamed = null; data.clear(); return me; }, text: () => data.text(), restore(t) { data.load(t); return me; },
    check: () => data.check(), differs: r => data.differs(r), flip: i => data.flip(i),
    light(k = Infinity) { lit = k; dirty = true; return me; }, get lit() { return Math.min(lit, data.rows.length); },
    async wake({ fast = () => false } = {}) { return busy(async live => { for (let i = 0; i <= data.rows.length; i++) { if (!live()) return false; lit = i; if (i && !fast()) { noise('shine', { gain: .7, rate: 1 + i * .06 }); await rest(.45); } } lit = Infinity; return true; }); },
    async compare({ fast = () => false, each } = {}) { return busy(async live => { for (let k = 0; k < data.rows.length; k++) { const i = data.words.length > k && data.bits[k] !== data.rows[k].bits[k] ? k : data.differs(k); probing = i === null ? null : { k, i }; if (!fast()) { noise(i === null ? 'stuck' : 'disc'); await rest(.85); } if (!live()) return false; await each?.(k, i); } probing = null; return true; }); },
    may(q) { may = q; return me; },
    load(o) { if (typeof o === 'string' || o === null || o === undefined) return me.restore(o); cfg = { ...cfg, ...o }; if (cfg.words.length > k0 || cfg.rows.length > n0) console.warn(`wall ${id}: say room: ${Math.max(cfg.words.length, cfg.rows.length)} when it is made`); turnNo++; flips = false; second = null; joined = false; blamed = hint = probing = null; make(); hang(); return me; },
    async flipped(yes = true, { fast = () => false } = {}) {
      if (yes === flips) return true; flips = yes; const bits = data.bits;
      if (yes) { const plain = cfg; cfg = { ...cfg, rows: data.with() }; make(); cfg = { ...plain, before: plain.rows }; } else { cfg = { ...cfg, rows: cfg.before ?? cfg.rows }; make(); }
      data.set(bits); hang(fast());
      if (!fast()) { noise('reel'); await rest(1.1); }
      return true;
    },
    async turn(yes = true, { fast = () => false } = {}) { second = yes ? data.other : null; joined = false; if (yes) two.set(null, 'Το συμπλήρωμά της, L_2'); two.k = fast() ? 1 : 0; own.set(null, yes ? `${mine}, L_1` : mine); if (yes && !fast()) { noise('flip'); await rest(.8); } return true; },
    async join(yes = true, { fast = () => false } = {}) { second ??= data.other; if (yes && !fast()) { noise('reel'); own.to = (MINE + OTHER) / 2 + .32; await rest(.5); } joined = yes; own.set(null, yes ? 'L_1 ∪ L_2' : `${mine}, L_1`); own.to = MINE; if (yes && !fast()) { noise('shine'); await rest(.6); } return true; },
    hint(h) { hint = h === 'lever' ? null : h ?? null; arm && arm.hint(h === 'lever'); return me; }, blame(b) { if (b && b.i !== blamed?.i) noise('blame'); blamed = b ?? null; return me; }, get blamed() { return blamed; },
    where(q = 'middle') { if (q === 'lever') return arm ? arm.where : null; if (q === 'middle') return put(0, TOP * .6, .3); if (q === 'mine') return put(colX(k0 / 2 - .5), MINE + .45, .4); return q.row !== undefined ? put(colX(q.i), seat(q.row) + .3, .3) : put(colX(q.i), MINE + .4, .4); },
    get frame() { const d = small ? 4.6 : 9.7, up = !small && document.querySelector('[data-hands=touch]') ? .6 : 0;   /* with fingers the buttons over it are taller */ return { from: S.world(.2 * s, (small ? 2.3 : 4.8) + up, d), at: S.world(.2 * s, (TOP + .5) * s / 2 + (small ? .2 : .55) + up, 0), across: (W + 1) * s }; },
    panel(...more) { const list = data.words.map((w, i) => ({ w, i })).filter(({ i }) => may === true || Array.isArray(may) && may.includes(i)).map(({ w, i }) => button(show(w), () => data.flip(i), { key: `Digit${i + 1}` })); return list.length || more.length ? row(...more, ...list, ...may === true ? [button('Σβήσε τη σειρά μου', () => me.clear(), { key: 'KeyR' })] : []) : null; },
    update(dt, time, who = game.hero) {
      close = away(who, at) < 26; for (const l of [...names, own]) l.w.show(close); head.show(close); two.w.show(close && !!second && !joined);
      for (const w of [...waits]) if ((w.secs -= dt) <= 0) { waits.splice(waits.indexOf(w), 1); w.ok(); }
      if (pop && (pop.t -= dt * 4) <= 0) pop = null;
      two.k = ease(two.k ?? 1, 1, dt, 6); own.y = ease(own.y ?? MINE, own.to ?? MINE, dt, 7); own.g.position.y = own.y;
      for (const h of hung) { h.y = ease(h.y, seat(h.i), dt, 6); h.k = ease(h.k, 1, dt, 5); h.label.g.position.y = h.y; h.label.w.tint(h.i < lit ? probing?.k === h.i ? '#ffe680' : '#ffffff' : '#7d84a8'); }
      rest0.visible = data.words.length > few; keys.forEach((q, i) => { const t = data.bits[i] === '1' ? -.5 : .5; q.tilt = ease(q.tilt, t, dt, 14); q.g.rotation.x = q.tilt; q.g.visible = i < data.words.length; q.g.scale.setScalar(hint?.i === i ? 1 + .2 * pulse(time) : 1); });
      arm && arm.update(dt, time);
      if (close) draw(time);
    }
  };
  me.against = against;
  return me;
}
