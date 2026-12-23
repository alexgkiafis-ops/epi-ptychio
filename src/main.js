/* Puts the pieces together and runs the loop. */
import { LINES } from './config.js';
import { keep, settings } from './settings.js';
import { EYE, follow, look, swing, track } from './engine/camera.js';
import { createInput } from './engine/input.js';
import { between, poster, shoot } from './engine/shot.js';
import { createView } from './engine/view.js';
import { createAudio } from './audio/audio.js';
import { BARRIERS, COURSES, THINGS, WORDS } from './content/talk.js';
import { avatar } from './player/avatar.js';
import { drive, motor } from './player/motor.js';
import { createUI } from './ui/ui.js';
import { VANS } from './world/layout.js';
import { K25, nearest, spots } from './world/spots.js';
import { createYard } from './world/yard.js';

const stage = document.getElementById('view');

function start() {
  const view = createView(stage), audio = createAudio(), hero = avatar();
  const game = { mode: 'title', time: 0, place: null, name: '', spot: null, glide: 0, ajar: 0, log: [] };
  let m, cam;
  audio.levels(settings);

  /* ---------- Places ---------- */
  const yard = createYard(), built = { yard };
  yard.spots = spots;
  const load = {
    yard: async () => yard,
    k25: async () => {
      const place = built.k25 ??= (await import('./courses/k25/index.js')).createPlace();
      place.spots ??= [];
      return place;
    }
  };
  function enter(place, name, from = place.spawn) {
    game.place = place; game.name = name; game.spot = null;
    m = motor(from.x, from.z, from.yaw); cam = follow(from.look ?? from.yaw);
    hero.enter(place.scene);
    track(cam, place.world, eye(), 0, true);
  }
  const eye = () => ({ x: m.body.x + m.soft.x, y: m.body.y + m.soft.y, z: m.body.z + m.soft.z, yaw: m.yaw, moving: m.speed > 1 });

  async function travel(name, from) {
    if (game.mode !== 'play') return;
    game.mode = 'travel';
    ui.prompt(null); ui.hush(); input.clear();
    try {
      const [place] = await Promise.all([load[name](), ui.curtain(true)]);
      enter(place, name, from);
      audio.mood(name === 'yard' ? 'yard' : 'inside');
    } catch (e) {
      /* The classroom is a separate download and it did not arrive. Stay outside. */
      console.error(e);
      enter(yard, 'yard', { x: K25.x, z: K25.z + 1.6, yaw: 0 });
      say({ text: 'Η πόρτα κόλλησε. Μάλλον φταίει το δίκτυο.' });
    }
    if (game.mode === 'travel') game.mode = 'play';
    ui.curtain(false);
  }

  /* ---------- Talking ---------- */
  const turn = {};
  const next = (id, list) => list[(turn[id] = (turn[id] ?? -1) + 1) % list.length];
  function say(line) {
    if (line.sound) audio.play(line.sound, VANS.find(v => v.id === 'driver'));
    ui.say({ voice: 'thought', ...line });
  }
  const bark = id => say(next(id, BARRIERS[id]));

  function use(spot) {
    const course = COURSES[spot.id], thing = THINGS[spot.id];
    if (spot.go) return travel(...spot.go);
    if (spot.door?.open) return travel(spot.id);
    if (course) {
      audio.play('locked');
      game.place.knock?.(spot.id);
      say({ who: [course.code, course.name].filter(Boolean).join(' · '), voice: course.voice ?? 'door', text: next(spot.id, course.says) });
    } else if (thing.barrier) bark(thing.barrier);
    else say(next(spot.id, thing.says));
  }
  function describe(spot) {
    const course = COURSES[spot.id], thing = THINGS[spot.id];
    if (spot.go) return { key: 'E', verb: WORDS.leave, title: WORDS.yard };
    if (course) return { key: 'E', verb: spot.door.open ? WORDS.enter : WORDS.open, code: course.code, title: course.name };
    return { key: 'E', verb: thing.verb, title: thing.name };
  }

  /* ---------- Screens ---------- */
  /* On a phone the browser's bars take too much of the picture, so playing fills the whole screen. Whoever swipes out of it
     stays out until the next start. A tablet has room enough. Where the browser does not allow it, nothing happens. */
  function fill() {
    if (input.hands !== 'touch' || Math.min(screen.width, screen.height) >= 600 || document.fullscreenElement) return;
    try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); } catch { /* the bars stay */ }
  }
  function begin() {
    if (game.mode !== 'title') return;
    game.mode = 'play'; game.glide = 0;
    audio.unlock(); audio.play('start'); audio.mood('yard');
    ui.play(); input.lock(); fill(); stage.focus({ preventScroll: true });
  }
  function pause() {
    if (game.mode !== 'play') return;
    game.mode = 'menu';
    input.clear(); input.unlock(); ui.menu(settings); audio.pause();
  }
  function resume() {
    if (game.mode !== 'menu') return;
    game.mode = 'play';
    ui.play(); audio.resume(); input.lock(); fill(); stage.focus({ preventScroll: true });
  }
  function choose(name, value) {
    settings[name] = value; keep();
    if (name === 'lines') pace.reset();
    if (name === 'mouse') input.speed = value;
    if (name === 'fps') ui.fps(value ? pace.fps : null);
    if (name === 'mute') ui.muted(value);
    audio.levels(settings);
  }
  const jump = () => { if (game.mode === 'play') game.jump = true; };
  function act() {
    if (game.mode !== 'play') return;
    if (ui.typing) return ui.finish();
    if (game.spot) use(game.spot); else ui.hush();
  }
  const ui = createUI(document.getElementById('ui'), {
    start: begin, resume, pause, jump, act, set: choose, settings,
    sound: name => audio.play(name), letter: (char, voice) => audio.letter(char, voice)
  });
  const input = createInput(stage, {
    jump, act, menu: pause, lost: pause, mute: () => choose('mute', !settings.mute),
    hands: kind => ui.hands(kind), stick: (at, dx, dy) => ui.stick(at, dx, dy),
    key(e) {
      const take = then => { e.preventDefault(); then(); return true; };
      if (e.code === 'F3') return take(() => choose('fps', !settings.fps));
      if (game.mode === 'title' && ['Enter', 'NumpadEnter', 'Space'].includes(e.code) && !e.target.closest?.('button, input, select, a')) return take(begin);
      if (game.mode === 'menu' && (e.code === 'Escape' || e.code === 'KeyP')) return take(resume);
      if (game.mode !== 'play' && e.code === 'KeyM') return take(() => choose('mute', !settings.mute));
    }
  }, () => game.mode === 'play');
  input.speed = settings.mouse; ui.hands(input.hands);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); audio.sleep(); } else audio.wake(); });

  /* ---------- Speed ---------- */
  /* On «auto», drop to fewer lines if the game cannot keep 33 fps, and go back if that did not help. */
  const pace = {
    fps: 0, sum: 0, n: 0, wait: 2, tried: 0,
    reset() { this.sum = this.n = 0; this.wait = 1; this.tried = 0; view.setLines(settings.lines === 'low' ? LINES.low : LINES.normal); },
    tick(dt) {
      this.count = (this.count ?? 0) + 1; this.span = (this.span ?? 0) + dt;
      if (this.span >= 1) { this.fps = Math.round(this.count / this.span); this.count = this.span = 0; if (settings.fps) ui.fps(this.fps); }
      if (settings.lines !== 'auto' || this.tried < 0 || dt > .25) return;
      if (this.wait > 0) { this.wait -= dt; return; }
      this.sum += dt; this.n++;
      if (this.sum < 4) return;
      const fps = this.n / this.sum;
      this.sum = this.n = 0; this.wait = 1;
      if (this.tried) { if (fps < this.tried * 1.12) view.setLines(LINES.normal); this.tried = -1; }
      else if (fps < 33) { this.tried = fps; view.setLines(LINES.low); }
    }
  };

  /* ---------- One step ---------- */
  const clamp = v => Math.max(0, Math.min(1, v));
  function play(dt) {
    if (input.turnX || input.turnY) look(cam, input.turnX, input.turnY);
    input.turnX = input.turnY = 0;
    swing(cam, input.lookX, input.lookY, dt, input.speed);

    const sin = Math.sin(cam.yaw), cos = Math.cos(cam.yaw), { right, ahead } = input;
    drive(m, game.place.world, { x: ahead * sin - right * cos, z: ahead * cos + right * sin, jump: game.jump }, dt);
    game.jump = false;
    for (const e of m.events.splice(0)) {
      if (e.type === 'insist') { if (!ui.saying || game.about !== e.barrier) bark(e.barrier); game.about = e.barrier; }
      else audio.play(e.type, e);
      if (e.type === 'slip') { bark('slip'); game.about = 'slip'; yard.guard.scold(); }
      game.log.push({ ...e, at: game.time, act: m.act, pose: m.pose });
      if (game.log.length > 400) game.log.splice(0, 200);
    }

    const spot = nearest(game.place.spots, m.body.x, m.body.z, m.yaw, game.spot);
    if (spot !== game.spot) { game.spot = spot; ui.prompt(spot && describe(spot)); }

    if (game.place === yard) {
      const away = Math.hypot(m.body.x - K25.x, m.body.z - K25.z), wide = game.wide ? away < 4.6 : away < 3.4;
      if (wide !== !!game.wide) { game.wide = wide; audio.play(wide ? 'open' : 'close', K25); }
      audio.near(clamp((8.5 - away) / 5.5));
      if (m.body.z < K25.z - .25 && Math.abs(m.body.x - K25.x) < K25.w / 2) travel('k25');
    } else if (game.place.exit) {
      const e = game.place.exit;
      if (Math.hypot(m.body.x - e.x, m.body.z - e.z) < e.r) travel('yard', { x: K25.x, z: K25.z + 1.5, yaw: 0 });
    }
  }

  function step(dt) {
    game.time += dt;
    if (game.mode === 'play') play(dt);
    else if (game.mode === 'title') drive(m, game.place.world, { x: 0, z: 0 }, dt), m.events.length = 0;
    const who = eye();
    track(cam, game.place.world, who, dt);
    game.ajar += ((game.wide ? 1 : 0) - game.ajar) * (1 - Math.exp(-dt * 7));
    if (game.place === yard) yard.setDoor('k25', game.ajar);
    game.place.update(dt, game.time, who);
    hero.show(m, dt, game.place.lightAt(who.x, who.z));
    audio.listen(who.x, who.z, cam.yaw);

    game.glide = game.mode === 'title' ? 0 : Math.min(1, game.glide + dt / 1.5);
    const k = game.glide ** 2 * (3 - 2 * game.glide);
    if (k < 1) {
      const sway = Math.sin(game.time * .35) * .1, first = poster(view.camera.aspect);
      shoot(view, who, between({ ...first, yaw: who.yaw + first.yaw + sway }, { yaw: cam.yaw, pitch: cam.tilt, reach: cam.reach, up: EYE, side: 0 }, k));
    } else view.aim(cam.x, cam.y, cam.z, cam.yaw, cam.tilt);
    hero.hide(k === 1 && cam.reach < .8);
  }

  /* ---------- Go ---------- */
  enter(yard, 'yard');
  pace.reset();
  ui.title(); ui.muted(settings.mute); ui.curtain(false);
  let last = performance.now();
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = (now - last) / 1000;
    last = now;
    if (game.held || game.mode === 'menu' && !game.dirty) return; /* a still picture costs nothing */
    if (game.mode !== 'menu') { step(Math.max(0, Math.min(.1, dt))); pace.tick(dt); }
    game.dirty = false;
    view.draw(game.place.scene);
  };
  addEventListener('resize', () => { game.dirty = true; });
  requestAnimationFrame(frame);

  /* For the checks in tools/ */
  Object.defineProperties(game, { motor: { get: () => m }, camera: { get: () => cam } }); /* new ones in every place */
  window.game = Object.assign(game, {
    view, audio, ui, input, hero, settings, pace, choose, travel, begin, pause, resume, use, spots,
    /** Put the player and the camera somewhere, exactly. */
    warp(x, z, yaw = 0, pitch) { Object.assign(m, motor(x, z, yaw)); Object.assign(cam, follow(yaw)); if (pitch !== undefined) cam.pitch = pitch; track(cam, game.place.world, eye(), 0, true); game.glide = 1; ui.settle(); },
    async showSolids() { game.place.scene.add((await import('./debug.js')).outlines(game.place.world.solids)); },
    /** Advance by hand while game.held is true. */
    step(dt = 1 / 60, n = 1) { for (let i = 0; i < n; i++) step(dt); view.draw(game.place.scene); },
    bench: Object.assign(async secs => (await import('./bench.js')).run(game, secs), { tools: () => import('./bench.js') })
  });
  if (new URLSearchParams(location.search).has('bench')) import('./bench.js').then(b => b.show(game));
}

/* Signs in the yard are painted with the game's own letters, so wait for them, but not for long. */
const letters = Promise.all(['Handjet', 'Commissioner'].map(f => document.fonts.load(`700 32px ${f}`, 'Κ25 A')));
Promise.race([letters, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(start).catch(e => {
  console.error(e);
  document.getElementById('ui').textContent = 'Το 3D δεν ξεκίνησε. Χρειάζεται browser με WebGL.';
});
