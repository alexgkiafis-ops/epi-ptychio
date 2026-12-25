/* The others who play, as pigeons in the place where he is. They open nothing, and what stands in their way in this world does not stop them, because in theirs it may be open (the user,
   25/12/2026: «something that happens in games like that since each person has his own world»). But he bumps into them (the same day: «would like collision, except from the lobby spawn»):
   he only, and nobody else of this world, so that a stranger is never in the way of the story. And he pushes them along («cause else … they could stand in front of a door»). Everybody moves only
   himself, and his word takes half a second there and back: so whoever is pushed goes at once in the picture of the one who pushes, as fast as he does (pred). His own game hears where he is there
   and takes him to that very spot, and only when he has arrived does his own word count again: so nothing moves any more once one has stopped pushing. Whoever runs into him with all his might (want.dash) knocks him over: he flies, sits there and sees stars
   («pushing will actually be intended fun game mechanism for friends to have fun with each other»), and then has some seconds in which that cannot happen to him again. If he could not go along he glides back. Whoever cannot be moved now, because he is in the menu, reads,
   sits or has a machine before him, is in nobody's way: one walks through him. So do two who are in each other because both have just come out of a door.
   What comes over the line is where somebody was, a few times a second. He is shown LATE ms after it, on his own clock, so that he runs evenly however unevenly the messages come. What his
   legs do in between is not sent: his motor (player/motor.js) is moved on here, pose by pose, as drive() would, without a floor and without walls.

     createOthers({ bang }) → {      bang({ x, z }): he has knocked somebody over there
       hear(a)                 what line.js hears: ['in', id, style, place, name, looks], ['out', id], [id, …], ['you', id], []. looks: he is on the start screen, and nobody sees him. 'in' of somebody who is here already: he has other feathers now, or another name
       enter(place)            the player is in this place now, and whoever was with him before is not there
       show(dt, me, { eye, hide, start, step }) → how many are drawn      every frame that is drawn. me: where the player is. eye: the lens. hide: nobody is to be seen now. start: he is on
                               the start screen, where everybody has just begun: whoever stands in him is not drawn, and all around him are. step: how sharp the picture is (engine/pace.js):
                               a weak computer draws only the nearest, because each costs it 1.4 ms (25/12/2026)
       meet(m, want, dt, free) → solids for drive() (player/motor.js), or null: before every step of his. m: his motor. want: where he wants to go, and he goes slower while he pushes somebody.
                               free: he can push and be pushed. If somebody pushes him, his motor goes along
       push                    { whom, to, hard, leaves } for line.tell(): the id of the one he pushes now, or 0, where he is by now, has he just knocked him over, or let him go?
       head(id, o) → o         { x, y, z } over his head, for his words. null while he is not to be seen
       all                     id → { id, name, style, s: { x, y, z, … } how he stands or null, far: m from the player, on: is he drawn, low: m that his head is lower because he sits, … }
   */
import { PIGEON_SCALE, POSES } from '../config.js';
import { circle, floorAt, move, body as solid } from '../engine/physics.js';
import { avatar } from '../player/avatar.js';
import { GRAVITY, RUN, act, motor, push, shove } from '../player/motor.js';
import { MOVES } from '../player/moves.js';
import { EVERY, unpack } from './line.js';
import { createReader } from './reader.js';

