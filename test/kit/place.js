/* A place of the game in Node: its real rooms, people, scenes and camera, and the real pigeon that walks, talks and presses E. The carousel uses the same simulated clock as his feet. No picture and no browser, and thirty frames
   a second, as on a weak computer: a minute of the game takes a second or two. For what depends on who stands where, and for how long: test/meet.test.js.
   kit/answers.js watches the goal, the action key and each push in the same frames. kit/picture.js watches speech, the lens and visible jumps.
   Every frame checks every visible actor for sliding and walking on the spot, also in the neighbouring place (kit/land.js). STUDY_STEPS=1 counts frames and visits.

     const g = await enter(place, { course, name, mem, bag, met, size, from, how, bird })
       place    a module with createPlace(game)      mem   what is remembered there (game.mem)      bag   false: he has none, in the yard      size   of the screen, [1280, 720]
       met      { saved, places… } more of the course, for the class
       bird     a real avatar when a test needs to follow what he carries, even through the air
     g.run(secs, each)       time goes by. each(): called in every frame, and true ends it      g.until(when, secs) → was it true in the end?
     g.watch = () => …       called in every frame from now on, whatever he does
     g.go(x, z, { near, secs })     he walks there, round whatever is in the way → has he got there?      g.stand(x, z, yaw)   he is there at once
     g.push(x, z, secs, jump)      he pushes that way (of the world), whatever is there, and jumps first      g.face(p)      turns to it
     g.offered()             id of what E does now, or null      g.act()    E      g.read(secs)   E, until nobody says anything      g.answer(i)   the next question, from 0
     g.goal                  { text, want, why, at: {x, y, z} | null } of the moment      g.said        every line, [who, text]
     g.hero  g.place  g.probe  g.mem  g.game  g.time
     g.leave()  g.back({ from, how, at, start })      out of it, as to the class, and in again. g.back({ mem, bag, met }): in again as somebody else, who remembers that. It is three times
                             as quick as another enter(), but whoever has gone for good from this place (a rescued one) is not there any more
     g.takes(old, d, from)   he comes over the border out of the place `old`, d metres further on in this one, with his step and his look: test/kit/land.js      g.halts   true ends every run()
     g.actors  g.cam         whoever stands here, and the camera that follows him
     g.written               game.writing() requests, with their most recent drawing in redraw
     g.panel                 what the place has hung on the screen (game.panel()), or null
     g.sheet                 the exam sheet that lies there (ui/exam.js and ui/answer.js are a stand-in here), or null. g.sheet.written()   the answer is in ink   g.sheet.done()   it has been folded too
                             g.sheet.leave()   put away: a sheet of ui/exam.js        g.sheet.later()   put away: a paper of ui/answer.js
   Chance is the same in every run. */
import { registerHooks } from 'node:module';
import { PerspectiveCamera, Group, Scene } from 'three';

/* Style sheets are nothing here, and the sheet of an exam is written by whoever tests: it is a page of its own, with its own tests (paper.test.js). */
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    if (url.endsWith('/hall/papers/sheet.js')) return { format: 'module', source: 'export const createSheet = (...a) => globalThis.examSheet(...a);', shortCircuit: true };
    const [, sheet] = /\/src\/ui\/(exam|answer)\.js$/.exec(url) ?? []; if (sheet) return { format: 'module', source: `export const ${{ exam: 'createExam', answer: 'createAnswer' }[sheet]} = (...a) => globalThis.examSheet(...a);`, shortCircuit: true };
    return next(url, context);
  }
});

