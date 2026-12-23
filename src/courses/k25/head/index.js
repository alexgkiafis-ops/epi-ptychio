/* Inside a head: the moods of a door are discs over nothing, its knocks are bridges (docs/places/opening.md 2.5, 3.2 to 3.6).
   One place for every head. createPlace() makes only the air; start(from, { door }) builds the mind of that door, as far as the player has built it.

   WHO DOES WHAT. play.js: where things stand and what follows from what, without three.js. lines.js: every word that is read here.
   room.js: everything that is seen. dress() at the end is the only one that talks to it: it says «this reel is wanted» and never how that looks.

   THE BODY. In the near picture the pigeon is the thought. On a disc it walks freely up to the kerb, and leaning on the kerb where a bridge begins puts
   it on the bridge: there it goes along a rail. So there is nothing solid here but one floor, and nobody can fall who was not meant to.
   In the far one it flies from disc to disc with the jump, pulls bridges off their reels, ties them, hangs keys.

   THE QUEUE. tour() is the first visit to Voula: the player walks the words. serve() is every other minute: the words run by themselves, one mind at a time.
   Everything that takes time waits on clock, and leaving the head cuts all of it short. */
import { box } from '../../../engine/physics.js';
import { button, word as wordPiece } from '../../../ui/pieces.js';
import { DOORS } from '../doors/data.js';
import { built, hang, judge, machine, mine, note as noteOf, own, queue as allWords, roles, sign, step, text, tie } from '../doors/mind.js';
import { HEADS, SIGNS, VERBS } from './lines.js';
import { FACE, FEET, R, SLICES, STUB, aim, aside, comes, createClock, customer, keepIn, mouth, pace, plan, point, ride, rim, same, stand, steps, stub } from './play.js';
import { giant, stanchion } from '../doors/letters.js';
import { headRoom } from './room.js';

