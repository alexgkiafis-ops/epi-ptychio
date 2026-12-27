/* The others who play, as pigeons in the place where he is. They open nothing, and what stands in their way in this world does not stop them, because in theirs it may be open (the user,
   25/12/2026: «something that happens in games like that since each person has his own world»). But he bumps into them (the same day: «would like collision, except from the lobby spawn»):
   he only, and nobody else of this world, so that a stranger is never in the way of the story. And he pushes them along («cause else … they could stand in front of a door»). Everybody moves only
   himself, and his word takes half a second there and back: so whoever is pushed goes at once in the picture of the one who pushes, as fast as he does (pred). His own game hears where he is there
   and takes him to that very spot, and only when he has arrived does his own word count again: so nothing moves any more once one has stopped pushing. Whoever runs into him with all his might (want.dash) knocks him over: he flies, sits there and sees stars
   («pushing will actually be intended fun game mechanism for friends to have fun with each other»), and then has some seconds in which that cannot happen to him again. There too his own game brings
   him down where the other sees him come down. As soon as he is up, or goes somewhere by himself, or could not go along, all that is shown is his own word again, and only what lies between the two
   places fades away: never may anything wait for him to stand still first (he ran off, slid along without his legs and could be walked through: the user, the same evening). Whoever cannot be moved now, because he is in the menu, reads,
   sits or has a machine before him, is in nobody's way: one walks through him. So do two who are in each other because both have just come out of a door.
   Near a border the place behind it is drawn too (src/game/next.js, «beside»), and whoever is there is seen there: next. He stands in the scene the player is in himself, moved by shift(), but on the floor and in the light of the
   place where he really is, and his shadow lies in that place's own scene, because its ground is drawn after everything of this one that is see-through as long as only a part of it is there. All that is kept of him (trail, s, own,
   pred, hit) is in the metres of the place the player is in, always: a word is moved when it is heard, and when the player steps over himself all of it is moved once (over). So nothing changes for anybody who sees one of the two step over.
   What comes over the line is where somebody was, a few times a second. He is shown LATE ms after it, on his own clock, so that he runs evenly however unevenly the messages come. What his
   legs do in between is not sent. The whistle is worn as long as he says, and a single breath never loops: his motor (player/motor.js) is moved on here, pose by pose, as drive() would, without a floor and without walls.

     createOthers({ bang }) → {      bang({ x, z }): he has knocked somebody over there
       hear(a)                 what line.js hears: ['in', id, style, place, name, looks, deaf], ['out', id], [id, …], ['you', id], []. looks: he only looks on, from the start screen or across the border. deaf: he cannot hear the player. 'in' of somebody who is here already: he has other feathers now, another name or has crossed the border. A fresh start in the same place comes after an 'out'
       enter(place)            the player is in this place now, and whoever was with him before is not there
       beside(room) → [id…]    room: { name, place } of the place that is drawn beside his own now, or null: whoever is there is seen, and whoever was in the one before is gone: those
       over(place, room) → did it work?     he has stepped into the place that was beside his own, and the one he comes from (room) is beside him now. Nobody is gone. Else it is enter()
       show(dt, me, { eye, hide, start, step }) → how many are drawn      every frame that is drawn. me: where the player is. eye: the lens. hide: nobody is to be seen now. start: he is on
                               the start screen, where everybody has just begun: whoever stands in him is not drawn, and all around him are. step: how sharp the picture is (engine/pace.js):
                               a weak computer draws only the nearest, because each costs it 1.4 ms (25/12/2026)
       meet(m, want, dt, free) → solids for drive() (player/motor.js), or null: before every step of his. m: his motor. want: where he wants to go, and he goes slower while he pushes somebody.
                               free: he can push and be pushed. If somebody pushes him, his motor goes along
       push                    { whom, to, hard, leaves } for line.tell(): the id of the one he pushes now, or 0, where he is by now, has he just knocked him over, or let him go?
       head(id, o) → o         { x, y, z } over his head, for his words. null while he is not to be seen
       free(places)            nearest empty place on the bench, or null (seats.js)
       all                     id → { id, name, style, s: { x, y, z, … } how he stands or null, far: m from the player, on: is he drawn, low: m that his head is lower because he sits, next: is he in the place beside, walled: and behind something solid of it, as seen from the lens, … }
   */
