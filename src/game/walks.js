/* Whoever goes somewhere goes there on his own feet: nobody is gone in the middle of the picture, and nobody stands there all at once. And somebody who walks beside the player
   (Γιαγιά in the Κάμπος) keeps up with him, on the side where there is room, and stops when he stops.

     const walks = createWalks(game, { world, talks, wanted });      world: of the place. talks(): the actor who has the word now, or null. wanted(): the one the goal sends him to, or null
       walks.send(who, { x, z, yaw, y }, { way, run, gone, then })    from corner to corner. way: [{ x, z }…] the corners before the last one. gone: he does not stay there, but is taken away as soon as
                                 nobody sees it. then(): he is there, or gone. Whoever is spoken to on the way stands still, answers and goes on (walks.asked(who))
       walks.beside(who)         he goes beside the player from now on, until send(), halt() or anybody else moves him
       walks.with(who)           is he beside the player, or on his way to him?          walks.on(who)   { x, z } where he is sent to, or null
       walks.halt(who)           he stays where he is
       walks.seen({ x, y, z })   does one see somebody who stands there? In the picture or right beside it, and nothing solid in between
       walks.part(who)           he goes over into the next region without a black screen, and whoever walks beside him comes along: over there it is another actor, and nobody sees it
       walks.meet(who)           over there: she stands beside him as she did → true, or false: nobody came along
       walks.update(dt)          every frame

   Only who is out of the picture for a while and LOST metres from the player is set down where he was going, and only where that is out of the picture too, or so far from the lens that nobody is
   told apart there (TINY). Whoever has been left behind makes haste as long as nobody sees it, and whoever comes up behind him while he walks stays out of the line between him and the lens.
   So does whoever is beside him, walking or standing. While he stands she also keeps out of the line to whoever the goal sends him to: the arrow would hang over her head, as if she were the one. */
import { free as clearWay } from '../engine/shot.js';
import { body } from '../engine/physics.js';
import { clear, glide, pace, route } from '../people/steer.js';

const LOST = 14, TINY = 52, LOOK = .15, GRAVITY = 20;
/* Beside him: how far off, and where it is narrow, how near she stops when he stands, from where on she goes after him, and how fast she is at most, in the picture and out of it. PATIENT: so long one may see her and not him. */
const OFF = [1.35, .95], NEAR = .9, FAR = 2.5, TOP = 5.6, HASTE = 9.5, NEXT = .45, PATIENT = .5;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;