export const LATE = 200;       /* ms: a message every EVERY, and nearly as much again for a line that stutters */
const SLIDE = .08;             /* so much faster or slower than ours his clock may go, to be right again after a quick message or a slow one. Put right at once, he would hop */
const PAUSE = EVERY * 2, LEAP = 4, KEEPS = 40;   /* ms between two messages after which he stood still meanwhile, metres that nobody runs in one step: he was put there, and messages kept while nobody looks */
const MOST = { sharp: 6, normal: 4, low: 2 }, FAR = 60;   /* so many are drawn, and nobody further away than this: there he is a dot */
const STOPPED = 1000, LOST = 1500;   /* ms: a clock that is so much behind has stood still, because the computer slept. And so long somebody who moves cannot be silent: his line is dead, and his legs do not go on */
const INSIDE = .6, LENS = .42, PICK = .5;   /* metres between two who stand in each other. Metres from the lens to him, from his feet to his head: nearer it is in him, and sees nothing else. Seconds until it is asked again who is nearest */
const WIDE = .3, TALL = 1.6, DEEP = .12, HIGH = 2.2;   /* m: how wide and tall he is for whoever bumps into him, how far in him one is no more outside, and how far over him it is another floor */
const PUSH = 3.4, TOUCHES = .06, STRAIGHT = .5, NEAR = 3;   /* m/s of both while one pushes the other. m between them. How straight one has to go at him (a cosine). m between them, by the word of the other, beyond which he cannot mean it: he is somewhere else by now */
const THROWN = 5.5, UP = 4.4, SITS = .6, DOWN = 1, SAFE = 4500, TELLS = 250;   /* a knock: m/s along the ground and upwards, s that he sees stars, and that this is shown before his own word of it comes. ms in which he cannot be knocked over once more, and that it is said */
const STUCK = .4, LEAVES = 700, PULL = 8, THERE = .04;  /* s that one pushes somebody against a wall until one is let through. ms that it is said where one has left him, how quickly he makes up for what he is behind, and m that are no difference */
const CALM = .3, OWN = .5, WAITS = 1.8, HOME = 5;       /* s that he has to stand there, and s after the last push: from then on he may have gone somewhere by himself, and by then he has to be where he was left. Else he goes over to his own word, so quickly */
const SEATS = ['seat', 'sat', 'nap', 'doze'], CHAIR = .3;   /* in the class everybody has the same chair, each in his own world: there too only one is drawn */
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Where he is at the moment p of his own clock, from what he has said. What lies behind is forgotten. */
export function between(trail, p) {
  while (trail.length > 1 && trail[1].t <= p) trail.shift();
  const [a, b] = trail;
  if (!b || p <= a.t || Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > LEAP) return a;
  const from = b.t - a.t > PAUSE ? b.t - EVERY : a.t, k = Math.max(0, Math.min(1, (p - from) / (b.t - from)));
  return { ...a, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + turn(a.yaw, b.yaw) * k };
}

/** His motor, dt later. s: how he stands, from between(). speed: metres a second, as one sees him go. */
export function mime(m, s, speed, dt) {
  const b = m.body;
  b.x = s.x; b.y = s.y; b.z = s.z; m.yaw = s.yaw; m.speed = speed;
  if (s.act !== m.act) { m.act = s.act; m.time = m.pose = m.stride = 0; m.fresh = true; }
  if (s.doing !== (m.doing?.name ?? null)) { m.doing = s.doing && MOVES[s.doing].parts[s.part] ? { name: s.doing, part: s.part, pose: 0, room: -1 } : null; m.fresh = true; }
  else if (m.doing && s.part > m.doing.part && MOVES[s.doing].parts[s.part]) { m.doing.part = s.part; m.doing.pose = 0; m.fresh = true; }
  m.time += dt;
  const pose = Math.floor(m.time * POSES + 1e-6), d = m.doing;
  if (pose === m.pose) return;
  for (let p = m.pose + 1; p <= pose; p++) {
    if (m.act === 'run') {
      /* As in drive(): faster than usual the steps get quicker, slower they get shorter. */
      const rate = Math.max(.35, Math.min(1.8, speed / RUN));
      m.gait = Math.min(1.15 + .2 * Math.max(0, Math.min(1, (rate - 1) / .7)), Math.sqrt(rate)); m.stride += rate / m.gait / 8;
    }
    if (d) {
      const { parts } = MOVES[d.name], { n, loop } = parts[d.part];
      if (++d.pose < n) continue;
      /* A part that goes round goes on until he says that the next one has begun, and so does a move of one part. The last pose of a longer one stays until he says that it is over. */
      if (loop || parts.length === 1) d.pose = 0; else if (d.part + 1 < parts.length) { d.part++; d.pose = 0; } else d.pose = n - 1;
    }
  }
  m.pose = pose; m.fresh = true;
}

