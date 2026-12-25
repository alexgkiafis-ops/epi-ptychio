/* The tower (docs/places/tower.md): from the gate of the plateau to the night. This file makes it happen. What there is to know about it is play.js
   (machines, goals, the checks), what is said is lines.js, what one sees is room.js, and the machines are land/reel.js, land/bench.js, land/twin.js.

   How it hangs together, as on the coast (coast/index.js)
     mem          what is remembered, listed in play.js. It only grows, and whatever is achieved is written at once, at the end of a talk
     update()     looks where the player is, and everything follows from that and from mem: where grandma stands, what is at hand, the goal line
     tell()       one talk after the other, every line waits for E, and the player walks on meanwhile
   Punch house (1), stairs and U (2), D and the third lamp (3), fisher (4), mirror (5), Daphne and the sun (6), lanterns, in this order below.

   Where everything stands is room.points, how it moves is written at the head of room.js. */
import { box, circle } from '../../../engine/physics.js';
import { createAnswer } from '../../../ui/answer.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { button, row } from '../../../ui/pieces.js';
import { createBench } from '../land/bench.js';
import { createLever } from '../land/lever.js';
import { createPunch } from '../land/punch.js';
import { createReel } from '../land/reel.js';
import { OFFSET, course } from '../land/country.js';
import { boatModel, createRide, journey } from '../land/ride.js';
import { C, bar, moving } from '../land/tools.js';
import { createTwin } from '../land/twin.js';
import { SEP21_3 } from '../sheets/reduction.js';
import { SEP24_3 } from '../sheets/symmetric.js';
import { folk } from './folk.js';
import { createLanterns } from './lanterns.js';
import { createRoom } from './room.js';
import { DAFNI, EARLY, FISHER as PSARAS, HERE, IDLE, LANTERN, MIRROR as KATHREFTOU, PLATE_H, PROOF, PUNCH, QUEUE, TELESCOPE, TOP, WRONG } from './lines.js';
import { A, B, D, FISHER, HELP, MIRROR, blamed, blamedOne, goal, keepText, pressed, quest, told, tryD, tryFisher, tryMirror, tryOld } from './play.js';

const near = (a, b, r, up = 2.5) => !!b && Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs((a.y ?? 0) - (b.y ?? 0)) < up;
const ε = w => w || 'ε';
/** What D runs through on the small tape once it has its answer: it reads the first signs of a ribbon, and then goes on for ever, or stops. */
const RIBBON = '(q00,a000,', reads = stops => ({ symbols: [...new Set(RIBBON)], states: ['s', 'q', 'h'], start: 's', halts: stops ? ['h'] : [], moves: [['s', '⊔', 'q', '→'], ...[...new Set(RIBBON)].map(c => ['q', c, 'q', '→']), ['q', '⊔', stops ? 'h' : 'q', stops ? '⊔' : '→']] });
const MILLER = ['(q00, a000, q01, a011)', '(q01, a100, q01, a101)', '(q01, a101, q01, a011)', '(q01, a000, q11, a000)'];

