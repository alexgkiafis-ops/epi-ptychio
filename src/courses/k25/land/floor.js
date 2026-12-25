/* A finite automaton on the ground, for every region of the country (docs/places/coast.md, 4): discs, rails that are arrows with their letter on
   a plate in the middle, loops, the sign >, a second ring, a post with ΝΑΙ and ΟΧΙ, the lantern that rolls, sockets with their cable and «?».
   And the hands for it: walking a word, laying and lifting arrows, trying it out. It shows and it tells. What is right is for the place to say.
   Where things stand comes from layout() of src/ui/drawing.js, so floor, page of a book and exam sheet are one drawing. Without a picture, for the
   tests: plan.js (where everything is) and hands.js (what the player did). How it looks: look.js. Try it: ?place=k25/land (index.js).

     const floor = createFloor(game, machine, { y: 1, yours, post, see, on, silent });   scene.add(floor.group)
     world.solids.push(...floor.solids);   spots: [...floor.spots, …]       floor.update(dt, time, who) in every frame
       machine    { id, states: [{ id, name, x, y, loop }], alphabet, start, finals, moves, miss, face, words, r } as in coast/play.js: x, y of a state are
                  x, z of the world, loop is degrees clockwise from the north, face is where somebody looks who reads it. miss: arrows that are not there yet
       y          how high the ground is             yours   { start: true, finals: true }: these begin empty, because the player sets them
       post       { x, z, face, tall } the post with ΝΑΙ and ΟΧΙ, and under its two lamps the board for floor.sign(). machine.post will do too.
                  asks: the question it answers, on a board over the lamps, for good. tilt: radians that all of it leans back, where one looks down on it
                  Not told: beside the picture, on its left above, looking at whoever reads the floor. null: there is none
       see        [{ x, z }…] what else belongs into floor.frame: the lever that tries it, the bar it opens. poles: no longer used
       silent     true: it makes no sound. Otherwise it plays what belongs to it, by the names of coast/sounds.js: a b disc roll stuck unplug reel lay-…
                  lift back mark unmark blame flip shine yes no. Not the hum of the wires, which is the place's
       on         what the player did, each may be left out. An arrow is always { from, letter, to }:
                  ready(id)  he stands where the word begins    press(arrow)  he treads on the right plate, it goes down
                  back(arrow)  he went back to the disc he came from, the plate comes up again and nothing is read
                  step({ from, letter, to, i, left, word })     he has taken an arrow. left: letters still to come
                  end({ word, at, yes })                        the word is over. The post is lit already
                  wrong({ kind, want, … })   'letter': { got } a plate with another letter · 'disc': { arrow, to } the right plate, the wrong disc,
                                             · 'away': { arrow } a plate that leaves from another disc than the one the word is at
                                             · 'disc' without an arrow: he walks as he likes and went to another disc past all plates
                                             and once until he leaves that plate or disc, not in every frame, and never for a plate he only crosses. at: where the word is
                  take({ from, letter, lifted })  he has the end of an arrow. lifted: it lay somewhere    lay({ from, letter, to })    drop({ from, letter })
                  start(id | null)   final(id, yes)             roll(arrow)  stay(from, letter)   the lantern sets off · it has no arrow to go along

   What is seen
     floor.show({ discs, names, rails, sockets, start, finals, plates, post }, { now })   true or false each, only what is told changes. now: without a movement.
                  plates: 'none' 'word' 'letter' for all. In the beginning everything is there, and plates are letters
     floor.plate(from, letter, 'none' | 'word' | 'letter')   one of them. It turns over when it changes
     floor.dim(true | false | [[from, letter]…])   rails that are only half there: all, none, or these and no others.   floor.dull(from, letter)   is this one, or does the whole drawing sleep?
     floor.shine(from, letter)   a light runs along it once     floor.hint({ arrow: [from, letter] } | { state: id } | { socket: [from, letter] } | null)  this blinks until told otherwise
     floor.name(id, 'q_0')       other words on a disc          floor.sand(0 … 1)  how much of the floor is under sand
     floor.blame({ arrow: [from, letter] } | { start: id } | { final: id } | { state: id } | null)   this is red until told otherwise, or until it is lifted
     floor.sign('two\nlines' | null)   the board on the post: the question, the letters, the language
     floor.light('yes' | 'no' | null)   the post                floor.hang(word)  this word hangs on a board beside its lamps from now on, each word once, the last three

   Walking a word
     He stands on the disc the word is at and steps off it where an arrow begins, or towards it, or onto any part of the arrow, shaft or point: the arrow
     takes him, in two hops, to the plate (on.press, the letter sounds, the plate goes down under him) and on to the disc at its end (on.step). He cannot
     leave it half way, and a plate he only crosses reads nothing. An arrow with another letter than the word wants does not take him: its plate rattles in a red frame, on.wrong with kind 'letter'.
     So 'disc' with an arrow (the right plate, the wrong disc) and on.back no longer happen by walking: only if a flight is cut short (place(), push(), leaving).
     floor.walk('ba', { from })     the player reads it. from: where it begins, the start if not told. He has to stand there first: on.ready
     floor.walk(null, { once })     he walks as he likes and what he walks is the word: floor.reading.word. floor.end() ends it, and he may go on from there,
                                    or nothing more is read until the next walk(), if once is true. Without a letter it ends too: that is the empty word
     floor.rest()                   no more reading
     floor.reading                  null or { free, word, i, letter, at, from, ready, pressed: arrow | null, over, led: arrow | null }. letter: the one that is due.
                                    led: the arrow that is taking him now

   Building
     floor.may({ arrows, centre })  what E does now. arrows: true, sockets answer, or [[from, letter]…], only these do, wherever he stands. centre: 'start' or 'final', the middle of a disc puts > or the second ring there, and
                                    takes it away again. null: nothing. In the beginning: { arrows: true, centre: null }
     An arrow that is missing is a tile with its letter at the rim of its disc, with a dashed piece and «?». E beside it takes its end, E anywhere on a
     disc lays it there, and then the tile is gone: the arrow lies there with its plate, as on paper. E on that plate lifts it again.
     floor.held                     null or { from, letter }: the end he has in his beak. Spots of the place itself want when: () => !floor.held, so that E only lays it. floor.over: the disc he stands on, or null
     floor.take(from, letter)  floor.lay(id)  floor.drop()      what E does, for a button. drop: «Άφησέ το», back to its socket
     A finger, or the free mouse, on the picture while it is seen from above: one of the spots, `ground`, tells src/main.js what lies there and where one stands to use it.
     floor.missing                  [[from, letter]…] arrows that are not there            floor.near()  the empty socket nearest to him, [from, letter] or null
     floor.clear()                  «Βγάλε όλα τα βέλη μου»: everything that is the player's comes off
     floor.start  floor.finals  floor.blamed                     as they are now
     floor.machine                  { alphabet, states: [ids], start, finals, moves } as it lies there now, for src/theory/automata.js
     floor.text()  floor.load(text) the player's pieces as one text, and back again, at once. What is broken or empty loads as nothing

   The lantern
     floor.lamp(id | null)          it stands there at once, or it is gone. floor.lit: where it is. It never stands in him: where he is on its disc, it stands beside
                                    him, on the side away from him, and goes there when he steps onto it
     await floor.roll(letter)       along the arrow of that letter → the disc, or null: there is no arrow, and it shakes at the socket
     await floor.run('baa', { from, each, fast })  puts it at from (the start) and reads the word → { word, at, yes, path: [ids], stuck: [from, letter] | null }
                                    each(letter, i, to): after every letter, may be async. fast: () => s.skipped, in a scene that is skipped. It lights the post
     floor.hurry()                  whatever moves is there at once

   Where things are, for the arrow of a goal, for sounds and for a camera: { x, y, z }, or null
     floor.where({ state: id } | { plate: [from, letter] } | { socket: [from, letter] } | { rail: [from, letter], k } | { post: true })
                                    socket: where the end of this arrow is taken hold of now. Its tile at the rim, or its plate once it is laid
     floor.drawing                  { states, alphabet, r, turn } for createDrawing() or layout(): the same picture on paper, as whoever stands at face reads it
     floor.frame                    for game.frame(): the picture from which one reads it, made for the screen as it is at the moment it is asked for.
                                    All of the machine is in it, below the goal and above whoever speaks, and it stands still while he walks on the
                                    machine. If he walks out of the picture it goes with him, and comes back with him.
                                    floor.inside(x, z, m = 0)  is this on the floor? m: metres round it
   Asleep and awake
     floor.wake(true | false | null)  false: it lies there dull, and one only sees that something is there. true: its brass shines. null, as in the
                                    beginning: by itself, awake while he is on it or beside it, or its lantern is */
