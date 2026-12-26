/* Feet on the rails of track.js, without a picture. The motor still takes every step. We keep the edge, never
   the distance he ought to have run by now: a wall stops him, and two pieces that almost touch cannot exchange him.
     createRunner(net, turn, { plays, halts, tries })   turn(disc) when he takes the round.   plays() → has he begun a word here, and not ended it?
                       halts() → is a round just what he is asked for? Then he stops on the disc, instead of running past it with his finger on the key
                       tries() → is he here for the lines? Otherwise the > takes him only when he stands on it, and not as he runs across
       drive(m, want, dt, hand) → what the motor should do instead. hand: the stick on the glass, independent of the camera
       on   on the line     waiting   stopped there     led   going round by himself     back   on his way back     light   the edge he has chosen
       round(disc)   E     pointed(x, z) → a tap for main.js, or null. Only following it sets him off, never hovering.
   A step below means one whole edge and which way along it (+1 as the word is written, −1 on the way back).
   A choice is made once, just before the points. Even the far side of a round is then straight ahead.
   Whom it holds: whoever has come over the >. He is on the line until he pushes across it, jumps far from it or comes to its end. Whoever only
   stops in the yard for a moment stands on the ground: every push goes where he pushes, whatever rail is under him. */
import { DASH, GRIP, RUN } from '../../../player/motor.js';
import { closest, point, TRACK } from './track.js';

