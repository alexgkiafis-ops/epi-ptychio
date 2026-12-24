/* An automaton on the ground that may have two arrows of the same letter, or none: a word is walked by several lanterns at once (docs/places/plain.md, 4
   and 9). It looks like floor.js and lies as floor.js lies, so that two floors side by side are the same drawing. Its own: the arrows can be turned round,
   and as many lanterns as there are ways. Without a picture, for the tests: crowd.js. Try it: ?place=k25/land-plain.

     const many = createMany(game, machine, { y: 1, yours: { start, finals }, post, on, silent });   scene.add(many.group), solids, spots, update as with a floor
       machine    as for createFloor, but moves may hold [q, 'b', p] and [q, 'b', r]. A letter 'ε' is an arrow without a letter: the lanterns take it by themselves
       yours      the player may move the > or the second rings. Unlike in a floor they begin where the machine has them, because this is a copy he changes
       on         turn({ from, letter, to, was: { from, to } })   an arrow was turned round        start(id | null)   final(id, yes)
                  ready(id)   press(arrow)   back(arrow)   as in a floor
                  step({ letter, i, left, at, lights: [ids], born: [arrows], out: [ids] })   a letter was read. at: where he is, null: his own lantern went out.
                                  lights: where there is light now. born: ways that other lanterns took. out: discs where one went out
                  lost({ letter, at, near })   there is no arrow for this letter where he stands, and other lanterns go on: near is the closest of them. He goes there
                                  and is that one. on.found(id): he is there
                  wrong({ kind, … })   as in a floor         end({ word, lights, yes, by: [ids] })   by: the lights on a double ring
   Turning   many.may({ turn: true | [[from, letter, to]…] | false, centre: 'start' | 'final' | null })   E at the plate of an arrow: «Γύρνα ανάποδα». Again: back as it was.
             A loop stays the same loop, so it is never offered     many.turn(from, letter, to)     many.turned → [[from, letter, to]…] as they were before
             many.put('start' | 'final', id)
             many.away(['trap'], { now })   these discs sink into the sand with all their arrows, and are not in many.machine any more. away([]): they are back
             many.machine   { alphabet, states, start, finals, moves } as it lies there, for src/theory/automata.js, which writes ε as ''
             many.text()  many.load(text)  many.clear()   what the player changed as one text · back again · as it was in the beginning
   Walking   many.walk('abb', { from })   many.rest()   many.way  one way that accepts the word, for shine(), or null   many.reading  null or { word, i, letter, at, ready, pressed, over, lights: [ids], near }.  many.lights  where they are
             He treads on one of the arrows of the letter, and is the lantern that goes there. The others roll by themselves. Two on one disc are one. One without an
             arrow goes out, and leaves ashes until the word is over
   Alone     await many.run('bba', { from, each, fast })   → { word, yes, lights, by, way: [ids] | null }   each(letter, i, { lights, born, out })
             many.lamps([ids] | null)   they stand there at once        many.hurry()
   Seen      show  plate  dim  hint  blame  name  sand  light  sign  hang  where  inside  frame  drawing   as in a floor. An arrow is [from, letter] or [from, letter, to]
             many.shine(way)            the way of the lantern that won lights up from the > on */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { circle } from '../../../engine/physics.js';
import { loft } from '../../../engine/shapes.js';
import { closure, createCrowd, read, trace } from './crowd.js';
import { TINT, createLook } from './look.js';
import { RISE, createPlan } from './plan.js';

const SPEED = 7.5, key = (from, to) => `${from}>${to}`, join = (...a) => a.join(' ');

