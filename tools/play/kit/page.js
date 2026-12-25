/* Runs inside the page, beside the game: lets its time go by, finds the way, and writes down what a player sees and hears.
   It only looks on and steps the loop. Keys, mouse and fingers come from outside (hands.mjs), as real ones.
   Angles leave this file in degrees: 0 looks south, 90 east, 180 north, 270 west. */
import { gather } from '/src/engine/sight.js';
import { away, gap, leads } from './path.js';

const DT = 1 / 60, DEG = 180 / Math.PI, round = (v, n = 2) => +(+v).toFixed(n);
const pick = ({ x, y, z }) => ({ x, y, z });
const degrees = a => (Math.round(a * DEG) % 360 + 360) % 360;
const WINDS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];

/** slow: the game keeps its own loop and real time. */
export function watch(game, { slow = false } = {}) {
  const clock = window.clock, real = clock?.real ?? { now: () => performance.now(), after: (f, ms) => setTimeout(f, ms) };
  const ui = game.ui, { renderer } = game.view, picture = renderer.render, stage = document.getElementById('view');
  const me = () => game.motor.body, nap = ms => new Promise(r => real.after(r, ms)), nextPicture = () => new Promise(r => requestAnimationFrame(r));

  /* ---------- What happens, from the moment it happens ---------- */
  const news = [], scenes = new Map();
  let heard = {}, bars = null, asked = null, last = null, used = null, there = game.name, questions = 0;
  /* before: where the pigeon was one frame ago. gone: where it left the last place. taken: the place has moved it, how, and from where. */
  let before = { name: game.name, ...pick(me()) }, gone = null, taken = null;
  /** Noticed before anything else is written down, because a place may speak the moment it opens. */
  const arrived = () => { if (game.name !== there && game.mode !== 'travel') { there = game.name; gone = before; scenes.clear(); tell('place', { name: there }); } };
  const tell = (kind, more) => { arrived(); news.push({ kind, at: round(game.time, 1), ...more }); if (news.length > 5000) news.shift(); return more; };
  const listen = (object, name, ear) => { const was = object?.[name]; if (typeof was === 'function') object[name] = function (...a) { const back = was.apply(this, a); ear(back, ...a); return back; }; };
  const plain = v => typeof v === 'object' && v ? JSON.stringify(v) : String(v ?? '');
  /* Behind the curtain the old place is hushed. From here on it is a new arrival, even in the same place. */
  listen(ui, 'hush', () => { if (game.mode === 'travel') there = null; });
  listen(ui, 'say', (_, line) => { last = tell('line', { who: line.who ?? '', text: line.text }); });
  listen(ui, 'ask', (answer, line, options) => {
    const mine = asked = tell('ask', { nr: ++questions, who: line?.who ?? '', text: line?.text ?? '', options: [...options].map(o => o.text ?? String(o)) }), over = () => { if (asked === mine) asked = null; };
    answer?.then?.(over, over);
  });
  listen(ui, 'toast', (_, t) => { tell('toast', { what: t.kind, title: t.title ?? '', text: t.text ?? '' }); });
  /* The goal line, whenever its words change: what the game wants of the player now. */
  listen(ui, 'goal', (changed, text, _, o) => { if (changed) tell('goal', { text: text ?? null, want: o?.want ?? null, why: o?.why ?? null }); });
  listen(ui, 'bars', (_, on, o) => { bars = on ? { skip: !!o?.skip } : null; });
  listen(game.audio, 'play', (_, name) => { if (name !== 'step' && name !== 'letter') heard[name] = (heard[name] ?? 0) + 1; });
  listen(game, 'scene', (end, id, _, o) => { arrived(); scenes.set(id, { free: !!o?.free }); const over = () => scenes.delete(id); end?.then?.(over, over); });
  /* The place takes the pigeon somewhere: a flight, a shove, a knock, or there at once. A small correction is none of these. */
  const seize = how => { if (game.mode !== 'travel') taken ??= { how, x: before.x, z: before.z }; };
  listen(game.hero, 'fly', () => seize('flew'));
  listen(game.hero, 'push', (_, x = 0, y = 0, z = 0) => { if (Math.hypot(x, y, z) > 1) seize('pushed'); });
  listen(game.hero, 'act', (_, name) => { if (name === 'hurt') seize('knocked'); });
  listen(game.hero, 'place', () => { const b = me(); if (Math.hypot(b.x - before.x, b.y - before.y, b.z - before.z) > .3) seize('put'); });
  /* What the place reports about the player. */
  for (const name of ['won', 'lost', 'stuck', 'note', 'award', 'rescue']) listen(game, name, (back, ...a) => { tell('game', { what: name, text: [...a, ...name === 'stuck' ? ['→', back] : []].map(plain).join(' ') }); });

  /* ---------- Time ---------- */
  /* Between two frames everybody who waits for a promise gets a turn: scenes, curtains, downloads. */
  const { port1, port2 } = new MessageChannel(), breath = () => new Promise(r => { port1.onmessage = () => r(); port2.postMessage(0); });
  /* A frame nobody looks at is not painted. Only its matrices are kept right, because labels and jumps between places use them. */
  const blind = (scene, camera) => { scene.updateMatrixWorld(); camera.updateMatrixWorld(); };
  let frames = 0, spent = 0;
  async function frame() {
    if (slow) await nextPicture();
    else {
      clock.pass(DT * 1000);
      if (game.mode !== 'menu') game.step(DT, 1);
      await (game.mode === 'travel' ? nap(2) : breath());   /* a place has to be downloaded, and that takes real time */
    }
    frames++;
    arrived();
    if (game.mode !== 'travel') before = { name: game.name, ...pick(me()) };
  }
  /** Lets `secs` go by, or fewer: stop() is asked after every frame. Gives back how long it was. */
  async function pass(secs, stop) {
    const from = real.now();
    let t = 0;
    while (t < secs - 1e-6) { await frame(); t = slow ? (real.now() - from) / 1000 : t + DT; if (stop?.()) break; }
    if (!slow) for (const a of document.getAnimations()) {
      /* What moves with CSS keeps the browser's own time. Bring it up to ours. */
      const end = a.effect?.getComputedTiming().endTime;
      if (end < Infinity) a.currentTime = Math.min(end, (a.currentTime ?? 0) + t * 1000);
    }
    spent += t;
    return t;
  }
  /** Until something new happens: a word, a question, the end of a scene. */
  const next = secs => { const was = [news.length, ui.saying, ui.asking, game.mode]; return pass(secs, () => news.length !== was[0] || ui.saying !== was[1] || ui.asking !== was[2] || game.mode !== was[3]); };
  /** After a jump, until the feet are on the ground again. */
  const land = () => { let up = false; return pass(3, () => { up ||= !me().grounded; return up && me().grounded; }); };
  /** Is it in the air, or knocked off its feet? Then nobody can walk. */
  const up = () => !!game.motor.flight || !me().grounded || game.hero.doing === 'hurt';
  /** After the place has taken it: until it has stood on its own feet for a moment. */
  const down = () => { let calm = 0; return pass(20, () => { calm = up() || Math.hypot(me().vx, me().vz) > .05 ? 0 : calm + DT; return calm > .2 || game.mode === 'travel' || ui.asking; }); };
  /** Doors are closing or opening: wait for the other side. */
  async function arrive(limit = 30) {
    for (const end = real.now() + limit * 1000; game.mode === 'travel';) { if (real.now() > end) throw new Error(`The way to another place did not open in ${limit} s`); await frame(); }
    await pass(.35);
  }
  /** How many colours the picture has, looked at through a sieve. What a player sees has hundreds of them. With the lens inside a wall there are two or three. */
  const sieve = Object.assign(document.createElement('canvas'), { width: 128, height: 72 }).getContext('2d', { willReadFrequently: true });
  function colours() {
    sieve.imageSmoothingEnabled = false; sieve.drawImage(stage, 0, 0, 128, 72); const { data } = sieve.getImageData(0, 0, 128, 72), all = new Set();
    for (let i = 0; i < data.length; i += 4) all.add(data[i] >> 3 << 10 | data[i + 1] >> 3 << 5 | data[i + 2] >> 3);
    return all.size;
  }
  /** A picture on the screen, as the player would see it now. What it cost comes back, and how many colours it has (null in real time). */
  async function paint() {
    let many = null;
    if (!slow) { renderer.render = picture; game.view.draw(game.place.scene); many = colours(); renderer.render = blind; }
    await nextPicture(); await nextPicture();
    const { calls, triangles } = renderer.info.render;
    return { calls, triangles, colours: many };
  }
  /** Of these points [x, y, z] of the world: how many are behind something as the lens stands now? People do not count: they come and go. */
  function hidden(points) {
    const { x, y, z } = game.view.camera.position, people = []; game.place.scene.traverse(o => { if (o.isSkinnedMesh) people.push(o); });
    const [first] = points, blocks = gather(game.place.scene, { x, y, z }, { x: first[0], y: first[1], z: first[2] }, people);
    return points.filter(p => blocks(x, y, z, ...p, .35)).length;
  }

  /* ---------- The way ---------- */
  /** Where the camera looks along the ground, even if it looks straight down: then it is what is up on the screen. */
  const facing = () => { const c = game.view.camera; c.updateMatrixWorld(); const e = c.matrixWorld.elements; return Math.atan2(e[4] * e[9] - e[8] * e[5], e[6] * e[9] - e[10] * e[5]); };
  /** Where a spot is now: a rectangle on the ground. One that belongs to a character goes where he goes. */
  const area = s => { const o = s.who ?? s, w = (s.w ?? 0) / 2, d = (s.d ?? 0) / 2; return { x0: o.x - w, x1: o.x + w, z0: o.z - d, z1: o.z + d }; };
  const on = s => { try { return !s.when || !!s.when(); } catch { return false; } }, ours = new WeakSet();
  const spots = () => (game.place.spots ?? []).map(s => {
    /* Know which one E really used. */
    if (s.do && !ours.has(s.do)) { const was = s.do; try { s.do = function (...a) { used = s.id; return was.apply(this, a); }; ours.add(s.do); } catch { /* it cannot be changed */ } }
    return { s, at: area(s), away: gap(area(s), me().x, me().z), on: on(s) };
  });
  const spot = id => { const all = spots(); return all.find(p => p.s.id === id && p.on) ?? all.find(p => p.s.id === id); };
  /** goal: { x, z, y? }, and near is how near will do where nobody can stand right there. Or the name of a spot, and then near is the part of its reach. bad: circles that did not work. */
  function plan(goal, near, bad = []) {
    const { place } = game;
    if (typeof goal === 'string') {
      const p = spot(goal);
      if (!p) return { why: `there is no spot «${goal}» in ${game.name}. There are: ${spots().map(p => p.s.id).join(', ') || 'none'}` };
      if (!p.on) return { off: true, why: `the spot «${goal}» is not there now: its when() says no` };
      if (!Number.isFinite(p.at.x0 + p.at.z0)) return { why: `the spot «${goal}» has no x and z (docs/engine.md), so nobody can ever stand at it` };
      goal = { ...p.at, near: near * (p.s.reach ?? 1.6), ...(p.s.y === undefined ? {} : { y: p.s.y }) };
    } else goal = { ...goal, enough: near };
    let way = away(place.world, pick(me()), goal, place.exit, bad);
    /* Somebody stands right there, or in the only way: he walks against them, and they step aside (src/people/actor.js). */
    if (way.solids?.some(s => s.tag === 'actor')) way = away({ ...place.world, solids: place.world.solids.filter(s => s.tag !== 'actor'), grid: null }, pick(me()), goal, place.exit, bad);
    return { ...way, out: leads(goal, place.exit), solids: undefined };
  }
  /** What the body leans on. */
  const leaning = () => [...new Set((me().touching ?? []).map(t => t.solid.id ?? t.solid.tag ?? 'something without a tag'))];
  /** The keys are down already. Goes on until x, z is reached, or something happens:
      'there', 'turn' (off the line), 'on' (secs have passed), 'stuck', 'stopped' (a scene, a question, or the place took it away). */
  async function walk({ x, z, y }, last, secs = 30) {
    const { place } = game, b = me(), lx = x - b.x, lz = z - b.z, l = Math.hypot(lx, lz) || 1;
    let best = Infinity, still = 0, how = 'on';
    await pass(secs, () => {
      if (taken || game.place !== place || game.mode !== 'play' || ui.asking) return how = 'stopped';
      const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), v = Math.hypot(b.vx, b.vz), left = (dx * lx + dz * lz) / l;
      /* From full speed it takes this far to stop. A slow computer hears of it later. */
      /* A corner on a kerb counts only once the feet are up there: a hand's breadth beside it the next step may be too high. */
      const up = y === undefined || Math.abs(b.y - y) < .05;
      if (last ? d < v * v / 90 + (slow ? v * .05 : .02) || left < -.05 : up ? d < .12 || left < .02 : left < -.12) return how = 'there';
      if (Math.abs(dx * lz - dz * lx) / l > .12) return how = 'turn';
      if (d < best - .001) { best = d; still = 0; } else if (++still > (slow ? 15 : 24) * (leaning().includes('actor') ? 5 : 1)) return how = 'stuck';   /* whoever is walked against needs a moment to step aside */
    });
    return { how, leaning: leaning() };
  }
  /** There at once, without the way. */
  const warp = (x, z, yaw = game.motor.yaw) => { game.warp(x, z, yaw); };
  /* A mouse that has just been caught counts its first move from wherever it was before: the button that began the game, an answer.
     The hands therefore move it to the middle once, and the game does not hear of that. The release that follows ends it. */
  let fresh = false;
  document.addEventListener('pointerlockchange', () => { fresh = !!document.pointerLockElement; });
  function centre() {
    const deaf = e => e.stopImmediatePropagation(), over = () => { for (const t of ['pointermove', 'mousemove']) removeEventListener(t, deaf, true); };
    for (const t of ['pointermove', 'mousemove']) addEventListener(t, deaf, true);
    addEventListener('pointerup', over, { capture: true, once: true });
    fresh = false;
  }
  /** The direction from the pigeon to a spot. null when it stands on it. */
  function towards(id) {
    const { x0, x1, z0, z1 } = spot(id).at, b = me(), x = Math.max(x0, Math.min(x1, b.x)) - b.x, z = Math.max(z0, Math.min(z1, b.z)) - b.z;
    return Math.hypot(x, z) < .05 ? null : Math.atan2(x, z);
  }
  /** How much further down the camera has to look for this point to come to the middle of the picture. */
  function above(x, y, z) {
    const c = game.view.camera, a = x - c.position.x, b = y - c.position.y, d = z - c.position.z;
    c.updateMatrixWorld();
    const e = c.matrixWorld.elements;
    return -Math.atan2(a * e[4] + b * e[5] + d * e[6], -(a * e[8] + b * e[9] + d * e[10]));
  }

  /* ---------- What is written on the screen ---------- */
  const drawn = new Map();   /* some signs are drawings: what each of them means */
  import('/src/ui/maths.js').then(m => { for (const c of '⟨⟩▷⊔') { const d = m.glyph?.(c)?.match(/ d="([^"]*)/)?.[1]; if (d) drawn.set(d, c); } }, () => {});
  /** What somebody reads in an element: q_0 and a^n for what stands below and above the line, [ ] round what can be pressed. */
  function words(el) {
    const read = n => {
      if (n.nodeType === 3) return getComputedStyle(n.parentElement).visibility === 'visible' ? n.data.replace(/\s+/g, ' ') : '';
      if (n.nodeType !== 1) return '';
      const s = getComputedStyle(n), tag = n.tagName.toUpperCase(), name = n.getAttribute('aria-label');
      if (s.display === 'none' || +s.opacity === 0) return '';
      /* A word with a marker on one of its letters, a tape, a stack: they say themselves what they show. */
      if (n.getAttribute('role') === 'img' && name) return `\n${name}\n`;
      if (tag === 'SVG') return drawn.get(n.querySelector('path')?.getAttribute('d')) ?? '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return n.type === 'checkbox' || n.type === 'radio' ? (n.checked ? '(x)' : '( )') : `[${n.value}]`;
      const t = [...n.childNodes].map(read).join('');
      if (tag === 'SUB' || tag === 'SUP') { const m = t.trim(); return m && (tag === 'SUB' ? '_' : '^') + (m.length > 1 ? `{${m}}` : m); }
      if (tag === 'BUTTON') return ` [${t.replace(/\s+/g, ' ').trim() || name || '…'}] `;
      return /^inline|contents/.test(s.display) ? t : `\n${t}\n`;
    };
    return el ? read(el).replace(/[ \t]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n').trim() : '';
  }
  const seen = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const $ = s => [...document.querySelectorAll('#ui ' + s)].filter(seen);

  /* ---------- Where to press ---------- */
  const called = el => el === stage ? 'the picture' : `<${el.tagName.toLowerCase()}${el.className?.trim?.() ? ` class="${el.className}"` : ''}>`;
  const at = (x, y) => { const el = document.elementFromPoint(x, y); return { x, y, stage: el === stage, over: el ? called(el) : 'the edge of the screen', el }; };
  /** The middle of an element. free: a press there would really land on it. */
  function target(el) {
    el.scrollIntoView?.({ block: 'nearest' });
    const r = el.getBoundingClientRect(), { el: top, ...p } = at(r.x + r.width / 2, r.y + r.height / 2);
    return { ...p, free: !!top && (el.contains(top) || top.contains(el) || p.stage) };
  }
  /** what: a selector, or a text that can be read somewhere: a button that has it, or else the smallest thing. */
  function find(what) {
    let el = null;
    try { el = [...document.querySelectorAll(what)].find(seen); } catch { /* a text */ }
    if (!el) {
      const all = [...document.querySelectorAll('body *')].filter(e => e !== stage && (e.textContent.includes(what) || e.getAttribute('aria-label')?.includes(what)) && seen(e)).sort((a, b) => a.textContent.length - b.textContent.length);
      el = all.find(e => e.matches('button, a, label, input, [role=button]')) ?? all[0];
    }
    return el ? target(el) : null;
  }
  /** A button with this key written on it, even if a phone does not show the key. */
  const keyed = sign => { const b = $('button').find(b => [...b.querySelectorAll('kbd')].some(k => k.textContent.trim() === sign)); if (!b) return null; const { x, y } = target(b); return [x, y]; };
  /** Where a left thumb takes hold of the stick. */
  function stick() {
    const r = $('.stick')[0]?.getBoundingClientRect(), { el, ...p } = r ? at(r.x + r.width / 2, r.y + r.height / 2) : at(90, innerHeight - 90);
    return { ...p, free: p.stage };
  }
  /** A free place on the picture near a point given in parts of the screen. */
  function open(fx, fy) {
    for (const dy of [0, .1, .2, -.1, .3, .4]) for (const dx of [0, -.06, .06, -.12]) { const { el, ...p } = at((fx + dx) * innerWidth, (fy + dy) * innerHeight); if (p.stage) return p; }
    return null;
  }
  /** What a finger touches to do what E does. */
  const talkable = () => ['.skip', '.talk', '.prompt.on'].find(s => $(s).length) ?? (p => [p.x, p.y])(open(.6, .35) ?? { x: innerWidth / 2, y: innerHeight / 2 });

  /* ---------- What a player would know ---------- */
  /** What is written on things (game.writing) and can be read from here: size is how high its lines are on the screen, in pixels of the
      picture, of which a letter needs ten. A pen is not asked twice, so what is hidden behind somebody is still told. */
  function written() {
    const out = [], cam = game.view.camera, eye = cam.matrixWorld.elements, v = cam.position.clone(), point = (e, x, y) => { v.set(x, y, 0).applyMatrix4({ elements: e }).project(cam); return { x: v.x, y: v.y, z: v.z }; };
    cam.updateMatrixWorld();
    for (const w of game.writings ?? []) {
      let shown = true;
      for (let o = w.mesh; o; o = o.parent) if (!o.visible) shown = false;
      w.mesh.updateWorldMatrix(true, false);
      const e = w.mesh.matrixWorld.elements;
      if (!shown || (eye[12] - e[12]) * e[8] + (eye[13] - e[13]) * e[9] + (eye[14] - e[14]) * e[10] <= 0) continue;   /* seen from behind */
      for (const t of w.words) {
        const m = point(e, t.x, t.y), a = point(e, t.x, t.y - t.size / 2), b = point(e, t.x, t.y + t.size / 2), c = point(e, t.x - t.size / 2, t.y), d = point(e, t.x + t.size / 2, t.y);
        if (m.z > 1 || Math.abs(m.x) > 1 || Math.abs(m.y) > 1) continue;
        const long = (p, q) => Math.hypot((p.x - q.x) * game.view.width, (p.y - q.y) * game.view.height) / 2;
        out.push({ text: t.text, x: Math.round((m.x + 1) * 50), y: Math.round((1 - m.y) * 50), size: round(Math.min(long(a, b), long(c, d)), 1), colour: w.tinted });
      }
    }
    return out;
  }
  function look() {
    const b = me(), all = spots().sort((p, q) => p.away - q.away), reach = p => p.away <= (p.s.reach ?? 1.6);
    const about = p => {
      const dx = (p.at.x0 + p.at.x1) / 2 - b.x, dz = (p.at.z0 + p.at.z1) / 2 - b.z;
      return { id: p.s.id, away: round(p.away, 1), way: WINDS[Math.round(Math.atan2(dx, dz) * 4 / Math.PI + 8) % 8], ...(p.on ? {} : { off: true }) };
    };
    const middle = el => { const r = el.getBoundingClientRect(); return { x: Math.round((r.x + r.width / 2) / innerWidth * 100), y: Math.round((r.y + r.height / 2) / innerHeight * 100) }; };
    const s = {
      place: game.name, mode: game.mode, time: round(game.time, 1),
      at: { x: round(b.x), y: round(b.y), z: round(b.z) }, facing: degrees(game.motor.yaw), camera: { yaw: degrees(facing()), pitch: Math.round(Math.asin(game.view.camera.matrixWorld.elements[9]) * DEG) }, grounded: b.grounded,
      spot: game.spot?.id ?? null, prompt: $('.prompt.on').map(e => words(e).replace(/^\[(E )?|\]$/g, ''))[0] ?? null,
      saying: ui.saying && !ui.asking && last ? { ...last, typing: ui.typing } : null, asking: ui.asking ? asked : null,
      scenes: [...scenes].map(([id, o]) => ({ id, ...o })), bars,
      goal: ui.aim?.text ? { text: ui.aim.text, mark: ui.aim.mark, ...($('.aim:not(.off)')[0] ? middle($('.aim:not(.off)')[0]) : {}) } : null,
      panel: $('.panel.on').map(words)[0] || null,
      labels: $('.label:not(.off)').map(l => ({ text: words(l).replace(/\n/g, ' '), look: l.className.replace(/label|\bs\d\b/g, '').trim().replace(/\s+/g, ' '), ...middle(l) })).filter(l => l.x > -5 && l.x < 105 && l.y > -5 && l.y < 105),
      written: written(),
      toasts: $('.toast').map(t => words(t).replace(/\n/g, ' · ')),
      menu: game.mode === 'menu' ? $('.book, .pause, .keep').map(words).join('\n') : game.mode === 'title' ? $('.title').map(words)[0] : null,
      near: all.filter(p => p.on && reach(p)).map(about), far: all.filter(p => !p.on || !reach(p)).map(about),
      sounds: heard, memory: game.mem ?? null
    };
    heard = {};
    return s;
  }

  if (!slow) { game.held = true; clock.hold(); renderer.render = blind; }
  return {
    pass, next, land, down, arrive, paint, hidden, plan, walk, warp, centre, towards, above, look, words, find, keyed, stick, open, talkable,
    /** From now on `taken` tells of what the place does with the pigeon. */
    mark: () => { taken = null; },
    leaning, used: () => { const id = used; used = null; return id; },
    /** What happened since the last time somebody asked, and how many frames there were in how many seconds. */
    news() { const n = { time: game.time, frames, secs: spent, list: news.splice(0) }; frames = spent = 0; return n; },
    /** Everything the steps of a script have to know at once. Angles in radians here. */
    now() {
      const b = me();
      return { mode: game.mode, name: game.name, time: game.time, x: b.x, y: b.y, z: b.z, speed: Math.hypot(b.vx, b.vz), up: up(), taken, gone, yaw: facing(), pitch: game.camera?.pitch ?? 0,
        spot: game.spot?.id ?? null, saying: !!ui.saying, waiting: !!ui.waiting, typing: !!ui.typing, asking: !!ui.asking, asked, bars, scenes: scenes.size, locked: game.input.locked, fresh, turn: game.input.speed };
    }
  };
}
