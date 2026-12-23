/* The lodge of the doorkeepers, basement −1 (docs/places/opening.md, 2.4, 4.3, 4.5, 4.7): what happens in it, and in which order. How it looks is in
   room.js, a door is in ../doors/door.js, a word on legs in ../doors/letters.js, what is said in lines.js.

   There is no script that runs from beginning to end. Every step looks at what is remembered (docs 11), so that whoever knows the way can walk it at
   once, and whoever left in the middle finds it as it was: arrange() puts everybody where the memory says, each time somebody comes in.

     game.shared.voula   { rung, chained: opened by a hand once, invited, built, open }      game.shared.neos   { parcel, built, open }
     game.mem            { latch: the last word was judged, in: { baa: true }, out: { ba: true }: what the player did with them, argyris: { met, signed }, said: {…} }

   Upstairs: whoever goes through the back of Thodoros with the desk on their head has cargo() of ../doors/people.js there, and the classroom takes it off.
   spawn(from, with): with.door is the head somebody comes out of. That puts them on the mat of its door, ready to knock (3.6). */
import { batch } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { pose } from '../../../engine/shapes.js';
import { furniture } from '../../../world/desks.js';
import { DOORS } from '../doors/data.js';
import { createDoor } from '../doors/door.js';
import { LETTER, stanchion, word } from '../doors/letters.js';
import { PEOPLE } from '../doors/lines.js';
import { argyris, book, cargo } from '../doors/people.js';
import { PROMPT, TEXT } from './lines.js';
import { LODGE, lodgeRoom } from './room.js';

const EAST = Math.PI / 2, WEST = -EAST, HEAVY = .55, Q = LODGE.queue;
const LINE = ['b', 'bab', 'a', 'ba', 'aab'], HALL = ['ba', 'baa', 'b', 'a', 'bab', 'aab'], LATE = ['ab', 'bb'];
const FRONT = 20.4;                                    /* where the queue of the new one begins */
const long = w => w.length * LETTER.pitch + LETTER.gap;
/* Beside his desk the camera would be behind an open door, looking down. */
const STUDY = { from: { x: 22.75, y: 2.05, z: 1.6 }, at: { x: 23.8, y: 1.05, z: -.2 }, across: 2.2 }, STUDY_TALL = { from: { x: 22.7, y: 2.2, z: 1.7 }, at: { x: 23.5, y: 1.05, z: -.1 }, across: 2.7 };
const UP = { yaw: WEST, pitch: .35, reach: 4.5, up: 1.9 };

