/* Puts the pieces together, runs the loop, and builds `game`, which is all that a place of the game ever sees (docs/engine.md).
   His whistle travels with him only in the adventure, including across a border.
   goal accepts a short tag above the text. A fixed frame with alone hides the pigeon, including what he carries.
   A drawing may take the last part of a tap (ground.pointed returns along).
   Nothing here knows any particular place: they are listed in src/game/places.js, and each looks after itself.

   What docs/engine.md does not say, because only the yard and the tools need it:
     game.resume(course)   through the door of a course, to where the player was in it. Without a course: back from the menu
     game.fetch(course)    get that place ready, somebody is walking towards its door. 'k25/coast': exactly that one
     game.progress(course) { saved, seats, bar }, the same object until something in it changes
     game.again()          the room the player is in forgets what was done in it and begins as on arrival: restart() of the place
     game.leave()          out of it: to `leave` of the place, else through its exit, else to the classroom of its course or the yard
     game.read({ pages, show })   he takes his book out: the story waits, the view stays alive, and where he can he sits down with it (src/book/lap.js, src/book/ingame.js)
     game.audio, game.ui   as they are
     game.free(places)     nearest unoccupied seat, or null. A stationary way may say reads: true or reads() while he can take his book out
     game.board(way | null)   somebody carries the player: way.tick(dt) → { x, y, z, yaw, ground } says every frame where he sits, or null when it is over,
                           ground: how low the camera may go, way.around: or the world it goes round with him, where it has to mind walls and roofs,
                           under: how high the ground is that his shadow falls on, where that is not what he sits on (a horse on its pole),
                           and may travel seamlessly in between. way.spot: what E does meanwhile. way.lost(): the place was left another way
                           (src/courses/k25/land/ride.js)
   and of a place: spawn may be a function of the name of the place the player comes from. exit: { x, z, w, d, to }, a piece of
   ground that leads to another place (to the yard, if it does not say), or a circle { x, z, r, to }. on.key(code): a key that means nothing to the game, and that
   no button of the panel has written on it.
   A place gets a `game` of its own, made from this one, so that its memory, labels and characters are its own even while it is
   being built, and even if its code runs when the player is somewhere else. */
import * as THREE from 'three';
import { LINES } from './config.js';
import { cast, overlap } from './engine/physics.js';
import { keep, settings } from './settings.js';
import { EYE, LENS, follow, look, reframe, swing, track } from './engine/camera.js';
import { createInput } from './engine/input.js';
import { createPace, detail, trial } from './engine/pace.js';
import { ink } from './engine/ink.js';
import { toon } from './engine/rig.js';
import { gather } from './engine/sight.js';
import { LEVEL, aside, behind, createLens, portrait, still, title, toward, wide } from './engine/shot.js';
import { LIGHT, createView } from './engine/view.js';
import { createWriting } from './engine/writing.js';
import { createAudio } from './audio/audio.js';
import { attach, openAt } from './book/ingame.js';
import { createLap, level, roomToSit, readingSpot, readingPitch, readingPace, towards } from './book/lap.js';
import { createHero } from './game/hero.js';
import { soft } from './engine/samples.js';
import { createBeside, createStove, createWork, gap, shift } from './game/next.js';
import { COURSES, PLACES, entrance, keeper, recalled, resumeAt, unlisted, wakes, ways } from './game/places.js';
import { CAMPUS, createProgress, slip } from './game/progress.js';
import { save } from './game/save.js';
import { createStage } from './game/stage.js';
import { copy, download } from './game/transfer.js';
import { wear } from './content/bag.js';
import { createActor } from './people/actor.js';
import { createHeading } from './engine/heading.js';
import { footing, free as vacant, route } from './people/steer.js';
import { keepStyle, playerStyle } from './player/plumage.js';
import { avatar } from './player/avatar.js';
import { createOnline } from './online/online.js';
import { above } from './online/others.js';
import { RUN, drive, freeze, motor } from './player/motor.js';
import { enters } from './ui/chat.js';
import { createUI } from './ui/ui.js';
import { nearest, news, within } from './world/spots.js';

const picture = document.getElementById('view'), FIRST = 'yard';
/* While we work on it: ?place=k25/demo goes straight there. The built game has neither the address nor those places. */
const wanted = import.meta.env.DEV ? new URLSearchParams(location.search).get('place') : null;
const MAPS = Object.fromEntries(Object.entries(import.meta.glob('./courses/*/skills/index.js')).map(([file, load]) => [file.split('/')[2], load]));

/* A browser that keeps nothing forgets the progress when the page loads again. Its history does not, so there it crosses over (resume). */
const carry = () => { try { history.replaceState({ progress: save.text() }, ''); return true; } catch { return false; } };
function arrive() {
  const text = history.state?.progress;
  if (!text) return;
  history.replaceState(null, '');
  save.merge(text);
}

