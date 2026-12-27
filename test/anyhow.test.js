/* Somebody who does anything at any moment on the small lines (land/rails.js): every direction, two keys at once, long and short, E, a hop, off the rails and on again anywhere, a finger on anything.
   After every single step it has to be true that the train is the word of the way from the > to where he stands, that E is there where he can use it and does something, and that nothing holds him that he
   has not chosen. And from wherever he has got to, going back and back again brings him to the > with the engine alone, and going on and on to the end, which answers.
   MESS=1 plays for minutes, MESS_SEED=7 something else than usual. What it says when it fails can be played again: the line, the frames a second, the seed. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { enter } from './kit/place.js';
import { drive, motor } from '../src/player/motor.js';
import { closest, point } from '../src/courses/k25/land/track.js';
import { createRails, guide } from '../src/courses/k25/land/rails.js';
import { half } from '../src/courses/k25/plain/wire-text.js';
import { nearest } from '../src/world/spots.js';

const LONG = Number(process.env.MESS ?? 0), SEED = Number(process.env.MESS_SEED ?? 1);
const LINES = ['ba', 'a∪b', 'a*', '(ba)*', 'a*b*'], MORE = ['b*a*', 'ba*', 'a*∪b*', '(a∪b)*a', '(a*b*)*', 'a(ba)*b', '((ab)*b)*', '(aa∪bb)*', 'a*∪b*∪ab', '((a*)*)*', '(a∪(ba)*)b', 'ab*a∪b', 'a∪b∪a', '(a∪b∪ab)*', 'a*b*'.repeat(4), '((a∪b)*∪a)*b', 'a∪(b∪a*)*'];
const dice = seed => () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const nothing = () => {}, paper = () => ({ remove: nothing, draw: nothing, tint: nothing });

/** One line alone, with a real motor on it, its spots, its solid things and its sounds. */
function yard(text, hz, seed) {
  const chance = dice(seed), of = l => l[Math.floor(chance() * l.length)], heard = [], m = motor(-3, 2), b = m.body, dt = 1 / hz, game = { hero: b, writing: paper, sound: n => heard.push(n), place: null };
  const said = { word: '', asks: false, quiet: true }, r = createRails(game, half(text), { id: 'x', fit: 17.4, tall: 6.4, least: 0, halts: () => said.asks && !r.reading?.word, judge: w => w.indexOf('ab') + (w.includes('ab') ? 1 : 0), speaks: () => said.quiet ? null : 'now', on: { end: e => { said.word = e.word; said.ends = (said.ends ?? 0) + 1; }, open: () => { said.opened = true; } } });
  const world = { solids: r.solids }, { net } = r, last = net.nodes[net.end], from = net.nodes[net.start]; guide(world, [r]); r.walk();
  let bed = 0, time = 0, spot = null, was = null, log = [], own = false, came = false, mute = 0;
  const where = () => net.page(b.x, b.z), whole = () => `${text} at ${hz}, seed ${seed}, ${time.toFixed(2)} s, at ${b.x.toFixed(2)}, ${b.z.toFixed(2)}, behind him ${r.trail?.slice(-4).map(e => e.key).join(' | ')}: ${log.slice(-9).join(' · ')}`, ok = (yes, what) => { if (!yes) assert.fail(`${what} (${whole()})`); };
  /* every node one can stand on with exactly this word */
  const memo = new Map(), after = w => { if (!memo.has(w)) { const set = w ? net.edges.filter(e => e.letter === w.at(-1) && after(w.slice(0, -1)).has(e.from)).map(e => e.to) : [net.start], all = new Set(); for (const n of set) for (const k of net.reach(n)) all.add(k); memo.set(w, all); } return memo.get(w); };
  const leads = (w, p) => net.edges.some((e, i) => closest(e.pts, p.x, p.y).d < (!i ? 1.6 : e.to === net.end ? 2 : Math.max(b.grounded ? 1.07 * net.s : 1.2, .55 * net.s, .52 * net.foot)) && (after(w).has(e.from) || e.letter !== null && w.at(-1) === e.letter && after(w.slice(0, -1)).has(e.from))) || net.discs.some(d => Math.hypot(d.x - p.x, d.y - p.y) < .8 * net.s + .15 && after(w).has(d.n));
  const speed = () => Math.hypot(b.vx, b.vz);
  function step(x = 0, z = 0, { jump = false, dash = false } = {}) {
    const l = Math.hypot(x, z) || 1, before = { on: r.on, ready: r.reading.ready, p: where(), v: speed(), heard: heard.length, answers: r.answers, word: r.reading.word };
    drive(m, world, { x: x / l, z: z / l, jump, dash }, dt); m.events.length = 0; time += dt; r.update(dt, time, { x: b.x, y: b.y, z: b.z, yaw: m.yaw, moving: m.speed > 1 });
    const { word, ready, over } = r.reading, p = where(), held = r.on; spot = nearest(r.spots, b.x, b.z, m.yaw, spot, b.y);
    ok(Number.isFinite(b.x + b.z), 'he is somewhere'); ok(r.wagons === word, `the wagons are ${r.wagons}, the word is ${word}`);
    if (held && ready) ok(leads(word, p), `«${word}» does not lead there`);
    if (ready && !over && r.trail) ok([...word].every((c, i) => c === r.trail.filter(e => e.letter)[i]?.letter), 'the letters are those of the trail');
    if (!ready) ok(!word && !r.wagons, 'without a train there is no wagon');
    /* what takes him: one of the ends, a disc on which he has stopped, or the line on which he has already played */
    /* on the straight track for a moment, standing there or running along it: so close to a third of a second is that at ten frames a second too */
    bed = net.edges.some(e => e.ring === null && closest(e.pts, before.p.x, before.p.y).d < Math.max(1.07 * net.s, .54 * net.foot)) ? bed + dt : 0;
    if (held && !before.on && !was) { const near = q => Math.hypot(q.x - before.p.x, q.y - before.p.y); ok(near(from) < 1.4 || near(last) < 1.6 || net.discs.some(d => near(d) < 1) && before.v < .6 || own || bed > .28, 'the rails take somebody who has not asked for it'); }
    own = ready && (own || (held || before.on) && !!(x || z || speed() > .05)); was = held;
    /* the end never keeps silent to whoever the rails have brought there */
    const off = Math.hypot(p.x - last.x, p.y - last.y); came = held && !over && (came || off > 1.3); mute = came && ready && off < .04 ? mute + 1 : 0; ok(mute < 3, 'he has come to the end, and nothing answers');
    if (r.answers > before.answers) { ok(r.reads || !ready, 'the end answers'); ok(heard.slice(before.heard).some(n => n === 'whistle' || n === 'stuck'), 'and is heard'); }
    return { x: p.x, y: p.y, held, ready, over, word };
  }
  const rest = (secs = .3) => { for (let i = 0; i < secs * hz; i++) step(); };
  /** The push that goes back along the track, or on: at a fork any of its branches, at a disc straight on. */
  function along(dir) {
    const p = where(), t = r.trail, near = net.edges.filter(e => e.part !== 'none').map(e => ({ e, ...closest(e.pts, p.x, p.y) })).sort((a, b) => a.d - b.d)[0], e = t?.at(-1) ?? near.e, s = closest(e.pts, p.x, p.y).s, n = dir > 0 ? e.to : e.from, points = net.discs.find(d => Math.hypot(d.x - p.x, d.y - p.y) < (t ? .1 : .8 * net.s + .1)), flat = d => { const o = net.edges.find(k => k.from === d.n && k.part !== 'round'), q = point(o.pts, 0); return { x: q.dx * dir, y: q.dy * dir }; };
    if (points) return flat(points);
    if ((dir > 0 ? e.length - s : s) > .06 || n === net.end || n === net.start) { const q = point(e.pts, s); return { x: q.dx * dir, y: q.dy * dir }; }
    const next = dir > 0 ? net.out(n) : net.edges.filter(k => k.to === n), k = of(next.length ? next : [e]), q = point(k.pts, dir > 0 ? 0 : k.length); if (next.length < 2) return { x: q.dx * dir, y: q.dy * dir }; const a = net.nodes[n], c = net.nodes[dir > 0 ? k.to : k.from], l = Math.hypot(c.x - a.x, c.y - a.y) || 1; return { x: (c.x - a.x) / l, y: (c.y - a.y) / l };
  }
  const push = (v, until, most = 3) => { for (let i = 0; i < most * hz; i++) { step(v.x, v.y); if (until()) break; } };
  const halts = () => { let still = 0; return () => { still = speed() < .05 ? still + dt : 0; return still > .2; }; };
  const moves = {
    keys() { const [x, z] = of([[1, 0], [1, 0], [1, 0], [-1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [0, 1], [0, -1]]), dash = chance() < .2, jump = chance() < .08, n = Math.ceil((.03 + chance() ** 2 * 1.6) * hz); log.push(`${x},${z}${jump ? ' hop' : ''} ×${n}`); for (let i = 0; i < n; i++) step(x, z, { dash, jump: jump && !i }); if (chance() < .5) rest(chance() * .3); },
    along() { const v = along(chance() < .55 ? 1 : -1); log.push('along'); push(v, () => false, chance() * 1.2); if (chance() < .6) rest(.1); },
    e() { moves.press(); if (chance() < .4) { rest(chance() * .5); moves.press(); } rest(chance() * 1.4); },
    press() {
      const s = nearest(r.spots, b.x, b.z, m.yaw, spot, b.y); if (!s) return; const p = where(), { word } = r.reading, had = r.answers; log.push(`E ${s.id}`); const goes = r.led || speed() > .5; s.do(); if (goes) return;
      let far = 0; for (let i = 0; i < hz * .5; i++) { step(); far = Math.max(far, Math.hypot(where().x - p.x, where().y - p.y)); } ok(far > .15 || r.reading.word !== word || r.answers > had, `E at ${s.id} does nothing`);
    },
    tap() {
      const e = of(net.edges), [x, y] = of([...e.pts, ...net.discs.map(d => [d.x, d.y]), [last.x, 0], [0, 0]]), w = net.world(x, y), to = r.spots.at(-1).ground.pointed(w.x, w.z); if (!to) return; log.push(`tap ${x.toFixed(1)},${y.toFixed(1)}`);
      if (!to.points) { for (let i = 0; i < 6 * hz && Math.hypot(b.x - to.x, b.z - to.z) > .2; i++) step(to.x - b.x, to.z - b.z); if (Math.hypot(b.x - to.x, b.z - to.z) > .2) return; }
      to.along(m); const s = halts(); for (let i = 0; i < (chance() < .3 ? .5 : 5) * hz && !s(); i++) step();
    },
    /** He steps on somewhere, from the side, or is off to the other end. */
    comes() { const q = of([from, last, ...net.discs, ...net.edges.map(e => { const p = point(e.pts, e.length * chance()); return p; })]), a = chance() * 7, far = chance() < .5 ? .2 : 1.4; log.push(`comes ${q.x.toFixed(1)},${q.y.toFixed(1)}`); if (chance() < .5) { b.x = 60; step(); } else { step(0, of([1, -1]), { jump: true }); for (let i = 0; i < 5 * hz && Math.hypot(q.x - b.x, q.y - b.z) > .2; i++) step(q.x - b.x, q.y - b.z); return void rest(chance()); } m.body.x = q.x + Math.cos(a) * far; m.body.z = q.y + Math.sin(a) * far; b.vx = b.vz = 0; b.y = 0; b.grounded = true; spot = null; was = false; step(); rest(chance() * .5); },
    waits() { rest(chance() * 2.5); }, minds() { said.asks = chance() < .4; said.quiet = chance() < .8; }
  };
  /** He stops wherever he is: on a disc there is E for one round more, or, without a train, the way home. */
  function stands() {
    rest(.4); if (speed() > .05) return; const p = where(), d = net.discs.find(d => Math.hypot(d.x - p.x, d.y - p.y) < .75 * net.s); if (!d) return;
    const s = nearest(r.spots, b.x, b.z, m.yaw, null, b.y); ok(s && (/-round-/.test(s.id) || !after('').has(d.n) || r.reading.ready), 'he stands on a disc without E');
  }
  /** Back, and back again. */
  function back() {
    if (!r.on && !r.reading.over) return; log.push('back');
    for (let k = 0; k < 60; k++) { rest(.12); const p = where(); if (Math.hypot(p.x, p.y) < (k ? .12 : 1.2) && r.reading.ready && !r.reading.word) return; if (!r.on && !(r.reading.over && Math.hypot(p.x - last.x, p.y - last.y) < 1.2 && p.x < last.x + .6)) return void ok(k < 2, 'back along the track he is let go'); push(along(-1), halts()); }
    ok(false, 'he does not come back to the >');
  }
  /** On, and on again. Behind a letter that is missing there is no way on, and there he hears it. */
  function on() {
    if (!r.on) return; log.push('on'); const had = r.answers, most = 60 + 3 * net.edges.length;
    for (let k = 0; k < most; k++) { rest(.12); if (!r.on) return void ok(r.answers > had || k < 2, 'on along the track he is let go'); const n = heard.length; push(along(1), halts()); if (r.answers > had) return; if (!r.reading.ready) return void ok(!r.on || heard.slice(n).includes('stuck'), 'nothing says that there is no train'); }
    ok(false, 'he does not come to the end');
  }
  return { r, step, moves, stands, back, on, of, chance, get time() { return time; }, log, whole };
}

function plays(text, hz, seed, secs) {
  const f = yard(text, hz, seed), names = ['keys', 'keys', 'keys', 'keys', 'along', 'along', 'e', 'e', 'tap', 'waits', 'minds', 'comes'];
  while (f.time < secs) { f.moves[f.of(names)](); const c = f.chance(); if (c < .12) f.stands(); else if (c < .2) f.back(); else if (c < .28) f.on(); }
}
test('whoever does anything at any moment: the train is always the word of the way behind him, and the line always answers', () => {
  const began = performance.now(); let n = 0;
  for (const hz of [30, 10, 60]) for (const text of [...LINES, ...LINES, ...MORE]) plays(text, hz, SEED * 1000 + n++, 45);
  for (; performance.now() - began < LONG * 1000;) { const all = [...LINES, ...MORE]; plays(all[n % all.length], [10, 30, 60][n % 3], SEED * 1000 + n++, 90); }
  if (LONG) console.log(`${n} times, ${((performance.now() - began) / 1000).toFixed(0)} s`);
});
test('and in the real place, with grandma, Lena and the goal: the same, and nobody speaks of a train that is not there any more', async () => {
  const plain = await import('../src/courses/k25/plain/index.js'), { before } = await import('../src/courses/k25/plain/play.js'), chance = dice(SEED * 77), of = l => l[Math.floor(chance() * l.length)], began = performance.now();
  const mem = o => ({ ...before('wire'), lena: 2, signs: [], ...o }), g = await enter(plain, { name: 'k25/plain', mem: mem() }), { yard: four, five } = g.probe.S.wire.probe, all = [...four, five]; let log = [], text = '', rooms = 0;
  const ok = (yes, what) => { if (!yes) assert.fail(`${what} (seed ${SEED}, round ${rooms}, ${text}, ${g.time.toFixed(1)} s, at ${g.hero.x.toFixed(2)}, ${g.hero.z.toFixed(2)}: ${log.slice(-8).join(' · ')})`); };
  g.watch = () => { for (const r of all) { const { word, ready, over } = r.reading ?? { word: '' }; ok(!r.reading || r.wagons === word, `${r.words}: the wagons are ${r.wagons}, the word is ${word}`); if (over) ok(ready, 'a train that is through is there'); } ok(all.filter(r => r.on).length < 2, 'one line has him, and no other'); ok(Number.isFinite(g.hero.x + g.hero.z) && !!g.goal?.text, 'he is somewhere, and has a goal'); };
  do {
    rooms++; text = of(['a*b*', 'b*a*', '(a∪b)*', 'a∪b∪a', 'ba*', '(a*b*)*']); await g.back({ mem: mem({ ...of([{}, { star: 'round' }, { signs: ['a*'] }, { signs: ['a*', 'ba', 'a ∪ b', '(ba)*'] }, { known: true }]), board: { text, n: 1 } }) }); const r = of(all), p = r.where(of([{ start: true }, { end: true }])); log = [r.words]; g.stand(p.x, p.z, Math.PI); await g.run(.5);
    for (let k = 0; k < 18; k++) {
      const c = chance();
      if (c < .62) { const [x, z] = of([[1, 0], [1, 0], [1, 0], [-1, 0], [-1, 0], [1, 1], [0, 1], [0, -1], [-1, 1]]), secs = .05 + chance() * 1.4; log.push(`${x},${z} ${secs.toFixed(1)}`); await g.push(x, z, secs, chance() < .06); }
      else if (c < .85) { log.push(`E ${g.offered()}`); if (g.offered() === 'telegraph') continue; await g.act(); await g.run(chance()); }
      else if (c < .92) { const e = of(r.net.edges), [x, y] = of(e.pts), w = r.net.world(x, y), to = r.spots.at(-1).ground.pointed(w.x, w.z); log.push('tap'); if (to?.points) { to.along(g.game.motor); await g.run(chance() * 3); } }
      else { log.push('waits'); await g.run(chance() * 3); }
      if (chance() < .3) { await g.run(.4); const q = r.net.page(g.hero.x, g.hero.z), d = r.net.discs.some(d => Math.hypot(d.x - q.x, d.y - q.y) < .7 * r.net.s); if (d && r.reading && !g.talking && !g.asked && g.game.motor.speed < .1) ok(/-(round|home)/.test(g.offered() ?? ''), `he stands on a disc without E, but with ${g.offered()}`); }
    }
  } while (rooms < 4 || performance.now() - began < LONG * 500);
  if (LONG) console.log(`${rooms} rooms, ${((performance.now() - began) / 1000).toFixed(0)} s`);
});
