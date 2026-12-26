/* An automaton on the ground whose circles the player finds. Two of them, and which one it is the machine says: with a start it is the first.

   1. HE FINDS A CIRCLE WITH AN ARROW IN HIS HAND (docs/places/plain.md, the signal of the station). One circle is there, and round it empty places. He takes an arrow and lays
      it on a circle that is there, or on an empty place: there a new circle comes up, with its name and the arrow on it. One movement, one sound, one event.
      Below it is a floor, so whatever floor.js promises holds here too: hint blame light sign lamp roll run hurry may show where inside frame held over missing near take
      lay drop clear text load start finals machine, a finger on the picture, the steps, the lantern that makes room for him. What is its own:

     const d = createDiscs(game, { id, face, r, places: [{ id, name, x, y, loop }], alphabet, start, rows: 2 }, { y: 1, words, post, on, silent });   scene.add(d.group), solids, spots, update
       places   x, y are x, z of the world. start: the id of the one that is there from the beginning, with its name. More of the others than are needed, so that their
                number says nothing. The ready ones of the plain: floor-plain.js
       With rest as a fourth argument, await createDiscs for a drawing with a start. He can go on playing while it is made.
       passes: false    no line of wagons behind the drawing, no train methods
       words    (id, { from, letter }) => 'Με φορτίο'    what the circle is called that has just come up there
       on       take({ from, letter, lifted })  lay({ from, letter, to, fresh })  drop({ from, letter })  final(id, yes)  roll(e)  stay(from, letter)
                fresh: true: the circle came up for this arrow. Whether that was right is for the place to say
     d.sink(id)                   the circle goes down again and the arrow is back in its socket → [[from, letter]…]. After that d.take(from, letter) puts it into his beak again
     await d.passes('b')          a small wagon with this letter rolls past the far edge of the drawing, to the left for whoever reads it (discs-wagon.js)
     await d.train('bba')         a small train with its engine comes and stands there, or goes past an eye wagon by wagon: d.train(word, { eye, each, fast }).  await d.goes(yes)  away with it.
                                  d.blames(i)  d.lights(i)  this wagon is red, or bright.  d.small  its word, or null. All of it: discs-wagon.js
     d.hint({ states: [ids] })    several of them blink, also those that are still empty
     d.write(from, letter, to)    an arrow that lays itself
     d.close(yes, { now })        the empty places that are left are closed, once the drawing is whole. false: they are open again
     d.laid  [ids] that are up    d.words(id)    d.find('Με φορτίο') → its id, or null    d.down  [ids] of the empty places that are open now

   2. THE VILLAGE, switched off (docs/places/village.md, 3). There are six places, each with its disc sunk into the
   ground, dull and without sockets. E on one brings it up: from then on it is a state, with a socket for every letter. On the rim of one that is up is a handle that
   sends it down again, and its arrows with it. Everything else is as on any floor: plan.js says where things are, hands.js what is held and laid,
   look.js how it looks, and what is not told here is told in floor.js. No word of a machine is walked here: the lantern reads.

     const d = createDiscs(game, { id, face, r, places: [{ id, x, y, loop }], alphabet }, { y: 1, post, cable, written, on, silent });   scene.add(d.group)
     world.solids.push(...d.solids);  spots: [...d.spots]  d.update(dt, time, who) in every frame
       places   x, y are x, z of the world. More of them than are needed, so that their number says nothing
       written  { id: words }  what stands on a disc from the beginning, readable while it is down. Else it is blank and gets its words when it comes up
       words    (id) => words | null | undefined    asked when E brings a disc up. null: not this one, it comes up a little and falls back, and on.refused(id) is told
       cable    { x, y, z } where the one wire of the post goes to. d.wire(false): it has fallen
       on       disc(id, up)  refused(id)  take(e)  lay(e)  drop(e)  start(id)  final(id, yes)  roll(e)  stay(from, letter)
     d.laid [ids]   d.put(id, words)  d.pull(id)   as the hands do it     d.words(id)
     d.may({ discs, arrows, centre } | null)   what E does now. discs: circles go up and down. arrows, centre: as in floor.js
     d.write(from, letter, to)      an arrow that lays itself                 d.flip()  all of them turn over: blank, down, and nothing is laid
     d.missing                      only of the discs that are up             d.machine  { alphabet, states, start, finals, moves } of those that are up
     d.count(id)                    how many arrows go when this disc goes
     d.text() d.load(text)          all of it as one text, with what is written on the discs
     d.blame({ arrow } | { start } | { final } | { state, arrows: [[from, letter]…] } | null)   red. The arrows beside a state blink
     d.hint({ state } | { states: [ids] } | { socket } | null)
     lamp roll run hurry light sign show sand hang where inside frame drawing held over near start finals drop clear   as in floor.js */
