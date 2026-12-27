/* Whoever goes somewhere goes there on his own feet: nobody is gone in the middle of the picture, and nobody stands there all at once. And somebody who walks beside the player
   (Γιαγιά in the Κάμπος) keeps up with him, on the side where there is room, and stops when he stops.

     const walks = createWalks(game, { world, talks, wanted, may, posts });      world: of the place. talks(): the actor who has the word now, or null. wanted(): the one the goal sends him to, or null
                                 may(him, who, waits): can whoever is beside him go where he is? undefined: nothing has changed (he is in the air). waits: she has been left behind already, and he may be
                                 back where she can go, and still far above her. Without it: everywhere. posts(him, who) → [{ x, z }…] where she had best stand meanwhile
       walks.send(who, { x, z, yaw, y }, { way, run, gone, then })    from corner to corner. way: [{ x, z }…] the corners before the last one. gone: he does not stay there, but is taken away as soon as
                                 nobody sees it. then(): he is there, or gone. Whoever is spoken to on the way stands still, answers and goes on (walks.asked(who))
       walks.beside(who)         he goes beside the player from now on, until send(), halt() or anybody else moves him
       walks.with(who)           is he beside the player, or on his way to him?          walks.on(who)   { x, z } where he is sent to, or null
       walks.waits(who)          he is where she cannot go: she stands and looks after him          walks.gate(who, { x, z } | null)   he is over the border already: she goes there, and not to his side
       walks.halt(who)           he stays where he is
       walks.seen({ x, y, z })   does one see somebody who stands there? In the picture or right beside it, and nothing solid in between
       walks.part(who)           he goes over into the next region without a black screen, and whoever walks beside him comes along: over there it is another actor, and nobody sees it
                                 (game/company.js does it when she comes later than he). part(who, him): him in the metres of this place, if he has left it
       walks.meet(who)           over there: she stands beside him as she did → true, or false: nobody came along
       walks.back(who)           → { x, y, z } behind him, where nobody sees her, or null
       walks.update(dt, him)     every frame. him: where he is in the metres of this place, if he is not in it any more

   Only who is out of the picture for a while and LOST metres from the player is set down where he was going, and only where that is out of the picture too, or so far from the lens that nobody is
   told apart there (TINY). Where she cannot go she stays, on level ground, and joins him again when he is down. Whoever has been left behind makes haste as long as nobody sees it, and whoever comes up behind him while he walks stays out of the line between him and the lens.
   So does whoever is beside him, walking or standing. While he stands she also keeps out of the line to whoever the goal sends him to: the arrow would hang over her head, as if she were the one. */
import { free as clearWay } from '../engine/shot.js';
import { body } from '../engine/physics.js';
import { LEDGE, clear, free, glide, pace, seek, stand } from '../people/steer.js';

const LOST = 14, TINY = 52, LOOK = .15, GRAVITY = 20;
/* Beside him: how far off, and where it is narrow, how near she stops when he stands, from where on she goes after him, and how fast she is at most, in the picture and out of it. PATIENT: so long one may see her and not him.
   BEHIND: further from him than that she may be set down with him, if nobody sees it. ROUND: seconds until she looks once more, if there is no way to him.
   SQUARES, SPENT: of the ground she looks at in one frame, and milliseconds at most. */
const OFF = [1.35, .95], NEAR = .9, FAR = 2.5, TOP = 5.6, HASTE = 9.5, NEXT = .45, PATIENT = .5, BEHIND = 26, ROUND = 2.5, SQUARES = 90, SPENT = 2;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;

