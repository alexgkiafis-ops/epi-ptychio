/* The tiles use the ordinary floor's hands and rolling lantern. This drawing has only one letter, so we can put its plate
   near the tail of each arrow. We keep the old end in hand until the pigeon lets go, including on the way out of the square. */
import { createDiscs } from '../../courses/k25/land/discs.js';
import { beat, chain } from './rules.js';
import { arrowName, CORNERS, discName, KEYS, NAMES, SAY } from './words.js';

const places = [[-3.7, -1.1, 210, 90], [1.3, -1.1, 135, 155], [-1.2, 3.2, 270, 56], [3.8, 3.2, 55, 300]];
const r = 1.2;

/* A name can move to another disc or go blank and come back. Give each plate its own lettering. On the shared sheet
   a repaint while the disc is blank can erase the old word for every disc that later needs it. */
function plate(game, D, id) {
  const { x, y, w, h } = D.plan.label(id);
  const sign = game.writing({ on: D.group, face: 'up', at: { ...D.plan.world(x, y), y: .07 }, w, h, ink: '#271b12', ground: '#fff0cc' });
  let last;
  function write(words) {
    sign.show(!!words);
    if (!words || last === words) return;
    last = words;
    sign.draw(p => {
      p.box(.03, .03, w - .06, h - .06, { line: .06 });
      if (words.trim()) p.text(words.replace(' το ταψί', '\nτο ταψί'), w / 2, h / 2, { size: h * .43, wide: w - .18 });
    });
  }
  /* He may be standing on the very word the maker names. Bring just that card to the front while they read it. */
  function front(yes) {
    if (sign.mesh.isMesh) { sign.mesh.material.depthTest = !yes; sign.mesh.renderOrder = yes ? 10 : 0; }
  }
  function point(yes) { sign.tint(yes ? '#ffdb67' : '#ffffff'); front(yes); }
  return { write, point, front };
}

/* Use the same parallel lines for the brass, the finger and the lantern. Keep each arrow on its side even before there is
   an arrow coming the other way. Otherwise lifting one arrow would also move the plate the other foot is standing on. */
function lanes(plan) {
  const { rails, path, state } = plan, routes = new Map();
  function lane(w) {
    if (w.loop) return w;
    if (routes.has(w.key)) return routes.get(w.key);
    const a = state(w.from), b = state(w.to), d = Math.hypot(b.x - a.x, b.y - a.y), x = (b.x - a.x) / d, y = (b.y - a.y) / d;
    const side = y === 0 && a.id < 'p2' ? -.67 : .67, start = Math.sqrt(r * r - side * side), length = d - 2 * start;
    const at = k => [a.x + x * (start + k * length) - side * y, a.y + y * (start + k * length) + side * x];
    const [px, py] = at(.29), v = { ...w, pts: [at(0), at(1)], length, plates: { a: { x: px, y: py } } };
    routes.set(w.key, v); return v;
  }
  let was, list;
  plan.rails = moves => {
    const next = rails(moves);
    if (was !== next) { was = next; list = next.map(lane); }
    return list;
  };
  plan.path = (a, b) => {
    const pts = path(a, b), w = routes.get(a + '>' + b);
    return w ? [pts[0], ...w.pts, pts.at(-1)] : pts;
  };
}

/* Leave the chevron at the start alone. The dashed end and its small head point into the drawing. */
function stub(game, group, x, z, angle) {
  const t = angle * Math.PI / 180, dx = Math.sin(t), dz = -Math.cos(t);
  const head = game.writing({ on: group, face: 'up', at: { x: x + dx * 2.15, y: .07, z: z + dz * 2.15 }, w: 1.12, h: 1.12,
    draw(p) {
      const pt = (u, v = 0) => [.56 + dx * u - dz * v, .56 + dz * u + dx * v];
      for (const [a, b] of [[-.53, -.41], [-.31, -.19], [-.09, .04]]) p.line([pt(a), pt(b)], { line: .14, ink: '#352012' });
      p.line([pt(.09, -.24), pt(.48), pt(.09, .24)], { close: true, line: .07, fill: '#ffc430', ink: '#352012' });
    } });
  const tile = game.writing({ on: group, face: 'up', at: { x: x + dx * 1.34, y: .13, z: z + dz * 1.34 }, w: 1.15, h: .59, ink: '#261b11', ground: '#ffcb49',
    draw(p) { p.box(.03, .03, 1.09, .53, { line: .06 }); p.text(KEYS.clack, .575, .3, { size: .44, wide: .99 }); } });
  return (on, time) => { head.show(on); tile.show(on); if (on) tile.tint(Math.sin(time * 7) > 0 ? '#ffffff' : '#f19c64'); };
}

