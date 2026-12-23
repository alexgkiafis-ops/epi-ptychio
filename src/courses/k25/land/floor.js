/* A finite automaton on the ground, for every region of the country (docs/places/coast.md, 4): discs, rails that are arrows with their letter on
   a plate in the middle, loops, the sign >, a second ring, a post with ΝΑΙ and ΟΧΙ, the lantern that rolls, sockets with their cable and «?».
   And the hands for it: walking a word, laying and lifting arrows, trying it out. It shows and it tells. What is right is for the place to say.
   Where things stand comes from layout() of src/ui/drawing.js, so floor, page of a book and exam sheet are one drawing. Without a picture, for the
   tests: plan.js (where everything is) and hands.js (what the player did). How it looks: look.js. Try it: ?place=k25/land (index.js).

     const floor = createFloor(game, machine, { y: 1, yours, post, poles, on, silent });   scene.add(floor.group)
     world.solids.push(...floor.solids);   spots: [...floor.spots, …]       floor.update(dt, time, who) in every frame
       machine    { id, states: [{ id, name, x, y, loop }], alphabet, start, finals, moves, miss, face, words, r } as in coast/play.js: x, y of a state are
                  x, z of the world, loop is degrees clockwise from the north, face is where somebody looks who reads it. miss: arrows that are not there yet
       y          how high the ground is             yours   { start: true, finals: true }: these begin empty, because the player sets them
       post       { x, z, face, tall } the post with ΝΑΙ and ΟΧΙ, and under its two lamps the board for floor.sign(). machine.post will do too.
                  Not told: beside the picture, on its left above, looking at whoever reads the floor. null: there is none
       poles      { 'low a': { x, y, z } } where the cable of a socket goes up to. Not told: over the edge of the floor
       silent     true: it makes no sound. Otherwise it plays what belongs to it, by the names of coast/sounds.js: a b disc roll stuck unplug reel lay-…
                  lift back mark unmark blame flip shine yes no. Not the hum of the wires, which is the place's
       on         what the player did, each may be left out. An arrow is always { from, letter, to }:
                  ready(id)  he stands where the word begins    press(arrow)  he treads on the right plate, it goes down
                  back(arrow)  he went back to the disc he came from, the plate comes up again and nothing is read
                  step({ from, letter, to, i, left, word })     he has taken an arrow. left: letters still to come
                  end({ word, at, yes })                        the word is over. The post is lit already
                  wrong({ kind, want, … })   'letter': { got } a plate with another letter · 'disc': { arrow, to } the right plate, the wrong disc,
                                             · 'away': { arrow } a plate that leaves from another disc than the one the word is at
                                             and once until he leaves that plate or disc, not in every frame. at: where the word is
                  take({ from, letter, lifted })  he has the end of an arrow. lifted: it lay somewhere    lay({ from, letter, to })    drop({ from, letter })
                  start(id | null)   final(id, yes)             roll(arrow)  stay(from, letter)   the lantern sets off · it has no arrow to go along

   What is seen
     floor.show({ discs, names, rails, sockets, start, finals, plates, post }, { now })   true or false each, only what is told changes. now: without a movement.
                  plates: 'none' 'word' 'letter' for all. In the beginning everything is there, and plates are letters
     floor.plate(from, letter, 'none' | 'word' | 'letter')   one of them. It turns over when it changes
     floor.dim(true | false | [[from, letter]…])   rails that are only half there: all, none, or these and no others
     floor.shine(from, letter)   a light runs along it once     floor.hint({ arrow: [from, letter] } | { state: id } | { socket: [from, letter] } | null)  this blinks until told otherwise
     floor.name(id, 'q_0')       other words on a disc          floor.sand(0 … 1)  how much of the floor is under sand
     floor.blame({ arrow: [from, letter] } | { start: id } | { final: id } | { state: id } | null)   this is red until told otherwise, or until it is lifted
     floor.sign('two\nlines' | null)   the board on the post: the question, the letters, the language
     floor.light('yes' | 'no' | null)   the post                floor.hang(word)  a ribbon with this word hangs on the post from now on, each word once, the last five

   Walking a word
     floor.walk('ba', { from })     the player reads it. from: where it begins, the start if not told. He has to stand there first: on.ready
     floor.walk(null)               he walks as he likes and what he walks is the word: floor.reading.word. floor.end() ends it, and he may go on from there
     floor.rest()                   no more reading
     floor.reading                  null or { free, word, i, letter, at, from, ready, pressed: arrow | null, over }. letter: the one that is due

   Building
     floor.may({ arrows, centre })  what E does now. arrows: true, sockets answer. centre: 'start' or 'final', the middle of a disc puts > or the second ring there, and
                                    takes it away again. null: nothing. In the beginning: { arrows: true, centre: null }
     floor.held                     null or { from, letter }: the end he has in his beak. Spots of the place itself want when: () => !floor.held, so that E only lays it. floor.over: the disc he stands on, or null
     floor.take(from, letter)  floor.lay(id)  floor.drop()      what E does, for a button. drop: «Άφησέ το», back to its socket
     floor.missing                  [[from, letter]…] arrows that are not there            floor.near()  the empty socket nearest to him, [from, letter] or null
     floor.clear()                  «Βγάλε όλα τα βέλη μου»: everything that is the player's comes off
     floor.start  floor.finals  floor.blamed                     as they are now
     floor.machine                  { alphabet, states: [ids], start, finals, moves } as it lies there now, for src/theory/automata.js
     floor.text()  floor.load(text) the player's pieces as one text, and back again, at once. What is broken or empty loads as nothing

   The lantern
     floor.lamp(id | null)          it stands there at once, or it is gone. floor.lit: where it is
     await floor.roll(letter)       along the arrow of that letter → the disc, or null: there is no arrow, and it shakes at the socket
     await floor.run('baa', { from, each, fast })  puts it at from (the start) and reads the word → { word, at, yes, path: [ids], stuck: [from, letter] | null }
                                    each(letter, i, to): after every letter, may be async. fast: () => s.skipped, in a scene that is skipped. It lights the post
     floor.hurry()                  whatever moves is there at once

   Where things are, for the arrow of a goal, for sounds and for a camera: { x, y, z }, or null
     floor.where({ state: id } | { plate: [from, letter] } | { socket: [from, letter] } | { rail: [from, letter], k } | { post: true })
     floor.drawing                  { states, alphabet, r, turn } for createDrawing() or layout(): the same picture on paper, as whoever stands at face reads it
     floor.frame                    for game.frame(): the picture from which one reads it. floor.inside(x, z, m = 0)  is this on the floor? m: metres round it */
