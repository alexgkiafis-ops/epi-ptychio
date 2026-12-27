/* The tiles use the ordinary floor's hands and rolling lantern. This drawing has only one letter, so we can put its plate
   near the tail of each arrow. We keep the old end in hand until the pigeon lets go, including on the way out of the square. */
import { createDiscs } from '../../courses/k25/land/discs.js';
import { beat, chain } from './rules.js';
import { KEYS, NAMES, SAY } from './words.js';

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
  let path, was, red, times, guide, n = 2, empty, grip, choosing, marking, waiting = 0;
  const walked = new Set(), cuts = new Set();
  const D = await createDiscs(game, floor, { passes: false, silent: true, y: .008, says: {
    lay: e => ({ verb: e.fresh ? KEYS.fresh : KEYS.lay, title: e.fresh ? '' : e.name.trim() }),
    mark: e => ({ verb: e.there ? KEYS.unmark : KEYS.mark, title: e.name.trim() })
  }, on: {
    take(e) {
      was = e.was; if (red?.blame.arrow?.[0] === e.from) D.blame(null);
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
  const dist = q => Math.hypot(game.hero.x - q.x, game.hero.z - q.y);
  /* When the task names one arrow, even a foot on a different circle means that arrow.
     Use the same handle for the label and the action, including a tap on the floor. */
  const handles = new Map(), ground = D.spots.find(s => s.ground).ground, pointedAt = ground.pointed;
  ground.pointed = (x, z) => {
    const disc = slots.find(q => D.there(q.id) && Math.hypot(x - q.x, z - q.y) <= r + .08);
    if (disc && choosing && !D.held) return { x: disc.x, z: disc.y, spots: [disc.mark] };
    return pointedAt(x, z);
  };
  for (const q of slots) {
    const id = q.id, spot = key => D.spots.find(s => s.id === 'cuckoo-' + id + '-' + key);
    const arrow = spot('a'), take = spot('take'), mark = spot('final');
    q.mark = mark; handles.set(id, arrow);
    const has = () => D.machine.moves.some(([from]) => from === id);
    const from = () => typeof grip === 'string' ? grip : id;
    arrow.title = () => red?.blame.arrow?.[0] === id ? KEYS.red : has() ? KEYS.arrow : KEYS.cut;
    take.verb = () => handles.get(from()).verb(); take.title = () => handles.get(from()).title(); take.do = () => D.take(from(), 'a');
    mark.when = () => marking && !D.held && D.there(id) && dist(q) <= (choosing ? r + .08 : .5) && (!red || red.target === id);
    take.when = () => !!grip && !D.held && D.over === id && !mark.when();
    arrow.when = () => !!grip && !D.held && D.there(id) && from() === id && !D.over;
  }
  function name() {
    path = chain(D.machine); D.plan.rails(D.machine.moves);
    empty = slots.slice(0, n + 1).find(q => !D.there(q.id))?.id;
    for (const id of path.blank) D.name(id, ' ');
    path.ids.forEach((id, i) => D.name(id, NAMES[i]));
    slots.forEach(({ id }, i) => plates[i].write(D.there(id) && D.words(id)));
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
  function controls(cut, rings, edit, choose, dt, talking, start) {
    if (pointed && !talking) point();
    /* The pigeon may be standing on a name while comparing it to the count over the oven. */
    const held = D.held;
    for (const plate of plates) plate.front(plate === pointed || !!held || choose);
    grip = cut ? path.last : edit && (red ? red.blame.arrow?.[0] : true);
    choosing = choose || edit && red && !red.blame.arrow;
    marking = rings && (choosing || grip === true);
    const to = guide ? [red.target ?? empty] : null;
    waiting = cut ? waiting + dt : 0;
    D.may({ arrows: grip === true ? true : grip ? [[grip, 'a']] : false, centre: marking ? 'final' : null, to });
    D.show({ dents: !!empty && (n === 3 || !!D.held || !!guide) });
    const hint = start ? { start: true, state: D.start } : guide ? { states: to } : choose ? { states: D.laid } : D.held && waiting >= 15 ? { states: [...D.laid, empty] } : null;
    D.hint(hint);
    if (edit) for (const [id] of D.missing) if (D.there(id)) cuts.add(id);
  }
  function update(dt, time, who) {
    D.update(dt, time, who);
    const missing = D.missing;
    slots.forEach(({ id }, i) => stubs[i](cuts.has(id) && missing.some(([q]) => q === id) && D.held?.from !== id, time));
  }
  function restLamp() { point(); if (D.held) D.drop(); D.hurry(); D.lamp(null); D.may(null); D.hint(null); }
  function recipe(count) { n = count; walked.clear(); times = {}; clear(); name(); }
  function reset() { restLamp(); cuts.clear(); D.load(''); recipe(2); D.group.visible = false; }
  reset();
  return { D, reset, restLamp, fail, clear, controls, update, recipe, walked, cuts,
    get red() { return red; }, get guide() { return guide; }, get path() { return path; } };
}