import { circle, turned } from '../../../engine/physics.js';
import { createHands } from './hands.js';
import { TAG, TILE, TINT, createLook } from './look.js';
import { RISE, createPlan } from './plan.js';

const SPEED = 7.5, ASIDE = 4.5;   /* the lantern, metres a second: along an arrow, and out of his way */
const HOP = 7.5, ON = .068;   /* the pigeon along an arrow, metres a second · how high a plate is under a foot */

export function createFloor(game, machine, { y = 0, yours = {}, post, see, on = {}, silent = false } = {}) {
  const plan = createPlan(machine, { y, post: post === undefined ? machine.post : post, see }), look = createLook(game, plan), { r, states, alphabet } = plan;
  const name = id => plan.state(id)?.name ?? id, key = (from, letter) => `${from} ${letter}`, same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const spot3 = (p, up) => { const w = plan.world(p.x, p.y); return { x: w.x, y: y + up, z: w.z }; };
  const tell = (what, ...a) => on[what]?.(...a), noise = (what, at, o) => { if (!silent) game.sound?.(what, { ...at && { x: at.x, z: at.z }, ...o }); };
  const later = [], after = secs => new Promise(done => later.push({ secs, done }));   /* seconds of the game, not of the clock on the wall */

  /* What is to be seen. The rest follows from what lies there and from what the player does. */
  const shown = { discs: true, names: true, rails: true, sockets: true, start: true, finals: true, plates: 'letter', post: true }, sides = new Map();
  let dims = new Set(), hint = null, blamed = null, lamp = null, far = 0, near = null, hero = { x: 0, z: 0 }, drawn = '', still = true, unrolled = 0, led = null, wake = null, trodden = null;

  /* ---------- Along an arrow: two hops, and the plate between them reads the letter. Nothing he presses meanwhile changes where he lands ---------- */
  function lead(arrow, from) {
    const h = game.hero, w = plan.rails(hands.moves).find(o => o.from === arrow.from && o.letters.includes(arrow.letter)), end = w && plan.land(arrow.from, arrow.to);
    if (!end) return void hands.lost(arrow);
    const hop = (p, up, arc) => { const to = spot3(p, up), d = Math.hypot(to.x - h.x, to.z - h.z); h.face(to.x, to.z); return h.fly(to, Math.max(.2, Math.min(.55, d / HOP)), { arc: arc + d * .06 }); };
    led = { arrow, pts: w.pts, length: w.length };
    (async () => {
      if (from === 'foot') { if (!await hop(w.plates[arrow.letter], ON, .26)) return; hands.tread(arrow); await after(.1); }
      if (await hop(end, RISE, .3)) hands.arrive(arrow);
    })().finally(() => { if (led?.arrow === arrow) led = null; hands.lost(arrow); });
  }
  /** How far along a line the point of it is that is nearest to p, in metres. */
  function reached(pts, p) {
    let best = 0, min = Infinity, s = 0;
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) || 1, t = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / l / l)), d = Math.hypot(p.x - ax - (bx - ax) * t, p.y - ay - (by - ay) * t); if (d < min) { min = d; best = s + l * t; } s += l; }
    return best;
  }

  /* ---------- What the hands do, as one sees and hears it ---------- */
  const at = (from, letter) => where({ socket: [from, letter] }) ?? where({ state: from });
  const hands = createHands(machine, { plan, yours, lead: game.hero?.fly ? lead : null, on: {
    changed() { drawn = ''; },
    take(e) { if (same(blamed?.arrow, [e.from, e.letter])) blamed = null; unrolled = 0; noise(e.lifted ? 'lift' : 'unplug', at(e.from, e.letter)); tell('take', e); },
    lay(e) { noise(`lay-${e.letter}`, where({ state: e.to })); const d = look.discs.get(e.to); if (d) d.wave = 0; tell('lay', e); },   /* the disc it has found answers */
    drop(e) { noise('back', at(e.from, e.letter)); tell('drop', e); },
    start(id) { if (blamed?.start) blamed = null; noise(id ? 'mark' : 'unmark'); tell('start', id); },
    final(id, yes) { if (blamed?.final === id) blamed = null; noise(yes ? 'mark' : 'unmark'); tell('final', id, yes); },
    ready(id) { look.post.light = null; tell('ready', id); },
    press(e) { look.post.light = null; noise(e.letter, where({ plate: [e.from, e.letter] })); tell('press', e); },
    back(e) { tell('back', e); },
    step(e) { tell('step', e); },
    end(e) { look.post.light = e.yes ? 'yes' : 'no'; noise(e.yes ? 'yes' : 'no', null, { delay: .45 }); tell('end', e); },
    wrong(e) { const p = e.kind !== 'disc' && e.arrow && look.plates.get(key(e.arrow.from, e.arrow.letter)); if (p) p.shake = 1; noise('stuck'); tell('wrong', e); }
  } });

  /* ---------- Where things are ---------- */
  function where({ state, plate, socket, rail, k = .5, post: top } = {}) {
    if (top) return plan.post && spot3(plan.post, plan.post.tall + .5);
    if (state) return plan.state(state) ? spot3(plan.state(state), 1.1) : null;
    if (socket && !hands.to(...socket)) { const s = plan.socket(...socket); return s && spot3(s, .75); }
    const [from, letter] = plate ?? rail ?? socket ?? [], w = plan.rails(hands.moves).find(w => w.from === from && w.letters.includes(letter));
    if (!w) return null;
    if (plate || socket) return spot3(w.plates[letter], .6);
    const n = Math.max(0, Math.min(1, k)) * w.length;
    let s = 0;
    for (let i = 1; i < w.pts.length; i++) { const [a, b] = [w.pts[i - 1], w.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s + l >= n - 1e-9) { const t = l ? (n - s) / l : 0; return spot3({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t }, .1); } s += l; }
    return null;
  }

  /* ---------- What E does ---------- */
  const allows = (from, letter) => { const a = hands.allowed.arrows; return Array.isArray(a) ? a.some(([p, l]) => p === from && l === letter) : !!a; };
  const open = (from, letter) => shown.sockets && shown.discs && allows(from, letter) && !hands.held && hands.isMine(from, letter), spots = [];
  /* Where the end of each of his arrows is taken hold of: its tile at the rim, or its plate when it lies. */
  const grips = new Map(), grip = (from, letter) => grips.get(key(from, letter)) ?? where({ socket: [from, letter] });
  const beside = () => hands.mine.some(([p, l]) => { const g = grip(p, l); return open(p, l) && Math.hypot(g.x - hero.x, g.z - hero.z) < .8; });
  /* The patch where it answers: halfway to the next one that answers too, and no more than ROOMY. On the picture he stands before whatever is a step behind him, so it lies a little to the side of whoever
     looks at the drawing: once a player stood on the letter, as he saw it, was 1.2 m from it, and no E came. */
  const ROOMY = 1.7, look0 = machine.face ?? 0, patch = (from, letter) => {
    const g = grip(from, letter); let w = ROOMY; for (const [p, l] of hands.mine) if ((p !== from || l !== letter) && open(p, l)) { const o = grip(p, l); w = Math.min(w, Math.hypot(o.x - g.x, o.z - g.z) - .2); }
    w = Math.max(.6, w); const k = (w - .6) * .4; return { x: g.x - Math.sin(look0) * k, z: g.z - Math.cos(look0) * k, w };
  };
  for (const [from, letter] of hands.mine) {
    spots.push({ id: `${machine.id ?? 'floor'}-${from}-${letter}`, get x() { return patch(from, letter).x; }, get z() { return patch(from, letter).z; }, y, get w() { return patch(from, letter).w; }, get d() { return patch(from, letter).w; }, reach: .85, verb: () => hands.to(from, letter) ? 'Σήκωσε' : 'Πιάσε', title: () => `Βέλος ${letter} · ${name(from)}`, when: () => open(from, letter), do: () => { hands.take(from, letter); } });
  }
  /* The whole disc answers, wherever he stands on it and wherever he looks. */
  for (const q of states) {
    const w = plan.world(q.x, q.y);
    spots.push({ id: `${machine.id ?? 'floor'}-${q.id}`, x: w.x, z: w.z, y, w: 2 * r, d: 2 * r, reach: .2, verb: 'Βάλε εδώ', title: () => `Βέλος ${hands.held?.letter ?? ''} · ${name(q.id)}`, when: () => hands.ready && hands.over === q.id, do: () => { hands.lay(q.id); } });
    for (const what of ['start', 'final']) if (yours[what === 'start' ? 'start' : 'finals']) {
      const there = () => what === 'start' ? hands.start === q.id : hands.finals.includes(q.id);
      spots.push({ id: `${machine.id ?? 'floor'}-${q.id}-${what}`, x: w.x, z: w.z, y, w: 2 * r, d: 2 * r, reach: .2, verb: () => there() ? 'Βγάλε' : 'Βάλε', title: () => `${what === 'start' ? 'Αρχική >' : 'Διπλός κύκλος'} · ${name(q.id)}`, when: () => hands.allowed.centre === what && !hands.held && shown.discs && hands.over === q.id && !beside(), do: () => { hands.put(what, q.id); } });
    }
  }

  /* What is under this point of the ground, for whoever points at it: { x, z, spots }, where he goes and what may answer there. A plate first: it is small, and lies on
     the rim of its disc. A disc with the plate of its name, and he stands where he was pointed to, clear of the rim. Whoever holds an arrow means the disc. */
  const own = new Map(spots.map(s => [s.id, s])), of = (...id) => own.get([machine.id ?? 'floor', ...id].join('-'));
  function pointed(x, z) {
    const p = plan.page(x, z), near = (q, by) => Math.hypot(q.x - p.x, q.y - p.y) < by, on = shown.plates !== 'none' || hands.mine.length;
    if (!hands.held && on) {
      let best = null, min = 1;
      for (const [q, l] of hands.mine) { const g = grip(q, l), d = Math.hypot(g.x - x, g.z - z); if (d < min) { min = d; best = { x: g.x, z: g.z, spots: [of(q, l)] }; } }
      if (best) return best;
      const w = hands.reading && plan.rails(hands.moves).flatMap(w => Object.values(w.plates)).filter(c => near(c, .8)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (w) return { ...plan.world(w.x, w.y), spots: [] };
    }
    const q = states.find(q => near(q, r + .35) || (b => b && Math.abs(b.x - p.x) < b.w / 2 && Math.abs(b.y - p.y) < b.h / 2)(plan.label(q.id)));
    if (!q) return null;
    const d = Math.hypot(p.x - q.x, p.y - q.y), k = Math.min(1, r * .55 / (d || 1));
    return { ...plan.world(q.x + (p.x - q.x) * k, q.y + (p.y - q.y) * k), spots: [of(q.id), of(q.id, 'start'), of(q.id, 'final')].filter(Boolean) };
  }
  const c0 = plan.world(plan.box.x, plan.box.y);
  for (const s of spots) s.floor = true;
  spots.push({ id: `${machine.id ?? 'floor'}-ground`, x: c0.x, z: c0.z, y, w: 0, d: 0, reach: 0, verb: '', title: '', when: () => false, do() {}, floor: true, ground: { y: y + RISE, inside: (x, z, m) => plan.inside(x, z, m), pointed } });

  /* ---------- The lantern ---------- */
  let going = null, chair = null;   /* going: { pts, s, long, done } or { rest, done }. chair: where on its disc it stands, on the page */
  function stand(id, at = null) { going?.done(); going = null; lamp = plan.state(id) ? id : null; look.lantern.moving = false; look.lantern.on = !!lamp; chair = lamp ? at ?? seat(lamp) : null; if (chair) { look.lantern.x = chair.x; look.lantern.z = chair.y; } }
  /** Its place on a disc: behind the middle, as on paper. If he is on it, the place that is furthest from him for the eye, which looks down on the floor from the front: he is so tall that
      on the page he reaches BACK upwards, and it reaches FRONT, and his beak goes further to one side than his wings (WING, BEAK). Never on the tile of an arrow that is not
      laid yet. now: where it stands already, and stays while that is free. */
  const WING = .78, BEAK = .32, BACK = 1.45, FRONT = 1.1, ROUND = Array.from({ length: 16 }, (_, i) => [Math.sin(i * Math.PI / 8), -Math.cos(i * Math.PI / 8)]);
  function seat(id, now = null) {
    const q = plan.state(id), home = plan.seat(id), p = plan.page(hero.x, hero.z);
    if (Math.hypot(p.x - q.x, p.y - q.y) > r + .3) return now ?? home;
    const looks = plan.page(hero.x + Math.sin(hero.yaw ?? 0), hero.z + Math.cos(hero.yaw ?? 0)).x - p.x, tiles = hands.missing.filter(([from]) => from === id).map(([, l]) => plan.socket(id, l));
    const free = c => {
      if (tiles.some(t => Math.max(Math.abs(t.x - c.x), Math.abs(t.y - c.y)) < .7)) return 0;
      const dx = c.x - p.x, dy = c.y - p.y;
      return Math.min(1.8, Math.max(Math.abs(dx) / (WING + BEAK * Math.max(0, looks * Math.sign(dx))), dy < 0 ? -dy / BACK : dy / FRONT));
    }, from = now ?? home;
    if (free(from) >= 1) return from;
    return ROUND.map(([x, y]) => ({ x: q.x + x * r * .66, y: q.y + y * r * .66 })).map(c => ({ c, n: free(c) - .05 * Math.hypot(c.x - from.x, c.y - from.y) })).reduce((a, b) => b.n > a.n ? b : a).c;
  }
  const rest = secs => new Promise(done => { going = { rest: secs, done }; });
  async function roll(letter, fast = false) {
    if (!lamp) return null;
    going?.done(); going = null;
    const from = lamp, to = hands.to(from, letter);
    if (!to) { look.lantern.no = 1; noise('stuck', where({ state: from })); tell('stay', from, letter); if (!fast) await rest(.5); return null; }
    const arrow = { from, letter, to }, end = seat(to), way = [[look.lantern.x, look.lantern.z], ...plan.path(from, to).slice(1, -1), [end.x, end.y]], long = way.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0);
    tell('roll', arrow);
    if (!fast) {
      noise('roll', where({ rail: [from, letter] }));
      lit = [from, letter]; look.lantern.moving = true; lamp = null;
      await new Promise(done => { going = { pts: way, s: 0, long, speed: Math.max(SPEED * plan.s, long / 1.5), done }; });
      lit = null;
    }
    going = null; stand(to, fast ? null : end);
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
    for (const [from, letter] of hands.mine) { const s = look.socket(from, letter), held = hands.held?.from === from && hands.held.letter === letter; s.to = hands.to(from, letter); s.empty = !s.to && !held; grips.delete(key(from, letter)); grips.set(key(from, letter), where({ socket: [from, letter] })); }
  }
  function dress(time) {
    const R = hands.reading, held = hands.held, focus = R?.ready && !(R.over && !R.free) ? R.at : null, blink = .5 + .5 * Math.sin(time * 6.5), pressed = R?.pressed ?? R?.led ?? (lit && { from: lit[0], letter: lit[1] });
    const feet = (hero.y ?? y) < y + RISE + .1 && !led ? hands.over : null;
    if (feet !== trodden) { trodden = feet; if (feet) noise('disc', where({ state: feet }), R ? {} : { gain: .5 }); }
    const soft = (from, letter) => dims.has(key(from, letter)), touch = held || !hands.allowed.arrows ? null : hands.mine.find(([p, l]) => { const g = grip(p, l); return hands.to(p, l) && allows(p, l) && Math.hypot(g.x - hero.x, g.z - hero.z) < .9; }) ?? null;
    for (const d of look.discs.values()) {
      d.on = shown.discs; d.named = shown.names; d.twice = shown.finals && hands.finals.includes(d.id); d.gold = blamed?.final === d.id ? TINT.bad : TINT.brass; d.trod = feet === d.id;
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
      w.on = shown.rails && shown.discs; w.dim = off ? 1 : away ? .8 : 0; w.run = off || away ? 0 : 1; w.glow = TINT.hot; w.much = 0; w.flow = 0; w.light = null;
      /* The arrow that is being read: light runs along its groove, and a lamp goes with whoever is on it. */
      if (pressed && w.from === pressed.from && w.letters.includes(pressed.letter)) { w.glow = '#fff3a0'; w.much = .9; w.dim = 0; w.run = w.flow = 1; if (led) w.light = reached(led.pts, plan.page(hero.x, hero.z)); }
      /* Whoever stands at the plate of an arrow of his sees which one E would lift. */
      if (touch && w.from === touch[0] && w.letters.includes(touch[1])) w.much = .8;
      const h = hint?.arrow; if (h && w.from === h[0] && w.letters.includes(h[1])) { w.much = blink; w.dim = 0; w.run = w.flow = 1; }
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
      s.on = shown.sockets && shown.discs; s.lit = h || !held && (Array.isArray(hands.allowed.arrows) ? allows(s.from, s.letter) : first && hands.allowed.arrows) ? .72 + .28 * blink : .3;
      s.glow = same(blamed?.arrow, [s.from, s.letter]) ? '#ff6a50' : mine || h && blink > .5 || same(touch, [s.from, s.letter]) ? '#ffe98a' : null; s.dim = 0;
    }
    look.post.on = shown.post; look.awake = wake ?? (far < 2.5 || !!lamp || !!going);
  }
  /** Is the picture of the moment the one of this floor? Then its middle is where the camera looks. */
  const ours = c => { const e = c.matrixWorld.elements, { about: a, up } = plan.frame, dx = a.x - e[12], dy = y + up - e[13], dz = a.z - e[14], l = Math.hypot(dx, dy, dz) || 1; return -(e[8] * dx + e[9] * dy + e[10] * dz) / l > .9995; };
  /* What the place has hung up at the top (game.panel): the question, the word that is read. Nothing of the machine lies behind it. Once it was there the
     room is kept until he goes away, or the picture would move with every word. While it is still on its way to its place it does not count. In halves
     of the screen, −1 to 1. */
  let strip = null, asked = 0, hung = '';
  function hangs() {
    const b = globalThis.document?.querySelector('.panel.on')?.firstElementChild?.getBoundingClientRect(), W = globalThis.innerWidth, H = globalThis.innerHeight;
    const was = hung; hung = b?.width && b.bottom < H / 2 ? `${b.left | 0} ${b.bottom | 0} ${b.width | 0}` : '';
    if (!hung || hung !== was) return;
    const wide = b.width > W * .3, k = v => Math.ceil(v * 50) / 50, now = { x0: wide ? -1 : -k(-(b.left / W * 2 - 1) + .04), x1: wide ? 1 : k(b.right / W * 2 - 1 + .04), y1: k(b.bottom / H * 2 - 1 + .02) };
    strip = strip ? { x0: Math.min(strip.x0, now.x0), x1: Math.max(strip.x1, now.x1), y1: Math.max(strip.y1, now.y1) } : now;
  }
  /** On a phone on its side, and on a tablet: the band at the top where people talk, and the corners of the two thumbs, with what is pressed over the right one (play.css, «Over a
      machine»). In halves of the screen, from where the stick and the button lie when nobody holds them. null: another screen */
  let thumbs = null, shape = '';
  function corners() {
    const H = globalThis.innerHeight, W = globalThis.innerWidth, ui = globalThis.document?.getElementById?.('ui');
    if (ui?.dataset?.hands !== 'touch' || W <= H) return null;
    const box = q => ui.querySelector(q)?.getBoundingClientRect(), s = box('.stick:not(.held)'), j = box('.jump'), now = `${W} ${H}`, x = v => v / W * 2 - 1, y = v => v / H * 2 - 1;
    if (s?.width && j?.width || now !== shape) { shape = now; const l = s?.width ? s.right : 170, t = s?.width ? s.top : H - 160, r = j?.width ? j.right + 12 : W - 34, u = j?.width ? j.top : H - 124; thumbs = { top: y(H <= 480 ? 110 : 190), left: { x: x(l + 6), y: y(t - 4) }, right: { x: x(r - 126), y: y(u - 112) } }; }
    return thumbs;
  }
  const fitted = c => plan.fit(c.aspect, Math.tan(c.fov * Math.PI / 360), strip, corners());
  /** From the socket to his beak. On a disc: how it would lie if he let go of it here. The end he holds is heavy: it comes after him on a spring,
      swings past when he turns or stops, and settles. */
  const tip = { on: false, x: 0, y: 0, vx: 0, vy: 0 };
  function unroll(who, dt) {
    const h = hands.held;
    if (!h) { tip.on = false; return look.reel.set(null); }
    const s = plan.socket(h.from, h.letter), q = plan.state(h.from), p = plan.page(who.x, who.z);
    if (!tip.on) Object.assign(tip, { on: true, x: p.x, y: p.y, vx: 0, vy: 0 });
    for (let left = Math.min(dt, .1); left > 0; left -= .02) { const t = Math.min(left, .02); tip.vx += ((p.x - tip.x) * 110 - tip.vx * 9) * t; tip.vy += ((p.y - tip.y) * 110 - tip.vy * 9) * t; tip.x += tip.vx * t; tip.y += tip.vy * t; }
    if (hands.over) { const w = plan.way(h.from, hands.over); if (w) return look.reel.set(w.pts, true); }
    const out = Math.hypot(s.x - q.x, s.y - q.y), d = Math.hypot(tip.x - s.x, tip.y - s.y), b = Math.min(.9, d * .3), cx = s.x + (s.x - q.x) / out * b, cy = s.y + (s.y - q.y) / out * b;
    if (d < .5) return look.reel.set(null);
    if (Math.floor(d / 1.2) > unrolled) noise('reel', who); unrolled = Math.floor(d / 1.2);
    look.reel.set(Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t; return [u * u * s.x + 2 * u * t * cx + t * t * tip.x, u * u * s.y + 2 * u * t * cy + t * t * tip.y]; }));
  }
  function update(dt, time, who = hero) {
    hero = who;
    const c = plan.world(plan.box.x, plan.box.y);
    far = Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - Math.max(plan.box.w, plan.box.h) / 2);
    hands.feel(who.x, who.z, dt);
    /* The picture over it: for the screen as it is now, and with him if he walks out of it. */
    const lens = game.view?.camera;
    if (far > 9) strip = null;
    if (lens && far < 14) {
      if ((asked -= dt) < 0) { asked = .3; const was = ours(lens), f = plan.frame, { reach, pitch } = f, { x, y } = f.home; if (was) hangs(); fitted(lens); if (was && Math.abs(f.reach - reach) + Math.abs(f.pitch - pitch) + Math.hypot(f.home.x - x, f.home.y - y) > .15) game.frame?.(f, .6); }   /* a phone was turned, or something hangs over it now */
      plan.follow(who.x, who.z, dt);
    }
    for (const o of later.splice(0)) if ((o.secs -= dt) > 0) later.push(o); else o.done();
    if (going?.pts) {
      const g = going;
      g.s = Math.min(g.long, g.s + dt * g.speed);
      let s = g.s, i = 1;
      for (; i < g.pts.length - 1; i++) { const l = Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1]); if (s <= l) break; s -= l; }
      const [a, b] = [g.pts[i - 1], g.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      look.lantern.x = a[0] + (b[0] - a[0]) * Math.min(1, s / l); look.lantern.z = a[1] + (b[1] - a[1]) * Math.min(1, s / l);
      if (g.s >= g.long) g.done();
    } else if (going && (going.rest -= dt) <= 0) { const { done } = going; going = null; done(); }
    /* He has stepped onto its disc, or walks about there: it makes room for him. */
    if (lamp && !going?.pts) { chair = seat(lamp, chair); const L = look.lantern, dx = chair.x - L.x, dy = chair.y - L.z, d = Math.hypot(dx, dy), by = Math.min(d, dt * ASIDE); L.moving = d > .02; if (d > 1e-6) { L.x += dx / d * by; L.z += dy / d * by; } }
    near = closest();
    lie(); bed(); dress(time); unroll(who, dt); look.update(dt, time, far);
    if (still) { still = false; look.now(); }
  }
  function closest() {
    let best = null, min = Infinity;
    for (const [from, letter] of hands.missing) { const s = plan.socket(from, letter), p = plan.page(hero.x, hero.z), d = Math.hypot(p.x - s.x, p.y - s.y) - (near && same(near, [from, letter]) ? .4 : 0); if (d < min) { min = d; best = [from, letter]; } }
    return best;
  }

  const solids = states.map(q => { const w = plan.world(q.x, q.y); return circle(w.x, w.z, r, y, y + RISE, { cam: false, tag: 'disc' }); });
  if (plan.post) { const w = plan.world(plan.post.x, plan.post.y); solids.push(circle(w.x, w.z, .22, y, y + plan.post.tall, { cam: false, tag: 'post' }));
    /* and its board, 1.46 m wide, which leans back at the tolls */
    const { face, tall, tilt = 0 } = plan.post, lean = Math.sin(tilt) * tall; solids.push(turned(w.x - Math.sin(face) * lean / 2, w.z - Math.cos(face) * lean / 2, 1.46, .3 + lean, face, y + Math.max(.3, tall - 1.5), y + tall, { cam: false, tag: 'post' })); }
  /* Whatever stands a hand high is a step: the plates with the names, those of the arrows as high as they are under a foot, the tiles of the sockets. Otherwise
     he stands in them up to his laces, and his shadow lies under them. They come and go and give way to an arrow, and so do the steps. */
  const steps = new Map(states.flatMap(q => [q.id, ...alphabet.flatMap(l => [key(q.id, l), `socket ${key(q.id, l)}`])]).map(k => [k, turned(0, 0, 1, 1, 0, y, y, { cam: false, tag: 'plate' })])); let bedded = '';
  solids.push(...steps.values());
  function bed() {
    const now = `${drawn} ${JSON.stringify(shown)} ${[...sides]}`; if (now === bedded) return; bedded = now;
    const there = new Map(), list = plan.rails(hands.moves), { size } = plan, put = (k, { x, y: v }, w, h, high) => { const p = plan.world(x, v), s = turned(p.x, p.z, w, h, plan.face - Math.PI, y, y + high); there.set(k, s); };
    if (shown.discs && shown.names) for (const [id, b] of plan.tags(list)) put(id, b, b.w, b.h, TAG);
    if (shown.discs && shown.rails) for (const w of list) for (const l of w.letters) if ((sides.get(key(w.from, l)) ?? shown.plates) !== 'none') put(key(w.from, l), w.plates[l], size.plate, size.plate, ON);
    if (shown.discs && shown.sockets) for (const [from, l] of hands.mine) if (!hands.to(from, l) && plan.socket(from, l)) put(`socket ${key(from, l)}`, plan.socket(from, l), size.socket, size.socket, TILE);
    for (const [k, s] of steps) if (there.has(k)) Object.assign(s, there.get(k)); else s.y1 = y;
    if (game.place?.world) game.place.world.grid = null;
  }
  /* pins: the board beside its lamps, as soon as the first word hangs there */
  const pins = [];
  if (plan.post) { const { face } = plan.post, w = plan.world(plan.post.x, plan.post.y); for (const d of [.95, 1.5, 2.05]) pins.push(circle(w.x + Math.cos(face) * d, w.z - Math.sin(face) * d, .24, -1e6, -1e6, { cam: false, tag: 'post' })); solids.push(...pins); }
  const me = {
    group: look.group, solids, spots, plan, update,
    /* seen */
    show(o, { now = false } = {}) { Object.assign(shown, o); if (o.plates) sides.clear(); still ||= now; return me; },
    plate(from, letter, side) { if (sides.get(key(from, letter)) !== side) { if ((sides.get(key(from, letter)) ?? shown.plates) !== side && side === 'letter') noise('flip', where({ plate: [from, letter] })); sides.set(key(from, letter), side); } return me; },
    dim(which) { dims = new Set(which === true ? states.flatMap(q => alphabet.map(l => key(q.id, l))) : Array.isArray(which) ? which.map(k => key(...k)) : []); return me; },
    dull: (from, letter) => wake === false || dims.has(key(from, letter)),
    shine(from, letter) { for (const w of look.rails.values()) if (w.from === from && w.letters.includes(letter)) { w.shine = -1; noise('shine', where({ plate: [from, letter] })); } return me; },
    hint(o) { hint = o ?? null; return me; },
    blame(o) { if (o && JSON.stringify(o) !== JSON.stringify(blamed)) noise('blame', o.arrow ? at(...o.arrow) : where({ state: o.state ?? o.final ?? o.start })); blamed = o ?? null; return me; },
    name(id, words) { const d = look.discs.get(id); if (d && d.words !== words) { d.words = words; d.paint(); } return me; },
    sand(k) { look.sand(k); return me; },
    light(what) { look.post.light = what ?? null; return me; },
    sign(text) { look.post.sign(text ?? null); return me; }, hang(word) { look.post.hang(word); for (const s of pins) { s.y0 = y + plan.post.tall - 1.4; s.y1 = y + plan.post.tall; } return me; },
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
    hurry() { const g = going; going = null; g?.done(); for (const o of later.splice(0)) o.done(); still = true; return me; },
    /** true: its brass shines. false: it lies there dull, and one only sees that something is there. null: by itself, when he is on it or beside it. */
    wake(yes = null) { wake = yes; return me; },
    /* where */
    where, inside: plan.inside, drawing: plan.drawing,
    /* The picture stands still over the machine while he walks on it: all of it is in the picture, and he is, wherever he stands. He can still turn it. */
    get frame() { const c = game.view?.camera; return c ? fitted(c) : plan.frame; }
  };
  return me;
}