let along = null;   /* where she was beside him when he went over */
export function createWalks(game, { world, talks = () => null, wanted = () => null }) {
  const treks = new Map(), pals = new Map(), h = game.hero, last = { x: 0, z: 0, vx: 0, vz: 0, speed: 0, fresh: true };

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
    pals.set(who, { b, own, on: { x: who.x, y: who.y, z: who.z, yaw: who.yaw, ground: who.y }, path: null, next: 0, side: 1, speed: 0, out: 0, look: 0, stuck: 0, still: 0, hid: 0, act: 'idle', goes: false, held: false });
  }
  function alone(who) {
    const c = pals.get(who);
    if (!c) return;
    pals.delete(who); if (c.held) { who.pose('idle'); who.aboard(null); }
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
      const to = word ? null : wanted(), stands = q => before(q) || !!to && to !== who && before(q, to);
      c.hid = word !== who && stands(p ?? b) ? c.hid + dt : 0; if (!c.hid || !word && c.hid < PATIENT) return p;
      const s = word ? line(word).aside > 0 ? -1 : 1 : line(b).aside < 0 ? -1 : 1, all = [s, -s, s * 1.5, s * -1.5].map(s => ({ x: h.x - z * s * 1.5, z: h.z + x * s * 1.5 })).filter(room), q = all.find(q => !stands(q)) ?? all[0]; if (!q) return p;   /* on one side of him there may be a wall: then a step further out on the other */
      c.aside = { ...q, from: { x: h.x, z: h.z }, left: 4 }; return round(q);
    }
    const fx = last.vx / last.speed, fz = last.vz / last.speed, right = dx * -fz + dz * fx;
    if (Math.abs(right) > .5) c.side = Math.sign(right);
    const all = OFF.flatMap(off => [c.side, -c.side].map(s => ({ s, x: h.x - fz * s * off + fx * .25, z: h.z + fx * s * off + fz * .25 }))).filter(room), p = all.find(p => !before(p)) ?? all[0];
    if (p) { c.side = p.s; return p; }
    return { x: h.x - fx * 1.5, z: h.z - fz * 1.5 };   /* a narrow way: behind him */
  }
  const without = (c, f) => { const { own } = c, y0 = own?.y0, y1 = own?.y1; if (own) own.y0 = own.y1 = -1e6; try { return f(); } finally { if (own) { own.y0 = y0; own.y1 = y1; } } };
  function follow(who, c, dt) {
    const { b, on } = c, word = talks();
    if (!c.held) { b.x = who.x; b.y = b.ground = who.y; b.z = who.z; on.yaw = who.yaw; }   /* while she stands she is an actor like all others: she turns to whoever talks, and makes room */
    const gap = Math.hypot(b.x - h.x, b.z - h.z);
    if ((c.look -= dt) <= 0) { c.look = LOOK; c.out = seen(who) ? 0 : c.out + LOOK; }
    /* She was left behind, and nobody sees her nor the place: from there on she is with him again. */
    if (c.out > .6 && gap > 26) for (const back of [7, 9, 12]) { const y = game.camera?.yaw ?? h.yaw, p = { x: h.x - Math.sin(y) * back, z: h.z - Math.cos(y) * back }, at = without(c, () => glide(world, h.x, h.z, p.x, p.z, b.r, h.y, b.h)); if (at === at && !seen({ ...p, y: at })) { b.x = p.x; b.z = p.z; b.y = b.ground = at; b.vx = b.vz = 0; c.path = null; if (!c.held) who.place(p.x, p.z, h.yaw, at); break; } }
    /* Now and then she looks how to get there: straight, or round what is in the way. */
    const to = without(c, () => spot(c, who, dt));
    if ((c.next -= dt) <= 0 || c.path && !to) {
      c.next = NEXT;
      const e = to && without(c, () => clear(world, b.x, b.z, to.x, to.z, b.r, b.y, b.h));
      c.path = !to || e ? null : without(c, () => route(world, b, { x: h.x, z: h.z }, b.r, { y: b.grounded ? b.y : b.ground, h: b.h, most: 2200 })).points;
    }
    while (c.path?.length > 1 && near(b, c.path[0], .5)) c.path.shift();
    if (c.path && gap < 1.6) c.path = null;
    const p = c.path?.length ? c.path[0] : to, dx = p ? p.x - b.x : 0, dz = p ? p.z - b.z : 0, d = Math.hypot(dx, dz), far = c.path?.length ? gap : d;
    /* A step or two aside is not worth moving for. She stands and listens as long as she has the word and he is near. */
    c.goes = !!p && !(word === who && gap < 4 && last.speed < .6) && (c.goes ? d > .12 : d > .4);
    if (!c.goes && !c.speed) { if (c.held && (c.still += dt) > .2) { c.held = false; c.act = 'idle'; who.pose('idle'); who.aboard(null); } if (!c.held) return; } else { c.still = 0; if (!c.held) { c.held = true; Object.assign(on, { x: b.x, y: b.y, z: b.z, ground: b.ground }); who.aboard(on); } }
    const top = c.out > .4 ? HASTE : Math.max(TOP, Math.min(HASTE, last.speed + .4)), want = c.goes ? Math.min(top, last.speed * (far < 1 ? 1 : 0) + far * 2.6 + .5) : 0;
    c.speed += (want - c.speed) * (1 - Math.exp(-dt * (want > c.speed ? 5 : 9))); if (c.speed < .05) c.speed = 0;
    let vx = d > 1e-3 ? dx / d * Math.min(c.speed, d / dt) : 0, vz = d > 1e-3 ? dz / d * Math.min(c.speed, d / dt) : 0;
    /* Never into him: nearer than NEAR she goes aside. */
    const ex = b.x - h.x, ez = b.z - h.z, e = Math.hypot(ex, ez) || 1e-3; if (e < NEAR && last.speed > .3) { const k = (NEAR - e) * 7; vx += ex / e * k; vz += ez / e * k; }
    const { x, z } = b; b.vx = vx; b.vz = vz;
    without(c, () => pace(world, b, dt, GRAVITY));
    const went = Math.hypot(b.x - x, b.z - z) / Math.max(dt, 1e-3), goes = went > .35;
    c.stuck = c.goes && went < .2 ? c.stuck + dt : 0; if (c.stuck > .5) { c.stuck = 0; c.next = 0; }
    const face = went > .5 ? Math.atan2(b.x - x, b.z - z) : word === who || last.speed < .3 && gap < 5 ? Math.atan2(h.x - b.x, h.z - b.z) : on.yaw;
    if (goes || Math.abs(turn(on.yaw, face)) > 1 || c.turns) { const by = turn(on.yaw, face); c.turns = Math.abs(by) > .08; on.yaw += by * Math.min(1, dt * 8); }
    on.x = b.x; on.y = b.y; on.z = b.z; on.ground = b.ground;
    const act = !goes ? 'idle' : went > (c.act === 'run' ? 1.5 : 2) ? 'run' : 'walk';
    if (act !== c.act) { c.act = act; who.pose(act); }
  }

  /* Over there she goes on in the middle of her step: as fast, on the same side, in the same pose and as far into it. Otherwise she would stand for a moment on the very line, and run after him. */
  function part(who) { const c = pals.get(who); along = c ? { x: who.x - h.x, y: who.y - h.y, z: who.z - h.z, yaw: c.held ? c.on.yaw : who.yaw, speed: c.speed, act: c.act, side: c.side, goes: c.goes, held: c.held, vx: c.b.vx, vz: c.b.vz, his: { vx: last.vx, vz: last.vz, speed: last.speed }, stance: who.stance?.() } : null; }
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
    send, halt, asked, seen, beside, part, meet, with: who => pals.has(who), on: who => treks.get(who)?.p ?? null,
    clear() { for (const who of [...treks.keys(), ...pals.keys()]) halt(who); last.fresh = true; },
    update(dt) {
      if (last.fresh) { last.x = h.x; last.z = h.z; last.vx = last.vz = 0; last.fresh = false; }
      if (dt > 0) { const k = 1 - Math.exp(-dt * 9); last.vx += ((h.x - last.x) / dt - last.vx) * k; last.vz += ((h.z - last.z) / dt - last.vz) * k; last.speed = Math.hypot(last.vx, last.vz); last.x = h.x; last.z = h.z; }
      trek(dt, last.speed > 1);
      for (const [who, c] of pals) follow(who, c, dt);
    }
  };
}