const SAME = Math.cos(.5), ACROSS = .25, FLASH = .08, THERE = .025, CLEAR = .8;   /* CLEAR: a push that means along the track. Two keys at once, half to the side, do not */
const dot = (a, b) => a.x * b.x + a.y * b.y;
const facing = (edge, dir) => ({ edge, dir, from: dir > 0 ? edge.from : edge.to, to: dir > 0 ? edge.to : edge.from });
const end = (e, dir) => dir > 0 ? e.length : 0;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createRunner(net, turn, { plays = () => true, halts = () => false, tries = () => true } = {}) {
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
  /** Which way he means by a push, at this node. dir: only those that go on, or only those that go back. */
  const branch = (n, v, dir = 0) => {
    let best, score = .18;
    for (const a of points[n].ways) {
      if (dir && a.dir !== dir) continue;
      if (a.edge.part === 'round' && points[n].disc && Math.abs(v.x) > CLEAR) continue;   /* a long round sets off almost straight ahead: a thumb that means «on» must not turn in */
      const k = dot(a, v);
      if (k > score + .001) { best = a; score = k; }
      else if (Math.abs(k - score) < .001) best = null;   /* squarely between two branches: ask */
    }
    return best;
  };

  /* held is the original push, not the last sample: a thumb can drift slowly into a new direction.
     dir zero waits even under a held key. auto finishes one round, trip follows a particular tap.
     asked: a push that came before the points it is meant for: again, on, or the upper branch. early: what it will be there.
     mine: he plays on this line, so his feet belong on it, also after a hop. played: he has done so in this word, and can come back to it.
     done: the push he came to the end with. Up, for the upper branch, must not carry him off over the yard from there. */
  let edge = null, dir = 0, held = null, across = 0, auto = false, choice = null, flash = 0, trip = null, last = null, asked = null, early = null, mine = false, played = false, done = null;
  const clear = () => { edge = held = choice = trip = asked = early = done = null; dir = across = flash = 0; auto = false; };
  const leave = () => { clear(); mine = false; };
  const pick = a => { choice = a; flash = a.edge.part === 'round' || a.edge.part === 'fork' ? FLASH : 0; };
  const arrive = (m, n) => {
    dir = 0; auto = false; trip = asked = null;
    const j = points[n];
    if (j.disc) {
      const a = j.out.find(o => o.edge.part === 'round'), p = world(a.x, a.y);
      m.facing = Math.atan2(p.x - net.x, p.z - net.z);
    }
  };
  const start = a => {
    edge = a.edge; dir = a.dir; choice = asked = early = null;
    if (edge.ring !== null && dir > 0) auto = true;
    const d = points[a.from].disc;
    if (d && edge.part === 'round' && dir > 0) turn(d);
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
    clear(); mine = played = true; edge = here.edge; dir = way.shift().dir;
    trip = { way, to };
  }
  function pointed(x, z) {
    const p = page(x, z), to = nearest(p), b = last?.body;
    /* In the middle of a word he goes on from where he stands, also when he has stepped off and on again. */
    const on = edge || b && plays() && nearest(page(b.x, b.z)).d < .51 * s;
    const visit = goal => ({ x: net.x, z: net.z, points: on ? [] : undefined, spots: [], along: m => tap(goal, m) });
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
    const j = points[d.n], home = edge?.part === 'round' && edge.to === d.n && dir > 0, key = held, from = edge;
    clear(); mine = played = true; held = key; dir = 1;
    edge = home ? from : j.back.find(a => a.edge.part !== 'round').edge;
    pick(j.out.find(a => a.edge.part === 'round'));
    if (home) { auto = true; flash = 0; }   /* pressed as he comes home: once more, without a stop */
  }

  /* Point his momentum along the rail, and shorten only the last strides to the points. The motor
     supplies acceleration, gait, the turn of his head and all contact with the ground.
     On a round he sprints, with the legs of a sprint: it is quickly over, and the next one too. */
  function run(m, want, dt, at, until, onward) {
    const b = m.body, dash = auto || !!want.dash, speed = RUN * m.rate * (1 + (DASH - 1) * Math.max(m.hurry, dash ? 1 : 0));
    /* Across a plain joint aim a stride ahead on the next piece: no braking at every sleeper. */
    /* At low frame rates even a sprint must leave at least one footprint on every little plate. */
    const stride = Math.max(.001, dt * speed), step = Math.min(stride, (edge.ring === null ? 1.5 : 1.2) * s), left = Math.abs(until - at);
    const q = onward && step > left ? point(onward.edge.pts, end(onward.edge, -onward.dir) + onward.dir * Math.min(onward.edge.length, step - left)) : point(edge.pts, at + dir * Math.min(step, left)), w = world(q.x, q.y);
    const dx = w.x - b.x, dz = w.z - b.z, l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l;
    /* Where he has to stop he brakes, as his feet would let him. */
    const slow = onward ? 1 : Math.max(.2, Math.sqrt(1.6 * GRIP * left) / speed), k = Math.min(1, l / stride, slow);
    const v = Math.max(0, Math.min(k * speed, x * b.vx + z * b.vz));
    b.vx = v * x; b.vz = v * z;
    return { x: x * k, z: z * k, dash };
  }

  /** Does this push go along this place of a track? On the slope of a fork the way to its far end counts as well. */
  function clearly(e, at, v) {
    const t = point(e.pts, at), a = nodes[e.from], c = nodes[e.to], l = distance(a, c);
    return Math.abs(t.dx * v.x + t.dy * v.y) > CLEAR || e.part === 'fork' && Math.abs((c.x - a.x) * v.x + (c.y - a.y) * v.y) > CLEAR * l;
  }
  /** Is he on the line now? Only the > takes him at speed: across the yard he can run right over a sleeper. */
  function taken(m, p, v, stick) {
    const fresh = v && (!held || dot(held, stick) < SAME), q = nearest(p), still = m.speed < .2;
    held = v ? fresh ? stick : held : null;
    played &&= plays(); mine &&= played && q.d < .9 * s;
    if (p.x > -1.13 * s && p.x < (still ? 1.1 * net.foot : .06) && !mine && Math.abs(p.y) < .58 * s && (v ? v.x > CLEAR && (still || tries()) : still)) edge = lead;
    else if (q.d < .51 * s && !(q.edge.part === 'out' && q.s > q.edge.length - .3) && (v ? (mine || fresh && played) && clearly(q.edge, q.s, v) : mine && still)) { edge = q.edge; mine = played = true; }
    if (edge) held = null;
    return !!edge;
  }

  function drive(m, want, dt, hand) {
    const b = m.body, p = page(b.x, b.z), amount = Math.hypot(want.x, want.z), push = amount > .1;
    let foot = edge && closest(edge.pts, p.x, p.y);
    if (last && last !== m || foot?.d > 1.3) { leave(); foot = null; }
    last = m;
    if (want.jump || want.walking || m.flight || !b.grounded || m.frozen || m.reel > 0) { clear(); return want; }
    let v = push && page(net.x + want.x / amount, net.z + want.z / amount);
    const stick = hand ?? v;
    if (done && push && dot(done, stick) >= SAME) { b.vx = b.vz = 0; return { x: 0, z: 0 }; }
    done = null;
    if (!edge && !taken(m, p, v, stick)) return want;
    const at = (foot ?? closest(edge.pts, p.x, p.y)).s, t = point(edge.pts, at);
    const near = at < edge.length / 2 ? edge.from : edge.to, j = points[near], d = distance(p, nodes[near]);
    const fresh = push && (!held || dot(held, stick) < SAME);
    const stop = () => { b.vx = b.vz = 0; return { x: 0, z: 0 }; };
    if (!push) { held = null; across = 0; if (!auto && !trip && !choice) dir = 0; }
    if (fresh) {
      const was = held, meant = v; held = stick;
      /* During a change of picture, a new push belongs to what he sees right now. */
      if (hand?.yaw !== undefined) {
        const c = Math.cos(hand.yaw), k = Math.sin(hand.yaw);
        v = page(net.x - hand.x * c - hand.y * k, net.z + hand.x * k - hand.y * c);
      }
      /* He only stood on the >, and goes another way. Half to the side is still in: he wants the upper branch. */
      if (!mine && v.x < .42) { clear(); return want; }
      mine = played = true;
      const sure = dot(meant, v) > .9;   /* the picture is still turning: enough to set off, and not for a branch further on */
      const a = d < (j.disc ? .95 : 1.05) * s && (j.fork || j.disc) && branch(near, v);
      const ahead = v.x * t.dx + v.y * t.dy;
      /* While he goes round by himself, a push the way he goes, or once more towards the round, is for the disc: again,
         or on. So is what is left of two keys when he lets go of one. Only a push that means something else stops him. */
      const inward = auto && edge.ring !== null && points[net.discs.find(o => o.path === edge.ring).n].out.find(o => o.edge.part === 'round');
      if (inward && (ahead > .42 || dot(inward, v) > .35 && (ahead > -.42 || edge.part === 'round' && dir > 0 && points[edge.to].disc) || was && dot(was, stick) > .6)) {
        /* The same key twice, as one does to run: he has only just set off, and it is still one round. */
        asked = at < 1.6 * s && points[edge.from].disc && branch(edge.from, v, 1)?.edge === edge ? null : v; choice = null; across = 0;
      } else {
        across = flash = 0; auto = false; trip = choice = null; asked = sure ? v : null;
        if (a && (a.edge !== edge || d < THERE)) {
          pick(a); asked = null; dir = near === edge.to ? 1 : -1;
        } else if (Math.abs(ahead) > .42) { dir = Math.sign(ahead); auto = dir > 0 && edge.ring !== null; }   /* on a round one push is enough, from one question to the next */
        else { dir = 0; across = dt; }
      }
    } else if (across > 0) across += dt;
    if (across >= ACROSS - 1e-8) { leave(); return want; }
    if (!dir) { early = null; return stop(); }
    if (choice) flash = Math.max(0, flash - dt);   /* it has been lit for a moment, also while he was still coming */
    return along(m, want, dt, p, stop);
  }

  /** On along his edge, and over the points onto the next one as soon as it is known. */
  function along(m, want, dt, p, stop) {
    const at = closest(edge.pts, p.x, p.y).s;
    /* Stop at a tapped piece. A tap on the round itself runs on to the disc, or to the
       first unanswered fork. E and a single push towards the round do just the same. */
    if (trip && !trip.way.length && edge === trip.to.edge) {
      if (edge.ring !== null) { trip = null; auto = true; }
      else if ((trip.to.s - at) * dir < THERE) {
        trip = null; dir = 0;
        if (edge.to === net.end && at > edge.length - THERE) leave();
        return stop();
      }
      else return run(m, want, dt, at, trip.to.s);
    }
    const n = dir > 0 ? edge.to : edge.from, next = points[n], push = held !== null;
    const out = dir > 0 ? next.out : next.back, returning = next.disc && edge.part === 'round';
    /* What he pushes already counts for the points he comes to: he need not stop there first. Straight ahead is no answer to a fork. */
    early = !choice && !trip && asked && (next.disc || next.fork && Math.abs(asked.x) < CLEAR) && branch(n, asked, dir) || null;
    if (early && !push && early.edge.part !== 'round') early = null;
    const asks = returning || next.disc && dir > 0 && halts();
    if (asks && !returning && early?.edge.part !== 'round') early = null;
    const straight = early ?? (!choice && !trip && !asks && (next.disc ? out.find(a => a.edge.part !== 'round') : out.length === 1 && out[0]) || null);
    if (n === net.start && at < .5 * s) { leave(); return want; }   /* back over the >, and on over the yard as he pushes */
    const onward = straight ?? (flash > 0 ? null : choice);
    if (distance(p, nodes[n]) > THERE && !(onward && Math.abs(at - end(edge, dir)) < 1e-6)) return run(m, want, dt, at, end(edge, dir), onward);
    if (n === net.end) { const key = held; leave(); done = key; return stop(); }
    if (!choice && trip?.way.length) {
      const a = trip.way.shift();
      if (next.fork || next.disc && a.edge.part === 'round') pick(a);
      else choice = a;
    }
    if (!choice) {
      if (!straight) { arrive(m, n); return stop(); }
      choice = straight;
    }
    if (flash > 0) return stop();
    const keep = choice === straight && !early ? asked : null;
    start(choice); asked = keep;
    return along(m, want, dt, p, stop);
  }
  return {
    drive, round, pointed, clear, get on() { return !!edge; }, get waiting() { return !!edge && !dir && !across; },
    get back() { return !!edge && dir < 0; },
    get led() { return auto || choice?.edge.part === 'round'; },
    get light() { const a = choice ?? early; return a && a.edge.part !== 'join' ? a.edge : (edge?.part === 'fork' && dir ? edge : null); }
  };
}