import { circle } from '../../../engine/physics.js';
import { createHands } from './hands.js';
import { TINT, createLook } from './look.js';
import { RISE, createPlan } from './plan.js';

const SPEED = 7.5;   /* the lantern, metres a second */

export function createFloor(game, machine, { y = 0, yours = {}, post, poles, on = {}, silent = false } = {}) {
  const plan = createPlan(machine, { y, post: post === undefined ? machine.post : post, poles }), look = createLook(game, plan), { r, states, alphabet } = plan;
  const name = id => plan.state(id)?.name ?? id, key = (from, letter) => `${from} ${letter}`, same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const spot3 = (p, up) => { const w = plan.world(p.x, p.y); return { x: w.x, y: y + up, z: w.z }; };
  const tell = (what, ...a) => on[what]?.(...a), noise = (what, at, o) => { if (!silent) game.sound?.(what, { ...at && { x: at.x, z: at.z }, ...o }); };

  /* What is to be seen. The rest follows from what lies there and from what the player does. */
  const shown = { discs: true, names: true, rails: true, sockets: true, start: true, finals: true, plates: 'letter', post: true }, sides = new Map();
  let dims = new Set(), hint = null, blamed = null, lamp = null, far = 0, near = null, hero = { x: 0, z: 0 }, drawn = '', still = true, unrolled = 0;

  /* ---------- What the hands do, as one sees and hears it ---------- */
  const at = (from, letter) => where({ socket: [from, letter] }) ?? where({ state: from });
  const hands = createHands(machine, { plan, yours, on: {
    changed() { drawn = ''; },
    take(e) { if (same(blamed?.arrow, [e.from, e.letter])) blamed = null; unrolled = 0; noise(e.lifted ? 'lift' : 'unplug', at(e.from, e.letter)); tell('take', e); },
    lay(e) { noise(`lay-${e.letter}`, where({ state: e.to })); tell('lay', e); },
    drop(e) { noise('back', at(e.from, e.letter)); tell('drop', e); },
    start(id) { if (blamed?.start) blamed = null; noise(id ? 'mark' : 'unmark'); tell('start', id); },
    final(id, yes) { if (blamed?.final === id) blamed = null; noise(yes ? 'mark' : 'unmark'); tell('final', id, yes); },
    ready(id) { look.post.light = null; noise('disc', where({ state: id })); tell('ready', id); },
    press(e) { look.post.light = null; noise(e.letter, where({ plate: [e.from, e.letter] })); tell('press', e); },
    back(e) { tell('back', e); },
    step(e) { noise('disc', where({ state: e.to })); tell('step', e); },
    end(e) { look.post.light = e.yes ? 'yes' : 'no'; noise(e.yes ? 'yes' : 'no', null, { delay: .45 }); tell('end', e); },
    wrong(e) { const p = e.kind !== 'disc' && e.arrow && look.plates.get(key(e.arrow.from, e.arrow.letter)); if (p) p.shake = 1; noise('stuck'); tell('wrong', e); }
  } });

  /* ---------- Where things are ---------- */
  function where({ state, plate, socket, rail, k = .5, post: top } = {}) {
    if (top) return plan.post && spot3(plan.post, plan.post.tall + .5);
    if (state) return plan.state(state) ? spot3(plan.state(state), 1.1) : null;
    if (socket) { const s = plan.socket(...socket); return s && spot3(s, .75); }
    const [from, letter] = plate ?? rail ?? [], w = plan.rails(hands.moves).find(w => w.from === from && w.letters.includes(letter));
    if (!w) return null;
    if (plate) return spot3(w.plates[letter], .6);
    const n = Math.max(0, Math.min(1, k)) * w.length;
    let s = 0;
    for (let i = 1; i < w.pts.length; i++) { const [a, b] = [w.pts[i - 1], w.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s + l >= n - 1e-9) { const t = l ? (n - s) / l : 0; return spot3({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t }, .1); } s += l; }
    return null;
  }

  /* ---------- What E does ---------- */
  const open = (from, letter) => shown.sockets && shown.discs && hands.allowed.arrows && !hands.held && hands.isMine(from, letter), spots = [];
  for (const [from, letter] of hands.mine) {
    const s = where({ socket: [from, letter] });
    spots.push({ id: `${machine.id ?? 'floor'}-${from}-${letter}`, x: s.x, z: s.z, y, w: .5, d: .5, reach: .85, verb: () => hands.to(from, letter) ? 'Σήκωσε' : 'Πιάσε', title: () => `Βέλος ${letter} · ${name(from)}`, when: () => open(from, letter), do: () => { hands.take(from, letter); } });
  }
  for (const q of states) {
    const w = plan.world(q.x, q.y);
    spots.push({ id: `${machine.id ?? 'floor'}-${q.id}`, x: w.x, z: w.z, y, w: r, d: r, reach: r, verb: 'Βάλε εδώ', title: () => `Βέλος ${hands.held?.letter ?? ''} · ${name(q.id)}`, when: () => !!hands.held && hands.over === q.id, do: () => { hands.lay(q.id); } });
    for (const what of ['start', 'final']) if (yours[what === 'start' ? 'start' : 'finals']) {
      const there = () => what === 'start' ? hands.start === q.id : hands.finals.includes(q.id);
      spots.push({ id: `${machine.id ?? 'floor'}-${q.id}-${what}`, x: w.x, z: w.z, y, w: .5, d: .5, reach: .95, verb: () => there() ? 'Βγάλε' : 'Βάλε', title: () => `${what === 'start' ? 'Αρχική >' : 'Διπλός κύκλος'} · ${name(q.id)}`, when: () => hands.allowed.centre === what && !hands.held && shown.discs, do: () => { hands.put(what, q.id); } });
    }
  }

  /* ---------- The lantern ---------- */
  let going = null;   /* { pts, s, long, done } or { rest, done } */
  function stand(id) { going?.done(); going = null; lamp = plan.state(id) ? id : null; look.lantern.moving = false; look.lantern.on = !!lamp; if (lamp) { const p = plan.seat(lamp); look.lantern.x = p.x; look.lantern.z = p.y; } }
  const rest = secs => new Promise(done => { going = { rest: secs, done }; });
  async function roll(letter, fast = false) {
    if (!lamp) return null;
    going?.done(); going = null;
    const from = lamp, to = hands.to(from, letter);
    if (!to) { look.lantern.no = 1; noise('stuck', where({ state: from })); tell('stay', from, letter); if (!fast) await rest(.5); return null; }
    const arrow = { from, letter, to }, way = plan.path(from, to), long = way.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0);
    tell('roll', arrow);
    if (!fast) {
      noise('roll', where({ rail: [from, letter] }));
      lit = [from, letter]; look.lantern.moving = true; lamp = null;
      await new Promise(done => { going = { pts: way, s: 0, long, speed: Math.max(SPEED * plan.s, long / 1.5), done }; });
      lit = null;
    }
    going = null; stand(to);
    noise('disc', where({ state: to }));
    return to;
  }
  let lit = null;   /* the arrow it rolls along */
  async function run(word, { from = hands.start, each, fast } = {}) {
    look.post.light = null; stand(from);
    const path = [lamp], quick = () => !!fast?.();
    if (!lamp) return { word, at: null, yes: false, path, stuck: null };
    if (!quick()) await rest(.45);
    let i = 0;
    for (const letter of word) {
      const now = lamp, to = await roll(letter, quick());
      if (!to) return { word, at: now, yes: false, path, stuck: [now, letter] };
      path.push(to);
      await each?.(letter, i++, to);
      if (!quick()) await rest(.2);
    }
    const yes = hands.finals.includes(lamp);
    look.post.light = yes ? 'yes' : 'no'; noise(yes ? 'yes' : 'no', null, { delay: quick() ? 0 : .1 });
    return { word, at: lamp, yes, path, stuck: null };
  }

  /* ---------- Every frame ---------- */
  function lie() {
    const now = JSON.stringify([hands.moves, hands.held]);
    if (now === drawn) return;
    drawn = now; look.set(plan.rails(hands.moves), still);
    for (const [from, letter] of hands.mine) { const s = look.socket(from, letter), held = hands.held?.from === from && hands.held.letter === letter; s.to = hands.to(from, letter); s.empty = !s.to && !held; }
  }
  function dress(time) {
    const R = hands.reading, held = hands.held, focus = R?.ready && !(R.over && !R.free) ? R.at : null, blink = .5 + .5 * Math.sin(time * 6.5), pressed = R?.pressed ?? (lit && { from: lit[0], letter: lit[1] });
    const soft = (from, letter) => dims.has(key(from, letter)), touch = held || !hands.allowed.arrows ? null : hands.mine.find(([p, l]) => { const s = plan.socket(p, l), q = plan.page(hero.x, hero.z); return hands.to(p, l) && Math.hypot(q.x - s.x, q.y - s.y) < 1.1; }) ?? null;
    for (const d of look.discs.values()) {
      d.on = shown.discs; d.named = shown.names; d.twice = shown.finals && hands.finals.includes(d.id); d.gold = blamed?.final === d.id ? TINT.bad : TINT.brass;
      let glow = null, much = 0;
      if (lamp === d.id || focus === d.id) { glow = TINT.hot; much = .62; }
      if (R?.over && R.at === d.id) { glow = hands.finals.includes(d.id) ? TINT.good : TINT.bad; much = .55; }
      if (R && !R.ready && R.at === d.id || R?.pressed?.to === d.id) { glow = TINT.hot; much = .25 + .5 * blink; }
      if (held && hands.over === d.id) { glow = TINT.hot; much = .5 + .25 * blink; }
      if (hint?.state === d.id) { glow = TINT.hot; much = .25 + .55 * blink; }
      if (blamed?.state === d.id || blamed?.final === d.id) { glow = TINT.bad; much = .55 + .25 * blink; }
      if (glow) d.glow = glow;
      d.much = much;
    }
    const a = look.arms;
    a.on = shown.start && shown.discs && !!hands.start; if (hands.start) a.id = hands.start;
    a.glow = blamed?.start ? TINT.bad : TINT.hot; a.much = blamed?.start ? 1 : hint?.start ? blink : 0;
    for (const w of look.rails.values()) {
      const off = w.letters.every(l => soft(w.from, l)), away = focus && w.from !== focus;
      w.on = shown.rails && shown.discs; w.dim = off ? 1 : away ? .8 : 0; w.run = off || away ? 0 : 1; w.glow = TINT.hot; w.much = 0;
      if (pressed && w.from === pressed.from && w.letters.includes(pressed.letter)) { w.much = .9; w.dim = 0; w.run = 1; }
      /* Whoever stands at the socket of an arrow that lies there sees which one it is. */
      if (touch && w.from === touch[0] && w.letters.includes(touch[1])) w.much = .8;
      const h = hint?.arrow; if (h && w.from === h[0] && w.letters.includes(h[1])) { w.much = blink; w.dim = 0; w.run = 1; }
      const b = blamed?.arrow; if (b && w.from === b[0] && w.letters.includes(b[1])) { w.glow = TINT.bad; w.much = .75 + .25 * blink; w.dim = 0; }
    }
    for (const p of look.plates.values()) {
      const k = key(p.from, p.letter), on = pressed && p.from === pressed.from && p.letter === pressed.letter, h = same(hint?.arrow, [p.from, p.letter]);
      p.on = shown.rails && shown.discs; p.side = sides.get(k) ?? shown.plates; p.word = machine.words?.[p.letter] ?? p.letter; p.down = !!on && !!R?.pressed;
      p.dim = soft(p.from, p.letter) || focus && p.from !== focus && !on ? 1 : 0;
      p.glow = same(blamed?.arrow, [p.from, p.letter]) ? '#ff8a70' : on || h && blink > .5 || same(touch, [p.from, p.letter]) ? TINT.hot : null;
    }
    for (const s of look.sockets.values()) {
      const mine = held?.from === s.from && held.letter === s.letter, h = same(hint?.socket, [s.from, s.letter]), first = same(near, [s.from, s.letter]);
      s.on = shown.sockets && shown.discs; s.lit = h || first && !held && hands.allowed.arrows ? .72 + .28 * blink : .3;
      s.glow = same(blamed?.arrow, [s.from, s.letter]) ? '#ff6a50' : mine || h && blink > .5 || same(touch, [s.from, s.letter]) ? '#ffe98a' : null; s.dim = 0;
    }
    look.post.on = shown.post;
  }
  /** From the socket to his beak. On a disc: how it would lie if he let go of it here. */
  function unroll(who) {
    const h = hands.held;
    if (!h) return look.reel.set(null);
    if (hands.over) { const w = plan.way(h.from, hands.over); if (w) return look.reel.set(w.pts, true); }
    const s = plan.socket(h.from, h.letter), q = plan.state(h.from), p = plan.page(who.x, who.z), out = Math.hypot(s.x - q.x, s.y - q.y), d = Math.hypot(p.x - s.x, p.y - s.y), b = Math.min(.9, d * .3), cx = s.x + (s.x - q.x) / out * b, cy = s.y + (s.y - q.y) / out * b;
    if (d < .5) return look.reel.set(null);
    if (Math.floor(d / 1.2) > unrolled) noise('reel', who); unrolled = Math.floor(d / 1.2);
    look.reel.set(Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t; return [u * u * s.x + 2 * u * t * cx + t * t * p.x, u * u * s.y + 2 * u * t * cy + t * t * p.y]; }));
  }
  function update(dt, time, who = hero) {
    hero = who;
    const c = plan.world(plan.box.x, plan.box.y);
    far = Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - Math.max(plan.box.w, plan.box.h) / 2);
    hands.feel(who.x, who.z);
    if (going?.pts) {
      const g = going;
      g.s = Math.min(g.long, g.s + dt * g.speed);
      let s = g.s, i = 1;
      for (; i < g.pts.length - 1; i++) { const l = Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1]); if (s <= l) break; s -= l; }
      const [a, b] = [g.pts[i - 1], g.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      look.lantern.x = a[0] + (b[0] - a[0]) * Math.min(1, s / l); look.lantern.z = a[1] + (b[1] - a[1]) * Math.min(1, s / l);
      if (g.s >= g.long) g.done();
    } else if (going && (going.rest -= dt) <= 0) { const { done } = going; going = null; done(); }
    near = closest();
    lie(); dress(time); unroll(who); look.update(dt, time, far);
    if (still) { still = false; look.now(); }
  }
  function closest() {
    let best = null, min = Infinity;
    for (const [from, letter] of hands.missing) { const s = plan.socket(from, letter), p = plan.page(hero.x, hero.z), d = Math.hypot(p.x - s.x, p.y - s.y) - (near && same(near, [from, letter]) ? .4 : 0); if (d < min) { min = d; best = [from, letter]; } }
    return best;
  }

  const solids = states.map(q => { const w = plan.world(q.x, q.y); return circle(w.x, w.z, r, y, y + RISE, { cam: false, tag: 'disc' }); });
  if (plan.post) { const w = plan.world(plan.post.x, plan.post.y); solids.push(circle(w.x, w.z, .22, y, y + plan.post.tall, { cam: false, tag: 'post' })); }
  const me = {
    group: look.group, solids, spots, plan, update,
    /* seen */
    show(o, { now = false } = {}) { Object.assign(shown, o); if (o.plates) sides.clear(); still ||= now; return me; },
    plate(from, letter, side) { if (sides.get(key(from, letter)) !== side) { if ((sides.get(key(from, letter)) ?? shown.plates) !== side && side === 'letter') noise('flip', where({ plate: [from, letter] })); sides.set(key(from, letter), side); } return me; },
    dim(which) { dims = new Set(which === true ? states.flatMap(q => alphabet.map(l => key(q.id, l))) : Array.isArray(which) ? which.map(k => key(...k)) : []); return me; },
    shine(from, letter) { for (const w of look.rails.values()) if (w.from === from && w.letters.includes(letter)) { w.m.uniforms.shine.value = -1; noise('shine', where({ plate: [from, letter] })); } return me; },
    hint(o) { hint = o ?? null; return me; },
    blame(o) { if (o && JSON.stringify(o) !== JSON.stringify(blamed)) noise('blame', o.arrow ? at(...o.arrow) : where({ state: o.state ?? o.final ?? o.start })); blamed = o ?? null; return me; },
    name(id, words) { const d = look.discs.get(id); if (d && d.words !== words) { d.words = words; d.paint(); } return me; },
    sand(k) { look.sand(k); return me; },
    light(what) { look.post.light = what ?? null; return me; },
    sign(text) { look.post.sign(text ?? null); return me; }, hang(word) { look.post.hang(word); return me; },
    get blamed() { return blamed; },
    /* walked */
    walk(word, o) { look.post.light = null; if (word === null && !o) hands.walk(null); else hands.walk(word, o); return me; },
    end: () => hands.end(), rest() { hands.rest(); look.post.light = null; return me; }, get reading() { return hands.reading; },
    /* built */
    may(o) { hands.may(o); return me; }, take: hands.take, lay: hands.lay, drop: hands.drop, clear() { blamed = null; hands.clear(); return me; },
    text: hands.text, load(t) { blamed = null; hands.load(t); still = true; return me; },
    put: hands.put, get held() { return hands.held; }, get over() { return hands.over; }, get missing() { return hands.missing; }, get machine() { return hands.machine; }, get start() { return hands.start; }, get finals() { return hands.finals; }, near: closest,
    /* the lantern */
    lamp(id) { stand(id); return me; }, get lit() { return lamp; }, roll: letter => roll(letter), run,
    hurry() { const g = going; going = null; g?.done(); still = true; return me; },
    /* where */
    where, inside: plan.inside, drawing: plan.drawing,
    /* The picture leans towards the middle of the drawing: whoever stands on one disc still sees the one he is to go to,
       and what is written on the ground below the drawing. */
    frame: (() => { const big = plan.s > .7, tall = plan.box.h > 10, c = plan.world(plan.box.x, plan.box.y + (big ? 1.4 : 0)); return { yaw: plan.face, pitch: !big ? .9 : tall ? 1.06 : .95, reach: !big ? 7 : tall ? 12.8 : 11.5, across: Math.max(6.5, Math.min(17, plan.box.w + (big ? 3.4 : 1))), about: { x: c.x, z: c.z, k: big ? .62 : .5 } }; })()
  };
  return me;
}