/* ---------- As much of a page as a place asks for ---------- */
const brush = c => new Proxy({ canvas: c }, {
  get: (t, k) => k in t ? t[k] : k === 'measureText' ? s => ({ width: String(s).length * 6 }) : /ImageData$/.test(String(k)) ? (a, b, w = a, h = b) => ({ width: w, height: h, data: new Uint8ClampedArray(4 * Math.max(1, w | 0) * Math.max(1, h | 0)) }) : () => ({ addColorStop() {}, width: 9 }),
  set: (t, k, v) => { t[k] = v; return true; }
});
class Element {
  #html = '';
  constructor(tag) { Object.assign(this, { tagName: tag.toUpperCase(), children: [], parentNode: null, dataset: {}, attributes: {}, className: '', textContent: '', width: 64, height: 64 }); this.style = { setProperty(k, v) { this[k] = v; } };
    const names = () => new Set(this.className.split(/\s+/).filter(Boolean)), set = s => { this.className = [...s].join(' '); };
    this.classList = { add: (...n) => set(new Set([...names(), ...n])), remove: (...n) => set([...names()].filter(c => !n.includes(c))), contains: n => names().has(n), toggle: (n, on = !names().has(n)) => { this.classList[on ? 'add' : 'remove'](n); return on; } }; }
  #put(kids, i) { const l = kids.map(k => typeof k === 'string' ? Object.assign(new Element('#text'), { textContent: k }) : k); for (const k of l) { k.remove(); k.parentNode = this; } this.children.splice(i, 0, ...l); return kids[0]; }
  append(...kids) { this.#put(kids, this.children.length); } prepend(...kids) { this.#put(kids, 0); } appendChild(kid) { return this.#put([kid], this.children.length); }
  insertBefore(kid, mark) { return this.#put([kid], Math.max(0, this.children.indexOf(mark))); } after(kid) { this.parentNode?.insertBefore(kid, null); } replaceChildren(...kids) { for (const k of [...this.children]) k.remove(); this.append(...kids); }
  remove() { const l = this.parentNode?.children; if (l) l.splice(l.indexOf(this), 1); this.parentNode = null; }
  /* Of what is written as HTML only the outer tags are there. */
  get innerHTML() { return this.#html; } set innerHTML(t) { this.#html = String(t); this.replaceChildren(...[...this.#html.matchAll(/<([a-z]+)\b[^>]*>[^]*?<\/\1>/g)].map(([, tag]) => new Element(tag))); }
  get isConnected() { return !!this.parentNode; } get firstChild() { return this.children[0] ?? null; } get lastChild() { return this.children.at(-1) ?? null; } get firstElementChild() { return this.children[0] ?? null; }
  setAttribute(k, v) { this.attributes[k] = String(v); } getAttribute(k) { return this.attributes[k] ?? null; } hasAttribute(k) { return k in this.attributes; } removeAttribute(k) { delete this.attributes[k]; } toggleAttribute(k, on = !(k in this.attributes)) { if (on) this.attributes[k] = ''; else delete this.attributes[k]; return on; }
  querySelectorAll(q) { const tag = /^[a-z]+/.exec(q)?.[0], name = /^[a-z]*\.([\w-]+)/.exec(q)?.[1], out = []; const walk = e => { for (const k of e.children) { if ((!tag || k.tagName === tag.toUpperCase()) && (!name || k.classList.contains(name))) out.push(k); walk(k); } }; if (tag || name) walk(this); return out; }
  querySelector(q) { return this.querySelectorAll(q)[0] ?? null; }
  getContext() { return this.brush ??= brush(this); } getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, x: 0, y: 0, width: 0, height: 0 }; }
  addEventListener() {} removeEventListener() {} animate() { return { finished: Promise.resolve() }; } focus() {} click() { if (this.disabled) return; for (let b = this; b; b = b.parentNode) b.pressed?.(this); this.onclick?.(); }
}
const ids = {}, page = globalThis.document = Object.assign(new Element('document'), {
  createElement: t => new Element(t), createElementNS: (_, t) => new Element(t), getElementById: id => ids[id] ??= Object.assign(new Element('div'), { id }), documentElement: { clientWidth: 1280, clientHeight: 720 }, head: new Element('head'), hidden: false, fonts: { load: async () => [], ready: Promise.resolve(), status: 'loaded' }
});
const kept = new Map(), ground = Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, devicePixelRatio: 1 }), heard = new Map();
Object.defineProperty(ground, 'localStorage', { configurable: true, value: { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) } });
ground.addEventListener = (type, f) => { if (!heard.has(type)) heard.set(type, new Set()); heard.get(type).add(f); }; ground.removeEventListener = (type, f) => heard.get(type)?.delete(f);