async function start() {
  if (import.meta.env.DEV) Object.assign(PLACES, unlisted(import.meta.glob('./courses/*/*/index.js')), (await import('./game/dev.js')).PLACES);
  arrive();
  let style = playerStyle();   /* his feathers */
  const view = createView(picture), audio = createAudio(), pigeon = avatar(style), lens = createLens();
  /* Those who play at the same moment (src/online). What somebody writes stands in the chat, and over his head if he is here. */
  const online = createOnline({ style, name: settings.name, count: n => ui.chat.with(n), gone: id => ui.chat.gone(id), bang: at => audio.play('knock', at),
    came({ name, yes }) { ui.chat.line({ name, text: yes ? 'μπήκε στο παιχνίδι' : 'έφυγε', came: yes ? 'came' : 'went' }); },
    said({ id, name, text }) { ui.chat.line({ id, name, text }); if (online.all.has(id)) ui.chat.over({ id, name, text, at: o => online.head(id, o) }); } });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const game = { time: 0, spot: null, about: null, jump: false, log: [] };
  /* state: title, play, menu, read or travel. here: the place the player is in, see belong(). */
  let state = 'title', here = null, m = null, cam = null;
  audio.levels(settings);

  /* ---------- Places ---------- */
  const progress = createProgress({ save, courses: COURSES, maps: MAPS, tell: t => { if (held) held.push(t); else if (!stage.rushing) show(t); }, came: () => { if (ui.reading) ui.book(model() ?? {}); } });
  const show = t => { ui.toast(t); audio.play(t.kind); };
  const val = v => typeof v === 'function' ? v() : v;
  const spawn = (place, from, more) => typeof place.spawn === 'function' ? place.spawn(from, more) : place.spawn;

  /** What belongs to one place. Its characters are often made before the place itself is there, so they live in a group that joins
      the scene afterwards, and what is solid of them waits in `early`. */
  function belong(name) {
    const course = PLACES[name].course ?? CAMPUS, room = { name, course, place: null, actors: [], writings: new Set(), cast: new THREE.Group() }, early = [];
    const light = (x, z) => room.place?.lightAt?.(x, z) ?? 1;
    const world = {
      get solids() { return room.place ? room.place.world.solids : early; }, get surface() { return room.place?.world.surface; }, get slide() { return room.place?.world.slide; }, get floor() { return room.place?.world.floor; }, get ground() { return room.place?.world.ground; },
      get grid() { return room.place ? room.place.world.grid : null; }, set grid(v) { if (room.place) room.place.world.grid = v; }
    };
    room.open = place => {
      room.place = place;
      place.spots ??= [];
      place.scene.add(room.cast);
      /* What a batch() makes carries its own light, but whoever walks needs lamps: without any they are black. */
      let lit = false;
      place.scene.traverse(o => { lit ||= !!o.isLight; });
      if (!lit) { const sun = new THREE.DirectionalLight('#ffffff', .55 * LIGHT); sun.position.set(-.5, 1, .8); place.scene.add(new THREE.AmbientLight('#ffffff', .5 * LIGHT), sun); }
      place.world.solids.push(...early); place.world.grid = null;
      for (const a of room.actors) a.place(a.x, a.z, a.yaw, a.y);   /* now there is a floor */
    };
    room.game = Object.create(game, {
      breathe: { value: work.forRoom(name) },
      mem: { get: () => progress.mem(course, name) }, shared: { get: () => progress.mem(course, `${course}/land`) },
      label: { value: ({ at, ...o }) => ui.label({ ...o, at: p => here !== room ? null : typeof at === 'function' ? at(p) : at }) },
      /* on: something of the place that moves, and the writing with it. Otherwise it stands in the room. */
      writing: { value({ on = room.cast, ...o }) {
        const w = createWriting(o), { remove } = w;
        w.remove = () => { room.writings.delete(w); remove(); };
        room.writings.add(w); on.add(w.mesh);
        return w;
      } },
      /* What a place wants of the player is said only while he is in it. And a place that is only drawn beside the one he is in lives without a sound: what is heard has its place in the metres of his own. */
      goal: { value(text, o) { if (here === room) goal(text, o); } },
      sound: { value(name, o) { if (here === room) game.sound(name, o); } },
      actor: { value(o) {
        const a = createActor({ scene: room.cast, world, lightAt: light, ...o }), { remove } = a;
        a.remove = () => { const i = room.actors.indexOf(a); if (i >= 0) room.actors.splice(i, 1); remove.call(a); };
        room.actors.push(a);
        return a;
      } }
    });
    return room;
  }
  const rooms = keeper(async (name, module) => {
    const room = belong(name);
    await progress.study(PLACES[name].course);
    if (name !== FIRST) await room.game.breathe();
    room.open(await module.createPlace(room.game));
    return room;
  });
  /** How far one sees here: scene.userData.far. Else as far as the lens is made for. */
  function sight(place) {
    const far = place.scene.userData.far ?? LENS.far;
    if (view.camera.far !== far) { view.camera.far = far; view.camera.updateProjectionMatrix(); }
  }
  function stand({ x, y = 0, z, yaw = 0, look: at = yaw, pitch }) {
    m = motor(x, z, yaw, y); cam = follow(at); if (pitch !== undefined) cam.pitch = cam.tilt = pitch; cam.wide = wide(view.camera);
    request = fixed = errand = amble = null; lens.k = 1; ui.lift(); overlook(null); beside.snap();
    track(cam, here.place.world, feel(), 0, true);
  }
  function enter(room, at) {
    here = room; trip?.lost?.(); trip = null;
    pigeon.enter(room.place.scene); online.enter(room.name, room.place); beside.enter(room); sight(room.place); stand(at);
    wear(game);   /* his bag, wherever he begins: «Συνέχισε» goes straight into any place, and not through the yard, where it was handed to him */
    audio.place(room.place.sounds ?? null)?.catch?.(console.error);
  }
  const mood = () => audio.mood(here.place.mood ?? PLACES[here.name].mood);

  /* ---------- The next place, while he still walks in this one ---------- */
  const work = createWork(), waits = {}, left = {};
  const breathe = () => here.game.breathe() ?? Promise.resolve();
  let firstInLine = null, covered = false;
  const stove = createStove({ renderer: view.renderer, camera: view.camera, breathe });
  /* Near a passage the place behind it is drawn as well, itself, so that the step over the line shows nothing (game/next.js, «beside»). */
  const beside = createBeside({ renderer: view.renderer, room: name => waits[name]?.done ? rooms.ready(name) ?? null : null, keep(name) { left[name] = game.time; }, sharp: () => pace.step, fault: e => fault(e) });
  /** Built, and on the graphics card. get.ready() of the keeper says only the first. beside: it will be seen from here before he is in it. Then it is dressed as the story has left it now, before its
      pictures are painted. It was only when it came into sight, and all its signs and floors were written in that one frame: it lasted half a second («had also noticed it happening once when crossing the bridge», the user).
      When it comes it is dressed once more (game/next.js), and only what has changed meanwhile is written again. */
  function prepare(name, beside = false) {
    left[name] = game.time;
    return waits[name] ??= (async () => {
      const room = await rooms(name);
      if (beside && !room.started) { await room.game.breathe(); safe(room.place, 'dress'); }
      await stove.heat(room.place.scene, room.game.breathe);
      waits[name].done = true;
      return true;
    })().catch(e => { console.error(e); setTimeout(() => { delete waits[name]; }, 4000); return false; });
  }
  const AWAY = 45, FAR_WAY = 60;   /* seconds until what was left is given back, and metres from a passage at which the next place is made ready */
  let swept = 0;
  function sweep() {
    if (game.time - swept < 5) return;
    swept = game.time;
    /* A lecture can last much longer than AWAY. What he is about to visit is
       still in use, even though there is no passage on the classroom floor. */
    for (const name of here.ahead ?? []) left[name] = game.time;
    for (const name in left) {
      const room = rooms.ready(name);
      if (room === here || !room || game.time - left[name] < AWAY || waits[name] && !waits[name].done) continue;
      delete left[name]; delete waits[name];
      stove.cool(room.place.scene, here.place.scene, ...Object.keys(waits).map(n => rooms.ready(n)?.place.scene).filter(Boolean));
    }
  }
  /** place.passages: [{ x, z, w, d, to, near, when }]. Ground on which the next region begins. It is made ready from `near` metres on. */
  let toldToWait = false;   /* he was told to wait: that is no longer true once he may go on */
  /* Only start the next neighbour when the nearer one is ready. Turning towards another
     border can give it the next frame, even halfway through building this one.
     → { to, beside, away } or null. away: metres from here to the border */
  function next(place, { x, z }) {
    let first = null, best = Infinity;
    for (const p of place.passages ?? []) {
      if (p.when && !p.when()) continue;
      const d = gap(p, x, z);
      if (d > (p.near ?? FAR_WAY) * (p.beside ? detail.reach : 1)) continue;
      left[p.to] = game.time;
      if (!waits[p.to]?.done && d < best) { best = d; first = p; }
    }
    return first && { to: first.to, beside: !!first.beside, away: best };
  }
  /** On the title screen and in the lecture we already know the next destination.
      Only after that, on a desktop, prepare at most one neighbour of its landing. */
  async function ahead(name, from, how) {
    const was = here;
    if (was.name !== FIRST) was.ahead = [name];
    if (!await prepare(name) || here !== was || input.hands === 'touch' || was.name === FIRST && state !== 'title') return;
    const room = rooms.ready(name);
    if (!room?.place.passages?.length || room.started) return;
    const first = next(room.place, spawn(room.place, from, how));
    if (first) { was.ahead?.push(first.to); prepare(first.to, first.beside); }
  }
  function cross() {
    const { x, z } = m.body;
    firstInLine = next(here.place, m.body);
    if (firstInLine) prepare(firstInLine.to, firstInLine.beside);
    for (const p of here.place.passages ?? []) {
      const d = p.when && !p.when() ? Infinity : gap(p, x, z);
      if (d > 0) continue;
      if (waits[p.to]?.done) {
        if (toldToWait) { toldToWait = false; ui.hush(); }
        if (p.beside && !beside.whole(p.to) && !beside.blind(p)) continue;   /* it has only just come, and is still on its way into the picture: a second and a half, and the ground goes on meanwhile */
        return go(p.to, {});
      }
      if (!ui.saying) { toldToWait = true; say('Το επόμενο κομμάτι του δρόμου κατεβαίνει ακόμα. Περίμενε λίγο.'); }
    }
  }
  /** Into a place that is ready, in one frame: he keeps his step, his look, his line and his goal. Both places stand in one country, so only
      the numbers change (shift). at: there instead, with the camera as it stood to him. */
  function go(name, { at, from, with: what }) {
    const there = rooms.ready(name), old = here, b = m.body, by = shift(old.place.scene, there.place.scene);
    const d = at ? { x: at.x - b.x, y: (at.y ?? b.y + by.y) - b.y, z: at.z - b.z } : by, moved = p => { p.x += d.x; p.y += d.y; p.z += d.z; };
    offer(null); keys(null); if (!trip) stage.cut();
    safe(old.place, 'stop');
    ui.panel(null); ui.jumps(null); quiet(false);
    if (!trip && (fixed || cam.frame)) frame(null);
    /* What is left of an old shot is kept as a difference to the new one. So that has to be worked out before the numbers change, and once more after. */
    const settle = place => { const around = trip ? trip.around ?? below : place.world; feel(); track(cam, around, who, 0); if (fixed) still(to, fixed, cam.wide); else behind(to, cam); lens.take(to, 0, around); };
    settle(old.place);
    moved(b); moved(cam); cam.tx += d.x; cam.ty += d.y; cam.tz += d.z; b.ground += d.y; b.floor = null; b.touching.length = 0;
    moved(view.camera.position); view.camera.updateMatrixWorld();   /* the lens itself too: the new place asks where it is in its first update, before the frame has aimed it, and whoever stood further than that from the old numbers lost his outline for a frame */
    if (since) { since.x += d.x; since.z += d.z; }
    if (m.flight) { const f = m.flight; for (const k of ['x', 'y', 'z']) { f[`${k}0`] += d[k]; f[`${k}1`] += d[k]; } }
    if (at?.yaw !== undefined) m.yaw = at.yaw;
    here = there; shows = null;
    /* The same motor goes on, so what it is in the middle of is not cut short. */
    const { doing, flight } = m;
    m.doing = m.flight = null; pigeon.enter(there.place.scene); beside.over(old, there); online.enter(name, there.place, beside.on ? old : null); Object.assign(m, { doing, flight, jumps: true, rate: 1 });
    if (!trip) freeze(m, false);
    if (trip) below.floor += d.y;
    settle(there.place); sight(there.place);
    left[old.name] = game.time; waits[old.name] = Object.assign(Promise.resolve(true), { done: true });   /* it is still on the card, should he turn round */
    const { text, at: point } = asked;
    if (text) goal(text, { ...asked, at: !point ? null : typeof point !== 'function' ? { x: point.x + d.x, y: point.y + d.y, z: point.z + d.z } : p => { const q = point(p); return q && { x: q.x + d.x, y: q.y + d.y, z: q.z + d.z }; } });
    audio.place(there.place.sounds ?? null)?.catch?.(console.error); mood();
    came = { from: from ?? old.name, with: what };
    if (PLACES[name].course && !PLACES[name].inner) progress.went(PLACES[name].course, name);
    does(); region(name);
    there.started = true; safe(there.place, 'start', came.from, { ...what, seamless: true });
    return true;
  }

  /** Has a newer version come out since this page was opened? Then a place may be missing because its file has another name by now, and
      not because of the network. tools/release.mjs keeps the old files for some days, so this is for a page that was open for very long. */
  const outdated = async () => {
    const mine = document.querySelector('script[type=module][src]')?.getAttribute('src');
    try { const r = await fetch(location.pathname, { cache: 'no-store' }); return !!mine && r.ok && !(await r.text()).includes(mine); } catch { return false; }
  };
  /** how: { at, from, with, again, seamless, lost }, all optional. lost: the line, as say() takes it, if the place does not come. seamless: no curtain, see go(). It happens at once if the place is ready
      (game.near), and else as soon as it is. again: the place is told to restart() first (the menu's «Ξεκίνα πάλι»).
      The rest: at: { x, y, z, yaw, look } there, else where its spawn(from, with) says. from: the name
      of the place to come from, else the one the player is in. with: whatever start(from, with) of the place needs to know.
      Only a point or only a name will do too.
      Promises true when he has arrived. If the place does not come, he stays where he was. */
  async function travel(name, how) {
    if (state !== 'play') return false;
    if (how?.seamless) {
      if (waits[name]?.done) return go(name, how);
      const was = here;
      return await prepare(name) && state === 'play' && here === was && go(name, how);
    }
    const o = typeof how === 'string' ? { from: how } : Number.isFinite(how?.x) ? { at: how } : how ?? {}, old = here, from = o.from ?? old.name;
    state = 'travel'; firstInLine = null;
    offer(null); input.clear(); keys(null);
    if (PLACES[name]?.course) progress.study(PLACES[name].course);
    let there = null;
    try { [there] = await Promise.all([work.behind(name, rooms(name)), ui.curtain(true)]); } catch (e) { console.error(e); await ui.curtain(true); }
    if (there) {
      covered = true;   /* no frame of the new place before start() */
      stage.cut();   /* first, so that nobody takes the end of a question for an answer */
      safe(old.place, 'stop');
      ui.hush(); ui.panel(null); ui.jumps(null); game.about = null; quiet(false); goal(null);
      left[old.name] = game.time;
      if (o.again) safe(there.place, 'restart');
      came = { from, with: o.with };
      enter(there, o.at ?? spawn(there.place, from, o.with));
      if (PLACES[name].course && !PLACES[name].inner) { progress.went(PLACES[name].course, name); region(name); }
      does();
      /* Start with the pictures that would otherwise block his first steps. If a
         neighbour is close, put any time left into that crossing. */
      if (!game.held && PLACES[name].course && !PLACES[name].inner) {
        const end = performance.now() + 310;
        firstInLine = next(there.place, m.body);
        if (firstInLine) rooms.fetch(firstInLine.to);
        /* With neither lettering nor a crossing, the first draw can send just
           what is in sight. On one core even compiling the rest delays the door. */
        if (firstInLine || there.writings.size || !soft.on) await work.behind(name, prepare(name), firstInLine ? 120 : 300);
        if (firstInLine && performance.now() < end) await work.behind(firstInLine.to, prepare(firstInLine.to, firstInLine.beside), end - performance.now());
      }
      peek = true;
    } else { const p = spawn(old.place, name); hero.place(p.x, p.z, p.yaw, p.y); track(cam, old.place.world, feel(), 0, true); }
    state = 'play';
    if (there) {
      there.started = true; mood(); safe(there.place, 'start', from, o.with); warn();
      prepare(name);   /* what he has not seen yet, a sign behind a house, the floor of a machine, is painted and sent to the card now, a little in each frame, and not at the moment he sees it */
    }
    else say(await outdated() ? { text: 'Βγήκε καινούργια έκδοση του παιχνιδιού. Ανανέωσε τη σελίδα: η πρόοδός σου είναι κρατημένη.' } : o.lost ?? { text: 'Η πόρτα κόλλησε. Μάλλον φταίει το δίκτυο.' });
    /* The first real picture uploads what is in sight, even a sign added by start().
       Do that before uncovering the canvas. Otherwise the old picture can be exposed
       and the player already running before he has a single frame of where he is. */
    if (covered) {
      covered = false;
      if (!game.held && state === 'play' && PLACES[name].course && !PLACES[name].inner) {
        const now = performance.now(); try { draw((now - last) / 1000); } catch (e) { fault(e); } last = now;   /* a fault in it must not leave the curtain closed */
      }
    }
    ui.curtain(false);
    return !!there;
  }
  /** Where he is now, at the bottom left for three seconds. Only of what lies out in a country: a room needs no name. */
  function region(name = here.name) { const { course, inner, name: called } = PLACES[name], land = COURSES[course]?.land; if (land && !inner) ui.area(`${land} · ${called}`); }
  const into = course => entrance(course, progress.at(course));

  /** What to do now, in one sentence with a verb, at the top left for as long as it holds. at: { x, y, z }, or a function that gives one
      or null: an arrow stands over that point, and at the edge of the screen when it is out of the picture. null: nothing is asked.
      It is gone when the player leaves the place. */
  /* Some places set the card only on entry. Keep it even while the dialogue hides it. */
  let goalWaits = false;
  function showGoal() {
    goalWaits = stage.reading;
    if (goalWaits) ui.goal(null);
    else if (ui.goal(asked.text, asked.at, asked) && asked.text && !PASSES.test(asked.text) && !ui.exam) does(asked.text);
  }
  function goal(text, { at = null, want = null, why = null, parts = null, tag = null } = {}) { asked = { text: text ?? null, at, want, why, parts, tag }; showGoal(); }
  /* What he is about to do is remembered for the start screen (onward). What passes by itself is not that, and neither is a question on a sheet: he gets the sheet again. */
  const PASSES = /^(Άκου|Δες|Περίμενε|Σήκω:)/, does = text => { if (recalled(here.name)) progress.does(PLACES[here.name].course ?? CAMPUS, here.name, text); };
  /** Where «Συνέχισε» leads: { name, from, called, text }. The last place of a course he was in, as he left it: into the classroom of a country he comes by waking up. Before there is
      any, the yard, if he has done something there. text: what is new there since then, else what he was about to do. null: nobody has played here yet. */
  function onward() {
    const id = Object.keys(COURSES).find(progress.begun), real = (d, course) => d && Object.hasOwn(PLACES, d.place) && (PLACES[d.place].course ?? CAMPUS) === course, told = d => typeof d.text === 'string' ? d.text : null;
    if (id) { const d = progress.doing(id), at = progress.at(id), name = real(d, id) ? d.place : resumeAt(id, at); return { name, from: PLACES[name].inner && at ? at : FIRST, called: PLACES[name].name, text: news(id) ?? (real(d, id) ? told(d) : null) }; }
    const d = progress.doing(CAMPUS);
    return real(d, CAMPUS) ? { name: FIRST, called: PLACES[FIRST].name, text: told(d) } : null;
  }
  let asked = { text: null, at: null };
  /** The two ways out of a room that the menu offers (ways() in src/game/places.js). */
  const out = () => { const o = ways(here.name, here.place); return { ...o, wake: wakes(here.name, o.leave?.to) }; };
  let came = {};   /* how the player got into this place: from where, and with what */
  /** The same room once more, as it was when he came in: behind the curtain it is left, told to forget (restart), and entered again. */
  function again() {
    if (state !== 'menu' || !out().restart) return;
    resume();
    return travel(here.name, { ...came, again: true });
  }
  async function leave() {
    const { leave: to, wake } = out();
    if (state !== 'menu' || !to) return;
    resume();
    /* He wakes up in his chair: his eyelids close here, and the classroom opens them again (src/courses/k25/class/eyes.js). */
    const lids = wake && await COURSES[here.course].asleep().catch(() => null);
    if (lids) { await lids.shut(.55); if (state !== 'play') return lids.clear(); }
    const off = here.place.leave?.over?.(), there = await travel(to.to, { with: to.with });   /* over: something of its own lies over the doors on this way (src/trials/page.js) */
    if (!there) lids?.clear();
    off?.(there);
    return there;
  }

  /** Good news waits while something matters more. Afterwards it comes as one slip, however much there was. */
  let held = null;
  function quiet(yes) {
    if (yes) { held ??= []; return; }
    const one = slip(held ?? []);
    held = null;
    if (one) show(one);
  }
  /** Keys that belong to the place for now (input.take). If the ones that walk are among them, the stick and the jump button
      are away meanwhile. The mouse is free for what is on the screen, unless free is false. */
  function keys(map, { free = true } = {}) {
    taken = map ?? null;
    input.take(map); input.free('keys', !!map && !!free);
    ui.keys(!!map && ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].some(k => k in map));
  }

  let taken = null;   /* the keys a place has now */
  /* A place that breaks must not take the picture with it. Each fault is written down once, not sixty times a second. */
  const told = new Set();
  function fault(e) {
    const t = here.name + String(e?.stack ?? e).split('\n', 2);   /* what and where, not who called */
    if (!told.has(t)) { told.add(t); console.error(e); }
  }
  function safe(object, name, ...a) { try { object[name]?.(...a); } catch (e) { fault(e); } }

  /* ---------- Talking ---------- */
  const turn = new Map();   /* by its words, so that a list may be written where it is said */
  let since = null;   /* where the player stood when the line began, and by when anybody has read it */
  let lines = 0, talker = null;   /* lines: how many there have been. talker: whose mouth moves */
  let shows = null;   /* { who, yaw, speed }: the camera is on its way to where the face of whoever talks is seen */
  let his = false;   /* the player has turned the camera or taken a step since this one began to talk: the camera is his */
  let shown = null, spoke = -Infinity;   /* whom the camera has turned to already, and when anybody last had a line on the screen */
  const AFAR = 9;   /* metres: who talks from further away is hard to find, unless the picture shows him, and whoever wrote the place hears of it */
  const afar = new Set();
  /** A line has begun. If the pigeon, the edge of the picture, a box on it or anything that stands there hides who says it, the camera
      goes gently round to the shoulder that leaves his face free (aside, shot.js), and to where he stands if he is further away than a
      face can be read (toward). Every line of his asks again, as a scene may have taken the picture elsewhere meanwhile. But the
      player's own hand on the camera or a step ends it, and it does not come back while the same one goes on talking (his).
      free: the camera is behind the player now. A scene or a machine that has it is waited for, as long as the line is there. */
  function reveal(dt, free, hand, step) {
    const s = shows;
    if (hand) return void (his = true, shows = null);
    if (!ui.saying) return void (shows = null);   /* the line was over before the picture was his again: the next one asks anew */
    /* whoever is still walking up is waited for, a little. Once it has begun, a step is his word that he wants his own picture */
    if (step || m.speed > 1) return void ((s.yaw !== undefined || (s.late += dt) > 2) && (his = true, shows = null));
    if (!free || cam.frame || trip) return;
    if (s.yaw === undefined) {
      /* Whoever begins to talk to him turns to him first, and may take a step back from him: only then is it known where his face will be. */
      const { yaw, x = 0, z = 0 } = s.who;
      s.wait += dt; s.still = (yaw === undefined || Math.abs(yaw - s.was) < .002) && Math.abs(x - s.x) + Math.abs(z - s.z) < .004 ? s.still + 1 : 0; s.was = yaw; s.x = x; s.z = z;
      if (s.still < 4 && s.wait < .9) return;
      const over = ui.over(), h = feel(), p = s.who.at ?? s.who;
      here.place.world.blocks = Math.hypot(p.x - h.x, p.z - h.z) > 60 ? null : gather(here.place.scene, h, { x: p.x, y: p.y ?? 0, z: p.z }, [pigeon.root, s.who.model?.root]);
      s.yaw = aside(here.place.world, cam, view.camera, s.who, feel(), over);
      if (s.yaw === null && (s.yaw = toward(here.place.world, cam, view.camera, s.who, feel(), over)) !== null) s.far = true;
      if (s.yaw === null) return void (shows = null);
    }
    /* Whoever was looking at the ground looks up as well: far away he stands near the top of the picture. */
    const down = s.far && cam.pitch > LEVEL;
    if (down) { cam.pitch = Math.max(LEVEL, cam.pitch - dt * (.3 + (cam.pitch - LEVEL) * 2.4)); cam.idle = 0; }
    const d = Math.atan2(Math.sin(s.yaw - cam.yaw), Math.cos(s.yaw - cam.yaw)), want = Math.sign(d) * Math.min(1.9, .2 + Math.abs(d) * 2.4);
    s.speed += (want - s.speed) * (1 - Math.exp(-dt * 6));
    const by = Math.abs(s.speed * dt) < Math.abs(d) ? s.speed * dt : d;
    cam.yaw += by; cam.idle = 0;
    if (Math.abs(d - by) < .004 && !down) shows = null;
  }
  /** Is it in the picture as it is now? */
  function pictured({ x, y = 1, z }) { const m = view.camera.matrixWorldInverse.elements, q = view.camera.projectionMatrix.elements, at = i => m[i] * x + m[i + 4] * (y + .8) + m[i + 8] * z + m[i + 12], deep = -at(2); return deep > 0 && Math.abs(at(0)) * q[0] < deep && Math.abs(at(1)) * q[5] < deep; }
  /** The top of his head, for the mark of who talks (src/ui/voice.js). */
  /* A line can outlast the crossing. She can still be on the other bank, or already speaking through
     the actor on this one. Follow both the mouth and the point above it until the line goes away. */
  function crown(who, scene) {
    return o => {
      const now = who.company?.current, a = now?.who ?? who, from = now?.scene ?? scene;
      if (a.away) return null;
      if (a.at) { o.x = a.at.x; o.y = a.at.y + .3; o.z = a.at.z; }
      else { o.x = a.x; o.y = (a.y ?? 0) + (a.tall ?? 1.7) + .25; o.z = a.z; }
      if (from !== here.place.scene) { const d = shift(from, here.place.scene); o.x += d.x; o.y += d.y; o.z += d.z; }
      return o;
    };
  }
  function mouth(who) { talker?.talk?.(false); talker = who ?? null; talker?.talk?.(true); }
  function speak(line, who) {
    mouth(who?.company?.current?.who ?? who);
    const placed = talker && (talker.at || talker.yaw !== undefined && Number.isFinite(talker.x + talker.z)) ? talker : null;
    /* Somebody else, or the same one after a silence: that is a first line. */
    if (placed !== shown || game.time - spoke > 3) { shown = placed; shows = null; his = false; }
    if (!placed) shows = null; else if (!his) shows ??= { who: placed, yaw: undefined, was: 0, still: 0, wait: 0, speed: 0, late: 0 };
    spoke = Infinity;
    if (import.meta.env.DEV && placed && !stage.rushing) {
      const p = placed.at ?? placed, d = Math.hypot(p.x - hero.x, p.z - hero.z), id = `${here.name} ${line.who}`, near = q => q && Math.hypot(p.x - q.x, p.z - q.z) < AFAR;
      if (d > AFAR && !near(fixed?.at) && !(shot && near(filmed)) && !(cam.frame && pictured(p)) && !afar.has(id)) { afar.add(id); console.warn(`${line.who} talks in ${here.name} from ${d.toFixed(0)} m away («${line.text.slice(0, 40)}»). Beyond ${AFAR} m nobody knows who it is or where: bring him to the player, or the player to him (docs/engine.md, «Όποιος μιλάει φαίνεται»)`); }
    }
    lines++; since = { x: hero.x, z: hero.z, until: game.time + 3 + line.text.length * .09 };
    ui.quiet(!!taken && Object.hasOwn(taken, 'KeyQ') || ui.keyed('KeyQ'));
    return { voice: 'thought', flows: hint, ...line, at: placed && crown(placed, here.place.scene) };   /* where E skips the whole scene, its lines go by themselves */
  }
  /** who: a character, his name, or { who, at: { x, y, z } } for a voice with a place but no body: at is the middle of its head. */
  const known = who => typeof who === 'string' ? here.actors.find(a => a.name === who) : typeof who?.talk === 'function' || who?.at && Number.isFinite(who.at.x + who.at.y + who.at.z) ? who : null;
  /** Who says it, as the talk box wants it. Nobody, or the pigeon: its own thought. */
  const named = who => !who || who === hero ? {} : typeof who === 'string' ? { who } : { who: who.name ?? who.who, voice: who.voice ?? 'door' };
  /** line: { who, voice, text, sound }, only its text, or a list of either, said one by one. who: a name or a character.
      o: { who, voice } for lines without their own, from: where its sound comes from, about: what for, kept in game.about. */
  function say(line, { from, about = null, ...o } = {}) {
    if (Array.isArray(line)) { const key = line.map(l => l.text ?? l).join('\n'), i = turn.get(key) ?? 0; turn.set(key, i + 1); line = line[i % line.length]; }
    if (!line || stage.asking || stage.rushing) return;
    if (typeof line === 'string') line = { text: line };
    const { who = o.who, sound, ...rest } = line;
    if (sound) audio.play(sound, { ...from, place: true });
    game.about = about;
    ui.say(speak({ ...o, ...named(who), ...rest }, known(who))); stage.single();
  }

  /* ---------- Scenes ---------- */
  let shot = null, filmed = null, errand = null, hint = false;   /* where a scene films from and what it films, where it sends the pigeon, and is «skip» on offer? */
  const forget = () => { if (errand) { errand.done(); errand = null; } };
  const own = id => id.includes('/') ? id : `${here.name}/${id}`;   /* two places may both have an «intro» */
  const stage = createStage({
    get feet() { return m?.body; }, task: () => here?.place?.task?.() ?? here?.name,
    seen: id => progress.seen(here.course, id), saw(id) { if (id.includes('/')) progress.saw(here.course, id); },   /* own(): without a place in its name it is ours, see warn() */
    get line() { return lines; }, get saying() { return ui.saying; }, get typing() { return ui.typing; },
    finish: () => ui.finish(), hush: () => ui.hush(),
    say(who, text, more) { ui.say(speak({ ...named(who), ...more, text }, known(who))); return lines; },
    ask(who, text, options) {
      input.choose(true); offer(null);
      if (hint) ui.bars(true);   /* a question cannot be skipped */
      return ui.ask(speak({ ...named(who), text }, known(who)), options).then(i => {
        input.choose(false);
        if (hint) ui.bars(true, { skip: true });
        return i < 0 ? new Promise(() => {}) : i;
      });
    },
    look(target, { secs = .7, ...o }) {
      filmed = target?.from ? target.at : target;
      shot = !target ? null : target.from ? to => still(to, target, cam.wide) : portrait(here.place.world, target === hero ? feel() : target, feel(), o, lens.eye.yaw, cam.wide);
      lens.go(secs);
      return secs;
    },
    limit: (who, x, z, o) => 2 + 2 * Math.hypot(x - who.x, z - who.z) / (who === hero ? RUN : who.model?.gait?.speed[o?.run ? 'run' : 'walk'] ?? 1.2),
    walk(who, x, z, o) {
      /* The scene alone knows whether a failed walk still needs its destination. */
      if (who !== hero) return who.walk(x, z, o);
      forget();
      return new Promise(done => { errand = { x, z, done }; });
    },
    /* On the floor that is there, unless the scene names another: the old height may be a balcony he has left. */
    put(who, x, z, o) {
      if (who !== hero) return who.place(x, z, who.yaw, o?.y);
      errand = null;
      who.place(x, z, who.yaw, o?.y ?? footing(here.place.world, x, z, m.body.r, m.body.y, m.body.h));
    },
    pose(who, pose) { if (who === hero) hero.act(pose); else who.pose(pose); },
    hold(yes, skip) { hint = yes && skip; ui.bars(yes, { skip }); if (yes) offer(null); else forget(); },
    fail(id, e) { console.error(`The scene ${id} broke:`, e); },
    long(id, n) { console.warn(`The scene ${id}: ${n} words before the player does anything. At most 45 (docs/rules.md)`); }
  });

  /* What is wrong with the save is said until it has been read, whoever else is talking. The menu can say it again (on.trouble):
     of a save that came broken, save.js knows nothing any more once it has written a new one. */
  const found = save.trouble;
  let unread = found;
  function warn(free = true) {
    if (!unread) return;
    const text = unread;
    return stage.play(text, s => s.say(null, text), { free }).then(() => { if (unread === text) unread = null; });
  }

  /* ---------- What is in reach ---------- */
  let verb = '', name = '';
  function offer(spot) {
    if (!spot && !game.spot) return;
    const v = spot ? val(spot.verb) : '', n = spot ? val(spot.title) : '';
    if (spot === game.spot && v === verb && n === name) return;
    game.spot = spot; verb = v; name = n;
    ui.prompt(spot && { key: 'E', verb, code: spot.code, title: name });
  }
  /** peck: the beak presses it first, and it happens when the beak hits. */
  async function use(spot) {
    const room = here, at = spot.who ?? spot;
    try {
      if (spot.peck) {
        if (hero.doing === 'peck') return;
        hero.face(at.x, at.z);
        if (!await hero.act('peck') || here !== room) return;
      }
      await stage.use(spot);
    } catch (e) { fault(e); }
  }
  /** from: 'talk' when it was a finger on the talk box itself, which only ever sends the line on. */
  function act(from) {
    if (state !== 'play') return;
    if (game.spot || ui.saying || ui.asking || stage.holds) did = performance.now();
    /* A press on the picture answers nothing. The keys and the answers themselves do: see input.choose() and ui.ask(). */
    if (ui.back) return void ui.turn(1);   /* he is reading an older line: forward again, and nothing else */
    if (ui.asking) return ui.finish();
    /* A line that has been read long enough stands beside what E does here (play): he does it, and the line goes. */
    if (game.spot && ui.waiting && !stage.holds && from !== 'talk') { const spot = game.spot; ui.hush(); return void use(spot); }
    if (stage.skip() || stage.next()) return;
    if (ui.typing) return ui.finish();
    if (stage.holds) return;
    if (game.spot) use(game.spot); else ui.hush();
  }

  /* ---------- Screens ---------- */
  /* On a phone the browser's bars take too much of the picture, so playing fills the whole screen. Whoever swipes out of it
     stays out until the next start. A tablet has room enough. Where the browser does not allow it, nothing happens. */
  function fill() {
    if (input.hands !== 'touch' || Math.min(screen.width, screen.height) >= 600 || document.fullscreenElement) return;
    try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); } catch { /* the bars stay */ }
  }
  /** anew: from the yard, whatever he has done. Otherwise whoever has played goes straight to where he was (onward). */
  async function begin(anew = false) {
    if (state !== 'title') return;
    const to = anew ? null : onward(), far = to && to.name !== FIRST;
    state = 'play'; lens.go(1.5);
    audio.unlock(); audio.play('start'); if (!far) mood();
    online.open();
    ui.play(); input.lock(); fill(); picture.focus({ preventScroll: true });
    await warn(false);   /* the place waits with its first words */
    if (far && await travel(to.name, { from: to.from })) return;
    if (far) mood();
    here.started = true; safe(here.place, 'start', null);
    if (wanted) travel(wanted);
  }
  function pause() {
    if (state !== 'play') return;
    request = null; state = 'menu'; progress.kept();   /* also what he was about to do: a browser that is put away may never come back */
    input.clear(); input.unlock(); ui.room(out()); ui.menu(settings); audio.pause(); tells();
  }
  /* 27/12/2026. «take out my book when sitting on a bench too». B can take the same seat as E, even when he
     was looking out over the valley. Wait for the motor to put him there, or for his feet to touch ground after a jump. */
  let request = null;
  game.approach = done => {
    if (request) return true;
    /* 27/12/2026. A jump paused by Esc must finish before the book can stop his feet. */
    if (state === 'menu' && !trip && !stage.holds && !errand) resume();
    if (state !== 'play' || stage.holds || trip || errand) return false;
    const b = m.body, { world, spots } = here.place;
    const wait = (phase, seconds = 0) => { request = { here, done, phase, until: game.time + seconds }; input.clear(); amble = null; return true; };
    if (!b.grounded || m.flight || game.jump || m.doing?.name === 'hurt' || m.reel > 0) return wait('landing');
    if (m.doing || m.frozen) return false;
    const bench = nearest(spots.filter(s => s.places).map(s => ({ ...s, round: Infinity })), b.x, b.z, m.yaw, null, b.y);
    if (bench) { bench.do(); if (trip) return wait('seat'); }
    const to = readingSpot(world, m, view.camera);
    if (!to) return false;
    wait('walking', 2.5); Object.assign(request, to); return true;
  }
  function arrived() {
    const r = request, b = m.body;
    if (state !== 'play' || r.here !== here || stage.holds || ui.asking) { request = null; return; }
    if (!b.grounded || m.flight || m.doing?.name === 'hurt' || m.reel > 0 || r.phase === 'seat' && m.doing?.name === 'seat' && !m.doing.part) return;
    if (r.phase === 'walking' && game.time < r.until) {
      const { world } = here.place, at = { ...m, yaw: r.yaw };
      if (Math.hypot(b.x - r.x, b.z - r.z) > .06 || !roomToSit(world, at) || r.keep && !level(world, at)) return;
    }
    /* That step was sideways. Score the view he chose before it, not the wall he stepped towards. */
    if (r.phase === 'walking') m.yaw = r.yaw;
    request = null;
    if (r.phase !== 'landing' || !game.approach(r.done)) r.done();
  }
  /** Where he lays down what he carries while he reads: at his side, or behind him, where it is level and nothing stands. */
  function atHisSide(world) {
    const { x, y, z } = m.body;
    /* 27/12/2026. Check the corners of the 7:12 board as well as its centre.
       Turn the board across the radius so its near edge stays outside his feet. */
    for (const r of [1, 1.25, 1.5]) for (const k of [4, -4, 5, -5, 3, -3, 6, -6, 2, -2, 7, -7, 8, 1, -1, 0]) {
      const yaw = m.yaw + k * Math.PI / 8, u = Math.cos(yaw), v = Math.sin(yaw);
      const px = x + v * r, pz = z + u * r;
      if (!vacant(world, px, pz, .48, y, .48)) continue;
      if ([-.4, .4].every(w => [-.21, .21].every(d => Math.abs(footing(world, px + u * w + v * d, pz - v * w + u * d, .05, y, .15) - y) < .07))) return { x: px, y, z: pz, yaw };
    }
    /* A narrow ledge can have room only for its lower edge. Both ends of
       the board need footing and the same wall behind them. */
    const walls = { solids: world.solids.filter(o => !o.barrier && !o.air && o.tag !== 'actor').map(o => ({ ...o, cam: true })) };
    for (let i = 0; i < 16; i++) {
      const yaw = i * Math.PI / 8, u = Math.cos(yaw), v = Math.sin(yaw);
      const reach = side => cast(walls, x + u * side, y + .38, z - v * side, v, 0, u, 1.65, 0);
      const r = reach(0) - .13, px = x + v * r, pz = z + u * r;
      if (r >= .85 && r < 1.5 && [-.4, .4].every(w => Math.abs(reach(w) - r - .13) < .04 && Math.abs(footing(world, px + u * w, pz - v * w, .05, y, .48) - y) < .07))
        return { x: px, y, z: pz, yaw: yaw + Math.PI, lean: true };
    }
    return null;
  }
  /** He takes his book out (src/book/ingame.js). Only the story waits. Where he can, he sits down with it (src/book/lap.js), and
      o says where the pages are and when they appear. → { sits, paint(canvas), skip(), up(canvas) → Promise }: paint and up take a picture of the pages for his book, skip goes to the end of
      the way there or back, up() is the way back to his feet, and after it resume(). null: the game does not stand.
      Out of the pause, or the notebook that lies on it, it is the same: they go, and he takes it out where he stands («the animation should play when I select the book from the menu too»). */
  function read(o) {
    if (state === 'menu') { direct = false; ui.play(); } else if (state === 'play') { progress.kept(); input.clear(); input.unlock(); } else return null;
    state = 'read'; audio.reads(true);
    /* 27/12/2026, «take out my book when sitting on a bench too». Never advance a ride without its passenger. */
    /* put() clears the floor when he sits. Remember which tray was under his feet first. */
    const b = m.body, tray = b.floor;
    function passenger() {
      if (trip) return trip.carry;
      if (!tray?.bucket) return here.place.world.carrier?.(b);
      const dx = b.x - tray.x, dz = b.z - tray.z;
      return () => ({ x: tray.x + dx, y: tray.y, z: tray.z + dz, floor: tray });
    }
    const carry = passenger();
    const world = trip?.reading?.() ?? here.place.world, seated = !stage.holds && ['seat', 'sat'].includes(hero.doing) && !!(trip ? val(trip.reads) : here.place.reads?.());
    const may = !stage.holds && (!trip || seated), by = may ? towards(world, m, seated, view.camera) : 0, aside = seated ? by : 0;
    if (!seated) m.yaw += by;
    /* «why is the opening book animation gone?» (26/12/2026). His wings must be free even if there is no floor beside the seat. */
    const { x, z } = m.body;
    /* 27/12/2026. The 7:12 board rests on the pavement against the end of the bench.
       It stays there when he closes the book and takes it back as he stands. */
    const bench = seated && trip?.bench;
    function lean() {
      const u = Math.cos(bench.yaw), v = Math.sin(bench.yaw);
      const side = ((x - bench.x) * u - (z - bench.z) * v < 0 ? -1 : 1) * (bench.length / 2 + .15);
      /* The short end is across the planks. The top of the tilted board touches it. */
      return { x: bench.x + side * u, y: bench.y, z: bench.z - side * v, yaw: bench.yaw + Math.sign(side) * Math.PI / 2, lean: true };
    }
    const at = may && pigeon.load && (seated || level(world, m)) && (bench ? lean() : !seated && atHisSide(world) || { back: true });
    const laid = at && pigeon.lay(at), own = pigeon.root.children.length, sits = may && lap.begin({ world, m, eye: lens.eye, cut: calm.matches, seated, aside, lean: bench && at, actors: here.actors, neighbours: online.all, ...o });
    if (laid && !sits) pigeon.lift();
    if (laid && sits && bench) trip.plate = true;
    feel(); who.wx = who.wz = 0; who.moving = false;
    const live = !!here.place.alive && (!trip || seated || !!carry) && (!stage.holds || ['seat', 'sat'].includes(hero.doing) || !!carry);
    const watch = live && !sits ? { ...lens.eye, get pitch() { return readingPitch(view.camera); }, turn: { yaw: 0, pitch: 0 } } : null;
    if (!live && !sits) {
      const e = lens.eye;
      view.aim(e.x, e.y, e.z, e.yaw, readingPitch(view.camera)); dirty = true;
    }
    reading = { live, watch, carry, yaw: m.yaw, pace: readingPace(soft.on), elapsed: 0, opened: null, aside: o.asideBook, leave: trip?.company ? trip.company() : sits || carry ? companyAside(m.yaw + aside) : null };
    if (sits) pigeon.model.reads(pigeon.root.children[own]);   /* what lap.js has just hung on him, the book first: the whistle makes room for it */
    return { sits, looks: live, paint: canvas => { if (sits) lap.paint(canvas); }, skip: () => lap.skip(), up: canvas => lap.up(canvas) };
  }
  function resume() {
    if (state !== 'menu' && state !== 'read') return;
    /* Where nothing is kept and nothing can be carried over either, the old places are better than an empty progress. */
    if (stale) return void ui.curtain(true).then(() => { if (!save.trouble || carry()) return location.reload(); stale = false; ui.curtain(false); resume(); });
    if (reading) { release(); reading.leave?.(); reading = null; picture.style.cursor = ''; }
    state = 'play'; direct = false;
    ui.play(); audio.resume(); input.lock(); fill(); picture.focus({ preventScroll: true });
    warn();
  }
  /* The notebook lies on top of the menu. Whoever opened it with its own key goes straight back to the game. */
  let direct = false;
  const subject = () => PLACES[here.name].course ?? Object.keys(COURSES).find(progress.begun), model = () => { const id = subject(); return id ? progress.model(id) : null; };
  function book(tab) {
    if (tab) return ui.book(model() ?? {}, tab);
    if (subject()) progress.read(subject());
    if (direct) resume(); else ui.book(null);
  }
  function notes() {
    if (ui.writing) return;
    if (state === 'menu') return ui.reading ? book(null) : book('notes');
    pause();
    if (state === 'menu') { direct = true; book('notes'); }
  }
  /* The page of what was said lies on the menu too, and whoever opened it with its own key goes straight back to the game. */
  function said(yes = !ui.listening) {
    if (!yes) { if (!ui.listening) return; ui.said(false); if (direct) resume(); return; }
    if (state === 'play') { pause(); if (state === 'menu') direct = true; }
    if (state === 'menu') { if (ui.reading) ui.book(null); ui.said(true); }
  }
  /* The places were built from what they knew then, so a progress that came from somewhere else needs a new start. */
  let stale = false;
  save.on(why => {
    if (why === 'trouble') { unread = save.trouble; if (state === 'play') warn(); return; }
    progress.touch();
    if (why !== 'tab' && state !== 'title') { stale = true; pause(); }
  });
  function choose(name, value) {
    settings[name] = value;
    keep();
    if (name === 'lines') { pace.reset(value); peek = dirty = true; }
    if (name === 'mouse') input.speed = value;
    if (name === 'name') online.call(value);
    if (name === 'fps') ui.fps(value ? pace.fps : null);
    if (name === 'mute') ui.muted(value);
    audio.levels(settings);
  }
  /** He writes to the others: they read it, and he sees it as they do. */
  function write(text) {
    if (!online.say(text)) return false;
    ui.chat.line({ id: 'me', name: online.called, text, mine: true });
    ui.chat.over({ id: 'me', name: online.called, text, mine: true, at: o => lap.on || !pigeon.root.visible ? null : above(pigeon, o) });
  }
  /** Other feathers, from the menu: he sees them on himself behind it, and so do the others. */
  function paint(n) { keepStyle(n); pigeon.paint(n); online.paint(n); style = n; dirty = true; }
  const chats = () => (state === 'play' || state === 'read' && document.getElementById('ui').dataset.lap === 'open') && ui.chat.open() && (input.clear(), true);   /* the keys are the letters' now, and he stands */
  /* Enter opens the chat as well, as in most games. It is also a key for «do» (DO in src/engine/input.js): so only while there is nothing to do or to go on with, a moment
     after the last thing was done and the last line of talk went (one presses once too often), and only while somebody else plays: enters() in src/ui/chat.js. */
  let did = -Infinity;   /* when «do» last had something to do */
  const busy = () => !!(game.spot || ui.saying || ui.asking || stage.holds || machine || taken || trip || errand || ui.exam || input.choosing);
  const lull = () => Math.min(performance.now() - did, (game.time - spoke) * 1000);   /* ms since anything was done or said */
  const jump = () => { if (state === 'play' && !stage.holds && !ui.asking) game.jump = true; };

  /* ---------- A machine that is seen from above, and a finger on it ---------- */
  /* machine: the ground of the floor he is at (land/floor.js) while the camera stands over it. Nothing opens over it by itself then, and the mouse is free for it.
     amble: he is on his way to where somebody pointed: { points, i, spots, secs, late, along? }. along takes over where the free walk ends */
  let machine = null, amble = null;
  const ray = new THREE.Vector3(), BESIDE = 7;   /* metres round the drawing: its lever and its bar are part of it */
  function overlook(f) {
    const now = f && here?.place.spots.find(s => s.ground?.inside(m.body.x, m.body.z, BESIDE))?.ground || null;
    if (now === machine) return;
    if (now || amble?.spots[0]?.floor) amble = null;   /* on his way to a lever he may leave the drawing, and goes on */
    machine = now; picture.style.cursor = '';
    ui.machine(!!now); input.free('machine', !!now);
  }
  /** The point of the ground of the machine under this point of the window, or null. ray points there from the lens. */
  function ground(x, y) {
    const e = view.camera.position; ray.set(x / view.cssWidth * 2 - 1, 1 - y / view.cssHeight * 2, .5).unproject(view.camera).sub(e);
    const k = (machine.y - e.y) / ray.y; return k > 0 ? { x: e.x + ray.x * k, z: e.z + ray.z * k } : null;
  }
  /** A bare patch of it, where he can walk to: he goes there and does nothing. So a finger on the open passage takes him through it, and does not pay a second time at the counter where he stands. */
  function bare(x, y) {
    if (state !== 'play' || !machine || ui.saying || ui.asking || ui.exam || stage.holds || trip) return null;
    const p = ground(x, y), b = m.body; if (!p || Math.hypot(p.x - b.x, p.z - b.z) < 1) return null;
    const way = route(here.place.world, { x: b.x, y: b.y, z: b.z }, p, b.r, { h: b.h }); return { ...p, spots: [], points: way.whole ? way.points : null };
  }
  /** What lies under this point of the window: a plate or a circle, or anything else that would answer E there, such as the lever beside them. → { x, z, spots } */
  function meant(x, y) {
    if (state !== 'play' || !machine || ui.saying || ui.asking || stage.holds || trip) return null;
    const e = view.camera.position, p = ground(x, y); if (!p) return null;
    const { x: px, z: pz } = p, open = here.place.spots.filter(s => !s.floor && (!s.when || s.when()));
    /* What stands up is meant by its roof and its sign too, though the finger lies over the ground behind it: s.about, { x, z, r, tall }. Whoever stands there is meant from head to foot. */
    const covers = a => { for (let h = 0; h <= a.tall; h += .25) { const q = (machine.y + h - e.y) / ray.y; if (Math.hypot(e.x + ray.x * q - a.x, e.z + ray.z * q - a.z) < a.r) return true; } return false; };
    const stands = open.find(s => s.about && covers(s.about)) ?? open.find(s => s.who && covers({ x: s.who.x, z: s.who.z, r: .5, tall: 1.4 }));   /* whoever pays at the window means the booth, and not who sits in it */
    if (stands) return { x: (stands.who ?? stands).x, z: (stands.who ?? stands).z, spots: [stands] };
    const to = machine.pointed(px, pz);
    if (to) return to;
    let best = null, min = 1.3;
    for (const s of open) { const a = s.who ?? s, d = Math.hypot(a.x - px, a.z - pz); if (d < min) { min = d; best = s; } }
    return best && { x: (best.who ?? best).x, z: (best.who ?? best).z, spots: [best] };
  }
  /** A finger on somebody who stands further off than E reaches: he goes up to him and talks to him. Only to those who ask for it, with `tap` in their spot, the metres from which on it counts: whoever stands free and turned away
      is tapped on from where one happens to be, and nothing happened (the maker in the yard, 27/12/2026). */
  function called(x, y) {
    if (state !== 'play' || machine || fixed || ui.saying || ui.asking || ui.exam || stage.holds || trip) return null;
    const e = view.camera.position, b = m.body; ray.set(x / view.cssWidth * 2 - 1, 1 - y / view.cssHeight * 2, .5).unproject(view.camera).sub(e).normalize();
    /** From head to foot, and a little wider than he is: a thumb is no needle. */
    const covers = a => { for (let h = .2; h <= a.tall; h += .25) { const dx = a.x - e.x, dy = a.y + h - e.y, dz = a.z - e.z, k = dx * ray.x + dy * ray.y + dz * ray.z; if (k > 0 && Math.hypot(dx - ray.x * k, dy - ray.y * k, dz - ray.z * k) < .45) return true; } return false; };
    const s = here.place.spots.find(s => s.tap && s.who && s !== game.spot && Math.hypot(s.who.x - b.x, s.who.z - b.z) < s.tap && (!s.when || s.when()) && covers(s.who));
    return s ? { x: s.who.x, z: s.who.z, spots: [s] } : null;
  }
  /** He goes there, round whatever stands in the way, and does what E does there, as a finger on a sheet does. Where a tap meets nothing, no arrow is laid either: it is E only at his own feet. */
  function point(x, y) {
    const to = meant(x, y) ?? bare(x, y) ?? called(x, y), b = m.body;
    if (!to) { if (!machine || ui.saying || !game.spot?.floor) act(); return; }
    if (to.points === null) return;   /* the sea, or behind a wall */
    amble = { points: to.points ?? route(here.place.world, { x: b.x, y: b.y, z: b.z }, to, b.r, { h: b.h }).points, i: 0, spots: to.spots, along: to.along, secs: 12, late: 0 };
    audio.play('tick');
  }
  /** Every frame of that way. A key, the stick or a jump ends it. */
  function strolls(dt) {
    const g = amble, b = m.body, p = g.points[g.i];
    if (input.right || input.ahead || game.jump || m.flight || (g.secs -= dt) < 0) return void (amble = null);
    if (p) {
      const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), last = g.i === g.points.length - 1;
      if (d > (last ? Math.max(.06, m.speed ** 2 / 90) : .3)) { want.x = dx / d; want.z = dz / d; } else g.i++;
      return;
    }
    if (g.along) { amble = null; return g.along(m); }
    const s = g.spots[0], a = s?.who ?? s, spot = nearest(g.spots, b.x, b.z, a ? Math.atan2(a.x - b.x, a.z - b.z) : m.yaw, null, b.y);
    if (spot) { amble = null; if (a && !spot.floor) hero.face(a.x, a.z); return void use(spot); }
    if (ui.exam && taken?.KeyE && s?.floor) { amble = null; return void (taken.KeyE.down ?? taken.KeyE)(); }   /* on the floor beside a sheet E answers the sheet */
    if ((g.late += dt) > .8) amble = null;   /* nothing answers here now */
  }
  /* The mouse shows where it can be pressed. */
  picture.addEventListener('pointermove', e => { if (machine && e.pointerType === 'mouse' && !input.locked) picture.style.cursor = meant(e.clientX, e.clientY) ? 'pointer' : ''; });
  const ui = createUI(document.getElementById('ui'), {
    start: anew => begin(anew), resume: () => resume(), pause, vivlio: () => openAt(game), jump, act, set: choose, settings, model, book, again, leave, said, write, writes: yes => input.free('chat', yes), chats, paint, style: () => style, nick: () => online.nick,
    where: () => PLACES[here.name]?.name ?? '',
    sound: name => audio.play(name), letter: (char, voice) => audio.letter(char, voice),
    async export() {
      const how = await download(save.fileName(), save.text());
      return how === 'file' ? { ok: true } : how ? { ok: true, summary: 'Έφυγε. Άνοιξέ το από το ίδιο μενού στην άλλη συσκευή.' } : { ok: false, error: 'Δεν πήγε πουθενά. Η πρόοδός σου είναι ακόμα εδώ.' };
    },
    copy: () => copy(save.text()), import: (text, from) => save.merge(text, from), reset: () => { ui.forget(); return save.reset(); }, trouble: () => save.trouble ?? found
  });
  const input = createInput(picture, {
    /* Release the shot before the new key acquires its heading. A key
       already down when the line began keeps its direction. */
    walk() {
      if (state !== 'play' || !stage.walk()) return;
      if (fixed) frame(null, 0);
      heading.clear();
    },
    jump, act, tap: point, menu: pause, lost: pause, book: notes, mute: () => choose('mute', !settings.mute),
    step: n => ui.pick(n), take: i => ui.confirm(i),
    hands: kind => ui.hands(kind), stick: (at, dx, dy) => ui.stick(at, dx, dy), rest: () => ui.rest(),
    /* A button of the panel with that key on it, or else the place itself. */
    other(code) { if (!stage.holds && !ui.press(code)) safe(here.place.on ?? {}, 'key', code); },
    key(e) {
      const take = then => { e.preventDefault(); then(); return true; };
      if (e.code === 'F3') return take(() => choose('fps', !settings.fps));
      if (state === 'title' && ['Enter', 'NumpadEnter', 'Space'].includes(e.code) && !e.target.closest?.('button, input, select, a')) return take(() => begin());
      if (state === 'menu' && (e.code === 'Escape' || e.code === 'KeyP')) return take(resume);
      if (state === 'menu' && e.code === 'KeyN') return take(notes);
      if ((state === 'menu' || state === 'play') && e.code === 'KeyL') return take(() => said());
      /* The book of the course (src/book/ingame.js). While he plays, a place that has B for itself keeps it. */
      if (e.code === 'KeyB' && (state === 'menu' || !(taken && Object.hasOwn(taken, 'KeyB')) && !ui.keyed('KeyB')) && openAt(game)) return take(() => {});
      if ((e.code === 'Slash' || e.key === '/' || e.key === '?') && chats()) return take(() => {});   /* the chat, as in most games; on some keyboards that sign is on another key */
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && state === 'play' && enters(ui.chat.others, busy(), lull()) && !e.target.closest?.('button, a') && chats()) return take(() => {});
      if (state !== 'play' && e.code === 'KeyM') return take(() => choose('mute', !settings.mute));
      if (state !== 'play') return;
      /* The talk box turns back and forward, and the task opens and folds. Q is the place's own while it has it. */
      const q = e.code === 'KeyQ' && !(taken && Object.hasOwn(taken, 'KeyQ')) && !ui.keyed('KeyQ');
      if ((q || e.code === 'PageUp') && ui.turn(-1) || e.code === 'PageDown' && ui.turn(1) || e.code === 'KeyG' && ui.task()) return take(() => {});
    }
  }, () => state === 'play' && (stage.holds ? 'watch' : 'play'));
  input.speed = settings.mouse; ui.hands(input.hands);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); pause(); audio.sleep(); } else { last = performance.now(); audio.wake(); } online.away(document.hidden); });

  /* ---------- Speed ---------- */
  const one = new Uint8Array(4);
  let peek = true, dirty = false;   /* peek: see at the next picture whether a sharper one would do. dirty: a still picture has to be drawn again */
  /* The sieve runs at draw time. Some places also choose whole groups in update(). Ask them again
     for a trial picture, without running a second turn of the story or moving anybody. */
  let measured = 1, testing = false;
  function preview() { if (measured !== detail.reach || testing !== trial) { measured = detail.reach; testing = trial; here.place.preview?.(who); } }
  /** ms for one picture of where he is, the best of a few: the first ones still bring the pictures of the place to the graphics card.
      A computer that is slow anyway is not asked twice. */
  function cost() {
    preview();
    const gl = view.renderer.getContext();
    let best = Infinity;
    for (let i = 0; i < 6 && (i < 2 || best < 16); i++) {
      const from = performance.now();
      view.draw(here.place.scene); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
      if (i) best = Math.min(best, performance.now() - from);
    }
    return best;
  }
  /** Every pixel of the screen for everybody who has a graphics card. In a small window it was always drawn like that, and full screen looked coarser («why the game looks better when I have the browser at window mode so
      screen smaller compared to when I have it full screen?», the user, 27/12/2026). For an hour it was measured first whether the computer can: ours were all at work, his failed, and he got the coarse picture without a word. */
  const linesOf = step => step !== 'low' && !soft.on && !window.studyLines ? LINES.every : LINES[step];
  const pace = Object.assign(createPace({ reach: window.studyReach, show: step => view.setLines(linesOf(step)), cost }), {
    fps: 0, count: 0, span: 0,
    /** The number at the top left (F3). */
    beat(dt) {
      this.count++; this.span += dt;
      if (this.span >= 1) { this.fps = Math.round(this.count / this.span); this.count = this.span = 0; if (settings.fps) ui.fps(this.fps, `${view.width}×${view.height}`); }
    }
  });

  /* ---------- One step ---------- */
  const hero = createHero({ motor: () => m, avatar: pigeon }), lap = createLap({ view, picture, avatar: pigeon });
  const who = { x: 0, y: 0, z: 0, yaw: 0, moving: false, wx: 0, wz: 0 }, want = { x: 0, z: 0, jump: false }, to = {};
  const heading = createHeading();   /* a key that is held keeps its direction while the picture changes */
  let fixed = null;   /* a frame that stands still: { from, at, across } */
  let free = false;   /* can the others push him now? */
  let trip = null;   /* what carries him, see game.board() */
  const seat = { solids: [], floor: 0, surface: () => 'wood' }, below = { solids: [], floor: 0 };   /* while he is carried: the only floor there is, and what the camera stays over */
  /** Where the pigeon is for the eye, which lags behind sudden corrections. */
  function feel() {
    who.x = m.body.x + m.soft.x; who.y = m.body.y + m.soft.y; who.z = m.body.z + m.soft.z; who.yaw = m.yaw; who.moving = m.speed > 1; who.wx = want.x; who.wz = want.z;   /* where he wants to go, also when something stops him */
    return who;
  }
  /** f.talk: 'top' or 'right': the machine needs the bottom of the picture, so what is said stands there. */
  function frame(f, secs = .8) {
    ui.lift(f?.talk, !!(f?.from || f?.about));
    /* Nothing was framed and nothing is to be: the picture stays as it is. (A place that is left says frame(null) in any case. Over a passage that held the lens back for a frame, on the very line.) */
    if (!f && !fixed && !cam.frame) return void overlook(null);
    heading.keep(heading.yaw(!fixed && !shot ? cam.yaw : to.yaw, input), input);
    fixed = f?.from ? f : null;
    reframe(cam, fixed ? null : f);
    lens.go(secs); overlook(f);
  }
  /** A scene has sent the pigeon somewhere. It stops where it was told to. */
  function march() {
    const { x, z, done } = errand, dx = x - m.body.x, dz = z - m.body.z, d = Math.hypot(dx, dz);
    if (d > Math.max(.05, m.speed ** 2 / 90)) { want.x = dx / d; want.z = dz / d; } else { errand = null; done(); }
  }
  function play(dt) {
    const loose = !fixed && !shot, looked = cam.yaw, hand = input.turnX || input.turnY || input.lookX || input.lookY;
    if (loose && (input.turnX || input.turnY)) look(cam, input.turnX, input.turnY);
    input.turnX = input.turnY = 0;
    swing(cam, loose ? input.lookX : 0, loose ? input.lookY : 0, dt, input.speed);

    want.x = want.z = 0;
    const watching = stage.holds;
    if (errand) { amble = null; march(); }
    else if (request?.phase === 'walking') {
      const dx = request.x - m.body.x, dz = request.z - m.body.z, d = Math.max(.18, Math.hypot(dx, dz));
      want.x = dx / d; want.z = dz / d;
    } else if (!request && !watching && !ui.asking && !trip) {
      /* W goes where the picture looks. */
      const yaw = heading.yaw(loose ? cam.yaw : to.yaw, input, cam.yaw - looked, loose && !cam.frame), sin = Math.sin(yaw), cos = Math.cos(yaw), { right, ahead } = input;
      want.x = ahead * sin - right * cos; want.z = ahead * cos + right * sin;
      if (amble) strolls(dt);
    }
    want.walking = !!(errand || request || amble || watching || ui.asking);   /* a place must leave a walk to a mark alone */
    want.dash = input.dash;
    want.jump = game.jump && !watching && !trip; game.jump = false;
    const on = trip?.tick(dt); m.body.under = undefined;
    if (!on && pigeon.laid) pigeon.lift();
    if (on) { const b = m.body; b.x = on.x; b.y = b.ground = seat.floor = on.y; b.z = on.z; below.floor = on.ground ?? on.y; b.vx = b.vy = b.vz = 0; b.grounded = true; b.under = on.under; if (on.yaw !== undefined) { m.yaw = on.yaw; m.facing = null; } }
    if (want.jump && !m.jumps) { want.jump = false; safe(here.place.on ?? {}, 'jump', { type: 'jump', x: m.body.x, z: m.body.z }); }
    /* The others bump into him and push him along, and he them. But not away from what he is busy with, a scene, a machine, a sheet, a chair: then they walk through him. */
    free = !(on || errand || watching || fixed || machine || ui.exam || ui.asking || m.frozen || m.doing && !['peck', 'throw'].includes(m.doing.name));
    drive(m, on ? seat : here.place.world, want, dt, online.meet(m, want, dt, free));
    if (m.events.length) for (const e of m.events.splice(0)) {
      if (e.type !== 'insist' && e.type !== 'blow') audio.play(e.type, e);
      game.log.push({ ...e, at: game.time, act: m.act, pose: m.pose });
      if (game.log.length > 400) game.log.splice(0, 200);
      safe(here.place.on ?? {}, e.type, e);
    }
    /* A line waits for its reader. Whoever walks off has done with it. */
    const gone = since ? Math.hypot(m.body.x - since.x, m.body.z - since.z) : 0;
    /* While it is read, E is the line's alone. Once there has been time to read it, and he has walked on to something or waited
       longer still, E is again what the thing in front of him offers: the line stays, and goes when he does that (act). Otherwise
       somebody who is told «put it on the circle» stands on the circle with nothing to press. */
    const reads = ui.waiting && !(since && !ui.typing && !ui.back && (gone > 1.5 ? game.time > since.until : game.time > since.until + 3));
    offer(watching || ui.asking || reads ? null : trip ? trip.spot ?? null : nearest(here.place.spots, m.body.x, m.body.z, m.yaw, game.spot, m.body.y));
    stage.update(dt, !trip && !errand && !m.flight && !m.frozen && m.body, want.jump);
    const way = here.place.exit;
    if (!trip && way && within(way, m.body.x, m.body.z)) travel(way.to ?? FIRST); else if (!trip && !watching && !ui.asking) cross();
    sweep();
    const step = !errand && !!(want.x || want.z);
    if (shows) reveal(dt, loose, hand, step); else if (ui.saying && (hand || step)) his = true;
    if (talker && !ui.typing) mouth(null);
    if (spoke === Infinity && !ui.saying) { spoke = game.time; here.place.world.blocks = null; }
  }

  function step(dt) {
    game.time += dt;
    if (state === 'play') play(dt);
    else if (state === 'title') { want.x = want.z = 0; want.jump = false; drive(m, here.place.world, want, dt); m.events.length = 0; }
    const { place, actors } = here, { eye } = lens, around = trip ? trip.around ?? below : place.world;
    feel();
    track(cam, around, who, dt);
    try { place.update?.(dt, game.time, who); } catch (e) { fault(e); }
    stage.expire();
    if (goalWaits !== stage.reading) showGoal();
    if (stage.released) lens.go(0);
    if (talker?.company && talker !== talker.company.current?.who) mouth(talker.company.current?.who);
    /* 27/12/2026. A train moves in place.update, after the motor has taken its seat.
       Let its rider catch that last fraction of a metre before the picture, also after reading. */
    if (trip?.after) { trip.after(m.body); feel(); }
    for (let i = actors.length; i--;) actors[i]?.update(dt, game.time, who);
    m.whistle = !!(here.course !== CAMPUS && !PLACES[here.name].inner && here.game.shared.whistle);
    pigeon.show(m, dt, place.lightAt?.(who.x, who.z) ?? 1);

    const far = state === 'title' ? title(to, who, view.camera.aspect, game.time) : shot ? shot(to) : fixed ? still(to, fixed, cam.wide) : behind(to, cam);
    lens.take(to, dt, around);
    view.aim(eye.x, eye.y, eye.z, eye.yaw, eye.pitch, eye.roll);
    audio.listen(who.x, who.z, eye.yaw);
    beside.step(dt, game.time, who, view.camera, !!trip || state === 'title');
    /* Nobody wants to look out of its head, nor, while somebody else is filmed, at half a beak in the corner or at the back of its
       head where his face should be. Its shadow goes with it. deep: how far in front of the lens it is. */
    const dx = who.x - eye.x, dy = eye.y - who.y - EYE, dz = who.z - eye.z, deep = (dx * Math.sin(eye.yaw) + dz * Math.cos(eye.yaw)) * Math.cos(eye.pitch) + dy * Math.sin(eye.pitch);
    pigeon.hide(Math.hypot(dx, dy, dz) < .8 || fixed?.alone || !!shot && (deep < 1.4 || to.alone && lens.k > .5));
    pigeon.shadow.visible = pigeon.root.visible;
    others(dt, stage.holds);

    /* The picture is a little larger than the window, because it is scaled by a whole number. */
    ui.place(view.camera, view.cssWidth, view.cssHeight, far, place.world, pigeon.root.visible ? who : null);
    if (request) arrived();
  }

  /** The others who play and are in this place now, or in the one that is drawn beside it (src/online). In a scene of the story nobody stands in the picture who has nothing to do with it. */
  let company = 0;   /* how many of them are in the picture */
  const others = (dt, hide) => { online.sees(beside.on ? beside.now.room : null); company = online.show(dt, who, { hide, start: state === 'title', eye: view.camera.position, step: pace.step }); ui.mates(hide ? null : online.all); };
  /** What they hear of him. While the game stands still he stands. */
  function tells() { if (state !== 'title') online.tell(m, { reads: lap.reads, free: free && state === 'play', still: state !== 'play' && !lap.on && !reading?.carry }); }

  /* ---------- The world behind the pages ---------- */
  let reading = null, hand = null;
  /* Whoever was following him walks to the hidden side while he reaches for the book. Give her back to her usual walk afterwards.
     On the coach she has a seat of her own. Somebody at work in a place must stay there. */
  function companyAside(yaw) {
    const p = here.place.probe, a = p?.granny?.who ?? p?.WHO?.granny ?? p?.granny, walks = p?.granny?.walks ?? p?.walks;
    if (!a || a.away || p?.bench?.on || !walks?.with?.(a) && p?.post !== 'along') return;
    if (Math.hypot(a.x - who.x, a.y - who.y, a.z - who.z) > 12) {
      /* A follower who has fallen behind must not catch up by stepping into the orbit. */
      walks?.halt(a); return () => walks?.beside(a);
    }
    const { world } = here.place, floor = { ...world, grid: null, solids: world.solids.filter(s => !(s.tag === 'actor' && s.x === a.x && s.z === a.z)) };
    walks?.halt(a);
    /* 27/12/2026. Leave her room behind his shoulder even when he turns his head.
       Try the far end of a long bench first, then level pavement on the far side of the orbit. */
    let left = false, sat = false;
    const bench = trip?.bench;
    const spare = here.place.spots?.flatMap(s => s.places ?? []).filter(q => {
      const dx = q.x - who.x, dz = q.z - who.z, d = Math.hypot(dx, dz);
      return d >= 3 && d < 5.5 && Math.abs(q.y - who.y) <= .51 && dx * Math.sin(yaw) + dz * Math.cos(yaw) < .1;
    });
    const chair = spare?.length && game.free(spare);
    const rest = (x, y, z) => vacant(floor, x, z, .8 * a.r, y, .9 * a.tall) && Math.abs(footing(floor, x, z, a.r, y, a.tall) - y) < .15;
    const y = bench?.y ?? who.y;
    a.look('ahead');
    /* 27/12/2026. Approach a seat from the front. Walking through the backrest
       left her standing in the planks if the walk was interrupted. */
    const front = chair && { x: chair.x + .64 * Math.sin(chair.yaw), z: chair.z + .64 * Math.cos(chair.yaw), y: chair.ground ?? chair.y - .47 };
    if (front && rest(front.x, front.y, front.z)) {
      a.walk(front.x, front.z, { y: front.y, yaw: chair.yaw, run: true }).then(ok => {
        if (!ok || left || !game.free([chair])) return;
        sat = true; a.seat(chair.y - front.y); a.pose('sit');
        a.aboard({ ...chair, y: front.y, ground: front.y }, { now: true });
      });
    } else for (const angle of [-2.25, -1.83, 2.25, Math.PI, 1.83, -1.56, 1.56]) {
      const by = angle * (lap.side ?? 1);
      const px = who.x + 3.35 * Math.sin(yaw + by), pz = who.z + 3.35 * Math.cos(yaw + by);
      if (!rest(px, y, pz) || floor.solids.some(o => o.bench && o.y1 > y && overlap(o, px, pz, a.r + .15))) continue;
      a.walk(px, pz, { y, yaw, run: true }); break;
    }
    return () => { left = true; if (sat) { a.seat(null); a.pose('idle'); a.place(front.x, front.z, chair.yaw, front.y); } a.look(null); walks?.beside(a); };
  }

  /* «you are looking at the floor» (27/12/2026). Look up from the paper by dragging the world. Six pixels let a click stay a click. */
  addEventListener('pointerdown', e => {
    if (state !== 'read' || !lap.shown && !reading.watch || reading.closing || e.button || hand) return;
    /* On a phone the closed field lies across most of the view. A tap still opens it. A drag belongs to the lens. */
    const field = e.pointerType === 'touch' && e.target.closest?.('.chat.rest .write');
    if (!field && e.target !== picture) return;
    if (field) e.preventDefault();
    hand = { x: e.clientX, y: e.clientY, ...(reading.watch?.turn ?? lap.turn), id: e.pointerId, moved: false, field };
    picture.setPointerCapture(e.pointerId);
  }, true);
  picture.addEventListener('pointermove', e => {
    if (!hand || e.pointerId !== hand.id) return;
    const dx = e.clientX - hand.x, dy = e.clientY - hand.y;
    if (!hand.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      hand.moved = true; reading.aside(true); lap.raise(true);
    }
    const yaw = hand.yaw - dx * .0045, pitch = hand.pitch + dy * .003;
    if (reading.watch) reading.watch.turn = { yaw, pitch: Math.max(-.7, Math.min(.5, pitch)) };
    else lap.look(yaw, pitch);
  });
  function release(e) {
    if (!hand || e?.pointerId != null && e.pointerId !== hand.id) return;
    if (hand.moved) { reading.aside(false); lap.raise(false); }
    else if (hand.field && e?.type === 'pointerup') chats();
    hand = null;
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) picture.addEventListener(type, release);
  addEventListener('blur', release);
  game.centre = () => { reading.closing = true; release(); return lap.centre(); };
  game.rests = ms => reading?.pace.rest(performance.now(), ms);

  /* People go on with their day. The story, the motor, the seat and the offers on the ground wait. A walker misses corners in a quarter-second step. */
  function lives(dt) {
    for (let left = dt; left > 1e-8; left -= .1) {
      const d = Math.min(.1, left);
      game.time += d;
      try { here.place.alive(d, game.time, who); } catch (e) { fault(e); }
      if (reading.carry) {
        const p = reading.carry(), b = m.body, yaw = p.yaw ?? reading.yaw + (p.by ?? 0);
        const a = yaw - m.yaw, u = Math.cos(a), v = Math.sin(a);
        lap.carry({ ...p, yaw });
        for (const eye of [lens.eye, reading.watch]) if (eye) {
          const x = eye.x - b.x, z = eye.z - b.z;
          eye.x = p.x + u * x + v * z; eye.z = p.z + u * z - v * x; eye.y += p.y - b.y; eye.yaw += a;
        }
        m.yaw = yaw; cam.yaw += a;
        Object.assign(b, { x: p.x, y: p.y, ground: p.y, z: p.z, floor: p.floor, under: p.under });
        feel();
      }
      for (let i = here.actors.length; i--;) here.actors[i]?.update(d, game.time, who);
      beside.step(d, game.time, who, view.camera);
    }
    /* On horseback, in the rolling coach and during a lecture there is no orbit.
       Keep the game lens, including the turn made by the hand on the world. */
    const e = reading.watch;
    if (e) {
      if (reading.carry) pigeon.show(m, dt);
      view.aim(e.x, e.y, e.z, e.yaw + e.turn.yaw, e.pitch + e.turn.pitch);
    }
    others(dt, false);
    audio.listen(who.x, who.z, view.camera.rotation.y - Math.PI);
    ui.place(view.camera, parseFloat(picture.style.width), parseFloat(picture.style.height), 1, here.place.world, null);
  }

  /* The lens of the game dissolves some walkers in little squares. At reading distance draw a whole person or none of them.
     Use the rig's plain coat and outline again while the book is out. Keep the places' own visibility decisions for the next frame. */
  const coats = new WeakMap(), hidden = [], changed = [], hiddenActors = [];
  function whole(a) {
    const { body, line } = a.model;
    if (!body.material.userData.fades) return;
    let coat = coats.get(body);
    if (!coat) {
      const m = line.material;
      coat = [toon(body.material.map), ink({ line: m.uniforms.line.value, gone: m.userData.gone })];
      coat[0].color = body.material.color; coats.set(body, coat);
      body.material.addEventListener('dispose', () => coat.forEach(m => m.dispose()));
    }
    changed.push([body, body.material], [line, line.material]); [body.material, line.material] = coat;
  }
  function drawReading() {
    if (!lap.on) return lap.draw(here.place.scene);
    const eye = view.camera.position, hide = o => { if (o.visible) { hidden.push(o); o.visible = false; } };
    /* 27/12/2026. Only a lens inside a body loses sight of it. lap.js steers around the others. */
    const blocks = (p, tall, r) => Math.hypot(p.x - eye.x, Math.max(0, p.y - eye.y, eye.y - p.y - tall), p.z - eye.z) < r;
    for (const a of here.actors) {
      if (!a.model.root.visible) continue;
      if (blocks(a, a.tall, a.r)) { hiddenActors.push(a); a.visible(false); }
      else whole(a);
    }
    for (const v of online.all.values()) if (v.on && v.a && lap.going && blocks(v.s, 1.55, .42)) { hide(v.a.root); hide(v.a.shadow); }
    try { lap.draw(here.place.scene); } finally {
      for (const o of hidden) o.visible = true;
      for (const [o, m] of changed) o.material = m;
      for (const a of hiddenActors) a.visible(true);
      hidden.length = changed.length = hiddenActors.length = 0;
    }
  }

  function reads(dt) {
    const r = reading, going = lap.going, lays = pigeon.settle(dt), fresh = r.carry && r.live ? false : lap.step(dt);
    if (pigeon.laid) pigeon.laid.visible = !!trip?.plate || !lap.clean;
    if ((lap.shown || r.watch) && r.opened === null) { r.opened = performance.now(); picture.style.cursor = 'all-scroll'; }
    if (!r.live) return fresh || lays;
    r.elapsed += dt;
    if (!going && !fresh && !lays && !hand?.moved && !r.pace.due(performance.now(), r.elapsed, document.hasFocus())) return false;
    lives(r.elapsed); if (r.carry) lap.step(dt); r.elapsed = 0; return true;
  }
  function readFrame(dt) {
    const from = performance.now();
    if (!reads(dt) && !dirty) return;
    dirty = false; drawReading();
    if (!lap.shown && !reading.watch || !reading.live || hand?.moved) return;
    const ms = from - reading.opened, rate = reading.pace;
    if (soft.on) {
      if (!rate.probe(ms)) return;
      const gl = view.renderer.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
    }
    rate.sample(ms, performance.now() - from);
  }

  /* ---------- What a place gets ---------- */
  const glow = Object.assign(document.createElement('div'), { ariaHidden: 'true' });
  glow.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0';
  picture.after(glow);
  const spot = o => o?.spot ? { ...o, spot: own(o.spot) } : o;
  Object.defineProperties(game, {
    readCost: { get: () => reading?.pace.cost },   /* ms per picture, tools/fps.mjs --reads */
    mode: { get: () => state === 'play' && stage.holds ? 'scene' : state },
    writings: { get: () => here.writings },   /* what is written on things here (src/engine/writing.js) */
    place: { get: () => here.place }, name: { get: () => here.name }, spots: { get: () => here.place.spots },
    motor: { get: () => m }, camera: { get: () => cam },   /* new ones in every place */
    glide: { get: () => lens.k, set(v) { lens.k = v; } },   /* 1: the camera is where it wants to be */
    mem: { get: () => here.game.mem }, shared: { get: () => here.game.shared }
  });
  Object.assign(game, {
    hero, say, travel, frame, use, keys, quiet, goal, again, leave, audio, ui, view, breathe, prepare, read, chats,
    /* 27/12/2026. Ask again on the press. A friend may have sat down while the offer was there. */
    free(places) { return online.free(places, hero); },
    ahead,
    near: name => !!waits[name]?.done, board(way) { trip = way; },
    region, resume: course => course ? travel(into(course)) : resume(),
    fetch(to) { if (to.includes('/')) return rooms.fetch(to); progress.study(to); rooms.fetch(into(to)); },
    scene: (id, script, o) => stage.play(own(id), script, o),
    label: o => here.game.label(o), actor: o => here.game.actor(o), writing: o => here.game.writing(o),
    panel: element => ui.panel(element), jumpLabel: text => ui.jumps(text),
    sound(name, o) { if (!stage.rushing) audio.play(name, { ...o, place: true }); },
    shake(k) { if (!calm.matches && !stage.rushing) lens.shake(k); },
    flash(colour = '#fff') { if (calm.matches || stage.rushing) return; glow.style.background = colour; glow.animate([{ opacity: .6 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' }); },
    keep: () => progress.kept(),
    won: (ids, o) => progress.won(here.course, ids, spot(o)), lost: (ids, o) => progress.lost(here.course, ids, spot(o)), stuck: at => progress.stuck(here.course, own(at)),
    note: id => progress.note(here.course, id), award: id => progress.award(here.course, id), rescue: id => progress.rescue(here.course, id),
    progress: id => progress.of(id)
  });

  /* ---------- Go ---------- */
  const first = await rooms(FIRST);
  enter(first, spawn(first.place, null));
  pace.reset(settings.lines);
  view.setLines(linesOf(pace.step));   /* the pace only speaks when the step changes, and at the beginning it does not: full screen stayed as coarse as it was, and the user saw it before we did */
  const on = onward();
  if (on && on.name !== FIRST) {
    if (PLACES[on.name].inner) rooms.fetch(on.name);
    else ahead(on.name, on.from);
  }
  ui.title(on); ui.muted(settings.mute); ui.curtain(false);
  online.watch();
  const study = () => { for (const id in COURSES) if (progress.begun(id)) progress.study(id); };
  study(); addEventListener('online', study);
  function draw(dt) {
    if (state !== 'menu') { step(Math.max(0, Math.min(.1, dt))); pace.beat(dt); pace.tick(dt, !!company || beside.on); }
    dirty = false;
    if (peek && state !== 'menu') { peek = false; measured = detail.reach; pace.look(); preview(); }
    view.draw(here.place.scene);
  }
  let last = performance.now();
  const tick = now => {
    requestAnimationFrame(tick);
    const dt = (now - last) / 1000;
    last = now;
    tells();
    if (state === 'read') { if (!game.held && !document.hidden) readFrame(Math.max(0, dt)); return; }
    if (game.held || state === 'menu' && !dirty || covered) return; /* a still picture costs nothing */
    const from = performance.now(); draw(dt); costs += (performance.now() - from - costs) * .1;
    if (state === 'play' || state === 'title') work.frame(firstInLine?.to, spare(dt));
  };
  /* So many milliseconds of a frame go into what is being built for later: three, and nobody feels it. On the title screen, and close to a border behind which nothing is ready yet, all that is left of a sixtieth of a
     second (or of two, where the picture itself takes longer than one) after our own work in the last frames and what the browser needs: rather a few frames fewer than a wall across the road. How it was measured: docs/tech.md
     On a slow software renderer a frame can last a tenth of a second: a small part of that, so that a sprint does not outrun the queue. */
  let costs = 8;   /* of ours, a frame, smoothed */
  const FRAME = 1000 / 60, OTHERS = 4.5, LEAST = 2.5;
  function spare(dt) {
    if (soft.on) return Math.min(20, Math.max(4, dt * 180));
    const most = state === 'title' || firstInLine?.away < 25 ? 9 : 3, left = Math.ceil((costs + OTHERS + LEAST) / FRAME) * FRAME - costs - OTHERS;
    return Math.max(LEAST, Math.min(most, left));
  }
  addEventListener('resize', () => { cam.wide = wide(view.camera); dirty = true; });
  requestAnimationFrame(tick);

  /* For the checks in tools/ */
  window.game = Object.assign(game, {
    input, stage, settings, pace, choose, online, beside, begin: () => begin(true), pause,
    /** Put the player and the camera somewhere, exactly. Without y he stands on the floor that is there, the one nearest to the height 0: a quay, a terrace, a slope. */
    warp(x, z, yaw = 0, pitch, y = footing(here.place.world, x, z, m.body.r, 0, m.body.h)) { stand({ x, y, z, yaw }); if (pitch !== undefined) { cam.pitch = pitch; track(cam, here.place.world, feel(), 0, true); } ui.settle(); },
    async showSolids() { here.place.scene.add((await import('./debug.js')).outlines(here.place.world.solids)); },
    /** Advance by hand while game.held is true. */
    step(dt = 1 / 60, n = 1) { for (let i = 0; i < n; i++) if (state === 'read') reads(dt); else step(dt); drawReading(); work.frame(firstInLine?.to, 4); }, lap,
    bench: Object.assign(async secs => (await import('./bench.js')).run(game, secs), { tools: () => import('./bench.js') })
  });
  attach(game);
  if (new URLSearchParams(location.search).has('bench')) import('./bench.js').then(b => b.show(game));
}

/* Signs in the yard are painted with the game's own letters, so wait for them, but not for long. */
const letters = Promise.all([...['Handjet', 'Commissioner'].map(f => document.fonts.load(`700 32px ${f}`, 'Κ25 A')), document.fonts.load('700 32px Zero', '0Δ')]);
Promise.race([letters, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(start).catch(e => {
  console.error(e);
  document.getElementById('ui').textContent = 'Το 3D δεν ξεκίνησε. Χρειάζεται browser με WebGL.';
});