const upright = () => globalThis.innerWidth < globalThis.innerHeight;
const NORTH = Math.PI, SPEED = 5.75, FAR = 45, TOP = 2.5;
const NEAR_SHOT = { pitch: .35, reach: 5.5, yaw: NORTH }, FAR_SHOT = { from: { x: 0, y: 6.5, z: 9.5 }, at: { x: 0, y: .6, z: -3.5 }, across: 13.5 };
/* On a phone on its side the notice would lie over the left eye: everything goes a little to the right. */
const farShot = () => globalThis.innerHeight < 480 ? { ...FAR_SHOT, from: { ...FAR_SHOT.from, x: -1.8 }, at: { ...FAR_SHOT.at, x: -1.8 } } : FAR_SHOT;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* look: for the tests, who have no eyes. */
export function createPlace(game, look = { headRoom, giant, stanchion }) {
  const h = game.hero, view = look.headRoom(), scene = view.scene, clock = createClock();
  const floor = box(-16, 16, -16, 16, -.5, 0), world = { solids: [floor], floor: -30, surface: () => 'wood' };
  const store = () => game.shared ?? game.mem;
  const sound = (name, o) => game.sound(name, o);

  /* ---------- One head ---------- */
  let door, P, W, memo, m, room, id = null, labels = [];
  let visit = 0, version = 0, over = false, high = false, taught = false;   /* high: the picture from above. taught: has flown */
  let me, held, carried, task, want = { x: 0, z: 0 };            /* me: { air, on, idle }. held: what the beak has. task: a knock that waits for the player's feet */
  const thought = { x: 0, y: 0, z: 0, at: null };

  const mood = q => door.moods.find(x => x.id === q), parts = () => door.moods.flatMap(q => door.alphabet.map(l => [q.id, l]));
  let named = {};                                                 /* disc → the mood whose name it has: they may change places in the end */
  const name = q => mood(named[q] ?? q).name;
  const say = createMouth();

  function label(o) { const l = game.label({ far: FAR, ...o }); labels.push(l); return l; }

  function enter(which) {
    leaveBehind();
    id = which; door = DOORS[id]; P = plan(door); W = HEADS[id]; memo = store()[id] ??= {};
    const saved = memo.built?.text ?? memo.built;
    m = built(door, typeof saved === 'string' ? saved : undefined);
    named = roles(door, m) ?? {};
    version = 0; over = false; held = null; carried = false; task = null; taught = false; high = false; flood = false; spoken.clear();
    me = { air: false, on: null, idle: 0, was: null };
    room = dress(view, look, door, P, m, clock);
    room.far(0); set(P.start, .62, -.25);
    signs();
    sync();
  }
  function leaveBehind() {
    clock.cut(); say.stop(); visit++;
    if (h.carrying && h.carrying === room?.thought) h.carry(null);
    for (const l of [...labels, ...plates]) l.remove();
    labels = []; plates = []; trail = [];
    if (room) { room.remove(); room = null; }
    if (!world.solids.includes(floor)) { world.solids.push(floor); world.grid = null; }
  }

  /* ---------- What stands written in the air ---------- */
  let names, heaps, reels, chalk, lost, stamp, stamped, letter, tip, exit, plates = [], trail = [];
  function signs() {
    names = {}; heaps = {}; reels = {};
    for (const d of P.discs) {
      names[d.id] = label({ text: name(d.id), at: { x: d.x, y: .05, z: d.z + .95 }, look: 'plain' });
      /* outside the kerb, at the foot of its hook */
      const foot = rim(d, d.hook.deg, R + .55);
      heaps[d.id] = label({ text: '', at: o => piles[d.id]?.length ? Object.assign(o, { x: foot.x, y: -.1, z: foot.z }) : null, look: 'slate' });
      for (const l of door.alphabet) reels[`${d.id}-${l}`] = label({ text: l, at: o => { const r = d.reels[l]; return step(m, d.id, l) === null && held?.id !== `${d.id}-${l}` ? Object.assign(o, { x: r.x, y: .75, z: r.z }) : null; }, look: 'letter' });
    }
    stamp = label({ text: '', at: o => stamped ? room.over(o, lift) : null, look: 'plain' });
    letter = label({ text: '', at: o => { if (!letter.on) return null; const e = room.thought.matrixWorld.elements; o.x = e[12]; o.y = e[13] + (carried ? .35 : .95); o.z = e[14]; return o; }, look: 'letter hot' });
    chalk = label({ text: '', at: o => stamped && chalk.now !== null ? Object.assign(o, view.eyes.left.slate) : null, look: 'slate' }); chalk.now = null;
    /* the key that is asked for: where it fell, or where it should hang */
    lost = label({ text: SIGNS.key, at: o => {
      if (!wanted?.key || held || me.air || carried) return null;
      const d = P.disc(fallen ?? wanted.key), x = fallen ? d.x + .5 : d.hook.x, z = fallen ? d.z + .3 : d.hook.z;
      return Math.hypot(x - h.x, z - h.z) < .8 ? null : Object.assign(o, { x: fallen ? x : x + (x - d.x) * .3, y: fallen ? .8 : 1.6, z });
    }, look: 'plain hot' });
    tip = label({ text: SIGNS.fly, at: o => high && game.input?.hands !== 'touch' && !taught && !me.air && (held || elsewhere()) ? Object.assign(o, { x: h.x - 1.3, y: 1.75, z: h.z }) : null, look: 'plain hot' });
    exit = label({ text: SIGNS.out, at: o => high ? Object.assign(o, { x: P.tube.x, y: TOP + .6, z: P.tube.z + .2 }) : null, look: 'plain' });
  }

  /* ---------- What the mind looks like now ---------- */
  let piles = {}, wanted = null;   /* wanted: { reel: id } or { key: mood }: the piece the customer needs */
  const fine = new Map();          /* words that came out right in this mind → where they ended */
  function sync() {
    for (const p of plates) p.remove();
    plates = [];
    const doubles = new Map();
    for (const [q, l] of parts()) {
      const pid = `${q}-${l}`, to = step(m, q, l), mineToo = mine(door, q, l) && !over;
      if (to === null) { room.coil(pid); room.reel(pid, held?.id === pid ? 'held' : wanted?.reel === pid ? 'wanted' : 'full'); reels[pid].look(wanted?.reel === pid ? 'hot' : 'letter'); continue; }
      const path = P.path(q, l, to), pair = `${q}>${to}`, side = path.loop ? 0 : doubles.has(pair) ? .32 : 0;
      if (growing !== pid) room.bridge(path, 1);
      room.reel(pid, mineToo ? wanted?.reel === pid ? 'wanted' : 'empty' : 'screwed');
      doubles.set(pair, true);
      const at = path.loop ? point(path, path.length * (l === door.alphabet[0] ? .3 : .8)) : point(path, path.pts.at(-1)[1] > path.pts[0][1] ? 1.5 : .55);   /* one that comes south starts under the name of its disc */
      plates.push(Object.assign(game.label({ text: l, far: FAR, look: 'letter', at: { x: at.x - at.dz * side, y: .7, z: at.z + at.dx * side } }), { id: pid }));
    }
    for (const { id: q } of P.discs) {
      room.key(q, fallen === q ? 'fallen' : m.finals.includes(q) ? 'hangs' : 'none');
      room.want(q, wanted?.key === q); room.locked(q, !mine(door, q));
    }
    voices(); heap();
  }
  /** Every bridge that stands and every key that hangs is one voice of the tune. */
  function voices(fade) {
    const on = (name, yes) => game.audio.layer?.(`${id}-${name}`, yes ? flood ? .2 : 1 : 0, fade);
    for (const [q, l] of parts()) on(`${q}-${l}`, step(m, q, l) !== null);
    for (const q of P.discs) on(`key-${q.id}`, m.finals.includes(q.id));
    on('whole', over && !flood);
  }
  /** All the words that are left, one after the other: the same tune faster and faster, and then somebody sings it whole. */
  let flood = false;
  function river(secs) {
    if (flood) return;
    flood = true; sound(`river-${id}`); voices(.3);
    clock.wait(secs).then(() => { flood = false; voices(.4); });
  }
  function heap() {
    piles = {};
    for (const [w, q] of fine) (piles[q] ??= []).push(w);
    for (const q in heaps) { const p = piles[q] ?? []; const three = p.slice(0, 3).map(w => w || 'ε'), few = three.join('').length > 5 && p.length > 3 ? three.slice(0, 2) : three; heaps[q].set(few.join(', ') + (p.length > few.length ? ' …' : '')); }
  }
  let growing = null, fallen = null;

  /** Everything the player changes goes through here. */
  function change(next, piece) {
    if (next === m || over) return false;
    const before = [...fine];
    m = next; version++;
    memo.built = { n: (memo.built?.n ?? 0) + 1, text: text(m) }; game.keep();
    for (const [w] of before) { const c = comes(door, m, w); if (c.kind) fine.delete(w); else fine.set(w, c.at); }
    if (fine.size < before.length) once('undone');
    last = { piece, at: game.time };
    room.warm(warmth()); clearTrail(); sync(); show();
    return true;
  }
  /* The disc of the piece that is asked for, and whether one has to fly there. */
  const asks = () => wanted ? wanted.key ? fallen ?? wanted.key : wanted.reel.slice(0, wanted.reel.lastIndexOf('-')) : null;
  const elsewhere = () => !!wanted && stand(P, h)?.id !== asks();
  const firsts = () => allWords(door, 2).slice(0, SLICES), warmth = () => W.queue ? 0 : firsts().filter(w => fine.has(w)).length;
  let last = { piece: null, at: 0 };
  const spoken = new Set();
  function once(key, ...a) { if (spoken.has(key) || !W[key]) return; spoken.add(key); say(typeof W[key] === 'function' ? W[key](...a) : W[key]); }

  /* ---------- The notice, top left ---------- */
  const board = document.createElement('div'), ruleLine = document.createElement('div'), moodLine = document.createElement('div'), foot = document.createElement('div');
  board.style.cssText = 'margin-right:auto;display:grid;gap:.4rem;justify-items:start;max-width:min(21rem,100%);text-align:left;pointer-events:none';
  ruleLine.style.cssText = 'padding:.4rem .7rem .5rem;background:var(--cream);color:var(--ink);font:700 min(1rem,3.7vh)/1.25 Commissioner,system-ui,sans-serif;border:.125rem solid var(--ink)';
  moodLine.style.cssText = 'padding:.35rem .7rem .45rem;background:var(--ink);color:var(--cream);font:500 min(.9rem,3.4vh)/1.3 Commissioner,system-ui,sans-serif;border:.125rem solid var(--line)';
  foot.style.cssText = 'display:flex;align-items:center;gap:.5rem;pointer-events:auto';
  const piece = wordPiece('', { name: SIGNS.word }), let_ = button(SIGNS.let, () => release(), { key: 'KeyQ' });
  board.append(ruleLine, moodLine, foot);
  let asked = null, noticed = '', now = { word: null, at: null };
  function show() {
    ruleLine.textContent = door.rule.plain;
    const at = held || !carried ? stand(P, h) : me.on ? P.disc(me.on.path.from) : stand(P, h), q = at && mood(named[at.id] ?? at.id);
    const line = asked ? asked : q ? `${q.name}: ${q.means}` : '';
    if (line !== noticed) { noticed = line; moodLine.replaceChildren(); if (asked) moodLine.append(asked); else if (q) { const b = document.createElement('b'); b.textContent = `${q.name}: `; moodLine.append(b, q.means); } }
    moodLine.style.display = line ? '' : 'none';
    moodLine.style.borderColor = asked ? 'var(--yellow)' : '';
    const kids = [now.word !== null && piece, held && let_].filter(Boolean);
    if (foot.children.length !== kids.length || kids.some((k, i) => foot.children[i] !== k)) foot.replaceChildren(...kids);
  }
  function word(w, at = null) { now = { word: w, at }; if (w !== null) { piece.set(w, at); piece.look(''); } show(); }

  /** What has been heard so far, on the slate behind the left eye. */
  function heard(w) { chalk.now = w; if (w !== null) chalk.set(`w = ${w || 'ε'}`); }

  /* ---------- Who stands in the eye ---------- */
  let seenStamp = false;
  function comesUp(w) {
    const yes = door.rule.test(w);
    stamped = true; stamp.set(seenStamp ? yes ? SIGNS.yes : SIGNS.no : SIGNS.stamped(yes)); stamp.look(yes ? 'plain good' : 'plain bad'); seenStamp = true;
    room.guest(w, 'comes'); word(w, w ? 0 : null); heard(w ? null : w);
  }

  /* ---------- The mouth: a cloud that hangs from it ---------- */
  function createMouth() {
    let l = null, line = null, t = 0, next = [], sung = 0;
    /* The last line stays long enough for a slow reader, and one that others wait behind as long as it takes to read it once. */
    const words = s => s.split(/\s+/).length, secs = s => Math.max(6, 2.5 + words(s) * .8), once = s => Math.max(2.6, 1.2 + words(s) * .42);
    /* Close by it hangs between the eyes, else it would cover the pigeon's own head. */
    /* Held upright there is empty wall over the eyes, and in front of them everything else that has to be read. */
    const at = o => { room.mouth(o, lift); o.y += upright() ? FACE.mouth + FACE.r + .9 : 4.3 - 3.5 * lift; return o; };
    const take = () => {
      line = next.shift() ?? null; t = 0; sung = 0;
      l?.remove(); l = null;
      if (line) l = game.label({ text: line.text, at, look: upright() ? 'speech' : 'speech down', far: FAR });
    };
    /** A line or a list. What was waiting to be said and is not said yet is forgotten: the newest thing matters. */
    const f = (what, who) => {
      const lines = [what].flat().filter(Boolean).map(text => ({ text, who }));
      if (!lines.length) return;
      next = lines;
      if (!line || t > .9) take();
    };
    f.also = (what, who) => next.push(...[what].flat().map(text => ({ text, who })));
    f.busy = () => !!line || next.length > 0;
    f.stop = () => { next = []; line = null; l?.remove(); l = null; };
    f.tick = dt => {
      if (!line) { if (next.length) take(); return; }
      t += dt;
      const n = Math.min(line.text.length, Math.floor(t * 26), 34);
      for (; sung < n; sung++) game.audio.letter?.(line.text[sung], line.who ?? door.voice);
      if (t > secs(line.text) || next.length && t > once(line.text)) take();
    };
    return f;
  }

  /* ---------- The two pictures ---------- */
  let lift = 0;   /* how far back the wall with the face is */
  function near(secs = .5) { high = false; game.frame(NEAR_SHOT, secs); clock.wait(secs, slideWall(0)); }
  function far(secs = .8) { if (high) return; high = true; game.frame(farShot(), secs); clock.wait(secs, slideWall(1)); buttons(); }
  const slideWall = to => { const from = lift; return k => { if ((to === 1) !== high) return; const e = k * k * (3 - 2 * k); lift = from + (to - from) * e; room.far(lift); }; };

  /* ---------- The body ---------- */
  function set(d, dx = 0, dz = 0) { thought.busy = false; thought.x = d.x + dx; thought.z = d.z + dz; thought.y = 0; thought.at = d.id; put(); }
  /** It leaves light where it has been. */
  const print = { x: 0, z: 0 };
  function prints(o) { if (Math.hypot(o.x - print.x, o.z - print.z) < .38) return; print.x = o.x; print.z = o.z; room.trail(o.x, o.z); }
  function put() { if (!carried) { room.thought.position.set(thought.x, thought.y, thought.z); if (thought.yaw !== undefined) room.thought.rotation.y = thought.yaw; } }

  /** Through the air, whatever is or is not below. */
  async function fly(to, secs, { arc = 1.2, pose = 'fly' } = {}) {
    const mine = visit;
    me.air = true; me.on = null;
    if (to.y < 0 || h.y < -.1) hole(true);
    if (h.fly) await h.fly(to, secs, { arc, pose });
    else {
      const { x, y, z } = h, yaw = Math.hypot(to.x - x, to.z - z) > .3 ? Math.atan2(to.x - x, to.z - z) : h.yaw;
      await clock.wait(secs, k => h.place(x + (to.x - x) * k, z + (to.z - z) * k, yaw, y + (to.y - y) * k + arc * 4 * k * (1 - k)));
    }
    if (mine !== visit) return new Promise(() => {});   /* he has left meanwhile: whoever waits for this waits for ever */
    me.air = false; me.idle = 0;
  }
  function hole(yes) {
    const i = world.solids.indexOf(floor);
    if (yes === i < 0) return;
    if (yes) world.solids.splice(i, 1); else world.solids.push(floor);
    world.grid = null;
  }
  /** Back to where every word begins. The first time in a head it is seen whole. */
  let slid = false;
  async function slide() {
    const s = P.start;
    sound(slid ? 'plop' : 'slide');
    if (!slid) {
      slid = true;
      await fly({ x: h.x, y: Math.max(h.y, 0) + 5, z: h.z }, .4, { arc: 0, pose: 'drift' });
      near(.4);
      h.place(s.x, s.z - .4, NORTH, 6);
      await fly({ x: s.x, y: 0, z: s.z }, .4, { arc: 0, pose: 'drift' });
    } else {
      near(.3); h.place(s.x, s.z, NORTH, TOP);
      await fly({ x: s.x, y: 0, z: s.z }, .15, { arc: 0, pose: 'drift' });
    }
    hole(false); h.place(s.x, s.z, NORTH, 0);
  }

  /* ---------- What the jump does ---------- */
  function leap() {
    steer();
    if (me.air || carried || !me.ready) return;
    const push = Math.hypot(want.x, want.z) > .1, x = push ? want.x : Math.sin(h.yaw), z = push ? want.z : Math.cos(h.yaw), here = stand(P, h);
    const blink = wanted ? [held?.kind === 'key' ? wanted.key : asks()] : [];
    if (mayLeave() && !(push && aim(P, h, x, z, blink))) return leave();
    far();
    const to = aim(P, h, x, z, held?.kind === 'bridge' ? [] : blink);
    sound('hop');
    if (!to || !here) return void fly({ x: h.x, y: 0, z: h.z }, .3, { arc: .4 });
    taught = true;
    fly({ x: to.x, y: 0, z: to.z }, .12 * Math.hypot(to.x - h.x, to.z - h.z)).then(() => { h.place(h.x, h.z, NORTH, 0); show(); });
  }
  const mayLeave = () => !carried && !me.air && Math.hypot(h.x - P.tube.x, h.z - (P.start.z + R - .3)) < .8;
  let going = false;
  async function leave() {
    if (going) return;
    going = true; release(); credit(); sound('slide');
    fly({ x: P.tube.x, y: 4.5, z: P.tube.z }, .5, { arc: 0, pose: 'drift' });
    const there = await game.travel('k25/lodge', { from: 'k25/head', with: { door: id } });
    if (!there) going = false;
  }
  function buttons() { game.jumpLabel?.(carried ? null : mayLeave() ? SIGNS.outWord : high ? SIGNS.flyWord : null); }

  /* ---------- What the beak does ---------- */
  function pull(q, l) {
    const pid = `${q}-${l}`;
    if (step(m, q, l) !== null) {
      sound('reel-in', P.disc(q).reels[l]); memo.undone = true;
      room.coil(pid);
      return void change(tie(door, m, q, l, null), pid);
    }
    held = { kind: 'bridge', id: pid, from: q, letter: l, at: game.time };
    sound('reel', P.disc(q).reels[l]); sync(); show();
  }
  async function bind(d) {
    const { from, letter: l, id: pid } = held;
    held = null; growing = pid;
    const path = P.path(from, l, d.id), first = !m.moves.length;
    change(tie(door, m, from, l, d.id), pid);
    if (first) once('tied');
    if (!W.queue && m.moves.length === parts().length && !m.finals.length) once('six');
    room.rope(null); sound('tie', d); sound(`planks-${noteOf(door, from, l, 0)?.note ?? 'stone'}`);
    await room.unroll(path, .5);
    if (growing === pid) growing = null;
  }
  const loose = () => !!W.drops && !m.finals.some(q => mine(door, q));   /* the one key there is hangs nowhere */
  function key(q) {
    if (fallen === q && !held) { fallen = null; held = { kind: 'key', at: game.time, back: q }; sound('clack', P.disc(q)); sync(); return show(); }
    const on = !m.finals.includes(q);
    if (held?.kind === 'key') held = null;
    if (!on) memo.undone = true;
    sound(on ? 'key-hang' : 'clack', P.disc(q));
    if (on && mood(q).face === 'hurt' && step(m, m.start, 'b') !== q) once('bold');
    if (!on && W.drops) held = { kind: 'key', at: game.time, back: q };
    change(hang(door, m, q, on), `key ${q}`);
  }
  function release() {
    if (!held) return;
    if (held.kind === 'key') fallen = held.back;
    held = null; room.rope(null); sound('reel-in'); sync(); show();
  }
  function takeUp() {
    carried = true; thought.at = null; h.jumps = false; h.speed = 1.25;
    h.carry(room.thought, { weight: .2, hold: true }); room.pose('wait'); sound('lift'); once('lift');
    release(); near(); buttons();
  }
  function setDown(x, z, y = 0) {
    if (!carried) return;
    carried = false; h.speed = 1;
    if (h.carrying === room.thought) h.carry(null);
    room.home(); room.thought.rotation.set(0, 0, 0); room.thought.scale.setScalar(1);
    thought.x = x; thought.y = y; thought.z = z; thought.at = stand(P, thought)?.id ?? null; put(); letter.on = false;
  }

  /* ---------- What can be used ---------- */
  const free = () => me.ready && !me.air && !carried && !over && !going;
  const spots = [];
  function offer() {
    spots.length = 0;
    const add = (o, words) => spots.push({ reach: .8, verb: () => words()[0], title: () => words()[1], ...o });
    for (const d of P.discs) {
      const here = () => free() && stand(P, h) === d;
      for (const l of door.alphabet) {
        const r = d.reels[l], ours = mine(door, d.id, l);
        add({ id: `reel-${d.id}-${l}`, x: r.x, z: r.z, when: () => here() && !held, do: () => ours ? pull(d.id, l) : sound('locked') }, () => !ours ? VERBS.screwed : step(m, d.id, l) === null ? VERBS.pull(l) : VERBS.coil(l));
      }
      const ours = mine(door, d.id), hung = () => m.finals.includes(d.id), few = !!W.drops;   /* few: only the key that fell, no box full of them */
      add({ id: `hook-${d.id}`, x: d.hook.x, z: d.hook.z, when: () => here() && (held ? held.kind === 'key' && !hung() && ours : hung() || !few || !ours), do: () => ours ? key(d.id) : sound('locked') },
        () => !ours ? VERBS.locked : held ? VERBS.put(name(d.id)) : hung() ? VERBS.take(name(d.id)) : VERBS.hang(name(d.id)));
      add({ id: `key-${d.id}`, x: d.x, z: d.z, when: () => here() && !held && fallen === d.id, do: () => key(d.id) }, () => VERBS.found);
      add({ id: `tie-${d.id}`, who: h, reach: 1, when: () => here() && held?.kind === 'bridge' && game.time - held.at > .5, do: () => bind(d) }, () => [VERBS.tie[0], held ? VERBS.tie[1]({ stay: held.from === d.id, name: name(d.id) }) : '']);
    }
    add({ id: 'thought', who: thought, when: () => free() && !held && thought.at && !thought.busy && (waiting || !!task0), do: takeUp }, () => VERBS.lift);
    add({ id: 'down', who: h, reach: 1, when: () => carried && !me.air && between && !!stand(P, h), do: () => { setDown(h.x + .7, h.z); far(); show(); } }, () => VERBS.drop);
  }
  let waiting = false, task0 = false, between = false;   /* a customer stands there; the thought waits to be taken; no word is being walked */

  /* ---------- Knocks and bells ---------- */
  let echo = { id: '', n: 0 };
  function knock(q, l, delay = 0, gain = 1) {
    const pid = `${q}-${l}`;
    echo = { id: pid, n: echo.id === pid ? echo.n + 1 : 0 };
    const n = noteOf(door, q, l, echo.n);
    sound(n ? `${l}-${n.note}` : `${l}-stone`, { rate: n ? 2 ** n.up : 1, delay, gain });
  }
  /** The bell, and what hangs over the disc answers. */
  async function ring(c, secs) {
    sound('bell'); sound(c.opens ? 'yes' : 'no', { delay: Math.min(.25, secs * .5) });
    if (c.opens) { room.key(c.at, 'turns'); if (secs > .2) sound('key', { delay: .15 }); if (secs > .4) game.flash('#ffe9a8'); }
    room.guest(c.word, c.opens ? 'in' : c.kind === 'shut' ? 'sits' : 'out');
    piece.look(c.kind ? 'hot' : c.says ? 'good' : '');
    await clock.wait(secs);
    room.key(c.at, fallen === c.at ? 'fallen' : m.finals.includes(c.at) ? 'hangs' : 'none');
  }

  /* ---------- Being the thought ---------- */
  /** The player walks a word with his own feet. Gives what came of it, or null if he put the thought down.
      In the first word with letters only one bar opens, the right one. After that he reads the letter and chooses. */
  let walked = false;
  async function walk(w, after = {}) {
    const c = comes(door, m, w), only = !walked;
    walked ||= !!w;
    echo = { id: '', n: 0 };
    comesUp(w); letter.on = false;
    await clock.wait(.6);
    if (!carried) return null;
    between = false;
    let at = m.start;
    for (const [i, s] of steps(m, w).entries()) {
      piece.at(i); letter.set(s.letter); letter.on = true; room.guest(w, 'knocks', i); heard(w.slice(0, i + 1));
      game.shake(.25); knock(at, s.letter);
      const ways = door.alphabet.map(l => { const to = step(m, at, l); return to === null ? stub(P, at, l) : P.path(at, l, to); }), right = ways.find(p => p.letter === s.letter);
      if (s.to === null) room.bridge(right, .4);
      for (const p of ways) room.gate(p.id, p === right ? 'open' : only ? 'shut' : 'spring');
      if (only) room.run(right.id, true);
      task = { ways, right, only, idle: 0, done: false, gap: s.to === null };
      await clock.until(() => task.done);
      const how = task.done;
      task = null; letter.on = false;
      for (const p of ways) { room.gate(p.id, 'shut'); room.run(p.id, false); }
      if (s.to === null) { await tumble(how, right); return c; }
      at = s.to; piece.at(i + 1);
      for (const d of P.discs) room.disc(d.id, d.id === at ? 'on' : null);
      sound('thought'); show();
      if (after[`${w}:${i + 1}`]) say(after[`${w}:${i + 1}`]);
      await clock.wait(.5);
    }
    if (after[w]) clock.wait(.4).then(() => say(after[w]));
    await ring(c, 1.1);
    if (!c.kind) { fine.set(w, c.at); heap(); }
    return c;
  }
  /** Into the gap, slowly, as in a dream. how: 'fell', or 'alone' when only the thought dared. */
  async function tumble(how, path) {
    const end = point(path, STUB + .5);
    game.shake(.5); sound('cut'); sound('fall'); room.guest(now.word, 'sits');
    if (how === 'alone') {
      const { x, z } = h;
      setDown(end.x, end.z, .6); room.pose('fall');
      await clock.wait(.9, k => { thought.y = .6 - 6 * k * k; put(); });
      const d = P.disc(path.from);
      await fly({ x: d.x, y: 0, z: d.z }, .35, { arc: .6 });
      room.pose('wait'); set(P.start, .8, -.2);
    } else await fly({ x: end.x + end.dx * .8, y: -5, z: end.z + end.dz * .8 }, 1.2, { arc: 0, pose: 'drift' });
    room.coil(path.id);
  }

  /** The words of the first visit: the player is the thought, until he falls into what is missing. */
  async function tour() {
    task0 = true;
    say(W.first);
    let begun = false;
    for (let i = 0; i < W.be.length;) {
      await clock.until(() => carried || version);
      if (version) break;                                   /* somebody who knows has tied the bridge already */
      if (!begun) { begun = true; await clock.wait(1); }
      const w = W.be[i], c = await walk(w, W.after);
      if (!c) continue;
      if (c.fell) { task0 = false; return dropped(c); }
      i++;
      between = false;
      if (w) { await slide(); room.disc(m.start, 'on'); if (W.after[`${w}>`]) { say(W.after[`${w}>`]); await clock.wait(1.4); } }
      between = true;
    }
    task0 = false; between = false;
    if (carried) { setDown(h.x + .7, h.z); far(); }
  }
  /** Somebody fell: a key comes off its hook, and now everything is seen from above. */
  async function dropped(c) {
    const q = W.drops;
    if (q && m.finals.includes(q) && mine(door, q)) { m = hang(door, m, q, false); fallen = q; memo.built = { n: (memo.built?.n ?? 0) + 1, text: text(m) }; sound('key-fall', P.disc(q)); }
    memo.been = true; game.keep();
    say(W.fell);
    wanted = { reel: `${c.at}-${c.letter}` };
    if (carried) { await slide(); setDown(h.x + .8, h.z - .1); }
    hole(false); sync(); far();
    const d = P.disc(c.at), r = d.reels[c.letter];
    thought.busy = true;
    await hop(thought, { x: d.x + (r.x - d.x) * .55, z: d.z + (r.z - d.z) * .55 }, .9);
    thought.busy = false; thought.at = d.id;
  }
  async function hop(o, to, secs, tall = 1.6) {
    const { x, z } = o;
    await clock.wait(secs, k => { o.x = x + (to.x - x) * k; o.z = z + (to.z - z) * k; o.y = tall * 4 * k * (1 - k); put(); });
    o.y = 0; put();
  }

  /* ---------- The queue ---------- */
  function clearTrail() { for (const l of trail) l.remove(); trail = []; for (const [q, l] of parts()) room.run(`${q}-${l}`, false); for (const d of P.discs) room.disc(d.id, null); }
  /** The way it took stays lit, with a number on every bridge. */
  function track(w, end) {
    const on = new Map();
    steps(m, w).forEach((s, i) => { if (s.to !== null) { const p = P.path(s.from, s.letter, s.to); on.set(p.id, { p, n: [...on.get(p.id)?.n ?? [], i + 1] }); } });
    for (const { p, n } of on.values()) { room.run(p.id, 'path'); const at = point(p, p.length * .55); trail.push(label({ text: n.join(', '), at: { x: at.x, y: .5, z: at.z }, look: 'state hot' })); }
    room.disc(end, 'pulse');
  }
  let falls = 0;
  /** The thought runs a word by itself. It stops at once if the mind changes under its feet, and gives null. */
  async function send(w, secs, before) {
    const v = version, gone = () => version !== v || carried, c = comes(door, m, w), skip = same(w, before);
    echo = { id: '', n: 0 };
    set(P.start); thought.busy = true; comesUp(w); room.pose('walk');
    await clock.wait(secs * .6);
    if (gone()) return null;
    for (const [i, s] of steps(m, w).entries()) {
      const t = i < skip ? Math.min(.15, secs) : secs;
      piece.at(i); letter.set(s.letter); letter.on = true; room.guest(w, 'knocks', i); heard(w.slice(0, i + 1)); knock(s.from, s.letter);
      if (t > .4) game.shake(.1);
      const path = s.to === null ? stub(P, s.from, s.letter) : P.path(s.from, s.letter, s.to), o = {}, a = P.disc(s.from), b = s.to && P.disc(s.to);
      if (s.to === null) room.bridge(path, .4);
      room.gate(path.id, 'open');
      await clock.wait(t, k => {
        /* a little run on the disc, the bridge, and a little run again */
        const far = path.length + 1.4, u = k * (s.to === null ? .7 + STUB : far);
        if (u < .7) { const p = point(path, 0, o); thought.x = a.x + (p.x - a.x) * u / .7; thought.z = a.z + (p.z - a.z) * u / .7; }
        else if (u < .7 + path.length) { const p = point(path, u - .7, o); thought.x = p.x; thought.z = p.z; }
        else { const p = point(path, path.length, o), e = (u - .7 - path.length) / .7; thought.x = p.x + (b.x - p.x) * e; thought.z = p.z + (b.z - p.z) * e; }
        thought.yaw = Math.atan2(o.dx ?? 0, o.dz ?? 1); thought.y = Math.abs(Math.sin(k * Math.PI * Math.max(2, t * 8))) * .18; put(); prints(thought);
      });
      room.gate(path.id, 'shut');
      if (gone()) { if (s.to === null && step(m, s.from, s.letter) === null) room.coil(path.id); return null; }
      if (s.to === null) {
        letter.on = false; room.guest(w, 'sits');
        if (falls++ < 2) {
          room.pose('fall'); sound('cut'); sound('fall');
          const { x, z } = thought;
          await clock.wait(.9, k => { thought.x = x + path.pts[1][0] * 0 + point(path, 1, o).dx * .7 * k; thought.z = z + o.dz * .7 * k; thought.y = -6 * k * k; put(); });
          if (gone()) { room.coil(path.id); return null; }
          sound('plop'); room.pose('wait'); set(P.start, 0, 0);
          await clock.wait(.2, k => { thought.y = TOP * (1 - k); put(); });
        } else room.pose('point');
        return c;
      }
      piece.at(i + 1); room.disc(s.from, null); room.disc(s.to, 'on');
    }
    letter.on = false; thought.y = 0; put();
    await ring(c, Math.max(.12, secs * .9));
    return gone() ? null : c;
  }

  let tries = {};   /* piece → how often he changed it and it was still the one to blame */
  /** The customer has stopped. What does he show, and how much help has been earned? */
  function stumble(c, again) {
    const j = judge(door, m), b = j?.blame ?? {}, blame = b.key === undefined ? `${b.mood}-${b.letter}` : `key ${b.mood}`;
    const gap = b.key === undefined && step(m, b.mood, b.letter) === null;
    /* Only a piece that he put somewhere himself, and that is still the one to blame, counts. A gap is not a mistake. */
    const n = again && c.kind !== 'hole' && last.piece === blame ? tries[blame] = (tries[blame] ?? 0) + 1 : tries[blame] ?? 0;
    if (n > (memo.stops ?? 0)) { memo.stops = n; game.keep(); }
    wanted = c.kind === 'hole' ? { reel: `${c.at}-${c.letter}` } : b.key === true && b.mood === c.at ? { key: c.at } : n >= 2 ? b.key === undefined ? { reel: blame } : { key: b.mood } : null;
    clearTrail(); sync(); track(c.word, c.at);
    const x = { mood: name(b.mood), letter: b.letter, to: b.to && name(b.to), word: c.word };
    if (n >= 4) {
      memo.helped = true; game.keep();
      const g = W.give;
      say(b.key === undefined ? (b.to === b.mood && g.stay || g.bridge)(x) : (b.key ? g.key : g.nokey)(x));
      room.disc(b.to ?? b.mood, 'point');
    } else if (n >= 2) {
      ask(b.key === undefined ? 'bridge' : 'key', x); room.disc(b.mood, 'point');
      const s = again && sign(door, m);
      if (s && !gap && n === 2) game.lost([s.skill], { spot: `head-${id}`, sign: s.sign });
      say(n === 3 && W.walk && game.stuck(`head-${id}`) ? W.walk : W.ask[b.key === undefined ? 'bridge' : 'key'](x));
    } else say(trip(c, x));
  }
  function trip(c, x) {
    const t = W.trips, use = l => typeof l === 'function' ? l({ ...x, mood: name(c.at), letter: c.letter, word: c.word }) : l;
    if (c.kind === 'hole') { const first = !spoken.has('hole'); spoken.add('hole'); return use(first || !t.again ? t.hole : t.again); }
    if (W.queue) {
      const free = door.free[0], to = free && step(m, free[0], free[1]);
      if (c.kind === 'shut' && loose()) return null;
      return c.kind === 'shut' ? t[to] ?? t.shut : t.opened;
    }
    if (c.word === 'ab' && c.kind === 'opened' && mood(step(m, m.start, 'a'))?.face === 'hurt') return t.forgave;
    const special = { '': 'shut', a: 'opened', b: 'shut', ab: 'opened', baa: 'opened' };
    return use(special[c.word] === c.kind ? t[c.word] : t[c.kind]);
  }
  const ask = (kind, x) => { asked = SIGNS.ask[kind](x); show(); };

  async function serve() {
    let before = '', n = 0;
    const hopes = () => { for (const w in W.back) fine.delete(w); };   /* she who tries every time */
    hopes();
    for (let again = false; ; again = true) {
      /* She who tries every time knocks first, as soon as there is a chance. */
      const list = !W.queue ? allWords(door, 2) : m.finals.some(q => mood(q).face === 'hurt') ? [...W.queue].reverse() : W.queue;
      const v = version, stop = customer(door, m, list);
      for (const w of stop && !list.includes(stop.word) ? [...list, stop.word] : list) {
        if (fine.has(w)) continue;
        waiting = false;
        const quick = stop?.word !== w && spoken.has(`tied ${w}`), c = await send(w, quick ? .15 : pace(n), before);
        if (!c) break;
        before = w;
        if (c.kind) {
          stumble(c, again);
          if (c.kind !== 'hole') { room.pose('wait'); await hop(thought, aside(P.disc(c.at)), .3, .4); if (version !== v) break; }
          /* With no letters there is nothing to walk. */
          waiting = true; thought.busy = !w; thought.at = c.at;
          break;
        }
        fine.set(w, c.at); n++; asked = null; wanted = null;
        if (W.queue && !stop && w !== list.at(-1)) river(4);
        room.warm(warmth()); if (!W.queue) sound(`slice-${Math.min(8, warmth())}`);
        sync(); show();
        if (W.fine[w] && !quick) {
          if (own(door, m, w)) { say(W.fine[w]); if (W.back?.[w]) say.also(W.back[w], 'paper'); } else if (W.other) say(W.other(name(c.at), c.opens));
        }
        await clock.wait(quick ? .05 : .35);
        if (version !== v) break;
      }
      if (version === v && !customer(door, m, list)) return finish();
      if (waiting) await clock.until(() => version !== v || carried);
      if (carried) await retrace(stop);
      waiting = false; asked = null; clearTrail();
      if (version !== v) { hopes(); set(P.start); show(); await clock.wait(.6); }
    }
  }
  /** He took the thought up himself: the word that stopped, with his own feet, in the mind as it is. */
  async function retrace(stop) {
    clearTrail(); await slide();
    if (stop) { const c = await walk(stop.word); if (c?.fell && carried) await slide(); else if (carried) await clock.wait(.4); hole(false); }
    if (carried) setDown(h.x + .7, h.z);
    far(); set(P.start);
  }

  /** Once, for a mind that is right, also for whoever leaves before the queue has seen it. */
  function credit() {
    if (memo.whole || judge(door, m)) return;
    memo.whole = true; game.keep();
    const s = door.skills;
    if (s) game.won(memo.helped ? s.helped : s.won, { spot: s.spot, hard: s.hard, quiet: true });
    if (s && !memo.undone && !memo.helped) game.award('first-try');
  }
  async function finish() {
    over = true; wanted = null; asked = null; waiting = false; release(); clearTrail();
    /* The same mind with two names the other way round is the same mind. */
    const r = roles(door, m) ?? {};
    named = r; sync(); show();
    if (Object.entries(r).some(([d, q]) => d !== q)) { once('swapped'); for (const q in names) names[q].set(name(q)); room.swap(r); await clock.wait(2.4); }
    if (!W.queue) {
      const rest = allWords(door, 4).filter(w => !fine.has(w)), secs = 3 / rest.length;
      river(5);
      for (const [i, w] of rest.entries()) {
        const c = comes(door, m, w);
        if (i % 3 === 0) comesUp(w);
        fine.set(w, c.at); room.disc(c.at, 'on'); heap();
        if (w) knock(c.path.at(-2), w.at(-1), 0, .6);
        await clock.wait(secs * (1.5 - i / rest.length));
        room.disc(c.at, null);
      }
      room.warm(SLICES);
    }
    room.whole(); stamped = false; room.guest(null); word(null); heard(null); game.flash('#ffe9a8'); voices(flood ? .3 : .05);
    credit();
    say(W.whole); if (W.leave) say.also(W.leave);
    h.act('cheer');
    exit.look('plain hot');
  }

  /* ---------- Every frame ---------- */
  function steer() {
    const i = game.input ?? {}, yaw = high ? NORTH : game.camera?.yaw ?? NORTH, s = Math.sin(yaw), c = Math.cos(yaw), r = i.right ?? 0, a = i.ahead ?? 0;
    want.x = a * s - r * c; want.z = a * c + r * s;
  }
  const o = {};
  function feet(dt) {
    const b = game.motor?.body;
    if (!b || me.air || going) return;
    const push = Math.hypot(want.x, want.z) > .1;
    me.idle = push ? 0 : me.idle + dt;
    if (me.on) {
      const { path } = me.on, how = ride(me.on, want.x, want.z, dt, SPEED);
      point(path, me.on.s, o);
      b.x = o.x; b.z = o.z; b.y = b.ground = 0; b.vy = 0; b.grounded = true; b.vx = o.dx * me.on.v; b.vz = o.dz * me.on.v;
      if (push) { const m = game.motor, back = me.on.v < 0 ? Math.PI : 0; m.yaw += wrap(Math.atan2(o.dx, o.dz) + back - m.yaw) * (1 - Math.exp(-dt * 16)); }
      if (carried) prints(b);
      if (how === 'back') { const p = rim(P.disc(path.from), path.out, FEET - .1); b.x = p.x; b.z = p.z; me.on = null; }
      if (how === 'there') { const d = P.disc(path.to), p = rim(d, path.in, FEET - .1); b.x = p.x; b.z = p.z; me.on = null; if (task) task.done = 'there'; }
      if (task?.gap && me.on) {
        /* The last plank. Going on is a step into the dream, in one push or in a few small ones, and standing there leaves it to the lantern. */
        if (how === 'gap') me.on.v = 0;
        task.edge = (task.edge ?? 0) + (push ? 0 : dt); task.lean = (task.lean ?? 0) + (push && how === 'gap' ? dt : 0);
        if (task.lean > .25) task.done = 'fell'; else if (task.edge > 4) task.done = 'alone';
        if (task.done) me.on = null;
      }
      return;
    }
    const d = me.disc = stand(P, b) ?? me.disc ?? P.start;
    keepIn(d, b);
    if (!task || !carried) return;
    task.idle += push ? 0 : dt;
    if (task.gap && task.idle > 14) return void (task.done = 'alone');
    if (task.idle > 8 && !task.shown) { task.shown = true; room.run(task.right.id, true); room.pose('point'); }
    if ((task.wait = (task.wait ?? 0) - dt) > 0) return;
    const p = mouth(task.ways, d, b, want.x, want.z);
    if (!p) return;
    if (p === task.right) { room.gate(p.id, 'open'); me.on = { path: p, s: .1, v: 2.5, end: task.gap ? STUB : undefined }; sound('bar-open', b); }
    else if (!task.only) {
      const q = rim(d, p.out);
      task.wait = .45; room.gate(p.id, 'kick'); sound('bar-no', q); h.push((d.x - q.x) * 2.6, 2.4, (d.z - q.z) * 2.6); letter.look('bad'); clock.wait(.5).then(() => letter.look('hot'));
    }
  }

  return {
    scene, world, spots, mood: 'mind',
    sounds: new URL('./sounds.js', import.meta.url),
    lightAt: () => 1,
    spawn: () => ({ x: 0, z: 2.6, y: TOP, yaw: NORTH }),
    async start(from, how) {
      going = false; slid = false; walked = false; seenStamp = false; falls = 0; fallen = null; asked = null; tries = {}; fine.clear(); lift = 0; now = { word: null, at: null }; stamped = false; wanted = null; task0 = waiting = between = false;
      enter(how?.door ?? (import.meta.env?.DEV && new URLSearchParams(location.search).get('door')) ?? id ?? 'neos');
      if (loose()) { fallen = W.drops; sync(); }
      h.jumps = false; offer(); game.panel(board); show();
      last = { piece: null, at: game.time };
      near(0);
      h.place(P.tube.x, P.tube.z, NORTH, TOP);
      await fly({ x: P.start.x, y: 0, z: P.start.z }, .35, { arc: 0, pose: 'drift' });
      hole(false); me.ready = true;
      if (!judge(door, m)) { for (const w of W.queue ?? allWords(door, 4)) fine.set(w, comes(door, m, w).at); over = true; heap(); room.warm(SLICES); room.whole(); far(); return; }
      if (W.be && !memo.been && customer(door, m, W.queue)) await tour();
      else { say(W.queue ? null : W.first); far(); if (!m.moves.length) room.pose('sleep'); }
      await clock.wait(W.queue ? .3 : 1.6);
      serve();
    },
    stop() { release(); game.panel(null); game.frame(null); game.jumpLabel?.(null); h.jumps = true; h.speed = 1; leaveBehind(); },
    update(dt, time) {
      if (!room) return;
      steer(); clock.tick(dt);
      if (!room) return;
      feet(dt); buttons(); show(); say.tick(dt);
      if (held) room.rope(held.kind === 'bridge' ? held : null, h.x + Math.sin(h.yaw) * .4, h.y + 1.25, h.z + Math.cos(h.yaw) * .4);
      if (!over && high && !held && time - last.at > 60) { last.at = time; once('slow'); }
      if (!over && high && me.idle > 20) { if (!taught) once('lost'); if (fallen && wanted?.key) once('dropped'); }
      room.update(dt, time);
    },
    on: { jump() { leap(); }, key(code) { if (code === 'KeyQ') release(); } },
    probe: { get m() { return m; }, get me() { return me; }, get task() { return task; }, get held() { return held; }, get over() { return over; }, get wanted() { return wanted; }, get plan() { return P; }, get now() { return now; }, get carried() { return carried; }, get fallen() { return fallen; } }
  };
}