/** The point over the head of a pigeon: lower while it sits, and it does not go up and down with every step. */
export function over(a, o) {
  const p = a.root.position, sits = a.model.joints.hips.position.y < .6 ? .8 * PIGEON_SCALE : 0;
  a.low = a.low === undefined ? sits : a.low + (sits - a.low) * .1;
  o.x = p.x; o.y = p.y + 1.95 - a.low; o.z = p.z;
  return o;
}

export function createOthers({ now = () => performance.now(), body = avatar, bang = () => {} } = {}) {
  const all = new Map();
  const top = { x: 0, y: 0, z: 0 };
  let place = null, order = [], asked = 0;   /* order: the nearest first */
  const drop = v => { v.reader?.end(); v.a?.free(); all.delete(v.id); order = order.filter(o => o !== v); };

  function hear([what, id, ...more]) {
    if (what === 'you') { my = id; return; }
    if (what === undefined) { for (const v of [...all.values()]) drop(v); return; }
    if (what === 'in' && more[3]) what = 'out';
    if (what === 'in' || what === 'out') {
      const was = all.get(id);
      if (was && what === 'in') { was.name = more[2] ?? ''; if (was.style !== more[0]) { was.style = more[0]; was.a?.paint(was.style); } return; }
      if (was) drop(was);
      if (what === 'in') { all.set(id, { id, style: more[0], name: more[2] ?? '', trail: [], off: null, lag: null, s: null, on: false, firm: false, shoved: false, pred: null, up: 0, wall: circle(0, 0, WIDE, 0, 1, { tag: 'player', cam: false }), m: motor(0, 0), a: null, reader: null, speed: 0, far: Infinity, took: -Infinity, seen: -Infinity, heard: 0 }); asked = 0; }
      return;
    }
    const v = all.get(what);
    if (!v) return;
    const s = unpack([id, ...more]), off = now() - s.t, last = v.trail.at(-1);
    /* The quickest message says how far apart the two clocks are. A little is forgotten each time, for a line that has become slower. */
    v.off = v.off === null || off > v.off + STOPPED ? off : Math.min(off, v.off + 1); v.heard = now();
    if (last && s.t <= last.t) return;
    v.trail.push(s);
    if (v.trail.length > KEEPS) v.trail.shift();
  }

  /** Is s in the other, so that only one of them is drawn? Everywhere else both are, however they stand. */
  function doubles(s, o, start = false) {
    const d = Math.hypot(o.x - s.x, o.z - s.z);
    return Math.abs(o.y - s.y) < 1 && (d < CHAIR && SEATS.includes(s.doing) || start && d < INSIDE);
  }

  const walls = [], along = { x: 0, z: 0, hard: false };
  const says = { whom: 0, to: null, hard: false, leaves: false }, spot = { x: 0, z: 0 };
  let my = 0, held = null, left = null, knocked = null, safe = 0;   /* held: the one he pushes. left, knocked: { v, until } the one he has just let go, or knocked over. safe: until then nobody knocks him over */
  function meet(m, want, dt, free = true) {
    const b = m.body, asked = Math.hypot(want.x, want.z), time = now();
    const was = held;
    walls.length = 0; held = null;
    for (const v of all.values()) {
      const { s, wall: w } = v;
      v.shoved = false;
      if (!v.on || !s.free || !free || v.pred?.fly) { v.firm = false; continue; }   /* whoever is not seen is in nobody's way either */
      const dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz) || 1, out = b.r + WIDE;
      if (d < out - DEEP && Math.abs(s.y - b.y) < HIGH) v.firm = false; else if (d > out + TOUCHES) v.firm = true;
      if (!v.firm) continue;
      if (asked > .1 && d <= out + TOUCHES && Math.abs(s.y - b.y) < 1 && (dx * want.x + dz * want.z) / (d * asked) > STRAIGHT) {
        /* He goes before him the way he runs, and not the way they touch: so he does not slip off to the side. */
        const p = v.pred ??= Object.assign(solid(s.x, s.y, s.z, WIDE, TALL), { stuck: 0, fly: false, since: 0, calm: 0 }), x = p.x, z = p.z;
        if (want.dash && m.hurry > .5 && time > v.up) {
          Object.assign(p, { fly: true, down: false, hold: DOWN, vx: want.x / asked * THROWN, vz: want.z / asked * THROWN, vy: UP, grounded: false });
          v.up = time + SAFE; v.firm = false; m.hurry = 0; knocked = { v, until: time + TELLS }; bang({ x: s.x, z: s.z });
          continue;
        }
        p.vx = want.x * PUSH; p.vz = want.z * PUSH;
        move(place.world, p, dt, 20);
        p.stuck = (p.x - x) * want.x + (p.z - z) * want.z < .3 * PUSH * dt * asked * asked ? p.stuck + dt : 0;
        if (p.stuck > STUCK) { v.firm = false; continue; }
        p.since = 0; v.shoved = true; held = v; v.s = { ...s, x: p.x, y: p.y, z: p.z };
      }
      w.x = v.s.x; w.z = v.s.z; w.x0 = w.x - WIDE; w.x1 = w.x + WIDE; w.z0 = w.z - WIDE; w.z1 = w.z + WIDE; w.y0 = v.s.y; w.y1 = w.y0 + TALL;
      walls.push(w);
    }
    if (held) { want.x *= PUSH / RUN; want.z *= PUSH / RUN; want.dash = false; }
    if (was && was !== held && was.pred) left = { v: was, until: time + LEAVES };
    if (knocked && time > knocked.until) knocked = null;
    if (left && (time > left.until || left.v === held)) left = null;
    const it = knocked?.v ?? held ?? left?.v ?? null;
    says.whom = it?.pred ? it.id : 0; says.hard = !!knocked; says.leaves = !knocked && !held && !!left; says.to = says.whom ? Object.assign(spot, { x: it.pred.x, z: it.pred.z }) : null;
    const by = free ? pushed(b, time, asked > .1) : null;
    if (by?.hard) { push(m, by.x * THROWN, UP, by.z * THROWN); act(m, 'hurt', { secs: SITS }); safe = time + SAFE; } else if (by) shove(m, by.x, by.z);
    return walls.length ? walls : null;
  }
  /** How fast somebody pushes him now, and which way, in m/s; hard: only which way. Or null. goes: he wants to go somewhere himself. What counts is the newest word of them, and not where they are drawn: he is to feel it soon. */
  function pushed(b, time, goes) {
    let x = 0, z = 0, n = 0;
    along.hard = false;
    for (const v of all.values()) {
      const s = v.trail.at(-1);
      if (!my || s?.whom !== my || time - v.heard > LOST || Math.abs(s.y - b.y) > 1.5 || Math.hypot(s.x - b.x, s.z - b.z) > NEAR) continue;
      const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
      if (s.hard) { if (time < safe) continue; along.x = sin; along.z = cos; along.hard = true; return along; }
      /* To where the other has him, and on from there for as long as his word is old. Let go, to that very spot, unless he goes away himself. */
      if (s.leaves && goes) continue;
      const age = s.leaves ? 0 : Math.min(.25, (time - v.heard) / 1000), run = s.leaves ? 0 : PUSH, dx = s.to.x + sin * PUSH * age - b.x, dz = s.to.z + cos * PUSH * age - b.z;
      if (s.leaves && Math.hypot(dx, dz) < .01) continue;
      x += sin * run + dx * PULL; z += cos * run + dz * PULL; n++;
    }
    if (!n) return null;
    const f = Math.min(1 / n, PUSH * 1.6 / (Math.hypot(x, z) || 1));
    along.x = x * f; along.z = z * f;
    return along;
  }
  function head(id, o) {
    const v = all.get(id);
    return v?.on && v.a ? over(v.a, o) : null;
  }

  function show(dt, me, { eye, hide = false, start = false, step = 'sharp' }) {
    if (!all.size || !place) return 0;
    const time = now(), drawn = [], most = MOST[step] ?? MOST.normal;
    let made = false;
    for (const v of all.values()) {
      const to = v.off + LATE, slip = dt * 1000 * SLIDE;
      v.lag = v.lag === null || Math.abs(to - v.lag) > STOPPED ? to : v.lag + Math.max(-slip, Math.min(slip, to - v.lag));
      const was = v.s; let s = v.trail.length ? between(v.trail, time - v.lag) : null;
      if (s && s.act !== 'idle' && !s.doing && time - v.heard > LOST) s = { ...s, act: 'idle' };
      if (s && v.pred) {
        /* He has been pushed, and his own game does not say so yet. */
        const p = v.pred, k = 1 - Math.exp(-dt * HOME), off = Math.hypot(s.x - p.x, s.z - p.z);
        if (p.fly && (p.hold -= dt) > 0 && dt > 0) {
          /* As it goes in his own game (drive() with «hurt»): through the air, and then he slides a little. */
          const v = Math.hypot(p.vx, p.vz), f = p.down && v ? Math.max(0, v - 45 * dt) / v : 1;
          p.vx *= f; p.vz *= f; move(place.world, p, dt, GRAVITY); p.down ||= p.grounded;
        }
        /* He is where he was left, or he has gone somewhere by himself, or he could not get there: his own word counts again. */
        if (!v.shoved && (p.since += dt) > .1 && !(p.fly && p.hold > 0) && (p.over ||= (p.calm = off < THERE ? p.calm + dt : 0) > CALM || p.since > OWN && ['run', 'jump'].includes(s.act) || p.since > WAITS)) {
          p.x += (s.x - p.x) * k; p.y += (s.y - p.y) * k; p.z += (s.z - p.z) * k;
          if (Math.hypot(s.x - p.x, s.z - p.z) < .005) v.pred = null;
        } else if (v.shoved) p.over = false;
        if (v.pred && p.fly) s = { ...s, x: p.x, y: p.y, z: p.z, act: 'idle', ...p.hold > 0 && { doing: 'hurt', part: p.down ? 2 : 0 } };
        else if (v.pred) s = { ...s, x: p.x, y: p.y, z: p.z, act: v.shoved ? 'reel' : s.act === 'reel' ? 'idle' : s.act };
      }
      v.s = s;
      if (!s) continue;
      const gone = was ? Math.hypot(s.x - was.x, s.z - was.z) : 0;
      if (dt > 0) v.speed += ((gone > LEAP ? 0 : gone / dt) - v.speed) * (1 - Math.exp(-dt * 10));
      v.far = Math.hypot(s.x - me.x, s.z - me.z);
      if (s.reads !== !!was?.reads) v.took = was ? time : -Infinity;   /* when he took his book out. Whoever has it already when one comes sits there */
    }
    if ((asked -= dt) <= 0) { asked = PICK; order = [...all.values()].sort((a, b) => a.far - b.far); }
    for (const v of order) {
      const { s, m } = v;
      let on = !hide && !!s && drawn.length < most && v.far < FAR && !doubles(s, me, start) && Math.hypot(s.x - eye.x, Math.max(0, s.y + .3 - eye.y, eye.y - s.y - 1.55), s.z - eye.z) > LENS && !drawn.some(o => doubles(s, o));
      if (on && !v.a) {
        if (made) on = false;   /* one in each frame: on a weak computer a pigeon takes 16 ms to make */
        else { made = true; v.a = body(v.style, { scarf: () => !!v.s?.scarf }); v.a.enter(place.scene); v.reader = createReader(v.a); }
      }
      if (on) {
        if (v.bag !== s.bag) v.a.bag(v.bag = s.bag);
        mime(m, s, v.speed, dt);
        m.body.ground = Math.min(s.y, floorAt(place.world, s.x, s.z, m.body.r * .8, s.y)); m.body.grounded = s.y - m.body.ground < .05;
        /* He has shut it while nobody could see him. */
        if (v.reader.on && !s.reads && time - v.seen > 1000) v.reader.end();
        if (s.reads && !v.reader.on) { v.a.show(m, 0); v.reader.begin((time - v.took) / 1000); }
        if (v.reader.on) m.fresh = false;
        v.a.show(m, dt, place.lightAt?.(s.x, s.z) ?? 1);
        v.reader.step(dt, s.reads, m);
        over(v.a, top); v.low = v.a.low; v.seen = time; drawn.push(s);
      }
      v.on = on;
      if (v.a) { v.a.hide(!on); v.a.shadow.visible = on; }
    }
    return drawn.length;
  }

  return { all, hear, show, meet, get push() { return says; }, head, enter(p) { hear([]); place = p; } };
}