import { Vector3 } from 'three';
import { detail } from '../engine/pace.js';
import { PIGEON_SCALE, POSES } from '../config.js';
import { cast, circle, floorAt, move, body as solid } from '../engine/physics.js';
import { shift } from '../game/next.js';
import { avatar } from '../player/avatar.js';
import { DASH, GRAVITY, GRIP, HEIGHT, RUN, act, motor, push, shove } from '../player/motor.js';
import { MOVES } from '../player/moves.js';
import { EVERY, unpack } from './line.js';
import { createReader } from './reader.js';
import { level } from '../book/lap.js';
import { free } from './seats.js';

export const LATE = 200;       /* ms: a message every EVERY, and nearly as much again for a line that stutters */
const WAIT = 20;               /* ms more to wait for a runner's next step before catching up */
const SLIDE = .08;             /* so much faster or slower than ours his clock may go, to be right again after a quick message or a slow one. Put right at once, he would hop */
const PAUSE = EVERY * 2, LEAP = 4, KEEPS = 40;   /* ms between two messages after which he stood still meanwhile, metres that nobody runs in one step: he was put there, and messages kept while nobody looks */
const MOST = { sharp: 6, normal: 6, low: 4 }, FAR = 60;   /* so many are drawn, and nobody further away than this: there he is a dot */
const STOPPED = 1000, LOST = 1500, SILENT = 450;   /* ms: a clock that is so much behind has stood still, because the computer slept. After so long without a word nobody pushes any more: his line is dead. And whoever moves is never silent so long: his line has stopped for a moment, and his legs do not run on the spot */
const WALKS = 1.2, STANDS = .6, HOP = .5, LOW = .7;   /* m/s from which on somebody is seen to walk, whatever his word says of his legs, and below which he stands again. m in one picture that nobody runs: his line has stopped for a moment, and he catches up. m over the ground, as high as one jumps */
const INSIDE = .6, LENS = .42, PICK = .5;   /* metres between two who stand in each other. Metres from the lens to him, from his feet to his head: nearer it is in him, and sees nothing else. Seconds until it is asked again who is nearest */
const WIDE = .3, TALL = 1.6, DEEP = .12, HIGH = 2.2;   /* m: how wide and tall he is for whoever bumps into him, how far in him one is no more outside, and how far over him it is another floor */
const PUSH = 3.4, TOUCHES = .06, STRAIGHT = .5, NEAR = 3;   /* m/s of both while one pushes the other. m between them. How straight one has to go at him (a cosine). m between them, by the word of the other, beyond which he cannot mean it: he is somewhere else by now */
const THROWN = 5.5, UP = 4.4, SITS = .6, DOWN = 1, WORD = .6, SAFE = 4500, TELLS = 250;   /* a knock: m/s along the ground and upwards, s that he sees stars, that this is shown before his own word of it has to come, and that it may be late. ms in which he cannot be knocked over once more, and that it is said */
const BEND = .3, REACH = 7, HARDEST = RUN * DASH;   /* s in which his flight is bent to where he really comes down. m that he may have run on, in his own game, since he was hit in the other's, and the m/s with which he is brought down at the right spot all the same: no more than he sprints himself */
/** m/s upwards for whoever is knocked over, up m over the floor already: he never gets higher than he jumps by himself. So nobody is thrown to where he could not go: over a gate that is shut, or out of the land. */
const lift = up => Math.min(UP, Math.sqrt(Math.max(0, 2 * GRAVITY * (HEIGHT - up))));
const AWAY = 2.8;   /* m between where one pushes him and his own newest word: he does not go along, and one pushes nothing but his picture */
const STUCK = .4, LEAVES = 700, PULL = 8, THERE = .04;  /* s that one pushes somebody against a wall until one is let through. ms that it is said where one has left him, how quickly he makes up for what he is behind, and m that are no difference */
const CALM = .3, OWN = .5, WAITS = 1.8, HOME = 5, QUICK = 4, FARTHEST = 7;   /* s that he has to stand there, and s after the last push: from then on he may have gone somewhere by himself, and by then he has to be where he was left. Then his own word counts, and what is still between fades away: so quickly, and with so many m/s at most, or more if it is far. Further than that he is simply there */
const SEATS = ['seat', 'sat', 'nap', 'doze', 'blow'], CHAIR = .3;   /* in the class everybody has the same chair, each in his own world: there too only one is drawn */
const HERE = { x: 0, y: 0, z: 0 };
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
  m.whistle = !!s.whistle;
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
      if (loop || parts.length === 1 && d.name !== 'blow') d.pose = 0; else if (d.part + 1 < parts.length) { d.part++; d.pose = 0; } else d.pose = n - 1;
    }
  }
  m.pose = pose; m.fresh = true;
}

