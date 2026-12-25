/* An automaton on the ground that may have two arrows of the same letter, or none: a word is read by several lanterns at once (docs/places/plain.md, 2: the exit of the signal; and
   the door of the mountain). It looks like floor.js and lies as floor.js lies, so that two of them are the same drawing. Its own: it is copied with chalk, its arrows can be
   turned round, a circle sinks, a new start comes up, and as many lanterns burn as there are ways. Without a picture, for the tests: crowd.js. Try it: ?place=k25/land-plain.

     const many = createMany(game, machine, { y: 1, yours: { finals }, post, see, on, silent });   scene.add(many.group), solids, spots, update as with a floor
       machine    as for createFloor, but moves may hold [q, 'b', p] and [q, 'b', r]. A letter 'ε' is an arrow without a letter: the lanterns take it by themselves
                  begin: { id, x, y, loop, stubs }  a new start that is not there yet, miss: its arrows, [[id, 'ε'], [id, 'ε2']]. Both are written ε. The ready one of the plain:
                  exitOf() of floor-plain.js. With begin its picture is that of a floor (floor.frame), a finger on it does what E does, and circles go up and down through the ground
       yours      { finals: true }: the player may change the second rings. Unlike in a floor they begin where the machine has them, because this is a copy he changes
       on         turn({ from, letter, to, was: { from, to } })   an arrow was turned round        away(id)   he has taken this circle out        start(id)   the new circle has come up with the >        final(id, yes)
                  take({ from, letter, lifted })  lay({ from, letter: 'ε', to, twice })  drop({ from, letter })     an arrow of the new start. twice: the other one leads there already
                  drawn({ state } | { arrow } | { start } | { final })      the chalk has just finished this
   The copy  many.blank()    nothing of it is there yet but the places of its circles, dull, and a chalk on the first      await many.draw(secs, { fast })    it is copied onto the ground as with
             chalk, circle by circle, arrow by arrow, then the > and the double circles
             many.begin()    the new circle comes up with the >, and its two arrows are missing: sockets with ε, dashed. He takes and lays them as on a floor. Where the > was before a dull one stays
             many.held  missing  near()  take(from, letter)  lay(id)  drop()
   Turning   many.may({ turn: true | [[from, letter, to]…] | false, arrows, centre: 'final' | null, to })   E at the plate of an arrow: «Γύρνα το ανάποδα». Again: back as it was.
             A loop stays the same loop, so it is never offered     many.turn(from, letter, to)     many.turned → [[from, letter, to]…] as they were before
             arrows: do the sockets of the new start answer, true or [[from, letter]…], only these      centre: 'final': «Κάνε τον μονό» on a double circle, «Κάνε τον διπλό» on a single one      many.put('final', id)
             to: [ids], only these discs answer, for what he holds and for the ring
             away: [ids]     «Βγάλε τον κύκλο» on these      begin: true     the place of the new start is there and calls, and E on it is many.begin()
             many.away(['mess'], { now })   these discs sink into the ground with all their arrows, and are not in many.machine any more. away([]): they are back.     many.gone → [ids]
             many.machine   { alphabet, states, start, finals, moves } as it lies there, for src/theory/automata.js, which writes ε as ''
             many.text()  many.load(text)  many.clear()   what the player changed as one text · back again · as it was in the beginning
   Alone     await many.run('bba', { from, each, fast, split, out })   → { word, yes, lights, by, way: [ids] | null }   each(letter, i, { lights, born, out }): after every letter
             split({ lights })          the lantern of the start has gone along its arrows without a letter, before the first one is read: one has become two
             out({ letter, i, ids })    these have just gone out, because there is no arrow of this letter where they stood. The others roll when that is over. All three may be async
             Two lanterns on one disc are one. Whoever goes out leaves ashes until the next word
             many.lamps([ids] | null)   they stand there at once        many.lights  where they are        many.hurry()        many.rest()  no lantern and no light any more
   Seen      show  plate  dim  hint  blame  name  sand  light  sign  hang  where  inside  frame  drawing   as in a floor. An arrow is [from, letter] or [from, letter, to],
             and where({ socket: [from, letter] }) that of a missing one
             many.shine(way)            the way of the lantern that won lights up from the > on */
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { circle, turned } from '../../../engine/physics.js';
import { loft } from '../../../engine/shapes.js';
import { createCrowd, read, spread, trace } from './crowd.js';
import { createSeats, createTip, createView } from './floor-share.js';
import { SENTENCES } from './floor.js';
import { TAG, TILE, TINT, createLook } from './look.js';
import { createSketch } from './many-sketch.js';
import { RISE, createPlan } from './plan.js';