let along = null;   /* where she was beside him when he went over */
export function createWalks(game, { world, talks = () => null, wanted = () => null, may = () => true, posts = () => [] }) {
  let him = null;   /* he is not in this place any more: where he would be in its metres. Else he is where he is */
  const h = { get x() { return (him ?? game.hero).x; }, get y() { return (him ?? game.hero).y; }, get z() { return (him ?? game.hero).z; }, get yaw() { return (him ?? game.hero).yaw; }, get grounded() { return (him ?? game.hero).grounded; } };
  const treks = new Map(), pals = new Map(), last = { x: 0, z: 0, vx: 0, vz: 0, speed: 0, fresh: true };

  /** Does one see somebody who stands there? */
  function seen({ x, y = 1, z }) {
    const c = game.view.camera, m = c.matrixWorldInverse.elements, q = c.projectionMatrix.elements, e = c.matrixWorld.elements, at = i => m[i] * x + m[i + 4] * (y + .8) + m[i + 8] * z + m[i + 12], deep = -at(2);
    if (deep < -1 || (Math.abs(at(0)) - 1.1) * q[0] > deep || (Math.abs(at(1)) - 1.3) * q[5] > deep) return false;
    return [[0, 1.3], [.45, .7], [-.45, .7]].some(([side, up]) => clearWay(world, e[12], e[13], e[14], x + e[0] * side, y + up, z + e[2] * side));
  }
  const farFromLens = p => { const e = game.view.camera.position; return Math.hypot(p.x - e.x, p.z - e.z); };
  /** The line from the lens to him, or to somebody else: far long, x, z its direction, and how far beside it somebody stands, on which side (aside), and how far along it (on). */
  function line(who, to = h) { const e = game.view.camera.position, x = to.x - e.x, z = to.z - e.z, far = Math.hypot(x, z) || 1, sx = who.x - e.x, sz = who.z - e.z; return { far, x: x / far, z: z / far, on: (sx * x + sz * z) / far, aside: (sz * x - sx * z) / far }; }
  /** Between him and the lens? Then one sees her and not him. */
  function hides(who, to = h) { const { far, on, aside } = line(who, to); return on > -.6 && on < far && Math.abs(aside) < .9; }

  /* ---------- Somewhere ---------- */
  /* treks: who → { way: the corners still to come, p: the last of them, out: seconds out of the picture, asked: seconds until he goes on, after he has been spoken to } */
  function send(who, p, { way = [], run = Math.hypot(who.x - p.x, who.z - p.z) > 9, gone = false, then } = {}) {
    alone(who); const t = { way: [...way, p], p, run, gone, then, out: 0, on: false, rest: 0, look: 0, asked: 0 };
    treks.set(who, t); leg(who, t);
  }
  function leg(who, t) {
    const c = t.way[0]; t.on = true;
    who.walk(c.x, c.z, { run: t.run, y: c.y, ...t.way.length < 2 && { yaw: c.yaw } }).then(ok => {
      if (treks.get(who) !== t) return;
      if (!ok) { t.on = false; t.rest = 1; } else if (t.way.length > 1) { t.way.shift(); leg(who, t); } else if (!t.gone) over(who, t);
    });
  }
  const halt = who => { treks.delete(who); alone(who); who.haste = 1; }, over = (who, t) => { halt(who); t.then?.(); };
  const asked = who => { const t = treks.get(who); if (!t) return; t.asked = 1; who.walk(who.x, who.z, { yaw: Math.atan2(h.x - who.x, h.z - who.z) }); };
  function trek(dt, moving) {
    for (const [who, t] of treks) {
      if (t.asked > 0) t.asked = talks() === who && near(who, h, 5) ? 1 : t.asked - dt;
      if (!t.on && t.asked <= 0 && (t.rest -= dt) <= 0) leg(who, t);   /* something was in the way, or he was asked something: on again */
      if ((t.look -= dt) > 0) continue;
      t.look = LOOK; t.out = seen(who) ? 0 : t.out + LOOK;
      const lost = t.out > .4 && !near(who, h, LOST);
      who.haste = lost ? 2 : moving && hides(who) ? .45 : 1;
      if (!lost || !t.gone && farFromLens(t.p) < TINY && seen(t.p)) continue;
      if (!t.gone) who.place(t.p.x, t.p.z, t.p.yaw, t.p.y);
      over(who, t);
    }
  }

  /* ---------- Beside him ---------- */
  /* pals: who → { b: the body that walks, on: where the actor is carried to (aboard() in actor.js), path, side, own: the solid of the actor, which is not in its own way, … } */
  function beside(who) {
    if (pals.has(who)) return;
    treks.delete(who); who.haste = 1;
    const own = world.solids.find(s => s.tag === 'actor' && Math.abs(s.x - who.x) < .01 && Math.abs(s.z - who.z) < .01) ?? null;
    const b = body(who.x, who.y, who.z, who.r * .8, who.tall * .9); b.grounded = true;
    pals.set(who, { b, own, on: { x: who.x, y: who.y, z: who.z, yaw: who.yaw, ground: who.y }, path: null, next: 0, side: 1, speed: 0, out: 0, look: 0, stuck: 0, still: 0, hid: 0, act: 'idle', goes: false, held: false, waits: null, gate: null, round: 0, job: null, rest: -9, since: 0, mark: { x: who.x, z: who.z } });
  }
  function alone(who) {
    const c = pals.get(who);
    if (!c) return;
    pals.delete(who); if (c.waits) who.look?.(null); if (c.held) { who.pose('idle'); who.aboard(null); }
  }
  /** Where she wants to be: at his side, on the one where she is already, if there is room, and never between him and the lens. While he stands she stays where she is, as long as that is beside him. If one
      sees her then and not him, or not the one he is sent to, she goes to the side: at once when somebody else talks to him, and there to the one where nobody stands, otherwise when it lasts, for he may only be turning the picture. */
  function spot(c, who, dt) {
    const { b } = c, dx = b.x - h.x, dz = b.z - h.z, d = Math.hypot(dx, dz) || 1e-3, word = talks(), before = (p, to) => game.view.camera.position.y < h.y + 4 && hides(p, to), room = p => clear(world, h.x, h.z, p.x, p.z, b.r, h.y, b.h);
    if (last.speed < .6) {
      /** There, and round him if he stands in the way: on the side that is further from the lens. */
      const { x, z } = line(h), round = q => { const ux = q.x - b.x, uz = q.z - b.z, k = Math.max(0, Math.min(1, -(dx * ux + dz * uz) / (ux * ux + uz * uz || 1))), past = { x: h.x + x * 1.4, z: h.z + z * 1.4 }; return Math.hypot(dx + ux * k, dz + uz * k) < .8 && room(past) ? past : q; };
      if (c.aside && near(c.aside.from, h, .4) && !near(b, c.aside, .35) && (c.aside.left -= dt) > 0) return round(c.aside);   /* she has begun it, and goes there */
      c.aside = null;
      const p = d > FAR || d < NEAR ? { x: h.x + dx / d * 1.6, z: h.z + dz / d * 1.6 } : null;
      const to = word === who ? null : word ?? wanted(), stands = q => before(q) || !!to && to !== who && before(q, to);
      c.hid = word !== who && stands(p ?? b) ? c.hid + dt : 0; if (!c.hid || !word && c.hid < PATIENT) return p;
      const s = word ? line(word).aside > 0 ? -1 : 1 : line(b).aside < 0 ? -1 : 1, all = [s, -s, s * 1.5, s * -1.5].map(s => ({ x: h.x - z * s * 1.5, z: h.z + x * s * 1.5 })).filter(room), q = all.find(q => !stands(q)) ?? all[0]; if (!q) return p;   /* on one side of him there may be a wall: then a step further out on the other */
      c.aside = { ...q, from: { x: h.x, z: h.z }, left: 4 }; return round(q);
    }
    const fx = last.vx / last.speed, fz = last.vz / last.speed, right = dx * -fz + dz * fx;
    if (Math.abs(right) > .5) c.side = Math.sign(right);
    const all = OFF.flatMap(off => [c.side, -c.side].map(s => ({ s, x: h.x - fz * s * off + fx * .25, z: h.z + fx * s * off + fz * .25 }))), p = all.find(p => !before(p) && room(p)) ?? all.find(room);   /* room() is the dear one of the two: every step of the way over there is tried */
    if (p) { c.side = p.s; return p; }
    return { x: h.x - fx * 1.5, z: h.z - fz * 1.5 };   /* a narrow way: behind him */
  }
  /** She stands, and looks after him: at a post of the place, or where she is, or as near to that as there is level ground for her and nobody stands in the way. */
  function settle(c, who) {
    const { b } = c, r = b.r, level = p => { const y = glide(world, b.x, b.z, p.x, p.z, r, b.y, b.h); return y === y && Math.hypot(p.x - h.x, p.z - h.z) > 1 && [[.5, 0], [-.5, 0], [0, .5], [0, -.5]].every(([x, z]) => Math.abs(stand(world, p.x + x, p.z + z, r, y, b.h) - y) < .06); };
    const round = [1, 2, 3, 4.5].flatMap(d => [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: b.x + Math.sin(i * Math.PI / 4) * d, z: b.z + Math.cos(i * Math.PI / 4) * d })));
    return without(c, () => posts(h, who).find(p => free(world, p.x, p.z, r, b.y, b.h)) ?? [{ x: b.x, z: b.z }, ...round].find(level)) ?? { x: b.x, z: b.z };
  }
  /** Is she left behind, or with him again? */
  function left(c, who) {
    const can = h.grounded === false ? undefined : may(h, who, !!c.waits); if (can === undefined || can === !c.waits) return;
    c.waits = can ? null : settle(c, who); c.path = c.job = null; c.next = c.round = 0; c.aside = null; who.look?.(can ? null : 'hero');
  }
  function back(who, c = pals.get(who) ?? {}) {
    const r = who.r * .8, tall = who.tall * .9, yaw = game.camera?.yaw ?? h.yaw;
    for (const far of [7, 9, 12]) for (const by of [0, .5, -.5, .9, -.9]) { const p = { x: h.x - Math.sin(yaw + by) * far, z: h.z - Math.cos(yaw + by) * far }; if (seen({ ...p, y: h.y })) continue; p.y = without(c, () => glide(world, h.x, h.z, p.x, p.z, r, h.y, tall)); if (p.y === p.y && !seen(p)) return p; }
    return null;
  }
  /** Straight there, and on the floor that is meant: below a stair one may be right under him and no nearer. */
  function straight(c, { x, y, z }) { const { b } = c, e = glide(world, b.x, b.z, x, z, b.r, b.y, b.h); return e === e && (y === undefined || Math.abs(e - y) < 1); }
  const his = () => ({ x: h.x, z: h.z, y: h.grounded === false ? undefined : h.y });
  /* A way round takes a weak computer a tenth of a second to find: she looks for it a little in each frame, and goes on meanwhile on the one she has, or stands. First near by. Is there none, then a long way
     round, and only if there is none either she goes as near as one gets. */
  function looks(c, { x, y, z }, far = null) { const { b } = c; c.job = { far, x: b.x, z: b.z, way: seek(world, { x: b.x, z: b.z }, { x, y, z }, b.r, { y: b.grounded ? b.y : b.ground, h: b.h, ...far ? { cell: .5, room: 32, most: 14000 } : { most: 2200 } }) }; }
  function search(c, to) {
    const { b, job } = c, from = performance.now(); let r;
    for (let i = 0; i < SQUARES; i++) { r = job.way.next(); if (r.done || i % 8 === 7 && performance.now() - from > SPENT) break; }
    if (!r.done) return;
    c.job = null; const way = r.value; if (!way.whole && !job.far) return looks(c, to, way);
    /* She has gone on since she began to look: she joins it where she can walk to it, and never turns back for its beginning. */
    const { points } = way.whole ? way : job.far; let i = Math.min(6, points.length - 1); while (i > 0 && !straight(c, points[i])) i--;
    c.round = way.whole ? 0 : ROUND; if (i <= 0 && c.path?.length && !near(b, job, 1)) return;
    c.path = points.slice(Math.max(0, i));
  }
  const without = (c, f) => { const { own } = c, y0 = own?.y0, y1 = own?.y1; if (own) own.y0 = own.y1 = -1e6; try { return f(); } finally { if (own) { own.y0 = y0; own.y1 = y1; } } };
  function follow(who, c, dt) {
    const { b, on } = c, word = talks();
    if (!c.held) { b.x = who.x; b.y = b.ground = who.y; b.z = who.z; on.yaw = who.yaw; }   /* while she stands she is an actor like all others: she turns to whoever talks, and makes room */
    const gap = Math.hypot(b.x - h.x, b.z - h.z); if (!c.gate) left(c, who);
    const post = c.gate ?? c.waits;   /* where she goes, instead of to his side */
    if ((c.look -= dt) <= 0) { c.look = LOOK; c.out = seen(who) ? 0 : c.out + LOOK; }
    /* She was left behind, and nobody sees her nor the place: from there on she is with him again. */
    if (c.out > .6 && c.look === LOOK && gap > BEHIND && !post) { const p = back(who, c); if (p) { b.x = p.x; b.z = p.z; b.y = b.ground = p.y; b.vx = b.vz = 0; c.path = c.job = null; if (!c.held) who.place(p.x, p.z, h.yaw, p.y); } }
    /* Now and then she looks how to get there: straight, or round what is in the way. */
    const to = post ? near(b, post, .3) ? null : post : without(c, () => spot(c, who, dt));
    if ((c.next -= dt) <= 0 || c.path && !to) {
      c.next = NEXT;
      if (!to || without(c, () => straight(c, post ? to : { ...to, y: his().y }))) c.path = c.job = null;
      else if (!c.job && (c.round -= NEXT) <= 0) { const to = post ?? his(), end = c.path?.at(-1); if (!end || near(b, end, .5) || !near(end, to, Math.max(2.5, gap * .3))) looks(c, to); }
    }
    if (c.job) without(c, () => search(c, post ?? his()));
    while (c.path?.length > 1 && near(b, c.path[0], .5) && (near(b, c.path[0], .1) || without(c, () => straight(c, c.path[1])))) c.path.shift();   /* a corner is cut only where the next one can be walked to: beside the foot of a stair one goes on below it */
    if (gap < 1.6 && !post) c.path = c.job = null;
    /* No way at all: she stays where she is, unless she stands in something and has to get out of it. */
    const p = !c.path ? c.job ? null : to : c.path[0] ?? (without(c, () => free(world, b.x, b.z, b.r, b.y, b.h)) ? null : to), dx = p ? p.x - b.x : 0, dz = p ? p.z - b.z : 0, d = Math.hypot(dx, dz), far = c.path?.length ? gap : d;
    /* A step or two aside is not worth moving for. She stands and listens as long as she has the word and he is near. */
    /* And she never walks on the spot: whoever has not got anywhere for half a second stands, until she knows a way round, or for a moment. */
    if ((c.rest -= dt) > 0 || c.rest > -9 && c.job) c.since = 0; else if (c.rest = -9, c.goes && (c.since += dt) > .5) { if (near(b, c.mark, .35)) { c.rest = 1; c.path = null; c.round = 0; } c.since = 0; }
    if (!c.goes) c.since = 0; if (!c.since) c.mark = { x: b.x, z: b.z };
    c.goes = !!p && c.rest <= -9 && !(word === who && gap < 4 && last.speed < .6) && (c.goes ? d > .12 : d > .4);
    if (!c.goes && !c.speed) { if (c.held && (c.still += dt) > .2) { c.held = false; c.act = 'idle'; who.pose('idle'); who.aboard(null); } if (!c.held) return; } else { c.still = 0; if (!c.held) { c.held = true; Object.assign(on, { x: b.x, y: b.y, z: b.z, ground: b.ground }); who.aboard(on); } }
    const top = c.out > .4 ? HASTE : Math.max(TOP, Math.min(HASTE, last.speed + .4)), want = c.goes ? Math.min(top, last.speed * (far < 1 ? 1 : 0) + far * 2.6 + .5) : 0;
    c.speed += (want - c.speed) * (1 - Math.exp(-dt * (want > c.speed ? 5 : 9))); if (c.speed < .05) c.speed = 0;
    let vx = d > 1e-3 ? dx / d * Math.min(c.speed, d / dt) : 0, vz = d > 1e-3 ? dz / d * Math.min(c.speed, d / dt) : 0;
    /* Never into him: nearer than NEAR she goes aside. */
    const ex = b.x - h.x, ez = b.z - h.z, e = Math.hypot(ex, ez) || 1e-3; if (e < NEAR && last.speed > .3) { const k = (NEAR - e) * 7; vx += ex / e * k; vz += ez / e * k; }
    const { x, y, z } = b, firm = b.grounded; b.vx = vx; b.vz = vz;
    without(c, () => pace(world, b, dt, GRAVITY));
    /* Never over an edge, and never into the water (dry in people/steer.js). */
    if (firm && !b.grounded && b.y - b.ground > LEDGE || b.y < (world.dry ?? -Infinity) && y >= world.dry) { b.x = x; b.y = b.ground = y; b.z = z; b.vx = b.vy = b.vz = 0; b.grounded = true; c.next = Math.min(c.next, .1); }
    const went = Math.hypot(b.x - x, b.z - z) / Math.max(dt, 1e-3), goes = went > .35;
    c.stuck = c.goes && went < .2 ? c.stuck + dt : 0; if (c.stuck > .5) { c.stuck = 0; c.next = 0; }
    const face = went > .5 ? Math.atan2(b.x - x, b.z - z) : word === who || c.waits || last.speed < .3 && gap < 5 ? Math.atan2(h.x - b.x, h.z - b.z) : on.yaw;
    if (goes || Math.abs(turn(on.yaw, face)) > 1 || c.turns) { const by = turn(on.yaw, face); c.turns = Math.abs(by) > .08; on.yaw += by * Math.min(1, dt * 8); }
    on.x = b.x; on.y = b.y; on.z = b.z; on.ground = b.ground;
    const act = !goes ? 'idle' : went > (c.act === 'run' ? 1.5 : 2) ? 'run' : 'walk';
    if (act !== c.act || goes && who.posed !== act) { c.act = act; who.pose(act); }   /* also when somebody else has told her to stand meanwhile: whoever is carried along by this has legs that go */
  }

  /* Over there she goes on in the middle of her step: as fast, on the same side, in the same pose and as far into it. Otherwise she would stand for a moment on the very line, and run after him. */
  function part(who, he = null) { const c = pals.get(who); him = he; if (c?.waits) who.look?.(null); along = c ? { x: who.x - h.x, y: who.y - h.y, z: who.z - h.z, yaw: c.held ? c.on.yaw : who.yaw, speed: c.speed, act: c.act, side: c.side, goes: c.goes, held: c.held, vx: c.b.vx, vz: c.b.vz, his: { vx: last.vx, vz: last.vz, speed: last.speed }, stance: who.stance?.() } : null; him = null; }
  function meet(who) {
    const a = along; along = null; if (!a) return false;
    halt(who); who.place(h.x + a.x, h.z + a.z, a.yaw, h.y + a.y); beside(who);
    const c = pals.get(who); Object.assign(c, { speed: a.speed, act: a.act, side: a.side, goes: a.goes }); c.b.vx = a.vx; c.b.vz = a.vz;
    if (a.held) { c.held = true; Object.assign(c.on, { x: c.b.x, y: c.b.y, z: c.b.z, ground: c.b.ground, yaw: a.yaw }); who.aboard(c.on); }
    if (a.stance) who.stance?.(a.stance);
    Object.assign(last, a.his, { x: h.x, z: h.z, fresh: false });
    return true;
  }

  return {
    send, halt, asked, seen, beside, part, meet, back, waits: who => !!pals.get(who)?.waits, gate(who, p) { const c = pals.get(who); if (c) { c.gate = p; c.next = 0; } }, with: who => pals.has(who), on: who => treks.get(who)?.p ?? null,
    clear() { for (const who of [...treks.keys(), ...pals.keys()]) halt(who); last.fresh = true; },
    update(dt, he = null) {
      him = he;
      if (last.fresh) { last.x = h.x; last.z = h.z; last.vx = last.vz = 0; last.fresh = false; }
      if (dt > 0) { const k = 1 - Math.exp(-dt * 9); last.vx += ((h.x - last.x) / dt - last.vx) * k; last.vz += ((h.z - last.z) / dt - last.vz) * k; last.speed = Math.hypot(last.vx, last.vz); last.x = h.x; last.z = h.z; }
      trek(dt, last.speed > 1);
      for (const [who, c] of pals) follow(who, c, dt);
      him = null;
    }
  };
}