export async function drawing({ game, group, at, rest }, laid, marked) {
  const centre = at(0, 0), slots = places.map(([x, z, loop, a], i) =>
    ({ id: 'p' + i, name: ' ', x: x + centre.x, y: z + centre.z, loop, stubs: { a }, side: i < 2 ? 'up' : 'down', wide: 13, ...!i && { arms: 270 } }));
  const floor = { id: 'cuckoo', places: slots, face: Math.PI, r, pitch: 1.24, rows: 2, near: true, alphabet: ['a'], start: 'p0', post: null,
    words: { a: KEYS.clack }, signs: { a: KEYS.clack } };
  let path, was, pickup, red, times, guide, n = 2, empty, grip, mark, target;
  const walked = new Set();
  const nameOf = id => D.words(id).trim().split(' ').at(-1) || CORNERS[slots.findIndex(q => q.id === id)];
  const D = await createDiscs(game, floor, { passes: false, silent: true, y: .008, says: {
    lay: e => ({ verb: KEYS.lay, title: e.fresh ? KEYS.fresh + ' (+)' : discName(nameOf(e.to)) }),
    mark: e => ({ verb: e.there ? KEYS.unmark : KEYS.mark, title: discName(nameOf(e.id)) })
  }, on: {
    take(e) {
      pickup = D.over; was = e.was; if (red?.blame.arrow?.[0] === e.from) D.blame(null);
      game.sound('pencil'); if (empty && n === 2) game.sound('pencil');
    },
    drop(e) { if (was) D.wire([[e.from, 'a', was]]); D.blame(red?.blame); game.sound('wipe', { gain: .5 }); },
    lay(e) {
      game.sound('pencil'); name();
      if (e.to !== was) {
        walked.delete(e.from);
        if (red?.blame.arrow?.[0] === e.from || red && path.blank.includes(red.blame.arrow?.[0] ?? red.target)) clear();
      }
      D.blame(red?.blame); laid(e);
    },
    final(id, yes) {
      if (red && !red.blame.arrow && red.target === id) clear();
      walked.delete(id);
      for (const [from, , to] of D.machine.moves) if (to === id) walked.delete(from);
      const p = D.where({ state: id }); marked(id, yes, p.x - centre.x, p.z - centre.z);
    }
  } }, rest);
  D.group.position.set(-centre.x, 0, -centre.z); group.add(D.group);
  D.show({ post: false, plates: 'word', sockets: false, names: false }, { now: true }); D.wake(true);
  lanes(D.plan);
  const plates = slots.map(({ id }) => plate(game, D, id));
  /* The plan belongs to these four tiles alone. A blank plate is still on a real disc. Only one hollow is ever open. */
  D.plan.crossed = id => id !== empty;
  const stubs = places.map(([x, z, , a]) => stub(game, D.group, x + centre.x, z + centre.z, a));
  /* One vacant place can take a new circle. Give it a chalk outline of its own on the dark tiles. */
  const chalk = game.writing({ on: D.group, face: 'up', at: { ...centre, y: .045 }, w: 2.5, h: 2.5, ink: '#38271a',
    draw(p) {
      p.ring(1.25, 1.25, 1.15, { line: .095, fill: '#fff3ce', dash: [.33, .18] });
      p.line([[.78,1.25],[1.72,1.25]], { line: .16 }); p.line([[1.25,.78],[1.25,1.72]], { line: .16 });
    } });
  /* While he talks about the extra ring, trace it in chalk without changing any calls. */
  const previews = slots.map(q => game.writing({ on: D.group, face: 'up', at: { x: q.x, z: q.y, y: .2 }, w: 2.4, h: 2.4,
    draw(p) { p.ring(1.2, 1.2, .92, { line: .1, ink: '#8b4013', dash: [.33, .13] }); } }));
  const dist = q => Math.hypot(game.hero.x - q.x, game.hero.z - q.y);
  /* Both fingers and feet use the same job. A named arrow has just one handle, even across the room.
     Only an explicit change of an earlier arrow lets the player pick which one to lift. */
  const handles = new Map(), ground = D.spots.find(s => s.ground).ground, pointedAt = ground.pointed;
  ground.pointed = (x, z) => {
    const disc = slots.find(q => D.there(q.id) && Math.hypot(x - q.x, z - q.y) <= r + .08);
    if (disc && !D.held && (mark || grip)) return { x: disc.x, z: disc.y, spots: [mark ? disc.mark : disc.take] };
    return pointedAt(x, z);
  };
  for (const q of slots) {
    const id = q.id, spot = key => D.spots.find(s => s.id === 'cuckoo-' + id + '-' + key);
    const arrow = spot('a'), take = spot('take'), ring = spot('final');
    q.mark = ring; q.take = take; handles.set(id, arrow);
    const has = () => D.machine.moves.some(([from]) => from === id);
    const from = () => typeof grip === 'string' ? grip : id;
    arrow.title = () => arrowName(red?.blame.arrow?.[0] === id ? KEYS.red : has() ? KEYS.arrow : KEYS.cut, nameOf(id));
    take.verb = () => handles.get(from()).verb(); take.title = () => handles.get(from()).title();
    ring.when = () => !!mark && !D.held && D.there(id) && dist(q) <= r + .08 && (!target || target === id) &&
      D.finals.includes(id) === (mark === 'unmark');
    take.when = () => !!grip && !D.held && D.over === id;
    arrow.when = () => !!grip && !D.held && D.there(id) && from() === id && !D.over;
    take.do = () => take.when() && D.take(from(), 'a');
    arrow.do = () => arrow.when() && D.take(id, 'a');
    ring.do = () => ring.when() && D.put('final', id);
  }
  function name() {
    path = chain(D.machine); D.plan.rails(D.machine.moves);
    empty = slots.slice(0, n + 1).find(q => !D.there(q.id))?.id;
    for (const id of path.blank) D.name(id, ' ');
    path.ids.forEach((id, i) => D.name(id, NAMES[i]));
    slots.forEach(({ id }, i) => plates[i].write(D.there(id) && (D.words(id).trim() || CORNERS[i])));
    D.dim(path.blank.map(id => [id, 'a']));
  }
  let pointed;
  function point(id) {
    pointed?.point(false); pointed = plates[slots.findIndex(q => q.id === id)]; pointed?.point(true);
  }
  function clear() { point(); red = guide = null; D.blame(null); }
  function fail(fault) {
    red = fault; D.blame(red.blame);
    const which = red.type + (red.blame.arrow?.[0] ?? red.target), count = times[which] = (times[which] ?? 0) + 1;
    guide = count >= 3;
    /* For a ring the task already says whether to add or remove it. Only an arrow can be laid on the flash. */
    if (!red.blame.arrow) return '';
    /* The mistake may be heard several turns later. Show the landing he is talking about. */
    D.lamp(red.to);
    if (guide) return SAY.together;
    point(red.to);
    return SAY.went(beat(path.ids.length, n), D.words(red.to).split(' ').at(-1));
  }
  function controls(job, talking, start, cut, manual, preview) {
    if (pointed && !talking) point();
    const held = D.held;
    grip = !talking && job.grip; mark = !talking && job.mark; target = job.target;
    for (const plate of plates) plate.front(plate === pointed || !!held || !!mark);
    /* In a repair the old end is what he is changing. Standing still after a lift must never
       offer to put it back or make a loop. He can still draw either through Changes. */
    if (pickup !== D.over) pickup = null;
    const to = !held ? null : manual ? pickup ? [] : null : guide ? [red.target ?? empty] :
      [...D.laid, empty].filter(id => id && id !== held.from && id !== was);
    D.may({ arrows: grip === true ? true : grip ? [[grip, 'a']] : false, centre: mark ? 'final' : null, to });
    const plus = !!empty && (cut || !!held || !!guide || n === 3);
    D.show({ dents: false, start });
    previews.forEach((sign, i) => sign.show(preview && D.there(slots[i].id)));
    chalk.show(plus);
    if (plus) {
      const q = slots.find(q => q.id === empty);
      chalk.mesh.matrix.setPosition(q.x, .055, q.y); chalk.mesh.matrixWorldNeedsUpdate = true;
      chalk.tint(D.over === empty || guide ? '#ffda48' : '#ffffff');
    }
    D.hint(start ? { start: true, state: D.start } : guide && held && !manual ? { states: to } :
      mark ? { states: D.laid.filter(id => (!target || id === target) && D.finals.includes(id) === (mark === 'unmark')) } : null);
  }
  function update(dt, time, who) {
    D.update(dt, time, who);
    /* The broken end is part of the drawing before the first clack. */
    const missing = D.missing;
    slots.forEach(({ id }, i) => stubs[i](D.there(id) && missing.some(([q]) => q === id) && D.held?.from !== id, time));
  }
  function restLamp() { point(); if (D.held) D.drop(); D.hurry(); D.lamp(null); D.may(null); D.hint(null); }
  function recipe(count) { n = count; walked.clear(); times = {}; clear(); name(); }
  function reset() { restLamp(); D.load(''); recipe(2); D.group.visible = false; }
  reset();
  return { D, reset, restLamp, fail, clear, controls, update, recipe, walked,
    get red() { return red; }, get guide() { return guide; }, get path() { return path; } };
}