const crown = new Vector3();
/** The words stand .07 m over the name (mates.js uses low). On his feet they stay still as he runs. Sitting, he leans over the book
    and looks up again without moving his hips, so ask the head itself. Leave room for the back of it when he looks down. */
export function above(a, o) {
  const p = a.root.position, rig = a.model;
  a.low = 0;
  if (rig.joints.hips.position.y < .65) {
    const tip = rig.crown(crown);
    a.low = 1.88 - ((crown.y + .2 * (1 - Math.cos(tip))) * PIGEON_SCALE + .17);
  }
  o.x = p.x; o.y = p.y + 1.95 - a.low; o.z = p.z;
  return o;
}

export function createOthers({ now = () => performance.now(), body = avatar, bang = () => {} } = {}) {
  const all = new Map();
  const top = { x: 0, y: 0, z: 0 };
  let here = HERE, place = null, next = null, order = [], asked = 0;   /* here: where the player stands. next: { name, place, by } of the place that is drawn beside this one, or null. by: what is added to a point of it to have it in the metres of this one. order: the nearest first */
  const drop = v => { v.reader?.end(); v.a?.free(); all.delete(v.id); order = order.filter(o => o !== v); };

  function hear([what, id, ...more]) {
    if (what === 'you') { my = id; return; }
    if (what === undefined) { for (const v of [...all.values()]) drop(v); return; }
    if (what === 'in' && more[3]) what = 'out';
    if (what === 'in' || what === 'out') {
      const was = all.get(id);
      if (was && what === 'in') { const to = !!next && more[1] === next.name; if (to !== was.next) { was.next = to; was.walled = false; } was.name = more[2] ?? ''; if (was.style !== more[0]) { was.style = more[0]; was.a?.paint(was.style); } return; }
      if (was) drop(was);
      if (what === 'in') { all.set(id, { id, next: !!next && more[1] === next.name, walled: false, style: more[0], name: more[2] ?? '', trail: [], off: null, lag: null, s: null, on: false, firm: false, shoved: false, pred: null, up: 0, wall: circle(0, 0, WIDE, 0, 1, { tag: 'player', cam: false }), m: motor(0, 0), a: null, reader: null, speed: 0, far: Infinity, took: -Infinity, seen: -Infinity, heard: 0, hit: null, went: false, hurts: false, walks: false, turned: 0, own: null }); asked = 0; }
      return;
    }
    const v = all.get(what);
    if (!v) return;
    const s = unpack([id, ...more]); if (!s) return;
    const off = now() - s.t, last = v.trail.at(-1);
    if (v.next) for (const p of [s, s.to]) if (p) moved(p, next.by);
    /* The quickest message says how far apart the two clocks are. A little is forgotten each time, for a line that has become slower. */
    v.off = v.off === null || off > v.off + STOPPED ? off : Math.min(off, v.off + 1); v.heard = now();
    if (last && s.t <= last.t) return;
    v.trail.push(s);
    if (s.hard && s.whom === my) v.hit = s;   /* said for a moment only: when his line has stuttered, the word that it is over comes in the same breath */
    if (v.trail.length > KEEPS) v.trail.shift();
  }

  const moved = (p, d) => { p.x += d.x; p.z += d.z; if (p.y !== undefined) p.y += d.y; if (p.ground !== undefined) p.ground += d.y; };
  const door = (room, to) => room && { name: room.name, place: room.place, by: shift(room.place.scene, to.scene) };
  function beside(room) {
    const gone = [...all.values()].filter(v => v.next && room?.name !== next.name);
    gone.forEach(drop); next = door(room, place);
    return gone.map(v => v.id);
  }
  function over(to, room) {
    if (!next || next.place !== to) return false;
    /* What is kept of one is often the same thing under two names (between() gives a piece of the trail as it is): each is moved once. */
    const { by } = next, d = { x: -by.x, y: -by.y, z: -by.z }, points = new Set([spot, knocked?.to]);
    for (const v of all.values()) {
      for (const p of [...v.trail, v.s, v.own, v.pred, v.hit]) if (p) points.add(p).add(p.to);
      v.m.body.ground += d.y; v.next = !v.next; v.walled = false;
      /* A pigeon that enters a scene ends what it is in the middle of, and he goes on with it. */
      if (v.a) { const { doing } = v.m; v.m.doing = null; v.a.enter(to.scene); v.m.doing = doing; }
    }
    for (const p of points) if (p) moved(p, d);
    place = to; next = door(room, to);
    return true;
  }

  /** Is s in the other, so that only one of them is drawn? Everywhere else both are, however they stand. */
  function doubles(s, o, start = false) {
    const d = Math.hypot(o.x - s.x, o.z - s.z);
    return Math.abs(o.y - s.y) < 1 && (d < CHAIR && SEATS.includes(s.doing) || start && d < INSIDE);
  }

  /** Somebody who is not where his own word says. x, y, z: where he is seen. He is pushed (at: when last), or has been knocked over (fly, until then at least; told: his own word speaks of it),
      or his own word counts again (over) and dx, dy, dz is what is left between the two (gone: measured already). */
  const guess = s => Object.assign(solid(s.x, s.y, s.z, WIDE, TALL), { stuck: 0, calm: 0, at: 0, fly: false, bends: null, over: false, gone: false, dx: 0, dy: 0, dz: 0 });
  /** One step of whoever has been knocked over here, as it goes in his own game (drive() with «hurt»): through the air, and then he slides a little. */
  function flies(p, dt) {
    const u = Math.hypot(p.vx, p.vz), f = p.down && u ? Math.max(0, u - GRIP * dt) / u : 1;
    p.vx *= f; p.vz *= f; move(place.world, p, dt, GRAVITY); p.down ||= p.grounded;
  }
  /** Where he will lie: his own game brings him down there. */
  function lands(p) { const q = { ...p, touching: [] }; for (let i = 0; i < 180 && !(q.down && !q.vx && !q.vz); i++) flies(q, 1 / 60); return { x: q.x, z: q.z }; }
  /** Somebody at b, thrown that way (x, z) with v m/s. */
  const thrown = (b, x, z, v) => Object.assign(solid(b.x, b.y, b.z, b.r, b.h), { vx: x * v, vz: z * v, vy: lift(b.y - b.ground), grounded: false, down: false });
  /** With how many m/s that way (x, z) he comes to lie nearest to the spot. It is tried out over the ground that is really there: off an edge he flies longer than on the flat, and by a formula he shot over all the ramps of the hill. */
  function aims(b, x, z, to) {
    let best = 0, miss = Infinity;
    const tries = v => { if (v < 0 || v > HARDEST) return; const q = lands(thrown(b, x, z, v)), d = Math.hypot(q.x - to.x, q.z - to.z); if (d < miss - .01) { miss = d; best = v; } };
    for (let v = 0; v <= HARDEST; v++) tries(v); for (const d of [.5, .25, .12]) { const v = best; tries(v - d); tries(v + d); }
    return best;
  }

  /** Both push each other, and only one of them can be right: else each pushes a picture of the other before him, and in truth they get further and further apart. Both games know who it is by where they stand, so that
      it is not always the same of two friends. */
  const wins = (v, w, b) => { const k = (w.x - b.x) * .8 + (w.z - b.z) * .6; return Math.abs(k) > .2 ? k > 0 : my < v.id; };
  const walls = [], along = { x: 0, z: 0, hard: false };
  const says = { whom: 0, to: null, hard: false, leaves: false }, spot = { x: 0, z: 0 };
  let my = 0, held = null, left = null, knocked = null, safe = 0, met = -Infinity, steps = false;   /* met: when he went his last step. steps: has he gone one since the last picture? Not in the menu, and not while he reads. held: the one he pushes. left, knocked: { v, until } the one he has just let go, or knocked over. safe: until then nobody knocks him over */
  function meet(m, want, dt, free = true) {
    const b = m.body, asked = Math.hypot(want.x, want.z), time = now();
    if (time - met > LEAVES) { held = left = knocked = null; for (const v of all.values()) v.hit = null; }   /* the menu was open: whom he pushed then has long gone on */
    met = time; steps = true;
    const was = held;
    walls.length = 0; held = null;
    for (const v of all.values()) {
      const { s, wall: w } = v;
      v.shoved = false;
      if (!free) v.hit = null;   /* he is busy: it does not strike him later either */
      /* Whoever is not seen is in nobody's way either. And who is next door is thin air: how far one pushes him and where he falls is worked out over the floor and the walls of one's own place, and a few steps
         behind the border there are none of the other. But if it was he who pushed, and one of the two has stepped over since, his word still counts (pushed): in his picture it has happened. */
      if (v.next || !v.on || v.extra || !s.free || !free || v.pred?.fly) { v.firm = false; continue; }
      const dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz), out = b.r + WIDE;   /* d is nothing in a corner into which both have run: taken for «far apart» it threw one of them through the wall */
      if (d < out - DEEP && Math.abs(s.y - b.y) < HIGH) v.firm = false; else if (d > out + TOUCHES) v.firm = true;
      if (!v.firm) continue;
      if (asked > .1 && d <= out + TOUCHES && Math.abs(s.y - b.y) < 1 && dx * want.x + dz * want.z > STRAIGHT * d * asked) {
        /* He goes before him the way he runs, and not the way they touch: so he does not slip off to the side. */
        const p = v.pred ??= guess(s), x = p.x, z = p.z;
        if (want.dash && m.hurry > .5 && time > v.up) {
          Object.assign(p, { fly: true, down: false, told: false, over: false, gone: false, until: time + DOWN * 1000, vx: want.x / asked * THROWN, vz: want.z / asked * THROWN, vy: lift(s.y - v.m.body.ground), grounded: false, bends: null }); p.to = lands(p);
          v.up = time + SAFE; v.firm = false; m.hurry = 0; knocked = { v, until: time + TELLS, to: p.to }; bang({ x: s.x, z: s.z });
          continue;
        }
        const word = v.trail.at(-1);
        if (Math.hypot(p.x - word.x, p.z - word.z) > AWAY) { v.firm = p.gone = false; p.over = true; continue; }
        if (word.whom === my && my && !word.leaves && !word.hard && time - v.heard < LOST && !wins(v, word, b)) { if (!p.over) { p.over = true; p.gone = false; } }
        else {
          p.vx = want.x * PUSH; p.vz = want.z * PUSH;
          move(place.world, p, dt, 20);
          p.stuck = (p.x - x) * want.x + (p.z - z) * want.z < .3 * PUSH * dt * asked * asked ? p.stuck + dt : 0;
          if (p.stuck > STUCK) { v.firm = false; continue; }
          v.shoved = true; held = v; p.at = time; v.s = { ...s, x: p.x, y: p.y, z: p.z };
        }
      }
      /* He stops whoever goes towards him, and nobody else: he ran into somebody who stood there and took him along at his own speed, without a step of his legs. Whoever is to be moved hears it in his word (pushed). */
      if (dx * (want.x * RUN + b.vx) + dz * (want.z * RUN + b.vz) <= 0) continue;
      w.x = v.s.x; w.z = v.s.z; w.x0 = w.x - WIDE; w.x1 = w.x + WIDE; w.z0 = w.z - WIDE; w.z1 = w.z + WIDE; w.y0 = v.s.y; w.y1 = w.y0 + TALL;
      walls.push(w);
    }
    if (held) { want.x *= PUSH / RUN; want.z *= PUSH / RUN; want.dash = false; }
    if (was && was !== held && was.pred) left = { v: was, until: time + LEAVES };
    if (knocked && time > knocked.until) knocked = null;
    if (left && (time > left.until || left.v === held)) left = null;
    const it = knocked?.v ?? held ?? left?.v ?? null;
    says.whom = it?.pred ? it.id : 0; says.hard = !!knocked; says.leaves = !knocked && !held && !!left; says.to = says.whom ? Object.assign(spot, knocked?.to ?? { x: it.pred.x, z: it.pred.z }) : null;
    const by = free ? pushed(b, time, asked > .1) : null;
    if (by?.hard) { push(m, by.x, lift(b.y - b.ground), by.z); act(m, 'hurt', { secs: SITS }); safe = time + SAFE; } else if (by) shove(m, by.x, by.z);
    return walls.length ? walls : null;
  }
  /** How fast somebody pushes him now, or knocks him over (hard), and which way, in m/s. Or null. goes: he wants to go somewhere himself. What counts is the newest word of them, and not where they are drawn: he is to feel it soon. */
  function pushed(b, time, goes) {
    let x = 0, z = 0, n = 0;
    along.hard = false;
    for (const v of all.values()) {
      const s = v.trail.at(-1), h = v.hit;
      v.hit = null;
      if (h && time >= safe && Math.abs(h.y - b.y) <= 1.5 && Math.hypot(h.x - b.x, h.z - b.z) <= REACH) {
        /* To where the other sees him lie. If that is right beside the other it is no such spot: a page that is still open from before 25/12/2026 says where he stood. */
        const old = Math.hypot(h.to.x - h.x, h.to.z - h.z) < 1, dx = old ? Math.sin(h.yaw) : h.to.x - b.x, dz = old ? Math.cos(h.yaw) : h.to.z - b.z, far = Math.hypot(dx, dz) || 1, v = old ? THROWN : aims(b, dx / far, dz / far, h.to);
        along.x = dx / far * v; along.z = dz / far * v; along.hard = true;
        return along;
      }
      if (!my || s?.whom !== my || time - v.heard > LOST || Math.abs(s.y - b.y) > 1.5 || Math.hypot(s.x - b.x, s.z - b.z) > NEAR) continue;
      const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
      if (s.hard || v === held) continue;   /* held: he pushes that one himself, and is the stronger */
      /* To where the other has him, and on from there for as long as his word is old. Let go, to that very spot, unless he goes away himself: then that is over, also when he stands again. */
      if (!s.leaves) v.went = false; else if (v.went ||= goes) continue;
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
    return v?.on && v.a && !v.walled ? above(v.a, o) : null;
  }

  /** Where he is and what he does while he has been pushed or knocked over here and his own game does not say so yet. s: his own word. */
  function sent(v, s, dt, time) {
    const p = v.pred, held = { ...s, x: p.x, y: p.y, z: p.z };
    if (v.shoved) { p.fly = p.over = p.gone = false; p.calm = 0; return { ...held, act: 'reel' }; }
    if (p.fly) {
      const more = (p.until - time) / 1000, w = v.trail.at(-1); p.told ||= s.doing === 'hurt'; if (dt > 0) flies(p, dt);
      /* The first word of his that he flies says where he really was when he was hit. His own game throws him from there to that spot as well as it can: where he then comes down is worked out here in the same way, and the rest
         of his flight goes there. Only as long as he is in the air: once he sits he stays there until he is up, and then he walks to where he really is. On a slow line he shot along the ground on his bottom. */
      if (!p.bends && !p.down && w.doing === 'hurt') { const b = solid(w.x, w.y, w.z, WIDE, TALL), dx = p.to.x - b.x, dz = p.to.z - b.z, far = Math.hypot(dx, dz) || 1, end = lands(thrown(b, dx / far, dz / far, aims(b, dx / far, dz / far, p.to))); p.bends = { secs: BEND, x: (end.x - p.to.x) / BEND, z: (end.z - p.to.z) / BEND }; }
      if (p.bends?.secs > 0 && !p.down) { const t = Math.min(dt, p.bends.secs); p.bends.secs -= t; p.x += p.bends.x * t; p.z += p.bends.z * t; }
      if (more > 0 || more > -WAITS && (p.told ? s.doing === 'hurt' : more > -WORD)) return { ...held, x: p.x, y: p.y, z: p.z, act: 'idle', doing: 'hurt', part: p.down ? Math.max(2, s.doing === 'hurt' ? s.part : 0) : 0 };
      p.fly = false; p.over = true;
    } else if (!p.over) {
      const since = (time - p.at) / 1000; p.calm = Math.hypot(s.x - p.x, s.z - p.z) < THERE ? p.calm + dt : 0;
      p.over = !s.free || since > .1 && (p.calm > CALM || since > OWN && ['run', 'jump'].includes(s.act) || since > WAITS);   /* not free: his menu is open or he is busy, and there nobody moves him */
      if (!p.over) return { ...held, act: since < .1 ? 'reel' : s.act === 'reel' ? 'idle' : s.act };   /* he does not touch her in every single picture while he pushes her, and she staggers all the same */
    }
    /* His own word again, in everything. What is still between fades away, however fast he goes meanwhile. */
    if (!p.gone) { p.gone = true; p.dx = p.x - s.x; p.dy = p.y - s.y; p.dz = p.z - s.z; }
    const d = Math.hypot(p.dx, p.dy, p.dz), k = d > FARTHEST ? 0 : Math.max(0, 1 - Math.min(Math.max(QUICK, d * 1.5), Math.max(.1, d * HOME)) * dt / (d || 1));
    p.dx *= k; p.dy *= Math.min(k, Math.max(0, 1 - 10 * dt)); p.dz *= k;
    if (d * k < .005) { v.pred = null; return s; }
    p.x = s.x + p.dx; p.y = s.y + p.dy; p.z = s.z + p.dz;
    return { ...s, x: p.x, y: p.y, z: p.z };
  }

  /** Is he behind a wall of the place beside? The names and the words ask the walls of the player's own place themselves, and know of no other. */
  function hidden(eye, s, world = next.place.world, by = next.by) {
    const dx = s.x - eye.x, dy = s.y + 1.3 - eye.y, dz = s.z - eye.z, d = Math.hypot(dx, dy, dz) || 1;
    return cast(world, eye.x - by.x, eye.y - by.y, eye.z - by.z, dx / d, dy / d, dz / d, d, 0) < d - .4;
  }

  function show(dt, me, { eye, hide = false, start = false, step = 'sharp' }) {
    here = me;
    if (!all.size || !place) return 0;
    const time = now(), drawn = [], usual = MOST[step] ?? MOST.normal, reach = step === 'low' ? 1 : detail.reach, most = Math.round(usual * reach);
    let made = false;
    for (const v of all.values()) {
      const to = v.off + LATE, slip = dt * 1000 * SLIDE;
      v.lag = v.lag === null || Math.abs(to - v.lag) > STOPPED ? to : v.lag + Math.max(-slip, Math.min(slip, to - v.lag));
      /* Across the border we can only watch him. If a step is a frame late let his clock wait too, or he takes two together
         (27/12/2026, two crossing the bridge on a slow line). On our side he can push us and the two clocks must agree. */
      const last = v.trail.at(-1);
      if (v.next && v.trail.length > 1 && last.act === 'run' && time - v.lag > last.t && v.lag < to + WAIT) v.lag = Math.min(time - last.t, to + WAIT);
      const was = v.s; let s = v.trail.length ? between(v.trail, time - v.lag) : null;
      /* Not a word of somebody who was on his way: he stands, and if that was in mid air he comes down first. From no higher than one jumps: what he runs over may be there in his world only. And nobody hangs there with his stars for minutes because his line has died. */
      const still = time - v.heard - SILENT, up = s ? s.y - v.m.body.ground : 0;
      if (s && still > 0 && (s.doing ? s.doing === 'hurt' && still > LOST : !['idle', 'frozen', 'thaw'].includes(s.act))) s = { ...s, act: 'idle', doing: null, y: up > 0 && up < LOW ? s.y - up * Math.min(1, still / 150) : s.y };
      if (s) { if (s.doing === 'hurt' && !v.hurts) v.up = Math.max(v.up, time + SAFE); v.hurts = s.doing === 'hurt'; }   /* whoever it was: his own game lets nobody else do it now */
      if (!steps) v.shoved = false;
      /* His line has stopped for a moment, and now all of it comes at once: he runs there, quickly, and does not hop. */
      if (s && was && v.own && dt > 0) {
        const d = Math.hypot(s.x - v.own.x, s.z - v.own.z);
        if (d > HOP && d < LEAP && d > dt * 12) { if (!v.pred) Object.assign(v.pred = guess(was), { over: true }); else if (v.pred.over) v.pred.gone = false; }
      }
      v.own = s;
      if (s && v.pred) s = sent(v, s, dt, time);
      /* A delayed position on a moving floor describes a place on it. Let its owner find that place
         in this picture without ever changing the trail. The same feet count for the next push. */
      if (s && !v.pred?.fly) {
        const world = v.next ? next.place.world : place.world;
        if (world.passenger) {
          const by = v.next ? next.by : HERE;
          const q = world.passenger({ ...s, x: s.x - by.x, y: s.y - by.y, z: s.z - by.z });
          if (q.riding) { moved(q, by); s = q; }
        }
      }
      v.s = s;
      if (!s) continue;
      const gone = was ? Math.hypot(s.x - was.x, s.z - was.z) : 0;
      if (dt > 0) v.speed += ((gone > LEAP ? 0 : gone / dt) - v.speed) * (1 - Math.exp(-dt * 10));
      /* Whoever goes over the ground walks, and nobody slides along like a statue, whatever the reason (the user, 25/12/2026: «moving without walk animation»). And on the way back to where he really is he looks where he goes. */
      const goes = dt > 0 && gone < LEAP ? gone / dt : 0; v.walks = goes > STANDS && (v.walks || v.speed > WALKS);
      const legs = !s.riding && v.walks && s.act === 'idle' && !s.doing && s.y - v.m.body.ground < LOW, back = goes > WALKS && (legs || s.act === 'run' && !!v.pred?.over);
      v.turned += ((back ? turn(s.yaw, Math.atan2(s.x - was.x, s.z - was.z)) : 0) - v.turned) * (1 - Math.exp(-dt * 14));
      if (legs || Math.abs(v.turned) > .01) v.s = { ...s, yaw: s.yaw + v.turned, ...legs && { act: 'run' } };
      v.far = Math.hypot(s.x - me.x, s.y - me.y, s.z - me.z);
      if (s.reads !== !!was?.reads) v.took = was ? time : -Infinity;   /* when he took his book out. Whoever has it already when one comes sits there */
    }
    const pick = (asked -= dt) <= 0;
    if (pick) {
      asked = PICK; order = [...all.values()].sort((a, b) => a.far - b.far);
      for (const v of all.values()) v.walled = v.next && !!v.s && v.far < FAR * reach && hidden(eye, v.s);
    }
    for (const v of order) {
      const { s, m } = v;
      /* The extra pigeons are scenery. The same nearest six can still be pushed. */
      v.extra = drawn.length >= usual || v.far >= FAR;
      let on = !hide && !!s && drawn.length < most && v.far < FAR * reach && !doubles(s, me, start) && Math.hypot(s.x - eye.x, Math.max(0, s.y + .3 - eye.y, eye.y - s.y - 1.55), s.z - eye.z) > LENS && !drawn.some(o => doubles(s, o));
      if (on && v.extra) {
        if (pick || v.behind === undefined) v.behind = hidden(eye, s, place.world, HERE);
        on = !v.behind && !v.walled;
      }
      if (on && !v.a) {
        if (made) on = false;   /* one in each frame: on a weak computer a pigeon takes 16 ms to make */
        else { made = true; v.a = body(v.style, { scarf: () => !!v.s?.scarf }); v.a.enter(place.scene); v.reader = createReader(v.a); }
      }
      if (on) {
        if (v.bag !== s.bag) v.a.bag(v.bag = s.bag);
        mime(m, s, v.speed, dt);
        const at = v.next ? next.place : place, by = v.next ? next.by : HERE, x = s.x - by.x, z = s.z - by.z;   /* where he is in the metres of his own place */
        m.body.ground = Math.min(s.y, floorAt(at.world, x, z, m.body.r * .8, s.y - by.y) + by.y); m.body.grounded = s.y - m.body.ground < .05; m.body.under = s.under === undefined ? undefined : s.under + by.y;
        /* He has shut it while nobody could see him, or he runs off already: he has cut the film short. */
        if (v.reader.on && !s.reads && (time - v.seen > 1000 || v.walks || s.act === 'jump')) v.reader.end();
        if (s.reads && !v.reader.on) { v.a.show(m, 0); v.reader.begin((time - v.took) / 1000, !SEATS.includes(s.doing) && !v.next && !level(place.world, { body: m.body, yaw: m.yaw, act: 'idle' })); }
        if (v.reader.on || v.far >= FAR && v.on && m.pose % 2) m.fresh = false;
        v.a.show(m, dt, at.lightAt?.(x, z) ?? 1);
        const { shadow } = v.a; if (shadow.parent !== at.scene) at.scene.add(shadow); if (v.next) shadow.position.set(shadow.position.x - by.x, shadow.position.y - by.y, shadow.position.z - by.z);
        v.reader.step(dt, s.reads, m);
        above(v.a, top); v.low = v.a.low; v.seen = time; drawn.push(s);
      }
      v.on = on;
      if (v.a) { v.a.hide(!on); v.a.shadow.visible = on; }
    }
    steps = false;
    return drawn.length;
  }

  return { all, hear, show, meet, get push() { return says; }, head, free: (places, me = here) => free(places, me, all), beside, over, enter(p) { hear([]); place = p; next = null; } };
}