/* ---------- What it looks like ----------
   Every call may come again with the same value: only what is new reaches the room. */
function dress(view, { giant, stanchion }, door, P, m, clock) {
  view.dress(door.wood === 'bare' ? 'paper' : 'plum', door.view);
  const v = view.mind(door, m), seen = new Map(), lit = new Map();
  const news = (what, value) => seen.get(what) !== value && !!seen.set(what, value);
  const of = id => { const i = id.lastIndexOf('-'); return [id.slice(0, i), id.slice(i + 1)]; };
  const disc = q => v.discs[q];
  const nest = v.thought.root.parent;
  let guest = null, who = null, roped = null, locks = {}, hung = {};
  const chain = q => { const how = hung[q] ?? 'none', now = locks[q] ? 'locked' : how === 'hangs' ? 'hung' : how === 'fallen' ? 'fallen' : null; if (news(`key ${q}`, now)) disc(q).key(now); };
  const tie = (id, to, secs) => news(`to ${id}`, to) ? v.bridge(...of(id)).tie(to, secs) : null;
  for (const q of m.states) for (const l of m.alphabet) seen.set(`to ${q}-${l}`, undefined);
  return {
    thought: v.thought.root,
    home() { nest?.add?.(v.thought.root); },
    far(k) { view.wall?.(k); },
    over(o, k) { const at = view.eyes.right.over; return at ? Object.assign(o, { x: at.x, y: at.y, z: at.z }) : Object.assign(o, { x: FACE.eye, y: FACE.near.y + (FACE.far.y - FACE.near.y) * k + FACE.r + .45, z: FACE.near.z + (FACE.far.z - FACE.near.z) * k + .3 }); },
    mouth(o) { const at = view.mouth.at; return Object.assign(o, { x: at.x, y: at.y - .3, z: at.z + .3 }); },
    bridge(path, k) { if (path.to) tie(path.id, path.to, 0); else v.bridge(...of(path.id)).stub?.(true); },
    unroll(path, secs) { return Promise.race([tie(path.id, path.to, secs), clock.wait(secs)]); },
    coil(id) { v.bridge(...of(id)).stub?.(false); tie(id, null, .3); },
    reel(id, how) { const r = v.reel(...of(id)); if (news(`reel ${id}`, how)) { r.blink(how === 'wanted' ? 1 : 0); r.screwed(how === 'screwed'); } },
    gate(id, how) { const b = v.bridge(...of(id)); if (how === 'kick') b.boing(); else if (news(`bar ${id}`, how)) b.bar(how === 'open' ? 1 : 0); },
    run(id, on) { if (!news(`run ${id}`, on)) return; if (on === true) lit.set(id, 0); else { lit.delete(id); v.bridge(...of(id)).lit(on ? 99 : 0); } },
    key(q, how) { if (how === 'turns') return void disc(q).turn(); hung[q] = how; chain(q); },
    want(q, yes) { if (news(`want ${q}`, yes)) disc(q).want?.(yes); },
    locked(q, yes) { locks[q] = yes && !hung[q]?.startsWith('hang'); chain(q); },
    disc(q, how) { if (!news(`disc ${q}`, how)) return; disc(q).glow(how === 'on' || how === 'point' ? 1 : 0); disc(q).pulse(how === 'pulse' || how === 'point'); },
    pose(name) { v.thought.pose(name); },
    trail(x, z) { view.trail(x, z); },
    warm(n) { if (news('warm', n)) view.slices(n); },
    whole() { view.bright(1); for (const q in v.discs) v.discs[q].colour(1); },
    swap(roles) { const two = Object.keys(roles).filter(q => roles[q] !== q); if (two.length === 2) disc(two[0]).swap(two[1]); },
    guest(word, how, i) {
      if (word !== who) {
        guest?.remove?.(); guest?.root.removeFromParent(); guest = null; who = word;
        if (word === null) return;
        guest = word ? giant(word, word.length > 3 ? 3 : 4) : stanchion();   /* four letters are as wide as the eye */
        view.eyes.right.stage.add(guest.root);
        guest.place?.(-(word.length - 1) * .225, 0, -Math.PI / 2);
        guest.stamp?.(door.rule.test(word) ? 'pass' : 'fail');
      }
      if (!word) return;
      const go = { comes: () => guest.pose('idle'), knocks: () => { guest.hot(i); guest.knock(i, KNOCKER); }, in: () => { guest.hot(-1); guest.pose('proud'); }, out: () => { guest.hot(-1); guest.pose('shrug'); }, sits: () => { guest.hot(-1); guest.pose('sit'); } };
      go[how]();
    },
    rope(reel, x, y, z) { if (reel) v.rope(reel.from, reel.letter, { x, y, z }); else if (roped) v.rope(roped.from, roped.letter, null); roped = reel; },
    update(dt, time) {
      for (const [id, t] of lit) { lit.set(id, t + dt); const b = v.bridge(...of(id)), n = Math.floor(t / .12); if (n !== Math.floor((t + dt) / .12)) b.lit(n % 14); }
      view.update(dt, time); v.update(dt, time); guest?.update?.(dt, time);
    },
    remove() { guest?.remove?.(); guest?.root.removeFromParent(); view.bright(0); v.remove(); }
  };
}
const KNOCKER = { x: 0, y: 1.05, z: .4 };