const SPEED = 7.5, ASIDE = 4.5, ON = .068, key = (from, to) => `${from}>${to}`, join = (...a) => a.join(' ');

export function createMany(game, given, { y = 0, yours = {}, post, see = [], on = {}, silent = false } = {}) {
  /* The new start is there for the plan from the beginning, so that nothing has to make room for it later. */
  const { begin } = given, loose = begin ? given.miss ?? [] : [], every = begin && [...given.states, begin];
  const machine = begin ? { ...given, states: every, miss: loose, down: every.map(q => q.id), signs: { ε2: 'ε', ...given.signs } } : { ...given, miss: [] };
  const alphabet = [...new Set([...machine.alphabet, ...machine.moves.map(m => m[1]).filter(l => l === 'ε'), ...loose.map(m => m[1])])];
  const plan = createPlan({ ...machine, alphabet }, { y, post: post === undefined ? machine.post : post, see }), look = createLook(game, plan), { r, states } = plan, id = machine.id ?? 'many';
  const spot3 = (p, up) => { const w = plan.world(p.x, p.y); return { x: w.x, y: y + up, z: w.z }; }, sign = l => plan.sign(l), named = q => String(plan.state(q)?.name ?? '').trim();
  const tell = (what, ...a) => on[what]?.(...a), noise = (what, at, o) => { if (!silent) game.sound?.(what, { ...at && { x: at.x, z: at.z }, ...o }); };
  const shown = { discs: true, names: true, rails: true, start: true, finals: true, plates: 'letter', post: true }, sides = new Map();
  let dims = null, hint = null, blamed = null, drawn = '', still = true, hero = { x: 0, z: 0 }, light = null, won = [], near = null;
  let up = null;   /* what the chalk has already drawn, or null when all of it is there */
  /** An arrow as somebody names it, [from, letter] or [from, letter, to], and one that lies there. */
  const is = (a, from, letter, to) => !!a && a[0] === from && (a[1] === undefined || a[1] === letter) && (a[2] === undefined || a[2] === to);

  /* ---------- The lanterns: one for each way ---------- */
  const lamps = [], ashes = new Map(), grey = flat(), seats = createSeats(plan);
  function lamp() {
    let o = lamps.find(l => !l.on && l.k < .02);
    if (!o) { const g = look.lantern.g.clone(); g.traverse(q => { q.matrixAutoUpdate = true; }); look.group.add(g); o = { g, k: 0, on: false, pool: begin ? look.lantern.pool() : null }; lamps.push(o); }
    Object.assign(o, { on: true, going: null, at: null, k: Math.max(o.k, .03), turn: 0 });
    return o;
  }
  const seat = (o, q) => { const p = plan.seat(q); o.going = null; o.at = q; o.chair = null; o.x = p.x; o.z = p.y; };
  /** One lantern on each of these, and none anywhere else. */
  function stand(list) {
    const want = [...new Set(list)];
    for (const o of lamps) if (o.on && (o.going || !want.includes(o.at) || lamps.some(q => q !== o && q.on && q.at === o.at && lamps.indexOf(q) < lamps.indexOf(o)))) { o.on = false; o.going = null; }
    for (const q of want) if (!lamps.some(o => o.on && o.at === q)) seat(lamp(), q);
  }
  function puff(q) {
    if (ashes.get(q)?.on) return;
    const s = plan.seat(q), o = ashes.get(q) ?? {};
    if (!o.g) { const b = batch(); b.add(loft([[0, .3], [.05, .24], [.09, .06]], 9), grey, { tint: '#6d6470', line: true }); o.g = b.build({ line: .02 }); o.g.traverse(m => { m.matrixAutoUpdate = true; }); look.group.add(o.g); }
    o.g.position.set(s.x, RISE, s.y); o.k = 0; o.on = true; ashes.set(q, o); noise('stuck', spot3(s, 0));
  }
  const sweep = () => { for (const o of ashes.values()) o.on = false; };
  /** Along an arrow. → when it is there. */
  const send = (o, from, to) => new Promise(done => { const pts = plan.path(from, to), long = pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0); o.at = null; o.going = { pts, s: 0, long, speed: Math.max(SPEED * plan.s, long / 1.5), done, to, from }; });
  const quench = q => { const o = lamps.find(l => l.on && l.at === q); if (o) o.on = false; puff(q); };
  let turn = 0;   /* one for each word: a run that another one or lamps() has overtaken moves nothing any more */
  const settle = () => { for (const o of lamps) if (o.going) { const g = o.going; seat(o, g.to); g.done(); } };
  /** All of them read one letter: they roll at the same time, and those without an arrow go out. */
  async function together(mine, went, out, after, fast) {
    if (mine !== turn) return;
    out.forEach(quench);
    const jobs = [], used = new Set();
    for (const [p, , q] of went) {
      let o = lamps.find(l => l.on && l.at === p && !used.has(l));
      if (!o) { o = lamp(); seat(o, p); o.k = 1; }
      used.add(o);
      jobs.push([o, p, q]);
    }
    if (!fast) { if (went.length) noise('roll', spot3(plan.state(went[0][0]), 0)); await Promise.all(jobs.map(j => send(...j))); }
    if (mine !== turn) return;
    stand(after);
    if (went.length) noise('disc', spot3(plan.state(went[0][2]), 0));
  }

  const written = e => ({ ...e, letter: sign(e.letter) });
  const hands = createCrowd({ ...machine, alphabet }, { plan, yours, on: {
    changed() { plan.stands(states.map(q => q.id).filter(hands.here)); drawn = ''; blamed = null; },
    turn(e) { carry(e); noise('lift', where({ plate: [e.from, e.letter, e.to] })); noise(`lay-${e.letter === 'a' ? 'a' : 'b'}`, null, { delay: .25 }); tell('turn', e); },
    take(e) { noise(e.lifted ? 'lift' : 'unplug', spot3(plan.socket(e.from, e.letter), 0)); tell('take', written(e)); },
    lay(e) { noise('lay-b', where({ state: e.to })); look.discs.get(e.to).wave = 0; tell('lay', written(e)); },
    drop(e) { noise('back', spot3(plan.socket(e.from, e.letter), 0)); tell('drop', written(e)); },
    start(q) { noise('disc', where({ state: q })); noise('mark', null, { delay: .15 }); tell('start', q); }, final(q, yes) { noise(yes ? 'mark' : 'unmark'); tell('final', q, yes); }
  } });

  /* The arrow that is turned round now: one sees it go, and lies() leaves it out as long. */
  let carried = null, landed = null;
  function carry({ from, to, letter, was }) {
    if (!begin) return;
    const w = plan.way(was.from, was.to), mid = plan.plate(was.from, letter, was.to), v = plan.rails(hands.moves).find(o => o.from === from && o.to === to);   /* in this order: the last one forgets how it lay before */
    if (!w || !v || v.letters.length > 1) return;
    carried = v.key; look.move({ ...w, plates: { [letter]: mid } }, v, { done() { if (carried === v.key) carried = null; landed = v.key; drawn = ''; } });
  }

  function where({ state, plate, rail, socket, k = .5, post: top } = {}) {
    if (top) return plan.post && spot3(plan.post, plan.post.tall + .5);
    if (state) return plan.state(state) ? spot3(plan.state(state), 1.1) : null;
    if (socket) return hands.loose.some(o => is(socket, ...o)) ? grip(...hands.loose.find(o => is(socket, ...o))) : null;
    const a = plate ?? rail, w = a && plan.rails(hands.moves).find(o => o.letters.some(l => is(a, o.from, l, o.to)));
    if (!w) return null;
    if (plate) return spot3(w.plates[a[1]], .6);
    const p = w.pts[Math.round(Math.max(0, Math.min(1, k)) * (w.pts.length - 1))];
    return spot3({ x: p[0], y: p[1] }, .1);
  }
  /** Where the end of an arrow of the new start is taken hold of: its tile at the rim, or its plate when it lies. */
  function grip(from, letter) {
    const to = hands.to(from, letter), w = to && plan.rails(hands.moves).find(o => o.from === from && o.to === to);
    return w?.plates[letter] ? spot3(w.plates[letter], .6) : spot3(plan.socket(from, letter), .75);
  }

  /* ---------- What E does ---------- */
  const spots = [], sketch = createSketch(look, plan);
  let busy = false, hurry = false;
  const quiet = () => !busy && !up, whole = q => { const w = plan.world(q.x, q.y); return { x: w.x, z: w.z, y, w: 2 * r, d: 2 * r, reach: .2 }; };
  hands.first.forEach(([p0, l, q0], i) => {
    if (p0 === q0) return;
    const now = () => hands.arrows[i].now, at = () => { const a = now(); return a && where({ plate: a }); }, name = q => plan.state(q)?.name ?? q;
    const s = at() ?? { x: 0, z: 0 };
    spots.push({ id: `${id}-turn-${p0}-${l}-${q0}`, get x() { return at()?.x ?? s.x; }, get z() { return at()?.z ?? s.z; }, y, w: .8, d: .8, reach: 1.1, verb: 'Γύρνα το ανάποδα', title: () => { const a = now(); return a ? `Βέλος ${l} · ${name(a[0])} → ${name(a[2])}` : ''; }, when: () => { const a = now(); return !!a && quiet() && !hands.held && hands.mayTurn(...a); }, do: () => { hands.turn(...now()); } });
  });
  for (const [from, letter] of hands.loose) spots.push({ id: `${id}-${from}-${letter}`, get x() { return grip(from, letter).x; }, get z() { return grip(from, letter).z; }, y, w: .6, d: .6, reach: .85, verb: () => hands.to(from, letter) ? 'Σήκωσε' : 'Πιάσε', title: 'Βέλος ε', when: () => hands.mayTake(from, letter) && quiet() && !hands.held && hands.here(from), do: () => { hands.take(from, letter); } });
  for (const q of states) {
    const laying = () => SENTENCES.lay({ from: hands.held?.from, to: q.id, letter: 'ε', name: named(q.id) || 'με το >' });
    if (loose.length) spots.push({ id: `${id}-${q.id}-lay`, ...whole(q), verb: () => laying().verb, title: () => laying().title, when: () => hands.ready && hands.over === q.id && hands.takes(q.id), do: () => { hands.lay(q.id); } });
    if (yours.finals) {
      const says = () => SENTENCES.mark({ what: 'final', name: named(q.id), there: hands.finals.includes(q.id) });
      spots.push({ id: `${id}-${q.id}-final`, ...whole(q), verb: () => says().verb, title: () => says().title, when: () => hands.allowed.centre === 'final' && quiet() && !hands.held && hands.over === q.id && hands.takes(q.id), do: () => { hands.put('final', q.id); } });
    }
    /* A circle that no arrow leads to any more, and the empty place where the new one comes up. */
    const off = q.id !== begin?.id, one = () => off ? SENTENCES.away({ name: named(q.id) }) : SENTENCES.begin();
    if (begin) spots.push({ id: `${id}-${q.id}-${off ? 'away' : 'begin'}`, ...whole(q), verb: () => one().verb, title: () => one().title, when: () => quiet() && hands.place === q.id && (off ? hands.here(q.id) && !!hands.allowed.away?.includes(q.id) : opens()), do: () => { if (off) takes(q.id); else hands.begin(); } });
  }
  const opens = () => !!begin && hands.allowed.begin && !hands.here(begin.id), sunk = () => hands.gone.filter(q => q !== begin?.id);
  function takes(q) { noise('unplug', where({ state: q })); hands.away([...sunk(), q]); tell('away', q); }
  /** What lies under a finger, as in floor.js: a plate or a tile first, then a disc with the plate of its name. */
  const own = new Map(spots.map(s => [s.id, s])), of = (...a) => own.get([id, ...a].join('-'));
  function pointed(x, z) {
    const p = plan.page(x, z), far = s => Math.hypot(s.x - x, s.z - z);
    const s = !hands.held && [...hands.loose.map(k => of(...k)), ...hands.first.map(m => of('turn', ...m))].filter(o => o?.when() && far(o) < 1).sort((a, b) => far(a) - far(b))[0];
    if (s) return { x: s.x, z: s.z, spots: [s] };
    const q = states.find(q => (hands.here(q.id) || q.id === begin?.id && opens()) && (Math.hypot(q.x - p.x, q.y - p.y) < r + .35 || (b => b && Math.abs(b.x - p.x) < b.w / 2 && Math.abs(b.y - p.y) < b.h / 2)(plan.label(q.id))));
    if (!q) return null;
    const d = Math.hypot(p.x - q.x, p.y - q.y), k = Math.min(1, r * .55 / (d || 1));
    return { ...plan.world(q.x + (p.x - q.x) * k, q.y + (p.y - q.y) * k), spots: ['lay', 'final', 'away', 'begin'].map(k => of(q.id, k)).filter(Boolean) };
  }
  if (begin) {
    const c = plan.world(plan.box.x, plan.box.y);
    for (const s of spots) s.floor = true;
    spots.push({ id: `${id}-ground`, x: c.x, z: c.z, y, w: 0, d: 0, reach: 0, verb: '', title: '', when: () => false, do() {}, floor: true, ground: { y: y + RISE, inside: (x, z, m) => plan.inside(x, z, m), pointed } });
  }

  /* ---------- The copy ---------- */
  function blank() { const q = plan.state(given.start); sketch.hurry(); up = { discs: new Set(), rails: new Set(), finals: new Set(), start: false }; drawn = ''; still = true; if (begin) sketch.lies([q.x, q.y]); }
  async function draw(secs = 7, { fast } = {}) {
    blank();
    const round = (q, d) => Array.from({ length: 33 }, (_, i) => [q.x + Math.sin(i / 16 * Math.PI) * d, q.y - Math.cos(i / 16 * Math.PI) * d]), now = up;
    await sketch.draw([
      ...states.filter(q => hands.here(q.id)).map(q => ({ state: q.id, pts: round(q, r) })), ...plan.rails(hands.moves).map(w => ({ arrow: [w.from, w.letters[0], w.to], pts: w.pts })),
      ...hands.start ? [{ start: hands.start, pts: plan.mark(hands.start).pts }] : [], ...hands.finals.map(q => ({ final: q, pts: round(plan.state(q), r * .87) }))
    ], secs, { fast, done({ pts, ...e }) {
      drawn = '';
      if (e.state) { up.discs.add(e.state); noise('disc', where({ state: e.state })); } else if (e.arrow) { up.rails.add(key(e.arrow[0], e.arrow[2])); noise('lay-b', where({ state: e.arrow[2] }), { gain: .5 }); } else { if (e.start) up.start = true; else up.finals.add(e.final); noise('mark', where({ state: e.start ?? e.final })); }
      tell('drawn', e);
    } });
    if (up === now) { up = null; drawn = ''; }
  }

  /* ---------- Alone ---------- */
  const waits = new Set(), rest = secs => hurry ? Promise.resolve() : new Promise(done => waits.add({ left: secs, done }));
  async function run(word, { from = hands.start, each, fast, split, out } = {}) {
    const mine = ++turn, quick = () => hurry || !!fast?.(), M = hands.moves;
    busy = true; hurry = false; light = null; won = []; sweep();
    let lights = from ? spread(M, from) : [];
    if (from && !lights.includes(from)) {   /* the start has only arrows without a letter: one stands there, and then there are as many as arrows */
      stand([from]); if (!quick()) await rest(.7);
      await together(mine, M.filter(m => m[0] === from), [], lights, quick());
      if (!quick()) await rest(.3);
      await split?.({ lights: [...lights] });
    } else { stand(lights); if (!quick()) await rest(.5); }
    let i = 0;
    for (const letter of word) {
      const e = read(M, lights, letter);
      if (out && e.out.length && mine === turn) { e.out.forEach(quench); if (!quick()) await rest(.6); await out({ letter, i, ids: e.out }); if (!quick()) await rest(.2); }
      await together(mine, e.went, out ? [] : e.out, e.lights, quick());
      lights = e.lights;
      await each?.(letter, i++, { lights: [...lights], born: e.went, out: e.out });
      if (!lights.length) break;
      if (!quick()) await rest(.35);
    }
    const by = lights.filter(q => hands.finals.includes(q)), yes = by.length > 0;
    if (mine === turn) { light = yes ? 'yes' : 'no'; won = by; noise(light, null, { delay: quick() ? 0 : .15 }); busy = false; }
    return { word, yes, lights, by, way: yes ? trace({ moves: M, start: from, finals: hands.finals }, word) : null };
  }

  /* ---------- Every frame ---------- */
  function lie() {
    const now = JSON.stringify([hands.moves, hands.gone, hands.held]);
    if (now === drawn) return;
    drawn = now; look.set(plan.rails(hands.moves).filter(w => w.key !== carried && (!up || up.rails.has(w.key))).map(w => ({ ...w, tail: w.from, from: key(w.from, w.to) })), still, landed); landed = null; bed();
    for (const [from, letter] of hands.loose) { const s = look.socket(from, letter), held = hands.held?.from === from && hands.held.letter === letter; s.to = hands.to(from, letter); s.empty = !s.to && !held; s.there = hands.here(from); }
  }
  function dress(time) {
    const blink = .5 + .5 * Math.sin(time * 6.5), held = hands.held;
    const soft = (from, letter, to) => dims === true || Array.isArray(dims) && dims.some(a => is(a, from, letter, to));
    for (const d of look.discs.values()) {
      const there = hands.here(d.id) && (!up || up.discs.has(d.id));
      if (begin) { d.on = shown.discs; if (d.up !== there) there ? d.raise() : d.sink(); } else d.on = shown.discs && there;
      d.named = shown.names; d.twice = shown.finals && hands.finals.includes(d.id) && (!up || up.finals.has(d.id)); d.gold = blamed?.final === d.id ? TINT.bad : TINT.brass;
      const lit = lamps.some(o => o.on && o.at === d.id); let glow = null, much = 0;
      if (lit) { glow = TINT.hot; much = .62; }
      if (light && lit) { glow = won.includes(d.id) ? TINT.good : TINT.bad; much = won.includes(d.id) ? .4 + .35 * blink : .3; if (light === 'yes' && !won.includes(d.id)) { glow = TINT.hot; much = .4; } }
      if (hint?.state === d.id) { glow = TINT.hot; much = .25 + .55 * blink; }
      if (held && hands.over === d.id) { glow = TINT.hot; much = .5 + .25 * blink; }
      if (blamed && (blamed.state === d.id || blamed.final === d.id)) { glow = TINT.bad; much = .55 + .25 * blink; }
      if (glow) d.glow = glow;
      d.much = much;
    }
    for (const d of look.dents.values()) { const call = d.id === begin.id; d.on = shown.discs && (call ? opens() && quiet() : !!up && hands.here(d.id) && !up.discs.has(d.id)); d.much = call && d.on ? hands.place === d.id ? 1 : .42 + .5 * blink : 0; }
    const a = look.arms, b = look.past;
    a.on = shown.start && shown.discs && !!hands.start && (!up || up.start); if (hands.start) a.id = hands.start;
    if (b.on = a.on && hands.start !== given.start) b.id = given.start;
    a.glow = blamed?.start ? TINT.bad : TINT.hot; a.much = blamed?.start ? 1 : hint?.start ? blink : 0;
    /* What E would turn round shows itself. */
    const spot = quiet() ? hands.arrows.filter(o => o.now && o.now[0] !== o.now[2] && hands.mayTurn(...o.now) && o.now[0] === o.was[0]).map(o => o.now) : [];
    for (const w of look.rails.values()) {
      const [from, to] = [w.tail, w.to], off = w.letters.every(l => soft(from, l, to)), can = spot.some(m => m[0] === from && m[2] === to);
      w.on = shown.rails && shown.discs; w.dim = off ? 1 : 0; w.run = off ? 0 : 1; w.glow = TINT.hot; w.much = can ? .15 + .45 * blink : 0;
      if (lamps.some(o => o.going?.to === to && o.going.from === from)) { w.much = .9; w.dim = 0; w.run = 1; }
      if (w.letters.some(l => is(hint?.arrow, from, l, to))) { w.much = blink; w.dim = 0; w.run = 1; }
      if (w.letters.some(l => is(blamed?.arrow, from, l, to))) { w.glow = TINT.bad; w.much = .75 + .25 * blink; w.dim = 0; }
      if (way.some(m => m[0] === from && m[1] === to)) { w.glow = TINT.good; w.much = .8; w.dim = 0; w.run = 1; }
    }
    for (const p of look.plates.values()) {
      const [from, to] = p.from.split('>'), l = p.letter;
      p.on = shown.rails && shown.discs; p.side = sides.get(join(from, l, to)) ?? sides.get(join(from, l)) ?? shown.plates; p.word = machine.words?.[l] ?? l; p.dim = soft(from, l, to) ? 1 : 0;
      p.glow = is(blamed?.arrow, from, l, to) ? '#ff8a70' : is(hint?.arrow, from, l, to) && blink > .5 ? TINT.hot : null;
    }
    for (const s of look.sockets.values()) {
      const mine = held?.from === s.from && held.letter === s.letter, h = is(hint?.socket, s.from, s.letter), first = near?.[0] === s.from && near[1] === s.letter;
      s.on = shown.discs && !!s.there; s.lit = h || first && !held && hands.allowed.arrows ? .72 + .28 * blink : .42; s.glow = mine || h && blink > .5 ? '#ffe98a' : null; s.dim = 0;
    }
    look.post.light = light; look.post.on = shown.post;
  }
  let way = [];   /* pairs of discs that shine */
  const view = createView(game, plan), unroll = createTip(plan, look, noise);
  function closest() { let best = null, min = Infinity; const p = plan.page(hero.x, hero.z); for (const [from, letter] of hands.missing) { const s = plan.socket(from, letter), d = Math.hypot(p.x - s.x, p.y - s.y); if (d < min) { min = d; best = [from, letter]; } } return best; }
  function update(dt, time, who = hero) {
    hero = who;
    const c = plan.world(plan.box.x, plan.box.y), far = Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - Math.max(plan.box.w, plan.box.h) / 2);
    hands.feel(who.x, who.z, begin ? dt : undefined);
    if (begin) {   /* with the new start the old circles are fewer, and as long as nothing is read nobody needs the post: the picture comes nearer to where he works now */
      const less = hands.start === begin.id && !busy && !light;
      view.wants(() => plan.focus(less ? states.map(q => q.id).filter(hands.here) : null, () => [[...hands.moves.filter(m => m[0] !== begin.id), ...loose.map((k, i) => [...k, given.finals[i]])], hands.moves]));
      near = closest(); view.watch(dt, who, far); sketch.update(dt, time);
    }
    for (const w of [...waits]) if ((w.left -= dt) <= 0) { waits.delete(w); w.done(); }
    for (const o of lamps) {
      const g = o.going;
      if (g) {
        g.s = Math.min(g.long, g.s + dt * g.speed);
        let s = g.s, i = 1;
        for (; i < g.pts.length - 1; i++) { const l = Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1]); if (s <= l) break; s -= l; }
        const [a, b] = [g.pts[i - 1], g.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        o.x = a[0] + (b[0] - a[0]) * Math.min(1, s / l); o.z = a[1] + (b[1] - a[1]) * Math.min(1, s / l); o.turn += dt * 7;
        if (g.s >= g.long) { seat(o, g.to); g.done(); }
      } else if (begin && o.on && o.at) {   /* it makes room for him */
        const c = o.chair = seats(o.at, o.chair, who), d = Math.hypot(c.x - o.x, c.y - o.z), by = Math.min(d, dt * ASIDE);
        if (d > 1e-6) { o.x += (c.x - o.x) / d * by; o.z += (c.y - o.z) / d * by; }
      }
      o.k += ((o.on ? 1 : 0) - o.k) * (1 - Math.exp(-dt * 12)); o.g.visible = o.k > .02 && far < 60 * detail.reach;
      const w = plan.world(o.x, o.z), high = plan.disc(w.x, w.z) ? RISE : .02; o.h = (o.h ?? high) + (high - (o.h ?? high)) * (1 - Math.exp(-dt * 18));
      o.g.position.set(o.x, o.h + (g ? Math.abs(Math.sin(time * 14)) * .05 : 0), o.z); o.g.rotation.set(0, o.turn, g ? Math.sin(time * 14) * .1 : 0); o.g.scale.setScalar(Math.max(.01, o.k * look.lantern.size));
      if (o.pool) { o.pool.visible = o.g.visible; o.pool.position.set(o.x, o.h + .03, o.z); o.pool.scale.setScalar(3 * look.lantern.size); o.pool.material.uniforms.much.value = o.k * .6; }
    }
    for (const o of ashes.values()) { o.k += ((o.on ? 1 : 0) - o.k) * (1 - Math.exp(-dt * 6)); o.g.visible = o.k > .03; o.g.scale.setScalar(Math.max(.01, o.k)); }
    lie(); dress(time); if (begin) unroll(hands.held, who, hands.over, dt, hands.moves); look.update(dt, time, far);
    if (still) { still = false; look.now(); }
  }

  const tops = states.map(q => { const w = plan.world(q.x, q.y); return circle(w.x, w.z, r, y, hands.here(q.id) ? y + RISE : y, { cam: false, tag: 'disc' }); }), solids = [...tops];
  if (plan.post) { const w = plan.world(plan.post.x, plan.post.y), { face, tall, wide, tilt = 0, asks } = plan.post, lean = Math.sin(tilt) * tall; solids.push(circle(w.x, w.z, .22, y, y + tall, { cam: false, tag: 'post' }));
    /* and its board, with the question over the lamps: nobody walks through it, and the lens of whoever stands behind it stays on his side (look.js has its measures) */
    if (wide) solids.push(turned(w.x - Math.sin(face) * lean / 2, w.z - Math.cos(face) * lean / 2, 2.98, .3 + lean, face, y, y + tall + (asks ? asks.split('\n').length * .6 + .12 : 0), { tag: 'post' })); }
  /* What stands a hand high is a step, as in floor.js: otherwise he stands in it up to his laces. */
  const steps = begin ? Array.from({ length: states.length + machine.moves.length + loose.length * 2 }, () => turned(0, 0, 1, 1, 0, y, y, { cam: false, tag: 'plate' })) : []; solids.push(...steps);
  function bed() {
    states.forEach((q, i) => { tops[i].y1 = hands.here(q.id) && (!up || up.discs.has(q.id)) ? y + RISE : y; });
    if (!begin) return;
    const list = plan.rails(hands.moves), { size } = plan, all = [...up ? [] : [...plan.tags(list)].filter(([q]) => hands.here(q)).map(([, b]) => [b, b.w, b.h, TAG]), ...up ? [] : list.flatMap(w => Object.values(w.plates)).map(c => [c, size.plate, size.plate, ON]), ...hands.loose.filter(k => hands.here(k[0]) && !hands.to(...k)).map(k => [plan.socket(...k), size.socket, size.socket, TILE])];
    steps.forEach((s, i) => { const o = all[i]; if (!o) { s.y1 = y; return; } const p = plan.world(o[0].x, o[0].y); Object.assign(s, turned(p.x, p.z, o[1], o[2], plan.face - Math.PI, y, y + o[3])); });
    if (game.place?.world) game.place.world.grid = null;
  }
  const finish = () => { hurry = true; for (const w of [...waits]) { waits.delete(w); w.done(); } settle(); };
  const usual = (() => { const c = plan.world(plan.box.x, plan.box.y + 1.4), tall = plan.box.h > 10; return { yaw: plan.face, pitch: tall ? 1.06 : .95, reach: tall ? 12.8 : 11.5, across: Math.max(6.5, Math.min(17, plan.box.w + 3.4)), about: { x: c.x, z: c.z, k: .62 } }; })();
  const me = {
    group: look.group, solids, spots, plan, update,
    show(o, { now = false } = {}) { Object.assign(shown, o); if (o.plates) sides.clear(); still ||= now; return me; },
    plate(from, letter, side) { sides.set(join(from, letter), side); return me; }, dim(o) { dims = o; return me; }, hint(o) { hint = o ?? null; return me; },
    blame(o) { if (o && JSON.stringify(o) !== JSON.stringify(blamed)) noise('blame', o.arrow ? where({ plate: o.arrow }) : where({ state: o.state ?? o.final ?? o.start })); blamed = o ?? null; return me; }, get blamed() { return blamed; },
    name(q, words) { const d = look.discs.get(q); if (d && d.words !== words) { d.words = words; d.paint(); } return me; }, sand(k) { look.sand(k); return me; },
    light(what) { light = what ?? null; return me; }, sign(t) { look.post.sign(t ?? null); return me; }, hang(w) { look.post.hang(w === '' ? 'ε' : w); return me; },
    shine(list) { way = (list ?? []).slice(1).map((q, i) => [list[i], q]); return me; },
    /* the copy */
    blank() { blank(); return me; }, draw, begin: () => hands.begin(), take: hands.take, lay: hands.lay, drop: hands.drop, get held() { return hands.held && written(hands.held); }, get missing() { return hands.missing; }, near: closest,
    may(o) { hands.may(o); return me; }, turn: hands.turn, put: hands.put, get turned() { return hands.turned; }, away(list, { now = false } = {}) { hands.away(list); still ||= now; return me; }, get gone() { return sunk(); },
    get machine() { return hands.machine; }, get start() { return hands.start; }, get finals() { return hands.finals; }, get over() { return hands.over; },
    text: hands.text, load(t) { sketch.hurry(); sketch.lies(null); up = null; hands.load(t); still = true; return me; }, clear() { hands.clear(); me.lamps(null); still = true; return me; },
    rest() { me.lamps(null); way = []; return me; },
    get lights() { return lamps.filter(o => o.on && o.at).map(o => o.at); }, lamps(list) { turn++; busy = false; finish(); light = null; won = []; sweep(); stand(list ?? []); return me; }, run, hurry() { sketch.hurry(); finish(); still = true; return me; },
    where, inside: plan.inside, drawing: plan.drawing,
    get frame() { return begin ? view.frame : usual; }
  };
  return me;
}