import { statue } from '../../../engine/statue.js';
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { circle } from '../../../engine/physics.js';
import { INK } from '../../../engine/ink.js';
import { pipe } from '../../../world/kit.js';
import { steps } from '../../../engine/steps.js';
import { SENTENCES, buildFloor } from './floor.js';
import { createHands } from './hands.js';
import { TINT, createLook } from './look.js';
import { RISE, createPlan } from './plan.js';
import { createPass } from './discs-wagon.js';
import { C, ease, moving } from './tools.js';

const SPEED = 7.5, D = Math.PI / 180, APART = 64;
const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

export const createDiscs = (game, machine, o, rest) => machine.start ? steps(finding(game, machine, o), rest) : village(game, machine, o);

function* finding(game, { places, ...machine }, { y = 0, words = null, on = {}, post, see = [], passes = true, silent = false, ...more } = {}) {
  const states = places.map(p => ({ ...p, name: p.name ?? ' ', wide: p.wide ?? 6 })), down = places.filter(p => p.id !== machine.start).map(p => p.id), miss = places.flatMap(p => machine.alphabet.map(l => [p.id, l]));
  const f = yield* buildFloor(game, { ...machine, states, down, finds: true, passes, miss, moves: [], finals: [] }, { y, post, see, words, says: SENTENCES, yours: { finals: true }, on, silent, ...more });
  const pass = passes && createPass(game, f.plan, { silent }), group = new THREE.Group();
  group.add(f.group); if (pass) group.add(pass.group);
  const own = Object.create(f, {
    group: { value: group }, laid: { get: () => places.map(p => p.id).filter(f.there) }, small: { get: () => pass?.small },
    update: { value(dt, time, who) { f.update(dt, time, who); if (pass) pass.update(dt); } }, hurry: { value() { if (pass) pass.hurry(); f.hurry(); return own; } }
  });
  return Object.assign(own, {
    ...pass && { passes: letter => pass.passes(letter), train: pass.train, goes: pass.goes, blames: pass.blames, lights: pass.lights },
    write(from, letter, to) { f.wire([[from, letter, to]]); if (!silent) game.sound?.(`lay-${letter}`, f.where({ state: to })); return own; },
    close(yes = true, { now = false } = {}) { f.show({ dents: !yes }, { now }); return own; },
    find: text => own.laid.find(id => f.words(id) === text) ?? null
  });
}