export function createPlace(game) {
  const hero = game.hero, room = lodgeRoom(), { scene, world } = room;
  const D = id => (game.shared ?? game.mem)[id] ?? {}, note = (id, key, value = true) => { const all = game.shared ?? game.mem; all[id] = { ...all[id], [key]: value }; game.keep(); };
  const did = key => !!game.mem.said?.[key], once = key => { if (did(key)) return false; game.mem.said = { ...game.mem.said, [key]: true }; game.keep(); return true; };
  const man = DOORS.neos, passes = w => man.rule.test(w), sound = (name, x, z, o) => game.sound(name, { x, z, far: 6, ...o });

  /* What is cut when the player leaves: the promises of the words are nobody's any more. */
  let life = 0;
  const still = p => { const mine = life; return new Promise(ok => p.then(v => { if (mine === life) ok(v); })); };
  const later = (secs, f) => { clocks.push({ secs, f }); };
  let clocks = [];
  /** Lines in the talk box, one after the other, while the player walks on. now: what was still to be said is old news.
      They are no scene: there E means the next line, and here somebody may want the prompt that is under it. */
  let lines = [], saying = null;
  const tell = (who, text, now) => { if (now) { lines = []; saying = null; } for (const t of [text].flat()) lines.push({ who, text: t }); };
  function speak(dt) {
    if (saying && ((saying.t += dt) > saying.secs || saying.t > .4 && !game.ui.saying)) saying = null;
    if (saying || !lines.length) return;
    saying = lines.shift(); saying.t = 0; saying.secs = 1.4 + .36 * saying.text.split(' ').length;
    game.say(saying.text, { who: saying.who });
  }

  /* ---------- Doors ---------- */
  const voula = createDoor(game, DOORS.voula, { ...LODGE.doors.voula, world, on: {
    stand() { return onMat('voula'); }, leave: () => { shot = null; },
    knock: e => atVoula(e), ring: e => rungVoula(e), after: e => afterVoula(e), opened: () => openedVoula(), enter: () => inside('voula') } });
  const neos = createDoor(game, man, { ...LODGE.doors.neos, world, on: {
    stand: how => { if (how === 'latch') { later(.5, () => serve()); return true; } }, leave: () => { shot = null; },
    ring: e => e.by === 'word' || undefined, choose: open => judged(open), enter: () => inside('neos') } });
  const doors = [voula, neos];
  scene.add(voula.group, neos.group);
  const inside = id => { voice(null); game.travel('k25/head', { with: { door: id } }); };

  /* ---------- Words ---------- */
  const words = new Map(), post = stanchion();
  scene.add(post.root);
  const get = text => { let w = words.get(text); if (!w) { words.set(text, w = word(text)); w.text ??= text; scene.add(w.root); w.ground((x, z) => room.floorAt(x, z)); } return w; };
  const drop = text => { const w = words.get(text); if (w) { w.remove(); words.delete(text); } };
  /** In a line, the first one's nose at x, the others behind it to the west. walk: they go there. */
  function line(list, x, z, walk) {
    for (const text of list) { const w = get(text), nose = x - LETTER.w / 2; if (walk) { w.go(nose, z); sound('feet', nose, z); } else w.place(nose, z, EAST); w.pose('wait'); x -= long(text); }
    return x;
  }
  /* What a word says is over its head, small. While somebody stands on a mat the picture is fixed, and so is the place for it: beside the bell. */
  let voiced = null;
  const over = game.label({ text: '', look: 'speech', far: 11, at: o => { if (!voiced) return null; const d = voula.standing ? voula : neos.standing ? neos : null, p = !d ? voiced.w.at(0, .12) : innerWidth > innerHeight ? d.to(1.75, .75, .3) : d.to(.9, .2, .6); o.x = p.x; o.y = p.y; o.z = p.z; return o; } });
  function voice(w, text) {
    if (!w) { voiced = null; return; }
    voiced = { w, left: 1.4 + text.split(' ').length * .36 }; over.set(text);
    game.audio.letter?.(text.match(/\p{L}/u)[0], (PEOPLE[w.text[0]] ?? PEOPLE.a).voice);
  }
  /** A word knocks by itself: its letters one by one, then the bell. at: where its nose is meanwhile. */
  async function knocks(w, door, bell = true) {
    const beside = door.to(.62, 0, .55);
    await still(w.go(beside.x - LETTER.w / 2, beside.z + .35));
    for (let i = 0; i < w.text.length; i++) { await still(w.knock(i, door.part(w.text[i]))); w.hot(i); door.knock(w.text[i], 'word'); await pause(.32); }
    w.hot(-1);
    if (bell) { await still(w.ring(door.part('bell'))); door.ring('word'); }
  }
  const pause = secs => { const mine = life; return new Promise(ok => later(secs, () => { if (mine === life) ok(); })); };

  /* ---------- Voula ---------- */
  let hits = 0, bells = 0, busy = false;
  const whole = () => voula.whole, bba = () => get('bba');
  function onMat(id) { if (id === 'voula' && whole() && !D('voula').open && !did('order')) { once('order'); later(.7, () => { voula.order('bba'); voice(bba(), TEXT.tryMe); }); return true; } }
  function atVoula(e) {
    if (whole()) return;
    if (e.from === 'hurt' && ++hits === 6) { voice(bba(), TEXT.whisper); return true; }
    if (e.fell && D('voula').chained && !D('voula').invited) later(1.3, invite);
  }
  function invite() {
    if (D('voula').invited || whole()) return;
    note('voula', 'invited'); voula.invite();
    voula.wipe();
    tell(DOORS.voula, TEXT.missing, true);
  }
  function rungVoula(e) {
    if (whole()) return e.by !== 'word' && e.opens && !D('voula').through ? true : undefined;
    if (e.first && e.from === 'hurt') { later(1, () => { tell(DOORS.voula, TEXT.forgive); bba().pose('idle'); later(3.2, () => { voice(bba(), TEXT.aside); aside(); }); }); return; }
    if (D('voula').chained && !e.chained) bells++;
    if (!e.chained) return;
    if (!D('voula').chained) { note('voula', 'chained'); const said = !e.word; later(said ? 2.6 : .2, () => tell(DOORS.voula, TEXT.chain)); return !said; }
    bells++;
  }
  function afterVoula(e) {
    if (whole() && e.word === 'bba' && !e.opens) voice(bba(), TEXT.knew);
    if (whole() || D('voula').invited || busy) return;
    if (bells === 3) { voula.order('bab'); voice(get('bab'), TEXT.tryMe); }
    if (bells >= 5) { busy = true; voula.leave(); (async () => { await knocks(get('bab'), voula, false); busy = false; if (!D('voula').chained) note('voula', 'chained'); invite(); get('bab').pose('sit'); })(); }
  }
  /** The first one makes room, once her corner has come down at last. */
  const aside = () => { const w = bba(); w.pose('idle'); w.go(9.7, -Q.z).then(() => w.pose('wait')); };
  function openedVoula() {
    if (D('voula').through) return;
    note('voula', 'through'); voice(null);
    later(.3, () => tell(DOORS.voula, TEXT.through, true));
    line(HALL.filter(w => LINE.includes(w)), FRONT, Q.z, true);
  }

  /* ---------- The new one ---------- */
  let served = null, gone = null;                       /* served: the word that waits for the player's hand. gone: which of the three it is */
  const latchLeft = () => man.latch.filter(w => !game.mem.in?.[w] && !game.mem.out?.[w]);
  async function parcel() {
    note('neos', 'parcel');
    sound('pop', hero.x, hero.z);
    tell(man, TEXT.parcel);
    neos.invite();
    await pause(1.2);
    if (!latchLeft().includes('ba') || neos.whole) return;
    served = get('ba'); gone = 'ba';
    await knocks(served, neos);
    tell(man, TEXT.heard);
    ready = true;
  }
  let ready = false;
  /** The next of the three, up to the door. The first is there already if it came by itself. */
  async function serve() {
    if (neos.standing !== 'latch') return;
    const next = latchLeft()[0];
    if (!next) return;
    if (gone !== next || !served) { neos.wipe(); gone = next; served = get(next); await knocks(served, neos); }
    else if (!neos.word) await knocks(served, neos);
    if (neos.standing === 'latch') neos.ask();
  }
  /** The door does what the player says, and nobody corrects it. Only then the rule looks at the paper on the back that leaves. */
  async function judged(open) {
    const w = served, text = gone, good = passes(text), at = neos.to(.35, 0, .2);
    served = gone = null;
    game.mem[open ? 'in' : 'out'] = { ...game.mem[open ? 'in' : 'out'], [text]: true }; game.keep();
    if (open) { neos.crack(true); await pause(.25); await still(w.go(at.x, at.z)); }
    else { sound('no', at.x, at.z); await still(w.go(FRONT - 1.2, .2)); }
    w.paper(true);
    for (const [i, yes] of man.rule.marks(text).entries()) if (yes !== null) { w.mark(i, yes); sound(yes ? 'yes' : 'no', w.at(i).x, w.at(i).z, { gain: .5 }); await pause(.3); }
    w.stamp(good ? 'pass' : 'fail'); sound('stamp', w.at(0).x, w.at(0).z);
    neos.say(TEXT.latch[text][open ? 'open' : 'shut'], { secs: 3.4 });
    await pause(.7);
    if (open) { still(w.go(23.4, -1.2)).then(() => settle(text)); await pause(.5); neos.crack(false); } else w.go(FRONT - 6, Q.z).then(() => w.pose('wait'));
    await pause(1.6);
    neos.wipe();
    if (latchLeft().length) return serve();
    game.mem.latch = true; game.keep();
    neos.leave();
    room.rattle(); sound('mail', LODGE.slot.x, LODGE.slot.z);
    LATE.forEach((t, i) => { const late = get(t); late.place(LODGE.slot.x + .5, LODGE.slot.z, EAST, 0); late.go(FRONT - 7.4 - i * 1.3, Q.z); });
    tell(man, TEXT.more);
  }
  const settle = text => { const w = get(text), i = Object.keys(game.mem.in ?? {}).indexOf(text); w.paper(true); w.stamp(passes(text) ? 'pass' : 'fail'); w.place(23.9 + i * .1, 1.15 - i * .75 * (i === 1 ? 2.9 : 1), WEST); w.pose('sit'); };

  /** Out of his head, and it is whole. Who was left outside with ΠΕΡΝΑΕΙ goes first, as promised. */
  async function firstVisitor() {
    const owed = Object.keys(game.mem.out ?? {}).find(passes);
    if (owed && once('owed')) { const w = get(owed), by = neos.to(1.7, 0, 1.1); neos.hold(true); w.place(by.x, by.z, EAST); await knocks(w, neos); tell(man, TEXT.promised, true); await pause(.4); await still(w.go(22.6, .1)); drop(owed); neos.hold(false); }
    tell(man, TEXT.try);
  }

  /* ---------- Argyris ---------- */
  const tortoise = game.actor({ ...argyris(), x: LODGE.desk.x, z: LODGE.desk.z, yaw: WEST, give: 0 });
  tortoise.carry(book());
  const desk = (() => { const F = furniture(), b = batch(), at = pose(LODGE.desk.x, 0, LODGE.desk.z, WEST); b.add(F.desk.wood, F.material, { at, line: true }); b.add(F.desk.legs, F.material, { at }); return b.build({ line: .016 }); })();
  const block = box(LODGE.desk.x - .28, LODGE.desk.x + .28, -.62, .62, 0, .78, { tag: 'desk', cam: false });
  scene.add(desk);
  let lifted = false;
  const A = () => game.mem.argyris ?? {}, sign = key => { game.mem.argyris = { ...A(), [key]: true }; game.keep(); };
  function seat(there) {
    lifted = !there; desk.visible = there;
    const i = world.solids.indexOf(block);
    if (there && i < 0) world.solids.push(block); else if (!there && i >= 0) world.solids.splice(i, 1);
    world.grid = null;
    if (there) { tortoise.place(LODGE.desk.x, LODGE.desk.z, WEST, 0); tortoise.seat(.76); tortoise.pose('sit'); tortoise.look('hero'); } else tortoise.place(-60, -60);
    tortoise.model.root.visible = there;
  }
  function envelope() {
    sign('signed'); greeted = true; sound('envelope', hero.x, hero.z); sound('tally', hero.x, hero.z, { delay: .62 });
    hero.bag?.(11, { from: { x: tortoise.x, y: 1.4, z: tortoise.z } });
    tell(PEOPLE.argyris, TEXT.signs, true);
  }
  function lift() {
    seat(false); hero.carry(cargo(), { weight: .55 }); hero.speed = HEAVY; sound('desk', hero.x, hero.z);
    for (const t of ['b', 'ba', 'bab']) if (words.has(t) || !game.mem.in?.[t]) { const w = get(t); w.pose('wait'); }
    line(['bab', 'ba', 'b'], 11, Q.z);
    game.frame({ yaw: WEST }); shot = null;               /* there is only one way to go now */
  }

  /* ---------- Who stands where ---------- */
  function arrange() {
    const v = D('voula'), n = D('neos'), done = neos.whole, sitting = Object.keys(game.mem.in ?? {});
    for (const t of [...words.keys()]) drop(t);
    const w = get('bba');
    post.root.visible = !whole();
    if (!whole()) {
      if (v.rung) { w.place(9.7, -Q.z, EAST); w.pose('wait'); } else { w.place(Q.front - LETTER.w / 2, Q.z, EAST); w.pose('frozen'); voula.set('bb', 'hurt'); }
      const x = Q.front - (v.rung ? 0 : long('bba'));
      post.root.position.set(x - .2, room.floorAt(x - .2, Q.z), Q.z);
      line(LINE, x - .4 - Q.gap, Q.z);
      if (v.invited) voula.invite(); else voula.invite(false);
    } else {
      voula.invite(false);
      w.place(Q.front - LETTER.w / 2 - .4, Q.z, EAST); w.pose('wait');
      /* They are through before you: behind her until you open her too. */
      const list = HALL.filter(t => !sitting.includes(t) && !(done && passes(t)));
      line(v.through ? [...list.filter(t => !game.mem.out?.[t]), ...list.filter(t => game.mem.out?.[t])] : list, v.through ? FRONT : 17.5, Q.z);
      if (done) line(['bab', 'ba', 'b'].filter(t => !sitting.includes(t)), 11 - long('bba') - .4, Q.z);
    }
    for (const t of sitting) settle(t);
    neos.invite(!!n.parcel && !done);
    ready = !!n.parcel; served = gone = null; hits = bells = 0; busy = false;
    seat(true);
  }

  /* ---------- The picture ---------- */
  let shot = null, entered = false, lost = false;
  function film() {
    if (lost !== (voula.mood === null)) { lost = !lost; game.audio.bed?.('snow', lost ? 1 : 0, .05); }   /* her eyes are snow: so is the room */
    if (voula.standing || neos.standing) { shot = 'door'; return; }
    const x = hero.x, now = hero.carrying ? x < 9 ? 'up' : 'free' : entered && x < 3.5 ? 'stairs' : x < 11.9 ? 'down' : x > 22.3 ? 'study' : 'free';
    if (x >= 3.5) entered = false;
    if (now === shot) return;
    shot = now;
    game.frame({ stairs: { ...LODGE.cams.stairs, across: 3 }, down: { pitch: .5, reach: 4 }, up: UP, study: innerWidth < innerHeight ? STUDY_TALL : STUDY, free: null }[now], now === 'stairs' ? 0 : .6);
  }

  /* ---------- On the way ---------- */
  const near = (x, z, r) => Math.hypot(hero.x - x, hero.z - z) < r;
  let queued = 0;
  function passing() {
    const x = hero.x, n = D('neos');
    if (!whole()) { for (const t of ['a', 'b', 'bba']) { const w = words.get(t), p = w?.at(0); if (p && !voiced && Math.abs(p.x - x) < .8 && queued < 2 && (t !== 'bba' || !D('voula').rung) && once(`queue-${t}`)) { queued++; voice(w, TEXT.queue[t]); } } return; }
    if (hero.carrying) {
      if (x < 21 && once('up-neos')) tell(man, TEXT.up.neos, true);
      if (x < 11 && once('up-voula')) { tell(DOORS.voula, TEXT.up.voula); for (const t of ['b', 'ba', 'bab']) words.get(t)?.pose('wave'); }
      return;
    }
    if (n.parcel || neos.whole) { if (neos.isOpen && x > 22.5 && !lifted) { if (A().signed) { if (!greeted) tell(PEOPLE.argyris, TEXT.back); greeted = true; } else if (!A().met) { sign('met'); tell(PEOPLE.argyris, TEXT.met, true); } } return; }
    if (x > 13.2 && once('behind')) neos.say(TEXT.behind, { secs: 2.6, voice: PEOPLE.argyris.voice });
    if (near(LODGE.doors.neos.x, 0, 6) && once('hello')) { tell(man, TEXT.hello); sound('rattle', hero.x, hero.z); }
  }
  let greeted = false;

  /* ---------- What can be used ---------- */
  const at = (id, x, z, r, [verb, title], when, act, more) => ({ id, x, z, reach: r, verb, title, when, do: act, ...more });
  const free = () => !hero.carrying && !neos.standing && !voula.standing;
  const [mx, mz] = LODGE.mats.neos;
  const spots = [
    ...voula.spots, ...neos.spots,
    at('parcel', mx, mz, 1.6, PROMPT.parcel, () => free() && !D('neos').parcel && !neos.whole, parcel),
    at('latch', mx, mz, 1.15, PROMPT.latch, () => free() && ready && !neos.whole && !game.mem.latch, () => neos.stand('latch')),
    at('argyris', LODGE.desk.x - .9, 0, 1.5, PROMPT.envelope, () => free() && !lifted && neos.isOpen && !A().signed, envelope),
    at('desk', LODGE.desk.x - .9, 0, 1.5, PROMPT.desk, () => free() && !lifted && neos.isOpen && !!A().signed, lift, { peck: true })
  ];

  const mat = id => { const d = id === 'voula' ? voula : neos, p = d.part('mat'); return { x: p.x, y: 0, z: p.z, yaw: EAST }; };
  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'inside', sounds: new URL('./sounds.js', import.meta.url),
    exit: { x: LODGE.top.x0 + .1, z: 0, r: .6, to: 'k25' },
    spawn(from, given) {
      if (given?.door) return mat(given.door);
      return D('voula').open ? { x: 18.4, y: 0, z: -.4, yaw: EAST } : { x: 1.9, y: LODGE.top.y, z: 0, yaw: EAST };
    },
    start(from, given) {
      life++; clocks = []; lines = []; saying = null; voice(null); greeted = false; shot = null; queued = 0;
      if (hero.carrying) hero.carry(null);
      for (const d of doors) d.refresh();
      room.back(1); room.gates((game.shared ?? {}).gates ? 1 : 0);
      arrange();
      entered = !given?.door && hero.x < 3.5;
      const d = given?.door === 'voula' ? voula : given?.door === 'neos' ? neos : null;
      if (d?.mood) { d.stand('knock', { now: true }); if (d === neos && !D('neos').open) firstVisitor(); }
      film();
    },
    stop() { life++; clocks = []; voice(null); for (const d of doors) d.stop(); game.frame(null); },
    update(dt, time, who) {
      for (const c of clocks.splice(0)) if ((c.secs -= dt) <= 0) c.f(); else clocks.push(c);
      if (voiced && (voiced.left -= dt) <= 0) voiced = null;
      for (const w of words.values()) { if (!w.moving) w.look(hero.x, hero.z); w.update(dt, time); }
      for (const d of doors) d.update(dt, time);
      room.update(dt, time, who);
      film(); passing(); speak(dt);
    },
    on: { step() { if (hero.carrying) sound(hero.x > 2.2 && hero.x < 7.3 ? 'desk-stair' : 'desk', hero.x, hero.z, { gain: .5 }); } },
    probe: { voula, neos, words, room, tortoise }
  };
}