export async function createPlace(game) {
  const { mem, shared } = game, h = game.hero, keep = () => game.keep();
  const room = createRoom(game), { scene, world, points: P } = room, spots = [], machines = [];
  const add = m => { scene.add(m.group); world.solids.push(...m.solids ?? []); world.grid = null; machines.push(m); return m; };
  /** The spots of the machines change when a bench is turned over: one list for the game, always the ones of now. */
  const own_ = [], fill = () => { spots.length = 0; spots.push(...own_.map(level), ...machines.flatMap(m => m.spots ?? []).map(level)); };
  /** Four floors stand over each other here: a thing is only at hand for who stands on the same one. */
  const levels = new WeakMap(), level = o => { if (!levels.has(o)) { const when = o.when; o.when = () => Math.abs((o.who?.y ?? o.y ?? h.y) - h.y) < 2.2 && (when?.() ?? true); levels.set(o, true); } return o; };
  let first = null;
  const at = p => ({ x: p.x, y: p.y, z: p.z });
  const ride = createRide(game);

  /* ---------- People ---------- */
  const WHO = {}, gone = {};
  const person = (id, p, more = {}) => WHO[id] = game.actor({ ...folk(id), x: p.x, y: p.y, z: p.z, yaw: p.yaw ?? p.face ?? 0, give: .1, ...more });
  person('granny', P.granny.stairs, { give: .2 });
  person('dafni', P.dafni); if (!mem.miller || mem.miller < 2) person('miller', P.miller); person('stationmistress', P.station); person('fisher', P.fisher); person('mirror', P.mirror); person('lefteris', P.lefteris);
  /** Off he goes: down the stairs, or (from behind the counter, which has no way out) as soon as the player is somewhere else. */
  const off = new Set();
  function leaves(id, stairs) {
    const who = WHO[id];
    if (!who || gone[id]) return;
    gone[id] = true;
    who.pose('idle'); who.look(null);
    const end = () => { if (id === 'fisher') { const p = P.fisherPier; who.place(p.x, p.z, p.yaw ?? 0, p.y); gone.fisher = false; } else { who.remove(); delete WHO[id]; } };
    if (stairs === 'later') { gone[id] = false; off.add(id); return; }
    if (!stairs) return end();
    const steps = async () => { for (const deg of stairs) { const p = room.stairs(deg); await who.walk(p.x, p.z, { y: p.y }); } };
    Promise.race([steps(), new Promise(ok => setTimeout(ok, 14000))]).then(end);
  }
  /** The ways down, as angles of room.stairs: from the top, and from the step of the miller. up: Daphne's way from the landing to the top. */
  const DOWN = { top: [560, 540, 520, 500, 480], miller: [290, 270, 250, 230], station: [222, 206, 190, 170], up: [395, 410, 430, 450, 470, 490, 510, 530, 548, 562] };
  /** What the camera shows for a few seconds. */
  const SHOTS = { lamps: { from: { x: 38, y: 26, z: 9 }, at: { x: 9, y: 27.6, z: 0 }, across: 24 }, sun: { from: { x: 15, y: 24, z: 27 }, at: { x: -85, y: 27, z: 21 }, across: 60 } };

  /* ---------- Talk: one after the other, and some of it only once he has taken a step ---------- */
  const line = [], later = [];
  let talking = false, from = { x: 0, z: 0 };
  function tell(who, lines, { between } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? [WHO[l[0]] ?? WHO.granny, l[1]] : [typeof who === 'string' ? WHO[who] : who, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line.push({ all, between, done }); talk(); });
  }
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) {
        const t = line.shift();
        for (const [i, [who, text]] of t.all.entries()) { t.between?.(i); await s.say(who ?? null, text); }
        t.done();
        await s.wait(.05);
      }
    }, { free: true }).then(() => { talking = false; from = { x: h.x, z: h.z }; talk(); });
  }
  /** Said once in all time. → true if it is said now */
  function once(key, who, lines, o) {
    if (mem.said?.[key]) return null;
    mem.said = { ...mem.said, [key]: true }; keep();
    return tell(who, lines, o);
  }
  const after = (who, lines, done, o) => later.push({ who, lines, done, o });
  const listen = (part, o = {}) => WHO.granny && tell('granny', part, o);

  /** A scene that takes the camera. Whatever happens in it, the player gets his eyes and the goal line back. */
  const movie = (id, run) => game.scene(id, async s => { try { await run(s); } finally { film = null; await s.look(null); } });

  /* ================ 1: the punch house ================ */
  let busy = false, film = null, explains = false, won = null, paper = null, night = -1;
  const punch = add(createPunch(game, { id: 'punch', at: at(P.punch), face: P.punch.face, machine: A, name: 'Α', on: {
    again() { if (!talking) tell('granny', PUNCH.again); },
    press(i, order) {
      const first = !pressed(mem);
      mem.keys = { ...mem.keys, [i]: true }; keepText(mem, 'order', JSON.stringify(order)); keep(); punch.hint(null);
      if (first) return void tell('granny', [...PUNCH.first[i], PUNCH.codes]).then(() => pressed(mem) < 3 && punch.hint(true));
      if (pressed(mem) < 3) return void punch.hint(true);
      punch.crown(true); punchLever.hint(true);
      tell('granny', [...order.join() === '0,1,2' ? [] : [PUNCH.order], ...PUNCH.whole]);
    }
  } }));
  const punchLever = add(createLever(game, { id: 'pull', at: at(P.punchLever), face: P.punchLever.face, title: 'Μοχλός', when: () => !mem.sent && !paper, refuse: () => pressed(mem) < 3, on: { refuse() { if (!talking) tell('granny', PUNCH.early); } }, async do() {
    punchLever.hint(false); mem.sent = true; keep();
    game.won(['machine-code'], { spot: 'punch' }); game.note('machine-code');
    tell('granny', PUNCH.sent);
    await punch.send({ to: at(P.pipe) }); arrives();
  } }));

  /* ================ 2: the small tape, and U ================ */
  const big = add(createReel(game, { id: 'big', at: at(P.reelBig), face: P.reelBig.face, cells: P.reelBig.cells ?? 36, bend: P.reelBig.bend ?? 0, up: P.reelBig.up ?? 1.5, lit: 8, stand: false }));
  /* Its counter hangs at the end of the wall: the lens does not go into it. */
  { const c = big.where('crank'); world.solids.push(circle(c.x, c.z, .85, c.y - 1.2, c.y + 1.7, { veil: true })); }
  big.load({ machine: B, word: 'aa', name: '⟨⟨Β⟩⟩', input: 'w = aa', after: 1612 });
  const test = add(createReel(game, { id: 'crank', at: at(P.reelTest), face: P.reelTest.face, cells: 12, crank: true, crankWhen: () => !!mem.sent && !mem.ran && !busy && !paper, on: {
    turn() { if (!mem.ran) test.step(); tape(); },
    halt() { if (mem.ran || !mem.sent || proving()) return; mem.ran = true; keep(); test.hint(false); hide(); show(row(test.strip), 'ran'); tell('granny', TOP.u).then(() => shown === 'ran' && hide()); after('granny', TOP.waitsToo); after('granny', PROOF.halting, () => { mem.said = { ...mem.said, halting: true }; keep(); }); }
  } }));
  for (const o of test.solids) delete o.cam;
  const proving = () => !!mem.cover && bench.missing.length === 0;
  function arrives(now) { if (mem.cover && told(mem, 'd')) return; test.load({ machine: A, word: 'aa', name: '⟨⟨Α⟩⟩', input: 'w = aa', after: mem.ran ? 9 : 0 }); test.hint(!mem.ran); if (!now) game.sound('arrive', P.reelTest); }

  /* ================ 3: D and the third lamp ================ */
  const HEADS = { D: { slots: [{ id: 'ask', head: 'Πρώτα', fixed: D.fixed }, ...D.slots.map(s => ({ id: s.id, head: s.label }))], plates: D.plates, title: D.title } };
  let red = {};   /* the slot that is to blame, at each bench */
  const bench = add(createBench(game, { id: 'd', at: at(P.benchD), face: P.benchD.face, side: P.benchD.side, ...HEADS.D, on: changes('d', () => bench) }));
  /** A plate was taken, laid or dropped at a bench: remembered, no longer red, and the buttons are right again. */
  function changes(key, get) {
    return {
      take(e) { if (key === 'two') help = null; if (e.from && e.from === red[key]) { red[key] = null; get().blame(null); } store(key); touched(key); buttons(true); },
      lay(e) { if (e.slot === red[key]) { red[key] = null; get().blame(null); } store(key); laid(key); buttons(true); },
      drop() { store(key); buttons(true); }, clear() { red[key] = null; get().blame(null); store(key); buttons(true); }
    };
  }
  const KEYS = { d: 'd', two: () => quest(mem) === 'mirror' && !old() ? 'rows' : 'plate' };
  function store(key) {
    const name = key === 'd' ? 'd' : KEYS.two();
    if (key === 'two' && (old() || !quest(mem))) return;
    keepText(mem, name, (key === 'd' ? bench : two).text()); keep();
  }
  function touched(key) { if (key === 'two' && quest(mem) === 'fisher') once('bench', 'granny', PSARAS.bench)?.then(() => once('last', 'granny', PSARAS.last)); }
  function laid(key) {
    if (key === 'd' && !bench.missing.length && !mem.halting) { own(); once('own', 'granny', PROOF.own); }
    if (key === 'two' && quest(mem) === 'fisher' && !two.missing.length && !mem.helper) { twin.ask(true); once('twin', 'granny', PSARAS.twin); }
  }
  /** D on the small tape, with its own ribbon beside it. */
  function own() { const p = bench.read(); test.load({ machine: reads(p.yes === 'stop'), word: RIBBON, ribbon: ['⟨⟨D⟩⟩'], name: 'Μηχανή', input: 'w = ⟨⟨D⟩⟩' }); test.auto = false; test.hint(false); game.sound('arrive', P.reelTest); }
  const oracle = (id, words, p) => add(createLever(game, { id, at: at(p), face: p.face, words, title: `Μοχλός ${words}`, when: () => !!mem.cover && !mem.halting && !busy && !bench.held && !paper, refuse: () => bench.missing.length > 0, on: { refuse() { if (!talking) tell('granny', PROOF.early); } }, do: () => answer(id) }));
  const levers = { yes: oracle('yes', 'ΝΑΙ', P.leverYes), no: oracle('no', 'ΟΧΙ', P.leverNo) };
  async function answer(which) {
    if (busy) return;
    busy = true; bench.lock(true); bench.shine(which); hide();
    await game.scene('oracle', async s => {
      const p = bench.read(), r = tryD(p, which);
      room.lamp('no', false); room.lamp('yes', false); room.lamp(which, true); game.sound(which, P.reelTest);
      test.load({ machine: reads(r.halts), word: RIBBON, ribbon: ['⟨⟨D⟩⟩'], name: 'Μηχανή', input: 'w = ⟨⟨D⟩⟩' }); test.auto = false;
      await s.wait(1.1); test.run(7); await s.wait(r.halts ? 2.4 : 4);
      if (r.halts) game.sound('halt', P.reelTest);
      busy = false; bench.lock(false); bench.shine(null);
      if (!r.wrong) {
        red.d = which; bench.blame(which); game.lost(['opposite-machine'], { spot: 'top', sign: 'Φτιάχνει μηχανή που κάνει ό,τι της είπαν' }); keep();
        tell('granny', which === 'yes' ? PROOF.agreesYes : PROOF.agreesNo).then(() => room.lamp(which, false));
        return;
      }
      const other = which === 'yes' ? 'no' : 'yes', both = !!mem.tried?.[other];
      /* The other plate may still be the wrong one: then the other lever shows it. */
      mem.tried = { ...mem.tried, [which]: true }; keep();
      tell('granny', [...PROOF[which], ...both ? [] : [which === 'yes' ? PROOF.yesFirst : PROOF.noFirst]]).then(() => { if (!both) room.lamp(which, false); });
      if (both) after('granny', PROOF.over, () => {
        room.lamp('yes', false); room.lamp('no', false); test.stop();
        mem.halting = true; keep(); game.won(['own-code', 'opposite-machine', 'halting-verdict'], { spot: 'top' }); game.note('halting-verdict'); room.crate?.(true);
        tell('granny', PROOF.crate);
      });
    }, { free: true });
    busy = false; bench.lock(false); buttons(true);
  }
  const lampOn = () => h.carrying?.userData?.lamp === true;
  function takeLamp() { const m = room.lampModel(); m.userData.lamp = true; h.carry(m, { weight: .35 }); room.crate(false); game.sound('lift', P.crate); }
  const hangs = () => movie('lamp', async s => {
    film = 'Η τρίτη λάμπα ανάβει';
    h.carry(null); hide(); s.look(SHOTS.lamps, { secs: 1 }); await s.wait(.9); room.hang(true); game.sound('mark', P.hook); await s.wait(2.2);
    room.lamp('unknown', true); game.sound('third', P.unknown ?? P.hook); big.stop(); game.audio.layer('lamp', 1, 4); game.audio.bed('wires', 0, 3);
    await s.wait(3); await s.look(null);
    film = null;
    /* All of it here, with nothing to wait for in between. */
    mem.lamp = true; shared.lit = { ...shared.lit, tower: true }; keep(); game.rescue('halt');
    tell('granny', PROOF.lamp); after('granny', PROOF.lefteris, () => leaves('lefteris', DOWN.top)); language();
  });
  /** What the exam calls all this: H, on a plate that stays there. */
  function language() { if (mem.h) return; after('granny', PROOF.h, () => { mem.h = true; keep(); if (shown === 'h') hide(); game.note('machines-as-members'); after('granny', mem.mirror ? PROOF.nextDone : PROOF.next); }, { between: i => { if (i) return; plateH(); hide(); show(Object.assign(document.createElement('p'), { className: 'piece asks', textContent: PLATE_H }), 'h'); } }); }
  let H = null;
  function plateH() {
    if (H) return;
    const { x, y, z } = P.benchD, w = 4.2, g = moving([[bar(-w / 2, w / 2, 2.6, 3.8, -.05, .05), C.plank], [bar(-w / 2 + .1, -w / 2 + .24, 0, 3.5, -.16, -.05), C.wood], [bar(w / 2 - .24, w / 2 - .1, 0, 3.5, -.16, -.05), C.wood]]);
    g.position.set(x - 1.9, y, z); g.rotation.y = P.benchD.face; scene.add(g); H = g;
    game.writing({ on: g, at: { x: 0, y: 3.2, z: .07 }, face: 0, w: w - .2, h: 1.04, ground: '#fff0c8', ink: '#1c1208', text: PLATE_H.replace('| ', '|\n') });
    for (const k of [-1, 1]) world.solids.push(box(x - 2.1, x - 1.8, z + k * (w / 2 - .17) - .12, z + k * (w / 2 - .17) + .12, y, y + 3.5)); world.grid = null;
    game.sound('mark', { x: x - 1.9, z });
  }

  /* ================ 4 and 5: the landing ================ */
  const LAY = {
    fisher: { slots: [...FISHER.fixed.map((t, i) => ({ id: `f${i}`, fixed: t })), { id: 'last' }], plates: FISHER.plates, title: FISHER.title },
    mirror: { slots: MIRROR.slots.map(s => ({ id: s.id, head: s.label })), plates: MIRROR.plates, title: MIRROR.title }
  };
  const two = add(createBench(game, { id: 'two', at: at(P.benchTwo), face: P.benchTwo.face, side: P.benchTwo.side, room: 4, ...LAY.fisher, on: changes('two', () => two) }));
  const twin = add(createTwin(game, { id: 'twin', at: at(P.twin), face: P.twin.face, up: P.twin.up, words: FISHER.words.map(ε), question: FISHER.asks,
    left: { head: 'Αν η M σταματάει με τη w', ribbon: A, name: '⟨⟨Α⟩⟩', note: 'w = aa' }, right: { head: 'Αν η M δεν σταματάει με τη w', ribbon: B, name: '⟨⟨Β⟩⟩', note: 'w = aa' } }));
  /* The camera of the counter stays on this side of the board: behind it one would only see its back. */
  for (const o of twin.solids) delete o.cam;
  /** The M′ of the fisher is still on the bench, and is tried out on the question of the mirrors. */
  const old = () => quest(mem) === 'mirror' && !!mem.fisher && !mem.old;
  let help = null, stage = null, turned = false;
  /** The bench and the board as they have to be for whoever is being helped. */
  function dressTwo(now = true) {
    const want = quest(mem) === 'mirror' ? old() ? 'old' : 'mirror' : mem.mirror ? 'after' : mem.fisher ? 'done' : 'fisher';
    if (want + !!quest(mem) === stage) return;
    stage = want + !!quest(mem); red.two = null;
    const rows = want === 'mirror' || want === 'after';
    if (rows !== turned) { turned = rows; two.load(rows ? LAY.mirror : LAY.fisher, { now: true }); fill(); } else { two.lock(false); two.clear(); } two.blame(null); if (!now) game.sound('flip', P.benchTwo);
    if (want === 'old' || want === 'done') two.put('last', 'accept'); else if (want === 'after') for (const [id, p] of Object.entries(MIRROR.right)) two.put(id, p);
    else if (told(mem, rows ? 'rows' : 'plate')) two.restore(told(mem, rows ? 'rows' : 'plate'));
    two.lock(want === 'old' || want === 'done' || want === 'after' || (rows ? !!mem.picky : !!mem.helper) || !quest(mem));
    const q = rows || want === 'old' ? MIRROR : FISHER;
    twin.set({ words: q.words.map(ε), question: q.asks }); twin.ask(want !== 'fisher' || !two.missing.length);
    buttons(true);
  }
  const trial = add(createLever(game, { id: 'trial', at: at(P.trial), face: P.trial.face, title: 'Μοχλός της δοκιμής', when: () => !!quest(mem) && !busy && !two.held && !paper && !(quest(mem) === 'fisher' ? mem.helper : mem.picky), refuse: () => !old() && two.missing.length > 0, on: { refuse() { if (!talking) tell('granny', EARLY); } }, do: tries }));
  async function tries() {
    if (busy) return;
    const who = quest(mem), was = old(), p = two.read(), r = was ? tryOld() : who === 'fisher' ? tryFisher(p.last) : tryMirror(p);
    busy = true; two.lock(true); hide(); twin.ask(true);
    await game.scene('trial', async s => { await twin.show({ left: r.left.words.map(ε), right: r.right.words.map(ε) }, { left: r.left.yes, right: r.right.yes }, { fast: () => s.skipped }); await s.wait(.6); }, { free: true });
    busy = false; two.lock(false);
    if (was) { two.lock(true); won = 'Δες τι βγήκε στις δύο στήλες'; return void tell('granny', KATHREFTOU.oldShows).then(() => { won = null; mem.old = true; keep(); game.won(['test-on-extremes'], { spot: 'mirror' }); dressTwo(false); after('granny', KATHREFTOU.rows); }); }
    if (r.ok) return who === 'fisher' ? helped() : picked(r);
    const slot = who === 'fisher' ? 'last' : r.why === 'one' ? blamedOne(p) : blamed(r.why);
    red.two = slot; two.blame(slot); buttons(true);
    game.lost([who === 'fisher' ? 'helper-machine' : 'picky-helper'], { spot: who }); game.stuck(who);
    mem[`fails${who === 'fisher' ? 1 : 2}`] = (mem[`fails${who === 'fisher' ? 1 : 2}`] ?? 0) + 1; keep();
    /* The lens stays on the two columns as long as she speaks of them and he stands there. */
    explains = true; tell('granny', WRONG[r.why]).then(() => { explains = false; });
    /* The second time she knows a smaller question of the same kind. He may go there, or try again. */
    if (mem[`fails${who === 'fisher' ? 1 : 2}`] === 2 && !mem.lanterns?.[HELP[who]]) { help = HELP[who]; tell('granny', LANTERN.help); }
  }
  function helped() {
    help = null;
    two.lock(true);
    won = 'Δες τι βγήκε στις δύο στήλες'; tell('granny', PSARAS.right).then(() => { won = null; mem.helper = true; keep(); game.note('helper-machine'); WHO.fisher?.pose('hold'); after('granny', PSARAS.paper); });
  }
  function picked(r) {
    help = null;
    two.lock(true);
    const plain = () => { for (const [id, p] of Object.entries(MIRROR.right)) if (two.read()[id] !== p) two.put(id, p); game.sound('flip', P.benchTwo); };
    const said = r.flipped ? KATHREFTOU.flipped : r.usual ? KATHREFTOU.right : KATHREFTOU.other;
    won = 'Δες τι βγήκε στις δύο στήλες'; tell('granny', said).then(() => {
      won = null;
      if (!r.usual) plain();
      mem.picky = true; if (!mem.fails2) mem.first = true; keepText(mem, 'rows', two.text()); keep(); game.note('picky-helper');
      after('granny', KATHREFTOU.paper);
    });
  }
  /** The sheet of the fisher, or of the woman with the mirrors: it goes on where it was put away. */
  const SHEETS = { fisher: { sheet: SEP21_3, draft: 'draft1' }, mirror: { sheet: SEP24_3, draft: 'draft2' } };
  function write(who) {
    if (paper) return;
    const { sheet, draft } = SHEETS[who];
    const put = kept => { keepText(mem, draft, JSON.stringify(kept)); keep(); };
    game.scene(`sheet-${who}`, async s => {
      hide(); paper = createAnswer(game, sheet, { reader: 'Η γιαγιά', keep: put });
      let got = null;
      try { let kept; try { kept = JSON.parse(told(mem, draft) || 'null') ?? undefined; } catch { /* a text that was cut off */ } got = await paper.write(s, kept); } finally { paper.remove(); paper = null; }
      put(got.kept);
      if (!got.done) return;
      for (const w of got.wrong) game.lost([w.skill ?? 'write-reduction'], { spot: `sheet-${who}` });
      if (who === 'fisher') {
        mem.fisher = true; keep(); game.award('sept21-3'); game.won(['helper-machine', 'reduction-arrow', 'write-reduction'], { spot: 'fisher', hard: got.first ? 2 : 1 });
        tell('granny', PSARAS.done).then(() => leaves('fisher', 'later'));
      } else {
        mem.mirror = true; keep(); game.award('sept24-3'); game.won(['picky-helper', 'test-on-extremes', 'machine-proof-answer'], { spot: 'mirror', hard: got.first || mem.first ? 2 : 1 });
        tell('granny', KATHREFTOU.done).then(() => { leaves('mirror', 'later'); leaves('fisher', 'later'); leaves('miller', DOWN.miller); leaves('stationmistress', DOWN.station); });
        if (!mem.daphne) WHO.dafni.place(P.dafniUp.x, P.dafniUp.z, P.dafniUp.yaw ?? 0, P.dafniUp.y);
      }
      dressTwo();
    }, { free: true });
  }

  /* ---------- What the people of the queue say ---------- */
  /** One who has not been up yet hears the question, and may say that he knows this already. */
  function asks(who) {
    return game.scene(`queue-${who}`, async s => {
      for (const l of QUEUE[who]) await s.say(WHO[who], l);
      if (mem.lamp) return;
      if (await s.ask(WHO[who], QUEUE.know.ask, QUEUE.know.answers)) return void await s.say(WHO[who], QUEUE.know.no);
      mem[`${who}Met`] = true; keep(); dressTwo(false);
    });
  }
  const meet = { fisher() {
    if (mem.fisher) return tell('fisher', mem.night ? PSARAS.boat : PSARAS.pier);
    if (mem.helper) return write('fisher');
    if (mem.fisherMet) return tell('fisher', PSARAS.again);
    if (!mem.lamp) return asks('fisher');
    tell('fisher', PSARAS.asks).then(() => { mem.fisherMet = true; keep(); dressTwo(false); });
  }, mirror() {
    if (mem.mirror) return tell('mirror', KATHREFTOU.done[0]);
    if (mem.picky) return write('mirror');
    if (mem.mirrorMet) return tell('mirror', KATHREFTOU.again);
    if (!mem.lamp) return asks('mirror').then(() => mem.mirrorMet && begun());
    tell('mirror', KATHREFTOU.asks).then(() => { mem.mirrorMet = true; keep(); dressTwo(false); begun(); });
  }, dafni() {
    if (mem.mirror && mem.lamp && !mem.daphne) return void tell('dafni', DAFNI.up).then(() => { mem.daphne = true; keep(); climbs(); });
    if (mem.daphne && !mem.night) return area === 'top' ? last() : tell('dafni', DAFNI.up);
    if (mem.night) return tell('dafni', DAFNI.answer[0][1]);
    if (mem.met) return tell('dafni', DAFNI.again);
    tell('dafni', DAFNI.queue).then(() => { mem.met = true; keep(); after('dafni', DAFNI.tip); after('granny', HERE); });
  }, stationmistress() { tell('stationmistress', QUEUE.station); }, lefteris() { tell('lefteris', mem.said?.lefteris ? TOP.waits : TOP.lefteris); mem.said = { ...mem.said, lefteris: true }; keep(); },
  miller() {
    if (!mem.miller) return void tell('miller', QUEUE.miller).then(() => { mem.miller = 1; keep(); });
    game.scene('miller', async s => {
      const p = document.createElement('p'); p.className = 'piece asks'; p.textContent = MILLER.join(', '); game.panel(p); shown = 'miller';
      const got = await s.ask(WHO.miller, 'Πόσες καταστάσεις γράφει η κορδέλα μου;', ['Δύο', 'Τρεις', 'Τέσσερις']);
      for (const l of got === 1 ? QUEUE.states : QUEUE[got ? 'four' : 'two']) await s.say(WHO.granny, l);
      hide();
      if (got !== 1) return void game.lost(['machine-code'], { spot: 'miller' });
      await s.say(WHO.miller, QUEUE.goes);
      mem.miller = 2; keep(); game.won(['machine-code'], { spot: 'miller' }); leaves('miller', DOWN.miller);
    });
  } };
  /** Daphne goes up before him. If he is faster, or she is held up, she is there all the same. */
  async function climbs() {
    const d = WHO.dafni, p = P.dafniTop; let there = false;
    const steps = async () => { for (const deg of DOWN.up) { if (there) return; const q = room.stairs(deg); await d.walk(q.x, q.z, { y: q.y, run: true }); } if (!there) await d.walk(p.x, p.z, { y: p.y, yaw: p.yaw }); };
    await Promise.race([steps(), new Promise(ok => { const t = setInterval(() => { if (area === 'top' || mem.night) { clearInterval(t); ok(); } }, 300); setTimeout(() => { clearInterval(t); ok(); }, 25000); })]);
    there = true; if (Math.hypot(d.x - p.x, d.z - p.z) > 1 || Math.abs(d.y - p.y) > .5) d.place(p.x, p.z, p.yaw ?? 0, p.y);
  }
  const begun = () => old() ? tell('granny', KATHREFTOU.old) : tell('granny', KATHREFTOU.rows);

  /* ================ 6: Daphne, and the sun ================ */
  const last = () => movie('last', async s => {
    await s.say(WHO.dafni, DAFNI.asks);
    film = 'Δες ποια λάμπα θα ανάψει'; room.lamp('unknown', false); s.look(SHOTS.lamps, { secs: 1 });
    big.run(1.4); await s.wait(2.6); big.stop(); room.lamp('unknown', true); game.sound('third', P.unknown ?? P.hook); await s.wait(1.6); await s.look(null); film = null;
    for (const [who, l] of DAFNI.answer) await s.say(WHO[who], l);
      }).then(() => tell('granny', DAFNI.sun)).then(() => mem.night || movie('sunset', async s => {
    film = 'Ο ήλιος δύει'; room.lamp('unknown', false); room.lamp('yes', true); game.sound('yes', P.unknown ?? P.hook);
    s.look(SHOTS.sun, { secs: 1.4 });
    night = Math.max(night, .001); for (const l of ['high', 'lamp']) game.audio.layer(l, 0, .4); game.sound('sunset', { delay: .3 }); await s.wait(4.8); for (const l of ['high', 'lamp', 'whole']) game.audio.layer(l, 1, 6); await s.look(null);
    film = null;
    mem.night = true; shared.lit = { ...shared.lit, sun: true }; keep(); game.rescue('sink'); game.award('sunset');
    after('granny', DAFNI.night);
  }));
  /** The first time the boat is the way home: over the bay in the dark, with grandma beside him and nobody talking. Half way his eyelids close, and he
      wakes up in the classroom. After that it is the boat of the country, over to the coast. Without the light of the coast it goes nowhere. */
  let trip = null;
  function boat() {
    if (!shared.lit?.lighthouse) return void tell('fisher', PSARAS.dark);
    if (mem.home) return void ride('boat');
    if (!trip) home();
  }
  const seat = () => { if (h.doing !== 'sit') return; const p = trip?.position ?? h, yaw = trip?.rotation.y ?? h.yaw; WHO.granny.place(p.x - Math.sin(yaw) * .85, p.z - Math.cos(yaw) * .85, yaw, p.y + (trip ? .35 : 0)); };
  async function home() {
    const way = course('crossing'), o = OFFSET['k25/tower'], go = journey({ length: way.length, secs: 30, ramp: 8 }), root = boatModel(), lids = import('../class/eyes.js').catch(() => null);
    trip = root; line.length = later.length = 0; hide(); film = 'Η βάρκα σε πάει στο σπίτι';
    const place = () => { const p = way.at(go.s); root.position.set(p.x - o.x, p.y - o.y, p.z - o.z); root.rotation.y = p.yaw; return p; };
    const first = place(); room.sail(1); scene.add(root); game.sound('boat', P.boat);
    await h.fly({ x: root.position.x, y: root.position.y + .35, z: root.position.z }, .8, { arc: .5 });
    game.sound('splash', P.boat); game.frame({ reach: 9, up: 1.8, pitch: .16 }, 1.2); h.act('sit', Infinity); h.freeze('calm');
    WHO.granny.pose('knit'); WHO.granny.seat(.45);
    const end = () => { root.removeFromParent(); trip = null; h.freeze(false); h.act(null); WHO.granny.seat(null); WHO.granny.pose('idle'); };
    let time = 0, over = false;
    const wakes = async () => {
      const eyes = await lids; await eyes?.shut(1.8);
      if (!trip) return void eyes?.clear();
      mem.home = true; keep(); game.board(null); end();
      if (!await game.travel('k25', { with: { end: true } })) { eyes?.clear(); film = null; room.sail(0); }
    };
    h.yaw = first.yaw;
    game.board({ spot: null, lost() { end(); film = null; }, tick(dt) {
      time += dt; go.tick(dt); const p = place(), sway = Math.floor(time * 12) / 12;
      root.position.y += Math.sin(time * 1.3) * .05; root.rotation.z = Math.sin(sway * 1.7) * .03;
      if (time > 13 && !over) { over = true; wakes(); }
      return { x: root.position.x, y: root.position.y + .35, z: root.position.z, ground: p.y - o.y, yaw: p.yaw };
    } });
  }

  /* ================ Who stands where ================ */
  let riding = false, area = null, post = null, shown = null, view = null;
  function where() {
    const { x, y, z } = h;
    if (y > 18.4) return 'top';
    if (y > 12.4 && y < 14.2 && x > 5.5 && Math.abs(z) < 5) return 'landing';
    if (y < -40) return 'pier';
    if (y < 1.7) return 'cliff';
    if (x > 24) return 'neck';
    if (y > 2.6) return 'stairs';
    return near(h, P.punch, 6) ? 'punch' : 'yard';
  }
  /** Where grandma waits: where he is if there is something to do there, else where the next thing is. On the stairs she has gone ahead already. */
  const TOP_SIDE = { x: 6.2, y: P.granny.top.y, z: -2.4, yaw: -Math.PI / 2 };   /* beside the crank, out of the picture of the tape */
  function stand() {
    if (area === 'pier' || area === 'cliff') return mem.night ? 'pier' : 'stairs';
    if (area === 'landing' && (quest(mem) || mem.lamp || mem.mirror)) return 'landing';
    if (area === 'top' || area === 'punch') return area;
    if (mem.night) return 'pier';
    if (area === 'neck' || !mem.met && !pressed(mem) && !mem.sent) return 'stairs';
    if (!mem.lamp) return !mem.sent && !mem.cover && !mem.mirror ? 'punch' : 'top';
    return mem.daphne ? 'top' : 'landing';
  }
  function move(now) {
    const to = stand(), p = to === 'top' ? TOP_SIDE : P.granny[to], g = WHO.granny;
    if (trip || to === post && !now || busy || talking && !now) return;
    post = to; g.pose('idle');
    if (now || Math.abs(g.y - p.y) > 1.2 || Math.hypot(g.x - p.x, g.z - p.z) > 16) return void g.place(p.x, p.z, p.yaw ?? 0, p.y);
    g.walk(p.x, p.z, { yaw: p.yaw, y: p.y, run: Math.hypot(g.x - p.x, g.z - p.z) > 7 }).then(ok => { if (!ok && post === to) g.place(p.x, p.z, p.yaw ?? 0, p.y); });
  }
  function enter(to) {
    if (to === area) return;
    area = to; hide(); buttons(true);
    if (to === 'top' || to === 'landing' || to === 'punch' || to === 'pier') { keepText(mem, 'at', to); keep(); }
  }

  /** On an upright phone the landing is too short to see the whole counter from the front: closer, from above, and along with him. The plates are buttons there anyway. */
  const framed = (v, f) => v === 'two' && innerHeight > innerWidth ? { ...f, pitch: .8, reach: 4.2, across: 2.2, about: { ...f.about, k: .25 } } : v === 'two' ? { ...f, pitch: .75 } : f;

  /* ---------- What lies on the screen: the plates as buttons, or the tape that runs ---------- */
  function hide() { if (shown) { shown = null; game.panel(null); } }
  function show(element, id) { if (shown === id && id !== 'plates') return; shown = id; game.panel(element); }
  let hand = null;   /* the bench he stands at */
  function buttons(force) {
    if (paper || busy) return;
    if (!hand) { if (shown === 'plates') hide(); return; }
    if (!force && shown === 'plates') return;
    const row_ = hand.panel();
    if (row_) show(row_, 'plates'); else hide();
  }
  const tape = () => { if (mem.sent && !mem.ran && shown !== 'tape') show(row(test.strip, button('Γύρνα τη μανιβέλα', () => { if (!mem.ran) test.crank(); }, { key: 'KeyR' })), 'tape'); };

  /* ================ What can be used ================ */
  const free = () => lanterns.asking === null && !paper && !busy && !bench.held && !two.held;
  const idle = () => mem.night ? IDLE.end : area === 'punch' && !mem.sent ? IDLE.punch : area === 'top' && mem.sent && !mem.ran ? IDLE.crank : area === 'top' && mem.cover && !mem.halting ? IDLE.d : area === 'landing' && quest(mem) ? IDLE[quest(mem)] : mem.mirror ? IDLE.end : IDLE.stairs;
  function talkGranny() {
    const read = ['halting', 'reductions'].find(b => hasBook(game, b) && !mem.said?.[`book-${b}`]);
    if (read) return once(`book-${read}`, 'granny', IDLE.book[read]);
    tell('granny', idle());
  }
  for (const id of ['dafni', 'miller', 'stationmistress', 'fisher', 'mirror', 'lefteris']) if (WHO[id]) own_.push(WHO[id].spot({ id, when: () => !!WHO[id] && !gone[id] && free(), do: () => meet[id](),
    ...id === 'fisher' || id === 'mirror' ? { reach: 3.3, verb: () => (id === 'fisher' ? mem.helper && !mem.fisher : mem.picky && !mem.mirror) ? told(mem, SHEETS[id].draft) ? 'Συνέχισε' : 'Πάρε' : 'Μίλα', title: () => (id === 'fisher' ? mem.helper && !mem.fisher : mem.picky && !mem.mirror) ? 'Χαρτί της εξέτασης' : WHO[id]?.name ?? '' } : id === 'miller' ? { verb: () => mem.miller ? 'Διάβασε' : 'Μίλα', title: () => mem.miller ? 'Κορδέλα' : 'Μυλωνάς' } : {} }));
  const spot = (id, p, verb, title, act, when = () => true) => ({ id, x: p.x, z: p.z, y: p.y, w: .5, d: .5, reach: 1.5, verb, title, when: () => when() && free(), do: act });
  own_.push(
    WHO.granny.spot({ id: 'granny', when: free, do: talkGranny }),
    spot('telescope', P.telescope, 'Κοίτα', 'Κιάλι', () => telescope()),
    spot('cover', P.cover, 'Τράβα', 'Πανί', () => {
      mem.cover = true; keep(); room.cover(false); bench.show(true); bench.group.visible = true; game.sound('cloth', P.cover); test.hint(false);
      if (!mem.said?.halting) { later.length = 0; tell('granny', PROOF.halting); mem.said = { ...mem.said, halting: true }; after('granny', PROOF.d); } else tell('granny', PROOF.d);
      buttons(true);
    }, () => !mem.cover),
    spot('crate', P.crate, 'Πάρε', 'Τρίτη λάμπα', takeLamp, () => !!mem.halting && !mem.lamp && !lampOn()),
    spot('hook', P.hook, 'Κρέμασε', 'Τρίτη λάμπα', hangs, () => lampOn()),
    spot('boat', P.boat, 'Μπες', 'Βάρκα', boat, () => !!mem.night),
    ...[['halting', P.bookHalting], ['reductions', P.bookReductions]].map(([id, p]) => spot(`book-${id}`, p, 'Πάρε', 'Βιβλίο', () => { collectBook(game, id); room.book(id, false); }, () => !hasBook(game, id)))
  );
  const lanterns = createLanterns(game, room, { tell, busy: () => !free() || talking || !!film, helped(i) { if (help !== i) return; help = null; after('granny', LANTERN.back); } });
  own_.push(...lanterns.spots); fill();
  const telescope = () => movie('telescope', async s => {
    for (const t of TELESCOPE) {
      const p = P[t.at];
      game.sound('telescope', P.telescope);
      const a = P.telescope, d = Math.hypot(p.x - a.x, p.z - a.z), k = 1 - t.near / d;
      await s.look({ from: { x: a.x + (p.x - a.x) * k, y: p.y + t.over, z: a.z + (p.z - a.z) * k }, at: p, across: t.near * .5 }, { secs: .7 });
      await s.say(null, t.text);
    }
    await s.look(null);
  });

  /* ================ What to do now ================ */
  const now = { slots: {} }, mark = { x: 0, y: 0, z: 0 };
  const set = (p, up = 0) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 0) + up; mark.z = p.z; return mark; };
  /** The place in the world of what the goal names. */
  function point(id) {
    if (!id) return null;
    if (/^lantern-/.test(id)) { const p = P.lanterns[+id.slice(8) - 1]; return set(p, (p.top ?? p.y + 2) - p.y + .4); }
    if (WHO[id]) return set(WHO[id], (WHO[id].tall ?? 1.4) + .5);
    if (/^key\d$/.test(id)) return set(punch.where(+id[3]), .3);
    if (id === 'pull') return set(mem.sent || pressed(mem) > 2 ? punchLever.where : punch.where('table') ?? P.punch, .2);
    if (id === 'crank') return set(test.where('crank'), .3); if (id === 'reelTest') return set(test.where('middle'), .9);
    if (id === 'yes' || id === 'no') return set(levers[id].where); if (id === 'trial') return set(trial.where);
    if (id === 'benchD' || id === 'benchTwo') { const b = id === 'benchD' ? bench : two, slot = red[id === 'benchD' ? 'd' : 'two']; return set(b.where(slot ?? (b.held ? b.missing[0] : 'shelf')) ?? P[id], .4); }
    if (id === 'twin') return set(twin.where('answer'), .5);
    if (id === 'boat') return h.y > 1.7 ? set(P.cliff, 1.6) : set(P.boat, 1.4);
    return set(P[id], P[id]?.mark ?? 1.5);
  }
  let want = null;
  const target = { at: () => point(want) };

  /* ================ The place ================ */
  let glint = 0, restarted = null;
  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'silence',
    sounds: new URL('./sounds.js', import.meta.url),
    leave: { to: 'k25' }, passages: [{ ...room.exit, to: 'k25/plateau' }],
    on: { ride({ on, there }) { riding = on; room.sail(on ? 1 : 0); won = on && !there ? 'Η βάρκα σε πάει στην Ακτή' : null; if (on) { WHO.granny.pose('knit'); WHO.granny.seat(.45); seat(); } else { WHO.granny.seat(null); WHO.granny.pose('idle'); post = null; move(true); } } },
    spawn(came) {
      if (restarted) { const p = restarted; restarted = null; return room.spawns[p]; }
      if (came === 'k25/coast') return room.spawns.pier;
      return came === 'k25/plateau' || !mem.at ? room.spawn : room.spawns[mem.at.text] ?? room.spawn;
    },
    start() {
      line.length = later.length = 0; off.clear(); talking = busy = false; film = won = null; riding = explains = false; area = post = shown = view = stage = hand = null; red = {};
      punch.load(JSON.parse(told(mem, 'order') || '[]')); punch.crown(pressed(mem) > 2); punch.hint(mem.met && pressed(mem) < 3 && !mem.sent);
      if (mem.sent) arrives(true); else test.load(null);
      room.cover(!mem.cover, { now: true }); bench.show(!!mem.cover); bench.group.visible = !!mem.cover; if (told(mem, 'd')) bench.restore(told(mem, 'd')); if (mem.cover && !bench.missing.length && !mem.halting) own(); bench.lock(!!mem.halting);
      room.crate(!!mem.halting && !mem.lamp, { now: true }); room.hang(!!mem.lamp, { now: true });
      room.lamp('yes', !!mem.night, { now: true }); room.lamp('no', false, { now: true }); room.lamp('unknown', !!mem.lamp && !mem.night, { now: true });
      if (mem.lamp) { big.stop(); if (WHO.lefteris) leaves('lefteris', null); } else big.run(.9);
      if (mem.h) plateH();
      if (mem.fisher || mem.mirror) leaves('fisher', null); if (mem.mirror) { leaves('mirror', null); leaves('miller', null); leaves('stationmistress', null); }
      const d = mem.night || mem.daphne ? P.dafniTop : mem.mirror ? P.dafniUp : P.dafni; WHO.dafni.place(d.x, d.z, d.yaw ?? 0, d.y);
      for (const b of ['halting', 'reductions']) room.book(b, !hasBook(game, b));
      night = mem.night ? 1 : -1; room.night(mem.night ? 1 : 0, { now: true });
      help = null; lanterns.start(); room.sail(0);
      dressTwo(); game.audio.layer('lamp', mem.lamp ? 1 : 0, .05); game.audio.layer('whole', mem.night ? 1 : 0, .05); game.audio.bed('wires', mem.lamp ? 0 : 1, .05);
      if (mem.lamp && !mem.h) language();
      if (mem.halting && !mem.lamp) room.crate(true, { now: true });
      from = { x: h.x, z: h.z };
      enter(where()); move(true);
    },
    stop() { trip = null; bench.drop(); two.drop(); if (lampOn()) h.carry(null); game.panel(null); game.frame(null); test.stop(); },
    /** Only the bench that is not finished, and he stands before it. */
    restart() {
      const which = quest(mem) && !(quest(mem) === 'fisher' ? mem.helper : mem.picky) ? 'landing' : mem.cover && !mem.halting ? 'top' : null;
      if (which === 'landing') { two.clear(); keepText(mem, quest(mem) === 'mirror' ? 'rows' : 'plate', ''); }
      if (which === 'top') { bench.clear(); keepText(mem, 'd', ''); }
      keep(); restarted = which ?? mem.at?.text ?? null;
    },
    update(dt, time, who) {
      room.update(dt, time, who); if (trip || riding) seat();
      /* The tower stands between the player and these two: nobody draws them then. Nor those below, for somebody in the middle of the hall. */
      if (WHO.lefteris) WHO.lefteris.model.root.visible = h.y > 14 || !!film; if (WHO.stationmistress) WHO.stationmistress.model.root.visible = !film && h.x < 9 && h.y < 19;
      for (const id of ['miller', 'fisher', 'mirror', 'dafni']) if (WHO[id]) WHO[id].model.root.visible = film ? id !== 'miller' : WHO[id].y > 15 || h.y < 18.4 || h.x > 6.5;
      for (const m of machines) m.update(dt, time, who);
      if (two.spots[0] !== first) { first = two.spots[0]; fill(); }
      enter(where());
      if (off.size && area !== 'landing') { for (const id of [...off]) { off.delete(id); leaves(id, null); } }
      if (night > 0 && night < 1) { night = Math.min(1, night + dt / 20); room.night(night); }
      /* What waits for a step of the player. It does not wait for one who is in the middle of something. */
      if (later.length && lanterns.asking === null && !talking && !paper && !busy && !film && Math.hypot(h.x - from.x, h.z - from.z) > .7) { const l = later.shift(); tell(l.who, l.lines, l.o).then(() => l.done?.()); }
      if (!talking && !paper && !busy) {
        if (area === 'punch' && !mem.sent && !pressed(mem)) once('table', 'granny', PUNCH.table)?.then(() => punch.hint(0));
        if (area === 'top' && !mem.lamp && WHO.lefteris && near(h, WHO.lefteris, 9)) once('lefteris', 'lefteris', TOP.lefteris);
        if (area === 'landing' && quest(mem) === 'fisher' && near(h, P.benchTwo, 3)) once('plan', 'granny', PSARAS.plan)?.then(() => after('granny', PSARAS.bench, () => once('last', 'granny', PSARAS.last))) && (mem.said = { ...mem.said, bench: true });
      }
      const b = mem.cover && !mem.halting && near(h, P.benchD, 3.2) ? bench : quest(mem) && !old() && !(quest(mem) === 'fisher' ? mem.helper : mem.picky) && near(h, P.benchTwo, 3.4) ? two : null;
      if (b !== hand && !(hand?.held)) { hand = b; buttons(true); }
      if (hand && shown === null) buttons();
      if (mem.sent && !mem.ran && !mem.cover && area === 'top' && near(h, test.spots?.[0] ? { ...test.spots[0], y: P.reelTest.y } : P.reelTest, 2.4)) tape(); else if (shown === 'tape') hide();
      move();
      /* The camera helps where something is read, and lets go as soon as he walks away. */
      const v = paper || film ? null : area === 'landing' && (busy || (won || explains) && near(h, P.trial, 2.2)) ? 'twin' : busy && area === 'top' ? 'test' : area === 'punch' && !mem.sent && near(h, P.punch, 3.4) ? 'punch' : shown === 'tape' || shown === 'ran' ? 'test' : hand === bench ? 'bench' : hand === two || area === 'landing' && !mem.mirror && (mem.lamp || quest(mem)) && near(h, P.benchTwo, 3.2) ? 'two' : null;
      if (v !== view) { view = v; game.frame(v ? framed(v, { twin, test, punch, bench, two }[v].frame) : null, .9); }
      if ((glint -= dt) < 0) { glint = 4; for (const [id, p] of [['halting', P.bookHalting], ['reductions', P.bookReductions]]) if (!hasBook(game, id) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); }
      const g0 = area === 'landing' ? two : bench;
      Object.assign(now, { lighthouse: !!shared.lit?.lighthouse, area, y: h.y, paper: paper?.goal ? { text: typeof paper.goal === 'string' ? paper.goal : paper.goal.text, at: null } : null, film: film ?? won ?? lanterns.goal, busy, held: g0.held, blame: red[area === 'landing' ? 'two' : 'd'] ?? null, carries: lampOn(), slots: slotsOf(g0), help: help === null ? null : { id: `lantern-${help + 1}`, near: near(h, P.lanterns[help], 3) } });
      const g = goal(mem, now);
      want = g.at; game.goal(g.text, target);
    },
    /* for tools/play/tower.mjs */
    probe: { lanterns, get help() { return help; }, P, room, bench, two, twin, test, big, punch, levers, trial, WHO, red, get area() { return area; }, get talking() { return talking; }, get busy() { return busy; }, get paper() { return paper; }, get later() { return later.length; }, get film() { return film; } }
  };
  /** What the player has laid: a plate that is screwed on does not count. */
  function slotsOf(b) { const r = { ...b.read() }; delete r.ask; for (let i = 0; i < 3; i++) delete r[`f${i}`]; return r; }
}
