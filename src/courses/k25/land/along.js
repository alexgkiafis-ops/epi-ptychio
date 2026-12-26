/* Feet on the rails of track.js, without a picture. The motor still takes every step. We keep the edge, never
   the distance he ought to have run by now: a wall stops him, and two pieces that almost touch cannot exchange him.
     createRunner(net, turn)   turn(disc) when he takes the round
       drive(m, want, dt, hand) → what the motor should do instead. hand: the stick on the glass, independent of the camera
       on   on the line     waiting   stopped there     led   going round by himself     light   the edge he has chosen
       round(disc)   E     pointed(x, z) → a tap for main.js, or null. Only following it sets him off, never hovering.
   A step below means one whole edge and which way along it (+1 as the word is written, −1 on the way back).
   A choice is made once, just before the points. Even the far side of a round is then straight ahead. */
import { DASH, RUN } from '../../../player/motor.js';
import { closest, point, TRACK } from './track.js';

const SAME = Math.cos(.5), ACROSS = .25, FLASH = .08, THERE = .025;
const dot = (a, b) => a.x * b.x + a.y * b.y;
const facing = (edge, dir) => ({ edge, dir, from: dir > 0 ? edge.from : edge.to, to: dir > 0 ? edge.to : edge.from });
const end = (e, dir) => dir > 0 ? e.length : 0;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createRunner(net, turn) {
  const { nodes, world, page, s } = net, edges = net.edges.filter(e => e.part !== 'none'), lead = edges[0];
  const points = nodes.map(() => ({ out: [], back: [] }));
  for (const e of edges) { points[e.from].out.push(facing(e, 1)); points[e.to].back.push(facing(e, -1)); }
  for (const d of net.discs) points[d.n].disc = d;
  /* The first inches of a fork point the same way. Look as far as the branch itself. On a round
     only the outgoing arm is a choice: taking the other one would spell the word backwards. */
  for (const j of points) {
    j.fork = !j.disc && (j.out.length > 1 || j.back.length > 1);
    j.ways = [...j.out, ...j.back].filter(a => !(j.disc && a.edge.part === 'round' && a.dir < 0));
    for (const a of j.ways) {
      const e = a.edge, p = nodes[a.from], q = e.part === 'round' ? point(e.pts, end(e, -a.dir) + a.dir * TRACK.disc * s) : nodes[a.to], l = distance(p, q);
      a.x = (q.x - p.x) / l; a.y = (q.y - p.y) / l;
    }
  }
  const nearest = p => {
    let best = null;
    for (const edge of edges) { const q = closest(edge.pts, p.x, p.y); if (!best || q.d < best.d) best = { edge, ...q }; }
    return best;
  };
  const branch = (n, v) => {
    let best, score = .18;
    for (const a of points[n].ways) {
      const k = dot(a, v);
      if (k > score + .001) { best = a; score = k; }
      else if (Math.abs(k - score) < .001) best = null;   /* squarely between two branches: ask */
    }
    return best;
  };

  /* held is the original push, not the last sample: a thumb can drift slowly into a new direction.
     dir zero waits even under a held key. auto finishes one round, trip follows a particular tap. */
  let edge = null, dir = 0, held = null, across = 0, auto = false, choice = null, flash = 0, trip = null, last = null;
  const clear = () => { edge = held = choice = trip = null; dir = across = flash = 0; auto = false; };
  const pick = a => { choice = a; flash = a.edge.part === 'round' || a.edge.part === 'fork' ? FLASH : 0; };
  const arrive = (m, n) => {
    dir = 0; auto = false; trip = null;
    const j = points[n];
    if (j.disc) {
      const a = j.out.find(o => o.edge.part === 'round'), p = world(a.x, a.y);
      m.facing = Math.atan2(p.x - net.x, p.z - net.z);
    }
  };
  const start = a => {
    edge = a.edge; dir = a.dir; choice = null;
    const d = points[a.from].disc;
    if (d && edge.part === 'round' && dir > 0) { auto = true; turn(d); }
  };

  /* A tap names an edge. Find it from here by going back as far as necessary, then forward.
     In particular, change branches at their fork, never by running backwards from their meeting.
     A round in this search is finite: each point is visited once in each direction. */
  function path(here, to) {
    if (here.edge === to.edge) return [facing(to.edge, Math.sign(to.s - here.s) || 1)];
    const queue = [[facing(here.edge, 1)], [facing(here.edge, -1)]], seen = new Set();
    for (const way of queue) {
      const { to: n, dir } = way.at(-1), key = (n + 1) * dir;
      if (seen.has(key)) continue;
      seen.add(key);
      const j = points[n];
      for (const a of dir < 0 ? j.ways : j.out) {
        if (a.edge === to.edge) return [...way, a];
        if (a.edge !== way.at(-1).edge) queue.push([...way, a]);
      }
    }
    return null;
  }
  function tap(to, m) {
    const p = page(m.body.x, m.body.z);
    /* After coming home the last edge still points into the disc. Tapping the same plate
       again means another forward round, even if the shorter way to it is backwards. */
    const d = net.discs.find(o => distance(o, p) < THERE);
    const from = d ? points[d.n].back.find(a => a.edge.part !== 'round').edge : edge;
    const here = from ? { edge: from, ...closest(from.pts, p.x, p.y) } : nearest(p);
    const way = path(here, to);
    if (!way) return;
    clear(); edge = here.edge; dir = way.shift().dir;
    trip = { way, to };
  }
  function pointed(x, z) {
    const p = page(x, z), to = nearest(p);
    const visit = goal => ({ x: net.x, z: net.z, points: edge ? [] : undefined, spots: [], along: m => tap(goal, m) });
    if (to.d < .8 * s + .18 || p.x < 0 && p.x > -1.3 * s && Math.abs(p.y) < .7) return visit(to);
    /* A thumb can also land in the middle of a round. Start at its outgoing arm, so a fork
       on the far side still waits for him. A tap right on a branch won above. */
    for (const d of net.discs) {
      const a = points[d.n].out.find(o => o.edge.part === 'round'), q = nodes[a.to];
      if (p.y > d.y + TRACK.disc * s && p.y < q.y && Math.abs(p.x - d.x) < Math.abs(q.x - d.x) + .5 * s) return visit({ edge: a.edge, s: 0 });
    }
    return null;
  }
  function round(d) {
    const key = held; clear(); held = key;
    const j = points[d.n];
    edge = j.back.find(a => a.edge.part !== 'round').edge; dir = 1;
    pick(j.out.find(a => a.edge.part === 'round'));
  }

  /* Point his momentum along the rail, and shorten only the last stride to the points. The motor
     supplies acceleration, gait, the turn of his head and all contact with the ground. */
  function run(m, want, dt, at, until, onward) {
    /* Never add the extra pace to a full sprint carried in from the yard. */
    const b = m.body, pace = edge.ring === null ? 1 : 1 + .22 * (1 - m.hurry), dash = edge.ring === null && want.dash;
    const speed = RUN * m.rate * pace * (1 + (DASH - 1) * Math.max(m.hurry, dash ? 1 : 0));
    /* Across a plain joint aim a stride ahead on the next piece: no braking at every sleeper. */
    /* At low frame rates even a sprint must leave at least one footprint on every little plate. */
    const stride = Math.max(.001, dt * speed), step = Math.min(stride, 1.5 * s), left = Math.abs(until - at);
    const q = onward && step > left ? point(onward.pts, end(onward, -dir) + dir * Math.min(onward.length, step - left)) : point(edge.pts, at + dir * Math.min(step, left)), w = world(q.x, q.y);
    const dx = w.x - b.x, dz = w.z - b.z, l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l, k = Math.min(1, l / stride);
    const v = Math.max(0, Math.min(k * speed, x * b.vx + z * b.vz));
    b.vx = v * x; b.vz = v * z;
    return { x: x * k, z: z * k, pace, dash };
  }

  function drive(m, want, dt, hand) {
    const b = m.body, p = page(b.x, b.z), amount = Math.hypot(want.x, want.z), push = amount > .1;
    let foot = edge && closest(edge.pts, p.x, p.y);
    if (last && last !== m || foot?.d > 1.3) { clear(); foot = null; }
    last = m;
    if (want.jump || want.walking || m.flight || !b.grounded || m.frozen || m.reel > 0) { clear(); return want; }
    let v = push && page(net.x + want.x / amount, net.z + want.z / amount);
    if (!edge) {
      /* Only the > takes him at speed. Across the yard he can run right over a sleeper. */
      const mark = p.x > -1.13 * s && p.x < .06 && Math.abs(p.y) < .58 * s;
      if (mark && (push ? v.x > .65 : m.speed < .2)) edge = lead;
      else if (!push && m.speed < .2) {
        const q = nearest(p);
        if (q.d < .51 * s && !(q.edge.part === 'out' && q.s > q.edge.length - .3)) edge = q.edge;
      }
      if (!edge) return want;
    }
    const at = (foot ?? closest(edge.pts, p.x, p.y)).s, t = point(edge.pts, at);
    const near = at < edge.length / 2 ? edge.from : edge.to, j = points[near], d = distance(p, nodes[near]);
    const stick = hand ?? v, fresh = push && (!held || dot(held, stick) < SAME);
    const stop = () => { b.vx = b.vz = 0; return { x: 0, z: 0 }; };
    if (!push) { held = null; across = 0; if (!auto && !trip && !choice) dir = 0; }
    if (fresh) {
      held = stick; across = flash = 0; auto = false; trip = choice = null;
      /* During a change of picture, a new push belongs to what he sees right now. */
      if (hand?.yaw !== undefined) {
        const c = Math.cos(hand.yaw), k = Math.sin(hand.yaw);
        v = page(net.x - hand.x * c - hand.y * k, net.z + hand.x * k - hand.y * c);
      }
      const a = d < (j.disc ? .95 : 1.05) * s && (j.fork || j.disc) && branch(near, v);
      const along = v.x * t.dx + v.y * t.dy;
      if (a && (a.edge !== edge || d < THERE)) {
        pick(a); dir = near === edge.to ? 1 : -1;
      } else if (Math.abs(along) > .42) dir = Math.sign(along);
      else { dir = 0; across = dt; }
    } else if (across > 0) across += dt;
    if (across >= ACROSS - 1e-8) { clear(); return want; }
    if (!dir) return stop();

    /* Stop at a tapped piece. A tap on the round itself runs on to the disc, or to the
       first unanswered fork. E and a single push towards the round do just the same. */
    if (trip && !trip.way.length && edge === trip.to.edge) {
      if (edge.ring !== null) { trip = null; auto = true; }
      else if ((trip.to.s - at) * dir < THERE) {
        trip = null; dir = 0;
        if (edge.to === net.end && at > edge.length - THERE) clear();
        return stop();
      }
      else return run(m, want, dt, at, trip.to.s);
    }
    const n = dir > 0 ? edge.to : edge.from, next = points[n];
    const out = dir > 0 ? next.out : next.back, returning = next.disc && edge.part === 'round';
    const straight = !choice && !trip && !returning && (next.disc ? out.find(a => a.edge.part !== 'round') : out.length === 1 && out[0]);
    if (n === net.start && !at && p.x < 0) { clear(); return want; }
    if (distance(p, nodes[n]) > THERE && !(straight && Math.abs(at - end(edge, dir)) < 1e-6)) return run(m, want, dt, at, end(edge, dir), straight?.edge);
    if (n === net.start || n === net.end) { clear(); return want; }
    if (!choice && trip?.way.length) {
      const a = trip.way.shift();
      if (next.fork || next.disc && a.edge.part === 'round') pick(a);
      else choice = a;
    }
    if (!choice) {
      if (!straight) { arrive(m, n); return stop(); }
      choice = straight;
    }
    if (flash > 0) { flash -= dt; return stop(); }
    start(choice);
    return run(m, want, dt, closest(edge.pts, p.x, p.y).s, end(edge, dir));
  }
  return {
    drive, round, pointed, clear, get on() { return !!edge; }, get waiting() { return !!edge && !dir && !across; },
    get led() { return auto || choice?.edge.part === 'round'; },
    get light() { return choice?.edge ?? (edge?.part === 'fork' && dir ? edge : null); }
  };
}