import { answers as watchAnswers } from './answers.js';
const at = path => new URL(`../../src/${path}`, import.meta.url).href;
const [{ save }, { createStage }, { createActor, NUDGE }, { route, footing }, { createHero }, { drive, freeze, motor }, { follow, reframe, track, EYE }, { behind, createLens, still, portrait, wide }, { nearest }] =
  await Promise.all(['game/save.js', 'game/stage.js', 'people/actor.js', 'people/steer.js', 'game/hero.js', 'player/motor.js', 'engine/camera.js', 'engine/shot.js', 'world/spots.js'].map(p => import(at(p))));

(await import(at('game/walks.js'))).clock.now = () => 0;   /* whoever follows him looks for her way in the same steps on a busy computer as on a quiet one */
let DT = 1 / 30; export function rate(hz) { DT = 1 / hz; }
const soon = () => new Promise(r => { setImmediate(r); });
/** The same chance in every run (mulberry32). */
const dice = seed => () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* Look at what reached the skeleton, including a walk stuck in its first picture. Measure the root independently:
   the order to walk, the chosen pose and even the watcher's own g.watch may all change between two pictures. */
const feet = new WeakMap();
let frames = 0, plays = 0;
if (process.env.STUDY_STEPS) process.on('exit', () => { if (frames) console.log('Footsteps', frames, plays); });
function watchLegs(a) {
  const { model } = a, { strike } = model, s = { pose: '', t: 0, seen: false, fresh: false };
  feet.set(a, s);
  const { place, aboard } = a;
  a.place = (...args) => { s.seen = false; return place(...args); };
  a.aboard = (deck, options) => { if (options?.now) s.seen = false; return aboard(deck, options); };
  model.strike = function (pose, t, more) {
    if (pose !== s.pose || t !== s.t) s.fresh = true;
    s.pose = pose; s.t = t;
    return strike.call(this, pose, t, more);
  };
}
function checkLegs(a, name, time) {
  const s = feet.get(a), { root } = a.model, { x, z } = root.position;
  if (!root.visible || a.away || root.position.y < -20) { s.seen = false; return; }
  const step = s.pose === 'walk' || s.pose === 'run', work = s.pose === 'mow' || s.pose === 'push';
  /* Allow a pose tick (two at a distance) and time to put a foot down. A braced push can
     hold one picture. A moving one must advance, even if somebody asks for the pose again. */
  const gap = a.distant ? 5 : 3, ground = !a.riding && !a.hopping;
  const moved = Math.hypot(x - s.x, z - s.z) > 1e-6;
  if (!s.seen || !ground || !moved || (step || work) && s.fresh) { s.fromX = x; s.fromZ = z; s.slides = 0; }
  else s.slides = Math.hypot(x - s.fromX, z - s.fromZ) > NUDGE ? s.slides + 1 : 0;
  const way = Math.hypot(x - s.fromX, z - s.fromZ);
  if (!s.seen || !step && !work || ground && moved) s.still = 0;
  else s.still++;
  s.air = s.seen && a.hopping !== (s.pose === 'hop') ? s.air + 1 : 0;
  const wrong = s.slides > gap && way > NUDGE * 2 ? 'glides' : s.still > gap + 3 && (step || s.fresh) ? 'treads' : s.air > gap ? 'misses a hop' : null;
  if (wrong) throw Error(`${name} ${a.id} ${wrong} at ${time.toFixed(2)} s, ${x.toFixed(2)},${z.toFixed(2)} (${s.pose} ${s.t.toFixed(3)}, ${way.toFixed(2)} m)`);
  s.x = x; s.z = z; s.seen = true; s.fresh = false;
}