function village(game, { id: name = 'discs', face = Math.PI, r = 1.2, places, alphabet }, { y = 0, post, cable = null, written = {}, words: ask = null, on = {}, silent = false } = {}) {
  const machine = { id: name, face, r, alphabet, states: places.map(p => ({ ...p, name: ' ' })), moves: [], finals: [], miss: places.flatMap(p => alphabet.map(l => [p.id, l])) };
  const plan = createPlan(machine, { y, post }), look = createLook(game, plan), { states } = plan, ids = states.map(q => q.id);
  const key = (from, letter) => `${from} ${letter}`, same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const spot3 = (p, up) => { const w = plan.world(p.x, p.y); return { x: w.x, y: y + up, z: w.z }; };
  const tell = (what, ...a) => { if (!mute) on[what]?.(...a); }, noise = (what, at, o) => { if (!silent && !mute) game.sound?.(what, { ...at && { x: at.x, z: at.z }, ...o }); };
  const up = new Set(), text = new Map(Object.entries(written)), shown = { post: true, floor: true };
  let mute = false, allowed = { discs: true, arrows: true, centre: null }, hint = null, blamed = null, lamp = null, lit = null, going = null, far = 0, near = null, hero = { x: 0, z: 0 }, drawn = '', still = true, unrolled = 0, turning = 0, flipped = null;

  const at = (from, letter) => where({ socket: [from, letter] });
  const hands = createHands(machine, { plan, yours: { start: true, finals: true }, on: {
    changed() { drawn = ''; },
    take(e) { if (same(blamed?.arrow, [e.from, e.letter])) blamed = null; unrolled = 0; noise(e.lifted ? 'lift' : 'unplug', at(e.from, e.letter)); tell('take', e); },
    lay(e) { noise(`lay-${e.letter}`, where({ state: e.to })); tell('lay', e); },
    drop(e) { noise('back', at(e.from, e.letter)); tell('drop', e); },
    start(id) { if (blamed?.start) blamed = null; noise(id ? 'mark' : 'unmark'); tell('start', id); },
    final(id, yes) { if (blamed?.final === id) blamed = null; noise(yes ? 'mark' : 'unmark'); tell('final', id, yes); }
  } });
  const quietly = f => { const was = mute; mute = true; try { f(); } finally { mute = was; } };
  const missing = () => hands.missing.filter(([p]) => up.has(p));

  /* ---------- Discs up and down ---------- */
  /** Where the handle of a disc is: on the rim, out of reach of its sockets, and as far from every arrow as that leaves room for. */
  const handles = new Map(states.map(q => {
    const busy = states.flatMap(o => o === q ? [] : [plan.way(q.id, o.id).out, plan.way(o.id, q.id).in]).concat(q.loop - 33, q.loop + 33, q.mark.deg), socks = Object.values(q.stubs);
    let best = null;
    for (let deg = 0; deg < 360; deg += 5) { const s = Math.min(...socks.map(d => apart(d, deg))), n = Math.min(s, APART) * 3 + Math.min(30, ...busy.map(d => apart(d, deg))) + (apart(deg, q.loop) < 33 ? -60 : 0); if (!best || n > best.n) best = { deg, n }; }
    return [q.id, { deg: best.deg, x: q.x + Math.sin(best.deg * D) * r, y: q.y - Math.cos(best.deg * D) * r }];
  }));
  function put(id, words = text.get(id)) {
    if (up.has(id) || !ids.includes(id) || hands.held) return false;
    up.add(id); if (words) text.set(id, words);
    const s = seats.get(id); s.v = 4.4; s.warm = 1; paint(id); drawn = '';
    noise('disc', where({ state: id })); noise('mark', where({ state: id }), { delay: .12 }); tell('disc', id, true);
    return true;
  }
  const count = id => hands.moves.filter(([p, , q]) => p === id || q === id).length;
  function pull(id) {
    if (!up.has(id) || hands.held) return false;
    quietly(() => { for (const [p, l, q] of hands.moves) if (p === id || q === id) { hands.take(p, l); hands.drop(); } if (hands.start === id) hands.put('start', id); if (hands.finals.includes(id)) hands.put('final', id); });
    up.delete(id); if (!(id in written)) text.delete(id); blamed = null; if (lamp === id) stand(null);
    drawn = ''; noise('back', where({ state: id })); noise('unmark', where({ state: id }), { delay: .1 }); tell('disc', id, false);
    return true;
  }
  function wanted(id) {
    const words = ask ? ask(id) : undefined;
    if (words === null) { seats.get(id).v = 2.6; noise('stuck'); return void tell('refused', id); }
    put(id, words ?? undefined);
  }

  /* ---------- What the ground looks like where a disc is down ---------- */
  const flatly = (g, tint, h, order) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: tint, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); m.position.y = h; m.renderOrder = order; look.group.add(m); return m; };
  const joined = make => { const list = states.map(q => make().rotateX(-Math.PI / 2).translate(q.x, 0, q.y)), pos = [], index = []; for (const g of list) { const n = pos.length / 3; pos.push(...g.attributes.position.array); index.push(...[...g.index.array].map(i => i + n)); g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); return g; };
  const sunk = [flatly(joined(() => new THREE.CircleGeometry(r * .94, 28)), '#cfae84', .006, 0), flatly(joined(() => new THREE.RingGeometry(r * .93, r + .03, 28)), '#7d5a4e', .008, 0), flatly(joined(() => new THREE.RingGeometry(r * .79, r * .82, 28)), '#b48f6b', .009, 0)];

  const seats = new Map(states.map(q => [q.id, { h: 0, v: 0, warm: 0, base: null }]));
  function paint(id) {
    const q = plan.state(id), d = look.discs.get(id), words = text.get(id) ?? '', s = seats.get(id);
    d.words = words; d.sign?.remove(); d.sign = null;
    if (!words) { d.sign = { show() {}, remove() {} }; s.sign = null; return; }
    /* A name is large. A sentence is broken into lines that fit into the round. */
    const many = words.includes(' '), w = r * (many ? 1.66 : 1.5), h = r * (many ? 1.24 : .62);
    /* As few lines as let it be written largest. */
    const parts = words.split(' · ').join('\n').split(/[ \n]/), broken = [1, 2, 3, 4].map(n => { const cap = Math.max(...parts.map(p => p.length), Math.ceil(words.length / n)), rows = []; for (const p of parts) if (rows.length && (rows.at(-1) + ' ' + p).length <= cap) rows[rows.length - 1] += ' ' + p; else rows.push(p); return { rows, size: Math.min(r * .4, w / (Math.max(...rows.map(t => t.length)) * .5), h / rows.length * .92) }; }).reduce((a, c) => c.size > a.size + .001 ? c : a);
    s.sign = game.writing({ on: look.group, face: 'up', look: Math.PI, fine: 150, ink: INK, at: { x: q.x, y: RISE, z: q.y + (many ? 0 : r * .16) }, w, h, draw: p => p.text(many ? broken.rows.join('\n') : words, w / 2, h / 2, { size: many ? broken.size : words.length < 5 ? r * .5 : r * .3, wide: w * .98 }) });
    s.base = s.sign.mesh.position.y; d.sign = { show() {}, remove() { s.sign.remove(); } };
  }
  for (const q of states) paint(q.id);

  /* ---------- Handles, and the wire of the post ---------- */
  const grips = new Map();
  for (const q of states) {
    const h = handles.get(q.id), g = moving([[pipe([[-.2, 0, 0, .035], [-.18, .17, 0, .035], [.18, .17, 0, .035], [.2, 0, 0, .035]], 5, [0, 0, 1, 1]), C.brass]], .02);
    g.position.set(h.x - Math.sin(h.deg * D) * .16, RISE, h.y + Math.cos(h.deg * D) * .16); g.rotation.y = -h.deg * D; g.visible = false; look.near.add(g); grips.set(q.id, g);
  }
  let wire = null;
  if (cable && plan.post) {
    const a = spot3(plan.post, plan.post.tall + .1), b = cable, pts = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * .45 - y, a.z + (b.z - a.z) * t, .03]; });
    const g = moving([[pipe(pts, 3, [0, 0, 1, 1]), '#43324a']], .01); g.position.set(-0, 0, -0); wire = { g, on: true, k: 1 };
    /* It is drawn in the metres of the world, so it takes back the turn of the group. */
    const back = new THREE.Group(); back.rotation.y = -look.group.rotation.y; back.add(g); look.group.add(back);
  }

  /* ---------- Where things are ---------- */
  function where({ state, socket, handle, post: top } = {}) {
    if (top) return plan.post && spot3(plan.post, plan.post.tall + .5);
    if (state) return plan.state(state) ? spot3(plan.state(state), 1.1) : null;
    if (handle) return handles.has(handle) ? spot3(handles.get(handle), .7) : null;
    if (socket) { const s = plan.socket(...socket); return s && spot3(s, .75); }
    return null;
  }

  /* ---------- What E does ---------- */
  const spots = [], full = id => text.get(id)?.length > 14 ? `«${text.get(id)}»` : text.get(id) ?? '', ready = () => shown.floor && !turning;
  for (const q of states) {
    const w = plan.world(q.x, q.y), id = `${name}-${q.id}`, h = handles.get(q.id), hw = plan.world(h.x, h.y), centre = { x: w.x, z: w.z, y };
    for (const l of alphabet) {
      const s = where({ socket: [q.id, l] });
      spots.push({ id: `${id}-${l}`, x: s.x, z: s.z, y, w: .4, d: .4, reach: .8, verb: () => hands.to(q.id, l) ? 'Σήκωσε' : 'Πιάσε', title: () => `Βέλος ${l} · ${full(q.id)}`, when: () => ready() && allowed.arrows && up.has(q.id) && !hands.held, do: () => { hands.take(q.id, l); } });
    }
    spots.push({ id: `${id}-lay`, ...centre, w: r, d: r, reach: r, verb: 'Βάλε εδώ', title: () => `Βέλος ${hands.held?.letter ?? ''} · ${full(q.id)}`, when: () => ready() && !!hands.held && hands.over === q.id && up.has(q.id), do: () => { hands.lay(q.id); } });
    spots.push({ id: `${id}-up`, ...centre, w: r, d: r, reach: r * .9, verb: 'Βάλε', title: () => q.id in written && text.has(q.id) ? `Κύκλος ${full(q.id)}` : 'Κύκλος', when: () => ready() && allowed.discs && !up.has(q.id) && !hands.held, do: () => wanted(q.id) });
    spots.push({ id: `${id}-down`, x: hw.x, z: hw.z, y, w: .3, d: .3, reach: .8, verb: 'Βγάλε', title: () => { const n = count(q.id); return `Κύκλος ${full(q.id)}${n ? n > 1 ? ` και τα ${n} βέλη του` : ' και το βέλος του' : ''}`; }, when: () => ready() && allowed.discs && up.has(q.id) && !hands.held, do: () => { pull(q.id); } });
    for (const what of ['start', 'final']) {
      const there = () => what === 'start' ? hands.start === q.id : hands.finals.includes(q.id);
      spots.push({ id: `${id}-${what}`, ...centre, w: .5, d: .5, reach: .85, verb: () => there() ? 'Βγάλε' : 'Βάλε', title: () => `${what === 'start' ? 'Αρχική >' : 'Διπλός κύκλος'} · ${full(q.id)}`, when: () => ready() && allowed.centre === what && up.has(q.id) && !hands.held, do: () => { hands.put(what, q.id); } });
    }
  }

  /* ---------- The lantern: as in floor.js ---------- */
  function stand(id) { going?.done(); going = null; lamp = up.has(id) ? id : null; look.lantern.moving = false; look.lantern.on = !!lamp; if (lamp) { const p = plan.seat(lamp); look.lantern.x = p.x; look.lantern.z = p.y; } }
  const rest = secs => new Promise(done => { going = { rest: secs, done }; });
  async function roll(letter, fast = false) {
    if (!lamp) return null;
    going?.done(); going = null;
    const from = lamp, to = hands.to(from, letter);
    if (!to) { look.lantern.no = 1; noise('stuck', where({ state: from })); tell('stay', from, letter); if (!fast) await rest(.5); return null; }
    const way = plan.path(from, to), long = way.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0);
    tell('roll', { from, letter, to });
    if (!fast) {
      noise('roll', at(from, letter)); lit = [from, letter]; look.lantern.moving = true; lamp = null;
      await new Promise(done => { going = { pts: way, s: 0, long, speed: Math.max(SPEED * plan.s, long / 1.5), done }; });
      lit = null;
    }
    going = null; stand(to); noise('disc', where({ state: to }));
    return to;
  }
  async function run(word, { from = hands.start, each, fast, end } = {}) {
    look.post.light = null; stand(from);
    const path = [lamp], quick = () => !!fast?.();
    if (!lamp) return { word, at: null, yes: false, path, stuck: null };
    if (!quick()) await rest(.45);
    let i = 0;
    for (const letter of word) {
      const now = lamp, to = await roll(letter, quick());
      if (!to) return { word, at: now, yes: false, path, stuck: [now, letter] };
      path.push(to); await each?.(letter, i++, to); if (!quick()) await rest(.2);
    }
    const yes = hands.finals.includes(lamp);
    if (end !== false) { look.post.light = yes ? 'yes' : 'no'; noise(yes ? 'yes' : 'no', null, { delay: quick() ? 0 : .1 }); }
    return { word, at: lamp, yes, path, stuck: null };
  }

  /* ---------- Every frame ---------- */
  for (const [from, letter] of hands.mine) look.socket(from, letter).wired = false;   /* the wire of a single socket: here the post has the only one */
  function lie() {
    const now = JSON.stringify([hands.moves, hands.held, [...up]]);
    if (now === drawn) return;
    drawn = now; look.set(plan.rails(hands.moves), still);
    for (const [from, letter] of hands.mine) { const s = look.socket(from, letter), held = hands.held?.from === from && hands.held.letter === letter; s.to = hands.to(from, letter); s.empty = up.has(from) && !s.to && !held; }
  }
  function dress(dt, time) {
    const held = hands.held, blink = .5 + .5 * Math.sin(time * 6.5), pressed = lit && { from: lit[0], letter: lit[1] };
    const touch = held || !allowed.arrows ? null : hands.mine.find(([p, l]) => { const s = plan.socket(p, l), q = plan.page(hero.x, hero.z); return hands.to(p, l) && Math.hypot(q.x - s.x, q.y - s.y) < .9; }) ?? null;
    if (turning) {
      const was = turning; turning = Math.max(0, turning - dt / .9);
      if (was > .5 && turning <= .5) { text.clear(); for (const id of ids) paint(id); }
      if (!turning) { flipped?.(); flipped = null; }
    }
    for (const d of look.discs.values()) {
      const s = seats.get(d.id), there = up.has(d.id), spin = turning ? (turning > .5 ? 1 - turning : -turning) * Math.PI : 0;
      /* It comes up like something heavy that a spring lets go, and settles. */
      const to = there ? RISE : -.02; s.v += ((to - s.h) * 190 - s.v * 17) * Math.min(dt, .03); s.h += s.v * Math.min(dt, .03); if (still) { s.h = to; s.v = 0; s.warm = 0; }
      if (!there && s.h < to) { s.h = to; s.v = 0; }
      s.warm = Math.max(0, s.warm - dt * .9);
      const high = turning ? RISE + Math.sin(turning * Math.PI) * .7 : s.h;
      d.on = shown.floor && (turning > 0 || there || s.h > 0); d.k = d.on ? 1 : 0; d.named = false; d.high = high; d.spin = spin; d.lift = high - RISE; d.hide = high <= .004;
      d.twice = there && hands.finals.includes(d.id); d.gold = blamed?.final === d.id ? TINT.bad : TINT.brass;
      let glow = null, much = 0;
      if (s.warm > 0) { glow = TINT.hot; much = s.warm * .7; }
      if (lamp === d.id) { glow = TINT.hot; much = .62; }
      if (there && held && hands.over === d.id) { glow = TINT.hot; much = .5 + .25 * blink; }
      if (hint?.state === d.id || hint?.states?.includes(d.id)) { glow = TINT.hot; much = .25 + .55 * blink; }
      if (blamed?.state === d.id || blamed?.final === d.id) { glow = TINT.bad; much = .55 + .25 * blink; }
      if (glow) d.glow = glow; d.much = much;
      const g = grips.get(d.id); g.visible = there && !turning && shown.floor && allowed.discs; g.position.y = Math.max(0, s.h) ;
    }
    const a = look.arms;
    a.on = shown.floor && !!hands.start; if (hands.start) a.id = hands.start; a.glow = blamed?.start ? TINT.bad : TINT.hot; a.much = blamed?.start ? 1 : 0;
    const red = (from, letter) => same(blamed?.arrow, [from, letter]) || blamed?.arrows?.some(a => same(a, [from, letter]));
    for (const w of look.rails.values()) {
      const p = pressed && w.from === pressed.from && w.letters.includes(pressed.letter), t = touch && w.from === touch[0] && w.letters.includes(touch[1]);
      w.on = shown.floor; w.dim = 0; w.run = 1; w.glow = TINT.hot; w.much = p ? .9 : t ? .8 : 0;
      if (w.letters.some(l => red(w.from, l))) { w.glow = TINT.bad; w.much = .35 + .65 * blink; }
    }
    for (const p of look.plates.values()) { p.on = shown.floor; p.side = 'letter'; p.glow = red(p.from, p.letter) ? '#ff8a70' : pressed && p.from === pressed.from && p.letter === pressed.letter || same(touch, [p.from, p.letter]) ? TINT.hot : null; p.dim = 0; }
    for (const s of look.sockets.values()) {
      const mine = held?.from === s.from && held.letter === s.letter, h = same(hint?.socket, [s.from, s.letter]), first = same(near, [s.from, s.letter]);
      s.on = shown.floor && up.has(s.from); s.lit = h || first && !held && allowed.arrows ? .72 + .28 * blink : .42;
      s.glow = red(s.from, s.letter) ? '#ff6a50' : mine || h && blink > .5 || same(touch, [s.from, s.letter]) ? '#ffe98a' : null; s.dim = 0;
    }
    look.post.on = shown.post;
    for (const m of sunk) m.visible = shown.floor;
    if (wire) { wire.k = ease(wire.k, wire.on ? 1 : 0, dt, 5); wire.g.visible = shown.post && wire.k > .03; wire.g.scale.y = Math.max(.02, wire.k); }
  }
  /** What look.js has just put in its place goes to the height it has here. */
  function settle() {
    for (const d of look.discs.values()) {
      const s = seats.get(d.id), up3 = Math.max(0, d.high);
      if (s.sign) { s.sign.show(shown.floor && !turning); s.sign.mesh.position.y = s.base - RISE + (up3 > .004 ? up3 : .012); s.sign.fade(up.has(d.id) ? 1 : .62); }
    }
  }
  function unroll(who) {
    const h = hands.held;
    if (!h) return look.reel.set(null);
    if (hands.over && up.has(hands.over)) { const w = plan.way(h.from, hands.over); if (w) return look.reel.set(w.pts, true); }
    const s = plan.socket(h.from, h.letter), q = plan.state(h.from), p = plan.page(who.x, who.z), out = Math.hypot(s.x - q.x, s.y - q.y), d = Math.hypot(p.x - s.x, p.y - s.y), b = Math.min(.9, d * .3), cx = s.x + (s.x - q.x) / out * b, cy = s.y + (s.y - q.y) / out * b;
    if (d < .5) return look.reel.set(null);
    if (Math.floor(d / 1.2) > unrolled) noise('reel', who); unrolled = Math.floor(d / 1.2);
    look.reel.set(Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t; return [u * u * s.x + 2 * u * t * cx + t * t * p.x, u * u * s.y + 2 * u * t * cy + t * t * p.y]; }));
  }
  function closest() {
    let best = null, min = Infinity;
    const p = plan.page(hero.x, hero.z);
    for (const [from, letter] of missing()) { const s = plan.socket(from, letter), d = Math.hypot(p.x - s.x, p.y - s.y) - (same(near, [from, letter]) ? .4 : 0); if (d < min) { min = d; best = [from, letter]; } }
    return best;
  }
  /* From 20 metres away a finished floor is 80 things to draw and a line on the ground: then it is one thing. It was not there at all, and sprang up as one came. */
  const afar = statue(look.group);
  function update(dt, time, who = hero) {
    afar(false);
    hero = who;
    const c = plan.world(plan.box.x, plan.box.y);
    far = Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - Math.max(plan.box.w, plan.box.h) / 2);
    hands.feel(who.x, who.z);
    if (going?.pts) {
      const g = going; g.s = Math.min(g.long, g.s + dt * g.speed);
      let s = g.s, i = 1;
      for (; i < g.pts.length - 1; i++) { const l = Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1]); if (s <= l) break; s -= l; }
      const [a, b] = [g.pts[i - 1], g.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      look.lantern.x = a[0] + (b[0] - a[0]) * Math.min(1, s / l); look.lantern.z = a[1] + (b[1] - a[1]) * Math.min(1, s / l);
      if (g.s >= g.long) g.done();
    } else if (going && (going.rest -= dt) <= 0) { const { done } = going; going = null; done(); }
    near = closest(); lie(); dress(dt, time); unroll(who); look.update(dt, time, far); settle();
    if (still) { still = false; look.now(); settle(); }
    if (far > 20 * detail.reach && !going) afar(true);
  }

  const solids = states.map(q => { const w = plan.world(q.x, q.y); return circle(w.x, w.z, r, y, y + RISE, { cam: false, tag: 'disc' }); });   /* seven centimetres: a step nobody notices */
  if (plan.post) { const w = plan.world(plan.post.x, plan.post.y); solids.push(circle(w.x, w.z, .22, y, y + plan.post.tall, { cam: false, tag: 'post' })); }
  function clear() { blamed = null; quietly(() => { hands.clear(); for (const id of [...up]) { up.delete(id); if (!(id in written)) text.delete(id); paint(id); } }); stand(null); drawn = ''; }
  const me = {
    group: look.group, solids, spots, plan, update, put, pull, count, id: name,
    get laid() { return ids.filter(id => up.has(id)); }, words: id => text.get(id) ?? null,
    write(from, letter, to) { quietly(() => { if (hands.held) hands.drop(); hands.take(from, letter); hands.lay(to); }); noise(`lay-${letter}`, where({ state: to })); return me; },
    /** Over they go. → a promise: they lie there, blank */
    flip() { clear(); for (const k in written) delete written[k]; turning = 1; noise('flip', where({ state: ids[1] })); noise('flip', where({ state: ids[4] }), { delay: .2 }); return new Promise(ok => { flipped = ok; }); },
    /** Blank at once, for whoever comes back later. */
    blank() { clear(); for (const k in written) delete written[k]; text.clear(); for (const id of ids) paint(id); still = true; return me; },
    show(o) { Object.assign(shown, o); return me; }, hint(o) { hint = o ?? null; return me; }, wire(yes) { if (wire) wire.on = !!yes; return me; },
    blame(o) { if (o && JSON.stringify(o) !== JSON.stringify(blamed)) noise('blame', o.arrow ? at(...o.arrow) : where({ state: o.state ?? o.final ?? o.start })); blamed = o ?? null; return me; }, get blamed() { return blamed; },
    sand(k) { look.sand(k); return me; }, light(what) { look.post.light = what ?? null; return me; }, sign(t) { look.post.sign(t ?? null); return me; }, hang(w) { look.post.hang(w); return me; },
    may(o) { allowed = o === null ? { discs: false, arrows: false, centre: null } : { ...allowed, ...o }; hands.may({ arrows: allowed.arrows, centre: allowed.centre }); return me; }, get allowed() { return allowed; },
    take: hands.take, lay: hands.lay, drop: hands.drop, mark: hands.put, clear() { clear(); return me; }, to: hands.to,
    text: () => JSON.stringify({ discs: ids.filter(id => up.has(id)).map(id => [id, text.get(id) ?? '']), ...JSON.parse(hands.text()) }),
    load(words) {
      let t = null; try { t = JSON.parse(words); } catch { /* a text that was cut off is no text */ }
      clear();
      quietly(() => {
        for (const d of Array.isArray(t?.discs) ? t.discs : []) if (Array.isArray(d) && ids.includes(d[0])) { up.add(d[0]); if (typeof d[1] === 'string' && d[1]) text.set(d[0], d[1]); }
        const ok = id => up.has(id);
        hands.load(JSON.stringify({ moves: (Array.isArray(t?.moves) ? t.moves : []).filter(m => Array.isArray(m) && ok(m[0]) && ok(m[2])), start: ok(t?.start) ? t.start : null, finals: (Array.isArray(t?.finals) ? t.finals : []).filter(ok) }));
      });
      for (const id of ids) paint(id); still = true; drawn = ''; return me;
    },
    get held() { return hands.held; }, get over() { return hands.over && up.has(hands.over) ? hands.over : null; }, get missing() { return missing(); }, get start() { return hands.start; }, get finals() { return hands.finals; }, near: closest,
    get machine() { return { alphabet: [...alphabet], states: me.laid, start: hands.start, finals: hands.finals, moves: hands.moves }; },
    lamp(id) { stand(id); return me; }, get lit() { return lamp; }, roll: letter => roll(letter), run, rest: hands.rest, hurry() { const g = going; going = null; g?.done(); still = true; return me; },
    where, inside: plan.inside, drawing: plan.drawing,
    frame: plan.frame
  };
  return me;
}