export function createMany(game, machine, { y = 0, yours = {}, post, on = {}, silent = false } = {}) {
  const alphabet = [...machine.alphabet, ...machine.moves.some(m => m[1] === 'ε') && !machine.alphabet.includes('ε') ? ['ε'] : []];
  const plan = createPlan({ ...machine, alphabet, miss: [] }, { y, post: post === undefined ? machine.post : post }), look = createLook(game, plan), { r, states } = plan, id = machine.id ?? 'many';
  const spot3 = (p, up) => { const w = plan.world(p.x, p.y); return { x: w.x, y: y + up, z: w.z }; };
  const tell = (what, ...a) => on[what]?.(...a), noise = (what, at, o) => { if (!silent) game.sound?.(what, { ...at && { x: at.x, z: at.z }, ...o }); };
  const shown = { discs: true, names: true, rails: true, start: true, finals: true, plates: 'letter', post: true }, sides = new Map();
  let dims = null, hint = null, blamed = null, drawn = '', still = true, hero = { x: 0, z: 0 }, light = null, won = [];
  /** An arrow as somebody names it, [from, letter] or [from, letter, to], and one that lies there. */
  const is = (a, from, letter, to) => !!a && a[0] === from && (a[1] === undefined || a[1] === letter) && (a[2] === undefined || a[2] === to);

  /* ---------- The lanterns: one for each way ---------- */
  const lamps = [], ashes = new Map(), grey = flat();
  function lamp() {
    let o = lamps.find(l => !l.on && l.k < .02);
    if (!o) { const g = look.lantern.g.clone(); g.traverse(q => { q.matrixAutoUpdate = true; }); look.group.add(g); o = { g, k: 0, on: false }; lamps.push(o); }
    Object.assign(o, { on: true, going: null, at: null, k: Math.max(o.k, .03), turn: 0 });
    return o;
  }
  const seat = (o, q) => { const p = plan.seat(q); o.going = null; o.at = q; o.x = p.x; o.z = p.y; };
  /** One lantern on each of these, and none anywhere else. mine: he carries this one, it stands where he is. */
  let dark = null;   /* the disc where his own went out before the letter was over */
  function stand(list) {
    const want = [...new Set(list)].filter(q => q !== dark);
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
  const send = (o, from, to) => new Promise(done => { const pts = plan.path(from, to), long = pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0); o.at = null; o.going = { pts, s: 0, long, speed: Math.max(SPEED * plan.s, long / 1.5), done, to }; });
  /** All of them read one letter: they roll at the same time, and those without an arrow go out. skip: this arrow is his own. */
  let turn = 0;
  const settle = () => { for (const o of lamps) if (o.going) { const g = o.going; seat(o, g.to); g.done(); } };
  async function together(went, out, after, fast) {
    const mine = ++turn;
    for (const q of out) { const o = lamps.find(l => l.on && l.at === q); if (o) o.on = false; puff(q); }
    const jobs = [], used = new Set();
    for (const [p, , q] of went) {
      let o = lamps.find(l => l.on && l.at === p && !used.has(l));
      if (!o) { o = lamp(); seat(o, p); o.k = 1; }
      used.add(o);
      jobs.push([o, p, q]);
    }
    if (!fast) { if (went.length) noise('roll', spot3(plan.state(went[0][0]), 0)); await Promise.all(jobs.map(j => send(...j))); }
    if (mine !== turn) return;   /* the next letter has begun meanwhile */
    stand(after);
    if (went.length) noise('disc', spot3(plan.state(went[0][2]), 0));
  }

  const hands = createCrowd({ ...machine, alphabet }, { plan, yours, on: {
    changed() { drawn = ''; blamed = null; },
    turn(e) { noise('lift', where({ plate: [e.from, e.letter, e.to] })); noise(`lay-${e.letter === 'a' ? 'a' : 'b'}`, null, { delay: .25 }); tell('turn', e); },
    start(q) { noise(q ? 'mark' : 'unmark'); tell('start', q); }, final(q, yes) { noise(yes ? 'mark' : 'unmark'); tell('final', q, yes); },
    ready(q) { light = null; won = []; dark = null; sweep(); stand(hands.reading?.lights ?? [q]); noise('disc', spot3(plan.state(q), 0)); tell('ready', q); },
    press(e) { noise(e.letter, where({ plate: [e.from, e.letter, e.to] })); tell('press', e); }, back(e) { tell('back', e); },
    step(e) {
      /* His own is there when he is. The others roll now. */
      settle(); dark = null;
      const own = lamps.find(l => l.on && l.at === e.from);
      if (e.at) { if (own && !e.born.some(m => m[0] === e.from)) seat(own, e.at); else { const o = lamp(); seat(o, e.at); } }
      noise('disc', e.at && spot3(plan.state(e.at), 0));
      void together(e.born, e.out, e.lights, false); tell('step', e);
    },
    lost(e) { dark = e.at; puff(e.at); const o = lamps.find(l => l.on && l.at === e.at); if (o) o.on = false; tell('lost', e); }, found(q) { noise('disc', spot3(plan.state(q), 0)); tell('found', q); },
    wrong(e) { const p = e.kind !== 'disc' && e.arrow && look.plates.get(join(key(e.arrow.from, e.arrow.to), e.arrow.letter)); if (p) p.shake = 1; noise('stuck'); tell('wrong', e); },
    end(e) { light = e.yes ? 'yes' : 'no'; won = e.by; noise(light, null, { delay: .6 }); tell('end', e); }
  } });

  function where({ state, plate, rail, k = .5, post: top } = {}) {
    if (top) return plan.post && spot3(plan.post, plan.post.tall + .5);
    if (state) return plan.state(state) ? spot3(plan.state(state), 1.1) : null;
    const a = plate ?? rail, w = a && plan.rails(hands.moves).find(o => o.letters.some(l => is(a, o.from, l, o.to)));
    if (!w) return null;
    if (plate) return spot3(w.plates[a[1]], .6);
    const p = w.pts[Math.round(Math.max(0, Math.min(1, k)) * (w.pts.length - 1))];
    return spot3({ x: p[0], y: p[1] }, .1);
  }

  /* ---------- What E does ---------- */
  const spots = [], quiet = () => !hands.reading && !busy;
  hands.first.forEach(([p0, l, q0], i) => {
    if (p0 === q0) return;
    const now = () => hands.arrows[i].now, at = () => { const a = now(); return a && where({ plate: a }); }, name = q => plan.state(q)?.name ?? q;
    const s = at() ?? { x: 0, z: 0 };
    spots.push({ id: `${id}-turn-${p0}-${l}-${q0}`, get x() { return at()?.x ?? s.x; }, get z() { return at()?.z ?? s.z; }, y, w: .8, d: .8, reach: 1.1, verb: 'Γύρνα ανάποδα', title: () => { const a = now(); return a ? `Βέλος ${l} · ${name(a[0])} → ${name(a[2])}` : ''; }, when: () => { const a = now(); return !!a && quiet() && hands.mayTurn(...a); }, do: () => { hands.turn(...now()); } });
  });
  for (const q of states) for (const what of ['start', 'final']) if (yours[what === 'start' ? 'start' : 'finals']) {
    const w = plan.world(q.x, q.y), there = () => what === 'start' ? hands.start === q.id : hands.finals.includes(q.id);
    spots.push({ id: `${id}-${q.id}-${what}`, x: w.x, z: w.z, y, w: .5, d: .5, reach: .95, verb: () => there() ? 'Βγάλε' : 'Βάλε', title: () => `${what === 'start' ? 'Αρχική >' : 'Διπλός κύκλος'} · ${q.name}`, when: () => hands.allowed.centre === what && quiet() && !hands.gone.includes(q.id), do: () => { hands.put(what, q.id); } });
  }

  /* ---------- Alone ---------- */
  let busy = false, hurry = false;
  const waits = new Set(), rest = secs => hurry ? Promise.resolve() : new Promise(done => waits.add({ left: secs, done }));
  async function run(word, { from = hands.start, each, fast } = {}) {
    hands.rest(); dark = null; busy = true; hurry = false; light = null; won = []; sweep();
    const quick = () => hurry || !!fast?.(), M = hands.moves; let lights = from ? closure(M, [from]) : [];
    stand(lights); if (!quick()) await rest(.5);
    let i = 0;
    for (const letter of word) {
      const e = read(M, lights, letter);
      await together(e.went, e.out, e.lights, quick());
      lights = e.lights;
      await each?.(letter, i++, { lights: [...lights], born: e.went, out: e.out });
      if (!lights.length) break;
      if (!quick()) await rest(.35);
    }
    const by = lights.filter(q => hands.finals.includes(q)), yes = by.length > 0;
    light = yes ? 'yes' : 'no'; won = by; noise(light, null, { delay: quick() ? 0 : .15 }); busy = false;
    return { word, yes, lights, by, way: yes ? trace({ moves: M, start: from, finals: hands.finals }, word) : null };
  }

  /* ---------- Every frame ---------- */
  function lie() {
    const now = JSON.stringify([hands.moves, hands.gone]);
    if (now === drawn) return;
    drawn = now; look.set(plan.rails(hands.moves).map(w => ({ ...w, tail: w.from, from: key(w.from, w.to) })), still);
  }
  function dress(time) {
    const R = hands.reading, blink = .5 + .5 * Math.sin(time * 6.5), pressed = R?.pressed, focus = R?.ready && !R.over && !R.near ? R.at : null, gone = hands.gone;
    const soft = (from, letter, to) => dims === true || Array.isArray(dims) && dims.some(a => is(a, from, letter, to));
    for (const d of look.discs.values()) {
      const away = gone.includes(d.id);
      d.on = shown.discs && !away; d.named = shown.names; d.twice = shown.finals && hands.finals.includes(d.id); d.gold = blamed?.final === d.id ? TINT.bad : TINT.brass;
      const lit = lamps.some(o => o.on && o.at === d.id); let glow = null, much = 0;
      if (lit || focus === d.id) { glow = TINT.hot; much = .62; }
      if (light && lit) { glow = won.includes(d.id) ? TINT.good : TINT.bad; much = won.includes(d.id) ? .4 + .35 * blink : .3; if (light === 'yes' && !won.includes(d.id)) { glow = TINT.hot; much = .4; } }
      if (R && !R.ready && R.at === d.id || R?.near === d.id || pressed?.to === d.id || hint?.state === d.id) { glow = TINT.hot; much = .25 + .55 * blink; }
      if (blamed && (blamed.state === d.id || blamed.final === d.id)) { glow = TINT.bad; much = .55 + .25 * blink; }
      if (glow) d.glow = glow;
      d.much = much;
    }
    const a = look.arms;
    a.on = shown.start && shown.discs && !!hands.start; if (hands.start) a.id = hands.start;
    a.glow = blamed?.start ? TINT.bad : TINT.hot; a.much = blamed?.start ? 1 : hint?.start ? blink : 0;
    /* What E would turn round shows itself. */
    const spot = quiet() ? hands.arrows.filter(o => o.now && o.now[0] !== o.now[2] && hands.mayTurn(...o.now) && o.now[0] === o.was[0]).map(o => o.now) : [];
    for (const w of look.rails.values()) {
      const [from, to] = [w.tail, w.to], off = w.letters.every(l => soft(from, l, to)), away = focus && from !== focus, can = spot.some(m => m[0] === from && m[2] === to);
      w.on = shown.rails && shown.discs; w.dim = off ? 1 : away ? .8 : 0; w.run = off || away ? 0 : 1; w.glow = TINT.hot; w.much = can ? .15 + .45 * blink : 0;
      if (focus && !away && w.letters.includes(R.letter) && !pressed) { w.much = .2 + .4 * blink; }
      if (pressed && from === pressed.from && to === pressed.to || lamps.some(o => o.going?.to === to && o.going.from === from)) { w.much = .9; w.dim = 0; w.run = 1; }
      if (w.letters.some(l => is(hint?.arrow, from, l, to))) { w.much = blink; w.dim = 0; w.run = 1; }
      if (w.letters.some(l => is(blamed?.arrow, from, l, to))) { w.glow = TINT.bad; w.much = .75 + .25 * blink; w.dim = 0; }
      if (way.some(m => m[0] === from && m[1] === to)) { w.glow = TINT.good; w.much = .8; w.dim = 0; w.run = 1; }
    }
    for (const p of look.plates.values()) {
      const [from, to] = p.from.split('>'), l = p.letter, down = pressed && from === pressed.from && to === pressed.to && l === pressed.letter, off = soft(from, l, to) || focus && from !== focus;
      p.on = shown.rails && shown.discs; p.side = sides.get(join(from, l, to)) ?? sides.get(join(from, l)) ?? shown.plates; p.word = machine.words?.[l] ?? l; p.down = !!down; p.dim = off && !down ? 1 : 0;
      p.glow = is(blamed?.arrow, from, l, to) ? '#ff8a70' : down || is(hint?.arrow, from, l, to) && blink > .5 || focus === from && l === R.letter ? TINT.hot : null;
    }
    look.post.light = light; look.post.on = shown.post;
  }
  let way = [];   /* pairs of discs that shine */
  function update(dt, time, who = hero) {
    hero = who;
    const c = plan.world(plan.box.x, plan.box.y), far = Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - Math.max(plan.box.w, plan.box.h) / 2);
    hands.feel(who.x, who.z);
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
      }
      o.k += ((o.on ? 1 : 0) - o.k) * (1 - Math.exp(-dt * 12)); o.g.visible = o.k > .02 && far < 60;
      const w = plan.world(o.x, o.z), up = plan.disc(w.x, w.z) ? RISE : .02; o.h = (o.h ?? up) + (up - (o.h ?? up)) * (1 - Math.exp(-dt * 18));
      o.g.position.set(o.x, o.h + (g ? Math.abs(Math.sin(time * 14)) * .05 : 0), o.z); o.g.rotation.set(0, o.turn, g ? Math.sin(time * 14) * .1 : 0); o.g.scale.setScalar(Math.max(.01, o.k * Math.max(.62, plan.s)));
    }
    for (const o of ashes.values()) { o.k += ((o.on ? 1 : 0) - o.k) * (1 - Math.exp(-dt * 6)); o.g.visible = o.k > .03; o.g.scale.setScalar(Math.max(.01, o.k)); }
    lie(); dress(time); look.update(dt, time, far);
    if (still) { still = false; look.now(); }
  }

  const solids = states.map(q => { const w = plan.world(q.x, q.y); return circle(w.x, w.z, r, y, y + RISE, { cam: false, tag: 'disc' }); });
  if (plan.post) { const w = plan.world(plan.post.x, plan.post.y); solids.push(circle(w.x, w.z, .22, y, y + plan.post.tall, { cam: false, tag: 'post' })); }
  const finish = () => { hurry = true; for (const w of [...waits]) { waits.delete(w); w.done(); } settle(); };
  const me = {
    group: look.group, solids, spots, plan, update,
    show(o, { now = false } = {}) { Object.assign(shown, o); if (o.plates) sides.clear(); still ||= now; return me; },
    plate(from, letter, side) { sides.set(join(from, letter), side); return me; }, dim(o) { dims = o; return me; }, hint(o) { hint = o ?? null; return me; },
    blame(o) { if (o && JSON.stringify(o) !== JSON.stringify(blamed)) noise('blame', o.arrow ? where({ plate: o.arrow }) : where({ state: o.state ?? o.final ?? o.start })); blamed = o ?? null; return me; }, get blamed() { return blamed; },
    name(q, words) { const d = look.discs.get(q); if (d && d.words !== words) { d.words = words; d.paint(); } return me; }, sand(k) { look.sand(k); return me; },
    light(what) { light = what ?? null; return me; }, sign(t) { look.post.sign(t ?? null); return me; }, hang(w) { look.post.hang(w === '' ? 'ε' : w); return me; },
    shine(list) { way = (list ?? []).slice(1).map((q, i) => [list[i], q]); return me; },
    may(o) { hands.may(o); return me; }, turn: hands.turn, put: hands.put, get turned() { return hands.turned; }, away(list, { now = false } = {}) { hands.away(list); still ||= now; return me; },
    get machine() { return hands.machine; }, /** One way that accepts the word he walked last. */
    get way() { const w = hands.reading?.word; return w === undefined ? null : trace({ moves: hands.moves, start: hands.start, finals: hands.finals }, w); }, get start() { return hands.start; }, get finals() { return hands.finals; }, get over() { return hands.over; },
    text: hands.text, load(t) { hands.load(t); still = true; return me; }, clear() { hands.clear(); me.lamps(null); still = true; return me; },
    walk(word, o) { finish(); dark = null; light = null; won = []; way = []; sweep(); stand([]); hands.walk(word, o); return me; }, rest() { hands.rest(); light = null; won = []; way = []; sweep(); stand([]); return me; }, get reading() { return hands.reading; },
    get lights() { return lamps.filter(o => o.on && o.at).map(o => o.at); }, lamps(list) { finish(); light = null; won = []; dark = null; sweep(); stand(list ?? []); return me; }, run, hurry() { finish(); still = true; return me; },
    where, inside: plan.inside, drawing: plan.drawing,
    frame: (() => { const c = plan.world(plan.box.x, plan.box.y + 1.4), tall = plan.box.h > 10; return { yaw: plan.face, pitch: tall ? 1.06 : .95, reach: tall ? 12.8 : 11.5, across: Math.max(6.5, Math.min(17, plan.box.w + 3.4)), about: { x: c.x, z: c.z, k: .62 } }; })()
  };
  return me;
}