export async function enter(place, { course = 'k25', name = 'k25/coast', mem = {}, bag = true, met = {}, shared = {}, size = [1280, 720], from = 'k25', how, bird } = {}) {
  Math.random = dice(7);
  [ground.innerWidth, ground.innerHeight] = size; [page.documentElement.clientWidth, page.documentElement.clientHeight] = size;
  const ui = page.getElementById('ui'); ui.dataset = { hands: size[0] < 1000 ? 'touch' : 'keys', screen: 'play' }; ui.attributes = {};
  /* What is remembered: everything else in the save is as on the first day. */
  const all = save.course(course), remember = ({ met = {}, bag = true }) => {
    const clean = { at: null, saved: {}, awards: {}, skills: {}, notes: {}, seen: {} };
    Object.assign(save.course('k25'), clean, { saved: { ...met.saved }, awards: { ...met.awards }, places: { ...met.places } }); Object.assign(save.course('campus'), clean, { places: { yard: { ...bag && { pack: true } } } });
    if (name === 'yard') Object.assign(mem, save.course('campus').places.yard); Object.assign(all, { at: name }); all.places[name] = mem; save.course('k25').places['k25/land'] = shared;
  };
  remember({ met, bag });

  const scene = new Scene(), actors = [], early = [], said = [], calls = [], camera = new PerspectiveCamera(55, size[0] / size[1], .1, 160); camera.rotation.order = 'YXZ';
  const half = Math.max(Math.tan(55 * Math.PI / 360), Math.min(1, .62 / camera.aspect)); camera.fov = Math.atan(half) * 360 / Math.PI; camera.updateProjectionMatrix();
  let trip = null; const seat = { solids: [], floor: 0, surface: () => 'wood' };   /* what carries him, game.board(), and the only floor there is meanwhile */
  let observer, built = null, m = null, cam = null, fixed = null, shot = null, errand = null, asks = null, line = 0, talker = null, paper = null, hung = null, want = { x: 0, z: 0 }, spot = null, since = 0;
  const words = { saying: false, text: '' }, lens = createLens(), to = {}, who = { x: 0, y: 0, z: 0, yaw: 0, moving: false }, answers = [];
  const world = { get solids() { return built ? built.world.solids : early; }, get surface() { return built?.world.surface; }, get floor() { return built?.world.floor; }, get ground() { return built?.world.ground; }, get grid() { return built ? built.world.grid : null; }, set grid(v) { if (built) built.world.grid = v; } };
  const hero = createHero({ motor: () => m, avatar: bird ?? { follow() {}, bag() {}, carry(object, { weight = 0 } = {}) { const old = this.carrying; this.carrying = object; this.load = object && { weight }; return old; }, carrying: null, load: null, launch: (_, __, done) => done(null) } });
  const feel = () => Object.assign(who, { x: m.body.x + m.soft.x, y: m.body.y + m.soft.y, z: m.body.z + m.soft.z, yaw: m.yaw, moving: m.speed > 1 });

  /* ---------- Talking, filming and walking, as src/main.js does it for the stage ---------- */
  let stood = null; const ready = () => since + 3 + words.text.length * .09;   /* stood: where he was when the line began. ready: by when there was time to read it */
  const hush = () => { observer?.view.hush(); words.saying = false; talker?.talk?.(false); talker = null; }, crew = {
    get feet() { return m?.body; }, task: () => built?.task?.() ?? name,
    seen: () => false, saw() {}, get line() { return line; }, get saying() { return words.saying; }, get read() { return game.time > ready(); }, typing: false, finish() {}, hush, hold(yes) { if (!yes && errand) { errand.done(); errand = null; } },
    say(by, text, more, task) { hush(); observer?.view.say(by, text, line + 1, task); words.saying = true; words.text = text; since = game.time; stood = m && { x: m.body.x, z: m.body.z }; said.push([by?.name ?? by?.who ?? (by ? String(by) : null), text]); talker = by ?? null; talker?.talk?.(true); return ++line; },
    ask(by, text, options) { crew.say(by, text); return new Promise(done => { asks = { text, options, done: i => { asks = null; hush(); done(i); } }; if (answers.length) asks.done(answers.shift()); }); },
    look(target, { secs = .7, ...o }) { shot = !target ? null : target.from ? p => still(p, target, cam.wide) : p => portrait(world, target === hero ? feel() : target, feel(), o, lens.eye.yaw, cam.wide); lens.go(secs); return secs; },
    limit: (by, x, z, o) => 2 + 2 * Math.hypot(x - by.x, z - by.z) / (by === hero ? 4 : by.model?.gait?.speed[o?.run ? 'run' : 'walk'] ?? 1.2),
    walk: (by, x, z, o) => by !== hero ? by.walk(x, z, o) : new Promise(done => { errand = { x, z, done }; }),
    put(by, x, z, o) { if (by !== hero) return by.place(x, z, by.yaw, o?.y); errand = null; by.place(x, z, by.yaw, o?.y ?? footing(world, x, z, m.body.r, m.body.y, m.body.h)); },
    pose(by, pose) { if (by === hero) hero.act(pose); else by.pose(pose); }, fail(id, e) { throw Object.assign(e, { message: `the scene ${id}: ${e.message}` }); }
  }, stage = createStage(crew);
  const nothing = () => {}, written = [], writing = o => (written.push(o), { mesh: new Group(), remove: nothing, show: nothing, draw(f) { o.redraw = f; }, set() { return this; }, tint: nothing, fade: nothing });
  const game = {
    time: 0, now: () => game.time, name, hero, stage, mem, shared, ui: { get saying() { return words.saying; }, hush, get asking() { return !!asks; } }, view: { camera, width: size[0] / 2 | 0, height: size[1] / 2 | 0 }, get motor() { return m; }, get place() { return built; }, get spots() { return built.spots; }, mode: 'play', log: calls,
    audio: { layer: nothing, bed: nothing, mood: nothing, near: nothing }, sound(id) { observer?.sound(id); }, shake() { observer?.change(); }, flash() { observer?.change(); }, region: nothing, writing, label: () => ({ remove: nothing }), panel(el) { hung = el ?? null; if (hung) hung.pressed = button => observer?.view.act(button.dataset.key ?? button); }, quiet: nothing, keys: nothing, note: nothing, fetch: nothing, pause: nothing, resume: nothing,
    get camera() { return cam; }, board(way) { trip = way; }, input: { get right() { return want.x; }, get ahead() { return -want.z; } },
    keep: () => save.keep(), won: nothing, lost() { observer?.view.wrong(); }, stuck: nothing, award: id => { all.awards[id] ??= 1; }, rescue: id => { all.saved[id] ??= 1; }, progress: () => ({ saved: Object.keys(all.saved).length, seats: 12, bar: 0 }),
    goal(text, o = {}) { game.hasGoals = true; game.card = text ? { text, ...o } : null; }, get asked() { return stage.reading ? null : game.card; }, travel: async to => { calls.push(to); return true; },
    say(l, o = {}) { const one = Array.isArray(l) ? l[0] : l; crew.say(o.who ?? one.who ?? null, one.text ?? one, null, crew.task()); },
    frame(f, secs = .8) { fixed = f?.from ? f : null; reframe(cam, fixed ? null : f); lens.go(secs); }, scene: (id, script, o) => stage.play(`${name}/${id}`, script, o),
    actor(o) { const a = createActor({ scene, world, lightAt: () => 1, ...o }), { remove } = a; a.remove = () => { actors.splice(actors.indexOf(a), 1); remove.call(a); }; watchLegs(a); actors.push(a); return a; }
  };
  globalThis.examSheet = (game, sheet, machine, options) => { let got; const written = () => (options ?? machine)?.written?.(), s = { written, goal: 'Διάβασε το χαρτί', done() { written(); got = { done: true, wrong: [] }; }, later() { got = { done: false, wrong: [] }; }, leave() { got ??= null; }, remove() { if (paper === s) paper = null; }, async write(scene) { while (got === undefined) await scene.wait(.05); return got; } }; return paper = s; };

  built = await place.createPlace(game);
  built.spots ??= []; built.scene.add(scene); built.world.solids.push(...early); built.world.grid = null;
  for (const a of actors) a.place(a.x, a.z, a.yaw, a.y);
  function begin(from, how, spawn = built.spawn) {
    game.hasGoals = !!built.mood; observer.reset(); plays++;
    const p = typeof spawn === 'function' ? spawn(from, how) : spawn;
    bird?.enter(built.scene); bird?.bag(bag);
    m = motor(p.x, p.z, p.yaw ?? 0, p.y ?? 0); cam = follow(p.look ?? p.yaw ?? 0); if (p.pitch !== undefined) cam.pitch = cam.tilt = p.pitch; cam.wide = wide(camera); fixed = errand = shot = null; want = { x: 0, z: 0 }; lens.k = 1; hush(); track(cam, built.world, feel(), 0, true); aim(0); p.before?.(); built.start?.(from, how);
  }

  /* ---------- One frame ---------- */
  function aim(dt) { const far = shot ? shot(to) : fixed ? still(to, fixed, cam.wide) : behind(to, cam); lens.take(to, dt, built.world); const { eye } = lens; camera.position.set(eye.x, eye.y, eye.z); camera.rotation.set(-eye.pitch, eye.yaw + Math.PI, eye.roll); camera.updateMatrixWorld(); return far; }
  function frame() {
    game.time += DT;
    const w = { x: want.x, z: want.z, jump: !!want.jump, dash: false }; want.jump = false;
    if (errand) { const dx = errand.x - m.body.x, dz = errand.z - m.body.z, d = Math.hypot(dx, dz); if (d > Math.max(.05, m.speed ** 2 / 90)) { w.x = dx / d; w.z = dz / d; } else { const { done } = errand; errand = null; w.x = w.z = 0; done(); } } else if (stage.holds || asks) w.x = w.z = 0;
    const on = trip?.tick(DT); if (on) { const b = m.body; w.x = w.z = 0; b.x = on.x; b.y = b.ground = seat.floor = on.y; b.z = on.z; b.vx = b.vy = b.vz = 0; b.grounded = true; if (on.yaw !== undefined) { m.yaw = on.yaw; m.facing = null; } }
    drive(m, on ? seat : built.world, w, DT); for (const e of m.events.splice(0)) built.on?.[e.type]?.(e);
    spot = g.here();
    if (words.saying && !asks && !stage.holds && !trip && stood && game.time > ready() && Math.hypot(m.body.x - stood.x, m.body.z - stood.z) > 6) hush();   /* as in src/main.js */
    stage.update(DT, !trip && !errand && !m.flight && !m.frozen && m.body, w.jump);
    feel(); track(cam, built.world, who, DT);
    if (game.mode === 'read') built.alive?.(DT, game.time, who); else built.update?.(DT, game.time, who);
    stage.expire(); if (stage.released) lens.go(0);
    for (let i = actors.length; i--;) actors[i]?.update(DT, game.time, who);
    frames++; g.check(); bird?.show(m, DT); aim(DT);
    observer.frame(DT, want, !on && !errand, shot || fixed || cam.frame?.about);
  }
  /* The promises of the scenes come between two frames, as in a browser. */
  const next = () => { if (!asks) observer.view.next(); return stage.next(); };
  const g = {
    check() { for (const a of actors) checkLegs(a, name, game.time); },
    hero, game, mem, said, actors, halts: false, get cam() { return cam; }, place: built, get probe() { return built.probe; }, get time() { return game.time; }, get goal() { const a = game.asked; if (!a) return null; const p = typeof a.at === 'function' ? a.at({}) : a.at; return { text: a.text, want: a.want, why: a.why, at: p ? { x: p.x, y: p.y, z: p.z } : null }; },
    written, get panel() { return hung; }, get sheet() { return paper; }, get talking() { return words.saying ? { who: talker, text: words.text } : null; }, get asked() { return asks; },
    async run(secs, each) { for (let i = 0, n = Math.round(secs / DT); i < n; i++) { frame(); await null; await null; if (i % 8 === 0) await soon(); g.watch?.(); if (g.halts) return false; if (each?.()) return true; } return false; }, watch: null,
    until: (when, secs = 20) => when() ? Promise.resolve(true) : g.run(secs, when),
    stand(x, z, yaw, y) { observer.reset(); m.body.vx = m.body.vz = 0; hero.place(x, z, yaw ?? m.yaw, y ?? footing(built.world, x, z, m.body.r, 1, m.body.h)); feel(); cam.yaw = m.yaw; track(cam, built.world, who, 0, true); lens.k = 1; aim(0); },
    face(p) { hero.yaw = Math.atan2(p.x - hero.x, p.z - hero.z); cam.yaw = hero.yaw; },
    /* A new walking press gives him the lens back, as walk() of src/main.js. */
    async push(x, z, secs, jump = false) { if (stage.walk() && fixed) game.frame(null, 0); const l = Math.hypot(x, z) || 1; want = { x: x / l, z: z / l, jump }; await g.run(secs); want = { x: 0, z: 0 }; },
    async go(x, z, { near = .5, secs = 25 } = {}) {
      const there = () => Math.hypot(hero.x - x, hero.z - z) < near; let way = [], again = 0;
      const ok = await g.run(secs, () => {
        if (there()) return true;
        if (!way.length || (again -= DT) < 0) { way = route(built.world, { x: hero.x, y: hero.y, z: hero.z }, { x, z }, m.body.r, { h: m.body.h, y: hero.y }).points; again = 1.2; }
        const p = way[0]; if (!p) return false;
        const dx = p.x - hero.x, dz = p.z - hero.z, d = Math.hypot(dx, dz); if (d < .12) { way.shift(); return false; }
        want = { x: dx / d, z: dz / d }; cam.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - cam.yaw), Math.cos(Math.atan2(dx, dz) - cam.yaw)) * .1; return false;
      }); want = { x: 0, z: 0 }; await g.run(.15); return ok;
    },
    here: () => stage.holds || asks ? null : trip ? trip.spot ?? null : nearest(built.spots, m.body.x, m.body.z, m.yaw, spot, m.body.y), offered: () => g.here()?.id ?? null,
    async act(wait = .05) { if (next()) return void await g.run(wait); const s = g.here(); if (!s) return void hush(); observer.act(s.id); if (s.peck) { hero.face((s.who ?? s).x, (s.who ?? s).z); await Promise.race([hero.act('peck'), g.run(.6)]); } stage.use(s); await g.run(wait); },
    async read(secs = 40) { let quiet = 0; await g.run(secs, () => { if (asks) return true; if (words.saying && game.time - since > .12) { next() || hush(); quiet = 0; } else quiet += DT; return quiet > .5; }); },
    answer(i) { if (asks) asks.done(i); else answers.push(i); },
    takes(old, d, from) {
      const { body: a, yaw } = old.game.motor, eye = old.game.view.camera; game.time = old.game.time;
      begin(from, { seamless: true }, { x: a.x + d.x, y: a.y + d.y, z: a.z + d.z, yaw, look: old.cam.yaw, pitch: old.cam.pitch, before() { camera.position.copy(eye.position).add(d); camera.quaternion.copy(eye.quaternion); camera.updateMatrixWorld(); } });
      const { body: b } = m; for (const k of ['vx', 'vy', 'vz', 'grounded', 'ground']) b[k] = a[k]; b.ground += d.y; m.speed = old.game.motor.speed;
    },
    leave() { stage.cut(); built.stop?.(); trip?.lost?.(); trip = null; hush(); asks = null; paper = null; answers.length = 0; },
    async back({ from = 'k25', how, at, start, ...now } = {}) { if (now.mem) { g.leave(); for (const k of Object.keys(mem)) delete mem[k]; Object.assign(mem, now.mem); said.length = 0; Math.random = dice(7); remember(now); } begin(from, how, at); start?.(); await g.run(.1); }
  };
  observer = watchAnswers(g); begin(from, how); await g.run(.05);
  return g;
}

/** The ink on the telegraph wall, independent of the desk overlay and the text the station last asked to print. */
export function ribbon(g) {
  const ink = [];
  g.written.find(w => w.ground === '#fff8ea' && w.fine === 60)?.redraw?.({ g: { fillRect() {} }, text(t) { ink.push(t); } });
  return ink;
}
