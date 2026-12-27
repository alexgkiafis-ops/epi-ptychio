/* Feet on the rails of track.js, without a picture. The motor still takes every step. We keep the edge, never the distance he ought to have run by now: a wall stops him, and two pieces that almost
   touch cannot exchange him. The edge and which way he goes along it are all there is to know here. His word is the way behind him, the trail of createWalk(): these feet are the only ones that move it.
     createRunner(walk, { on })     a held push along the straight goes past every star, whatever word the task asks for
                       on   turn(disc)  he takes its round     knock(disc)  he pushes towards it, and there is no train     wrong(edge | null)  the same for the plate that comes next, or for the end
                            torn(edges)  he pushes between two branches     against(disc)  he pushes into its round from where it comes back
       drive(m, want, dt, hand) → what the motor should do instead. hand: the stick on the glass, independent of the camera       feel()  after his step: where that has brought him
       on   on the line     waiting   stopped there, or come to stand on a disc where there is a train     led   going by himself     light   the edge he has chosen     asks   the branches he has to choose from, or null
       ring  the disc whose round he is led on or stands in, or null     ends   he stands at the end     lost   he stands on the line where there is no train     above   he is on the line, whether they lead him or not: he has stood on it or run along it for a moment
                       strays   he stands on a round that he has not gone into from its disc     calls   that disc, or null
       returns   he goes back, or stands where that has brought him     keeps   so many letters are left when the next ones go, or null
       round(disc) home()   E. homes: he is on that way         pointed(x, z) → a tap for main.js, or null. Only following it sets him off, never hovering.
   A step below means one whole edge and which way along it (+1 as the word is written, −1 on the way back). A choice is made once, just before the points. Even the far side of a round is then straight ahead.
   Whom it holds: whoever stands on the >, at the end or on a disc, and sets off along the line. Any other push is a way off at once. Whoever has stepped off may step on again as
   long as his train waits. Whoever stands on the straight track for a moment (STAND), or runs along it for so long, is on the line as well, if no letter is missing before that place: «on the line» has to be what everybody would call so, and
   not only its two tips (somebody who had never seen it, 27/12/2026). Along the track it leads him from there. Every other push goes where he pushes, whatever rail is under him, and on a round every push does.
   A jump, a push across towards a closed branch or a sustained push across a track lets go until he releases it. A push beside the straight never boards the return arm behind a missing letter. Where it stops him, though his key is still down: at both ends, at a fork, at the disc when he comes home from a round, and on the way back at every disc, because one goes back to go round once more.
   Without a train it leads back only, and what lies ahead of him rattles. */
import { DASH, GRIP, RUN } from '../../../player/motor.js';
import { closest, point, TRACK } from './track.js';

const SAME = Math.cos(.5), ACROSS = 1 / 3, FLASH = .08, THERE = .025, CLEAR = .8, AGAIN = 1.6, STAND = .3, BED = 1.05, SLEEPER = .7, COMES = -.5, TWO = .12;   /* CLEAR: a push that means along the track. Two keys at once, half to the side, do not. AGAIN: metres into a round in which the same key twice is one push. STAND: seconds. BED: so far from the middle of a track he is on it: half its bed, and the feet of somebody who stands on its edge. The way round the buffer sets him down there, .75 m beside the middle (27/12/2026). SLEEPER: at speed his feet must be over the sleepers. Landing beside them after a jump is still off. COMES: so far to the left a push down means the arm by which a round comes back. TWO: seconds in which two keys are one push: the first of them must not cost him the wagons of the disc */
const dot = (a, b) => a.x * b.x + a.y * b.y;
const facing = (edge, dir) => ({ edge, dir, from: dir > 0 ? edge.from : edge.to, to: dir > 0 ? edge.to : edge.from });
const end = (e, dir) => dir > 0 ? e.length : 0;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createRunner(walk, { on = {} } = {}) {
  const { net } = walk, { nodes, world, page, s, foot } = net, tell = (what, ...a) => on[what]?.(...a), edges = net.edges.filter(e => e.part !== 'none'), lead = edges[0], out = edges.find(e => e.to === net.end), buffer = nodes[net.end];
  const points = nodes.map((_, n) => ({ out: edges.filter(e => e.from === n).map(e => facing(e, 1)), back: edges.filter(e => e.to === n).map(e => facing(e, -1)) }));
  for (const d of net.discs) { const { out } = points[d.n], arm = out.find(a => a.edge.part === 'round'); Object.assign(points[d.n], { disc: d, arm, on: out.find(a => a !== arm) }); }
  /* The first inches of a fork point the same way. Look as far as the branch itself. */
  for (const j of points) {
    j.fork = !j.disc && (j.out.length > 1 || j.back.length > 1);
    for (const a of [...j.out, ...j.back]) {
      const e = a.edge, p = nodes[a.from], q = e.part === 'round' ? point(e.pts, end(e, -a.dir) + a.dir * TRACK.disc * s) : nodes[a.to], l = distance(p, q);
      a.x = (q.x - p.x) / l; a.y = (q.y - p.y) / l;
    }
  }
  const nearest = p => {
    let best = null;
    for (const edge of edges) { const q = closest(edge.pts, p.x, p.y); if (!best || q.d < best.d) best = { edge, ...q }; }
    return best;
  };
  /** Back from this node: the way he came. On a round only the outgoing arm is a choice: taking the other one would spell the word backwards. */
  const backs = n => { const list = walk.back(n); return points[n].back.filter(a => list.includes(a.edge)); };
  const likest = (list, v) => list.reduce((best, a) => v && dot(a, v) > dot(best, v) + .001 ? a : best, list[0]);
  /** Every round lies on the side of the reader. A push there means it, whatever else is in it, but not a long round that sets off almost straight ahead: a thumb that means «on» must not turn in. */
  const aside = (j, v) => v.y >= .5 && dot(v, j.on) <= CLEAR;
  /** Which way he means by a push, at this node. dir: only those that go on, or only those that go back. */
  const branch = (n, v, dir = 0) => {
    const j = points[n]; if (j.disc && dir >= 0 && aside(j, v)) return j.arm;
    let best, score = .18;
    for (const a of [...j.out, ...backs(n)]) {
      if (dir && a.dir !== dir || a === j.arm && Math.abs(v.x) > CLEAR) continue;
      const k = dot(a, v);
      if (k > score + .001) { best = a; score = k; }
      else if (Math.abs(k - score) < .001) best = null;   /* squarely between two branches: ask */
    }
    return best;
  };

  /* held is the original push, not the last sample: a thumb can drift slowly into a new direction.
     dir zero waits even under a held key. auto finishes one round, trip follows a tap, or E all the way back to the >.
     asked: a push that came before the points it is meant for: on, or the upper branch. early: what it will be there. again: the same for one more round of the disc he comes home to, or goes back to.
     toward: the next piece, if this step ends on it. mine: his feet belong on it, also after somebody has shown him something. Not where he has only come to stand, at the two ends and on a disc. played: he has set off along it in this word, and can come back to it
     as long as his train waits. away: the push that took him off, until he lets go */
  let toward = null, edge = null, dir = 0, held = null, across = 0, auto = false, carried = null, choice = null, flash = 0, trip = null, last = null, asked = null, early = null, again = null, mine = false, played = false, away = null, outward = 0, lost = false, strays = false, rattled = false, lately = 0, stood = 0, rested = false, guest = false, ran = false, came = false, retreats = false;
  /* lately: seconds since he was on his way back. Between two keys there is a moment without any. stood: seconds he has been on the line. rested: he has stood on this disc without a key. Whoever comes back to it with one held down adds the other for one more round.
     guest: he was running along when the line took him, and still has that key down. He may only be on his way somewhere: going back nothing stops him, and over the > he is out.
     came: he has played here, and has not gone away since: both ends take him again wherever he comes round them. retreats: the last thing he did was to go back */
  const free = () => { toward = choice = trip = asked = early = again = null; dir = across = flash = 0; auto = false; carried = null; }, clear = () => { free(); edge = held = null; lost = strays = retreats = false; };
  /* The key that took him away is still down, and must not bring him back. */
  const leave = () => { const key = held; clear(); held = key; mine = guest = false; stood = outward = 0; };
  const pick = a => { choice = a; flash = a.edge.part === 'round' || a.edge.part === 'fork' ? FLASH : a.dir < 0 && points[a.from].disc ? TWO : 0; };
  /** He is on it now. own: he plays there, and does not only stand at one of its ends. */
  const hold = (e, own) => { const key = held; clear(); edge = e; held = key; mine = own; came = true; };
  /** The disc on which this point lies. */
  const discAt = p => net.discs.find(o => distance(o, p) < TRACK.disc * s + .1);
  /** He steps on where he stands: on a disc, or on the nearest piece. Where a letter is missing there is no train then. */
  function board() {
    const p = feet(), d = discAt(p), q = nearest(p);
    if (d) hold(walk.meet(d.n) ? walk.trail.at(-1) : points[d.n].back.find(a => a.edge.part !== 'round').edge, true); else { hold(q.edge, true); walk.enter(q.edge, q.s); }
  }
  const feet = () => page(last.body.x, last.body.z), along_ = () => { const p = feet(); return closest(edge.pts, p.x, p.y).s; };
  /** He stands on the disc after a round, and his edge still points into it. */
  const home = () => edge.part === 'round' && !!points[edge.to].disc && distance(feet(), nodes[edge.to]) < THERE;
  const arrive = (m, n) => {
    const { arm } = points[n]; dir = 0; auto = false; trip = asked = again = null;
    if (arm) { const p = world(arm.x, arm.y); m.facing = Math.atan2(p.x - net.x, p.z - net.z); }
  };
  const start = a => {
    const d = points[a.from].disc;
    /* A push and E may both ask for the next round at the seam. Until
       the first new letter appears they are asking for the same one. */
    if (d && a === points[d.n].arm) carried = auto ? walk.reading.word : null;
    edge = a.edge; dir = a.dir; choice = asked = early = again = null;
    auto = edge.ring !== null && dir > 0;
    walk.go(edge, dir); if (d && a === points[d.n].arm) tell('turn', d);
  };
  /** The disc he comes to on his way back, before any points at which he would have to turn off. Not that of the round he is on himself. */
  function behind() {
    if (lately <= 0 || !walk.reading.ready || edge.part === 'round') return null;
    for (let e = edge; e; e = backs(e.from)[0]?.edge) { const { disc } = points[e.from]; if (disc) return disc; if (e.part === 'round') return null; }
    return null;
  }
  /** What comes next on the way ahead of him, straight on: a plate, or null for the end. */
  function due(at) {
    for (let e = edge, m = at; e; e = (points[e.to].on ?? points[e.to].out[0])?.edge, m = 0) if (e.letter !== null && m < e.at) return e;
    return null;
  }

  /* ---------- A tap, and E ---------- */
  /** On from a node to a certain edge, over whatever letters. Each point is visited once. */
  function ways(n, goal) {
    const queue = points[n].out.map(a => [a]), seen = new Set([n]);
    for (const way of queue) { const a = way.at(-1); if (a.edge === goal) return way; if (!seen.has(a.to)) { seen.add(a.to); queue.push(...points[a.to].out.map(o => [...way, o])); } }
    return null;
  }
  /** A tap names an edge. On from here, or back along his trail as far as necessary and then on. In particular, branches are changed at their fork, never by running backwards from their meeting. */
  function path(to) {
    const at = along_(), bare = net.reach(net.start), train = walk.reading.ready, again = home(), way = []; let best = null, e = edge;
    const take = (dir, way) => { if (way && !(best?.way.length <= way.length)) best = { dir, way }; };
    if (train) take(1, to.edge === edge && to.s >= at && !again ? [] : ways(edge.to, to.edge));
    /* After coming home, tapping the same plate means another round, even if the way back to it is shorter. */
    if (again) { way.push(backs(edge.to)[0]); e = way[0].edge; }
    for (; e; e = way.at(-1)?.edge) {
      if (e === to.edge && (e !== edge || to.s < at)) take(-1, [...way]);
      const on = (train || bare.has(e.from)) && ways(e.from, to.edge), back = likest(backs(e.from)); if (on) take(-1, [...way, ...on]);
      if (!back) break; way.push(back);
    }
    return best;
  }
  function tap(to) {
    const p = feet(), q = nearest(p);
    if (!edge) { if (q.d > .51 * foot) return; board(); }
    if (to.edge === lead && to.s < .5 * s) return back();
    const found = path(to); if (!found) return;
    const { way } = found; hold(edge, true); dir = found.dir; if (dir < 0 && home()) start(way.shift());
    trip = { way, to };
  }
  function pointed(x, z) {
    const p = page(x, z), to = nearest(p);
    /* On the line he goes on from where he stands, also when he has stepped off and on again. Otherwise he comes to the > first. */
    const visit = goal => ({ x: net.x, z: net.z, points: edge || last && nearest(feet()).d < .51 * foot ? [] : undefined, spots: [], along: () => tap(goal) });
    if (to.d < .8 * s + .18 || p.x < 0 && p.x > -1.3 * s && Math.abs(p.y) < .7) return visit(to);
    /* A thumb can also land in the middle of a round. Start at its outgoing arm, so a fork
       on the far side still waits for him. A tap right on a branch won above. */
    for (const d of net.discs) { const { arm } = points[d.n], q = nodes[arm.to]; if (p.y > d.y + TRACK.disc * s && p.y < q.y && Math.abs(p.x - d.x) < Math.abs(q.x - d.x) + .5 * s) return visit({ edge: arm.edge, s: 0 }); }
    return null;
  }
  function round(d) {
    const { arm } = points[d.n];
    if (edge && walk.reading.ready && edge.ring === d.path && dir >= 0 && (auto || discAt(feet()) !== d)) {   /* he is on it already: once more after this one, or on from where he stands */
      if (!auto && !choice) { free(); dir = 1; auto = true; } else if (carried !== walk.reading.word && (edge !== arm.edge || along_() > AGAIN * s)) again = d;
      return;
    }
    if (choice === arm || !walk.meet(d.n)) return;
    hold(walk.trail.at(-1), true); dir = 1; pick(arm);
  }
  /** All the way back to the >, by himself. */
  function back() {
    if (!edge) board();
    hold(edge, true); if (home()) start(backs(edge.to)[0]);
    dir = -1; trip = { home: true };
  }

  /* ---------- Steps ---------- */
  /* Point his momentum along the rail, and shorten only the last strides to the points. The motor
     supplies acceleration, gait, the turn of his head and all contact with the ground.
     On a round, and all the way home, he sprints, with the legs of a sprint: it is quickly over, and the next one too. */
  function run(m, want, dt, at, until, onward) {
    const b = m.body, dash = auto || !!trip?.home || !!want.dash, speed = RUN * m.rate * (1 + (DASH - 1) * Math.max(m.hurry, dash ? 1 : 0));
    /* Across a plain joint aim a stride ahead on the next piece: no braking at every sleeper. But where he has to turn round he comes to the points first, or he would hang between the two. */
    if (onward && dot(heads(edge, dir, end(edge, dir)), heads(onward.edge, onward.dir, end(onward.edge, -onward.dir))) < .2) onward = null;
    const stride = Math.max(.001, dt * speed), step = Math.min(stride, (edge.ring === null ? 1.5 : 1.2) * s), left = Math.abs(until - at);
    toward = onward && step > left ? onward : null;
    const q = toward ? point(onward.edge.pts, end(onward.edge, -onward.dir) + onward.dir * Math.min(onward.edge.length, step - left)) : point(edge.pts, at + dir * Math.min(step, left)), w = world(q.x, q.y);
    const dx = w.x - b.x, dz = w.z - b.z, l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l;
    /* Where he has to stop he brakes, as his feet would let him. */
    const slow = onward ? 1 : Math.max(.2, Math.sqrt(1.6 * GRIP * left) / speed), k = Math.min(1, l / stride, slow);
    const v = Math.max(0, Math.min(k * speed, x * b.vx + z * b.vz));
    b.vx = v * x; b.vz = v * z;
    return { x: x * k, z: z * k, dash, jump: want.jump };
  }

  const heads = (e, dir, at) => { const t = point(e.pts, at); return { x: t.dx * dir, y: t.dy * dir }; };
  /** Does this push go along this place of a track? On the slope of a fork the way to its far end counts as well. */
  function clearly(e, at, v, least = CLEAR) {
    const t = point(e.pts, at), a = nodes[e.from], c = nodes[e.to], l = distance(a, c);
    return Math.abs(t.dx * v.x + t.dy * v.y) > least || e.part === 'fork' && Math.abs((c.x - a.x) * v.x + (c.y - a.y) * v.y) > least * l;
  }
  /** Does it go along one of the tracks of a disc? */
  const tracks = (d, v) => Math.abs(v.x) > CLEAR || aside(points[d.n], v) && dot(points[d.n].arm, v) > .35;
  /** Is he on the line now? Only the two ends take him at speed, and only whoever runs along the line there: across the yard he can run right over a sleeper. */
  function taken(m, p, v, stick, dt) {
    const fresh = v && (!held || dot(held, stick) < SAME), q = nearest(p), still = m.speed < .2, { over, ready } = walk.reading, near = still ? 1.1 * foot : .06, sets = x => v ? x > CLEAR : still;
    held = v ? fresh ? stick : held : null; played &&= ready; mine &&= played && q.d < BED * s; lost = strays = false; if (distance(p, buffer) > 1.2 * foot) rattled = false;
    const at = () => { held = null; return true; };
    if (!mine && Math.abs(p.y) < (came ? BED : .58) * s) {
      if (p.x > -1.13 * s && p.x < near && Math.hypot(p.x, p.y) < (v ? 1.4 : 1.1) * s && sets(v?.x)) { hold(lead, false); walk.enter(lead, 0); return at(); }
      /* Whoever leans against the buffer has come to stand there too. */
      const leans = !over && !rattled && still && v && v.x > CLEAR;
      if (p.x < buffer.x + .6 * s && p.x > buffer.x - near && (leans || sets(-v?.x))) {
        hold(out, false); if (!over && !walk.enter(out, closest(out.pts, p.x, p.y).s) && !rattled) { rattled = true; tell('wrong', null); }
        if (!leans) held = null; return true;
      }
    }
    const ends = v && (q.edge === lead && q.s < .3 && v.x < 0 || q.edge === out && v.x > 0 && (over || q.s > out.length - .3));
    /* The return arm lies almost on the straight. Off the rails a push across that
       arm must not board it behind missing letters and then hold him there. */
    if (q.d < .51 * foot && !ends && (q.edge.ring === null || walk.fits(q.edge, q.s)) && (v ? (mine || fresh && played) && clearly(q.edge, q.s, v) : mine && still)) { board(); return at(); }
    /* He has stopped on a disc: the first push along one of its tracks takes him on. */
    const d = still && discAt(p), bed = q.d < Math.max(.51 * foot, SLEEPER * s), runs = !!v && !ends && m.speed > 1 && q.edge.ring === null && q.d < SLEEPER * s && clearly(q.edge, q.s, v);
    if (runs !== ran) { stood = 0; ran = runs; }   /* standing on a round and then running along the straight are two things */
    stood = still && !v && (bed || d) || runs ? stood + dt : v || !bed ? 0 : stood;
    if (d && (v ? fresh && tracks(d, v) : walk.may(d.n))) { board(); mine = !!v; return at(); }
    const fits = walk.fits(q.edge, q.s);
    /* The train that is through is not opened by whoever stands there and listens, but by whoever runs back along it. */
    if (stood >= STAND && (runs || !over) && q.edge.ring === null && fits) { board(); mine = guest = !!v; return at(); }
    lost = still && (d ? !walk.may(d.n) : bed && !fits); strays = still && !d && bed && !over && fits && stood >= STAND && net.discs.find(o => o.path === q.edge.ring) || false;
    return false;
  }

  function drive(m, want, dt, hand) {
    const b = m.body, p = page(b.x, b.z), amount = Math.hypot(want.x, want.z), push = amount > .1;
    if (last && last !== m || edge && closest(edge.pts, p.x, p.y).d > 1.3) leave();
    last = m; toward = null;
    if (want.walking || m.flight || m.frozen || m.reel > 0) { clear(); stood = 0; return want; }
    let v = push && page(net.x + want.x / amount, net.z + want.z / amount);
    const stick = hand ?? v, air = !b.grounded;
    if (away && (!stick || dot(stick, away) < SAME)) away = null;
    if (want.jump || away) {
      if (want.jump && edge) {
        /* Release even on a bend. Carry his push into the jump, without the
           sideways velocity of the automatic run round the disc. */
        const speed = Math.hypot(b.vx, b.vz);
        b.vx = want.x * speed; b.vz = want.z * speed; leave();
      }
      away = stick; return want;
    }
    const comes = !edge; if (comes && air) stood = 0; if (!edge && (air || !taken(m, p, v, stick, dt))) return want;
    if (stood < STAND) stood += dt;
    const at = closest(edge.pts, p.x, p.y).s, near = at < edge.length / 2 ? edge.from : edge.to, j = points[near], d = distance(p, nodes[near]);
    const t = j.on && d < THERE ? j.on : heads(edge, 1, at);   /* on a disc he stands on the straight track, whichever way he has come */
    /* On a curve even a small turn of the thumb can point straight off.
       The unchanged push that asked for the round must still carry him round. */
    const cross = edge.ring !== null && push && Math.abs(dot(v, t)) <= .42;
    const fresh = push && (!held || dot(held, stick) < (cross ? Math.cos(.2) : SAME));
    const stop = () => { b.vx = b.vz = 0; return { x: 0, z: 0, jump: want.jump }; };
    lately = dir < 0 ? .3 : lately - dt; if (dir) retreats = dir < 0;
    rested = !!j.disc && d < THERE && (rested || !push && !dir && !choice);
    if (!push) { held = null; across = 0; if (!auto && !trip && !choice && !again && !air) dir = 0; }
    if (!push || fresh && !comes) guest = false;
    if (fresh) {
      const was = held, meant = v; held = stick;
      /* During a change of picture, a new push belongs to what he sees right now. */
      if (hand?.yaw !== undefined) {
        const c = Math.cos(hand.yaw), k = Math.sin(hand.yaw);
        v = page(net.x - hand.x * c - hand.y * k, net.z + hand.x * k - hand.y * c);
      }
      /* He only stood there, and goes another way. From the > half to the side is still in: he wants the upper branch. */
      const { over } = walk.reading, disc = !mine && discAt(p);
      if ((!mine || over && !dir) && (edge === lead && at < 1.1 * s ? v.x < .42 : disc ? !tracks(disc, v) : !clearly(edge, at, v))) { leave(); return want; }
      /* He stands at the end, with a train that is through or without one, and pushes on: he wants past it. */
      if (edge === out && !dir && v.x > .42 && near === net.end && (over || !walk.reading.ready)) { if (!over) tell('wrong', null); rattled = true; leave(); return want; }
      const ahead = dot(v, t), sure = dot(meant, v) > .9;   /* the picture is still turning: enough to set off, and not for a branch further on */
      /* A tap is still a choice for the disc ahead. Holding it across
         the rails is an exit even if the round bends meanwhile. */
      outward = edge.ring !== null && d > THERE && Math.abs(ahead) <= .42 ? dt : 0;
      mine = played = true;
      const homewards = edge.part === 'round' && edge.to === near && d > THERE && ahead < -CLEAR;   /* on the last piece of a round: back along it, which lies on the same side as the round */
      const a = !homewards && d < Math.max((j.disc ? .95 : 1.05) * s, j.disc && dir ? 1 : 0) && (j.fork || j.disc) && branch(near, v) || null, into = !!a && a === j.arm, turns = v.y >= .5 && Math.abs(ahead) < .87 && behind();
      /* He stands on the disc, and wants into the round where it comes back. It goes one way: he is shown which, and stays where he is. */
      const against = rested && choice !== j.arm && v.y >= .5 && v.x < COMES;
      /* While he goes round by himself, a push the way he goes, or once more towards the round, is for the disc: again,
         or on. So is what is left of two keys when he lets go of one. Only a push that means something else stops him. */
      const inward = auto && edge.ring !== null && points[net.discs.find(o => o.path === edge.ring).n].arm;
      if (!walk.reading.ready) {   /* back is the only way from here */
        free();
        if (into || against) tell('knock', j.disc); else if (ahead < -.42) dir = -1; else if (ahead > .42) tell('wrong', due(at)); else across = dt;
      } else if (against) { free(); tell('against', j.disc); }
      else if (inward && (ahead > .42 || dot(inward, v) > .35 && (ahead > -.42 || edge.part === 'round' && dir > 0 && points[edge.to].disc) || was && dot(was, stick) > .6)) {
        /* The same key twice, as one does to run: he has only just set off, and it is still one round. */
        asked = at < AGAIN * s && points[edge.from].disc && branch(edge.from, v, 1)?.edge === edge ? null : v; choice = trip = null; across = 0;
      } else if (turns && !into) { free(); dir = -1; again = turns; }   /* on his way back: that round is what he goes back for */
      else if (!(again && dir < 0 && was && dot(was, stick) > .6)) {
        const forks = near === edge.to && d < THERE && j.fork && j.out.length > 1;
        free(); asked = sure ? v : null;
        if (a && (a.edge !== edge || d < THERE)) {
          pick(a); asked = null; dir = near === edge.to ? 1 : -1;
        } else if (forks && ahead > .42) tell('torn', j.out.map(o => o.edge));
        else if (Math.abs(ahead) > .42) { dir = Math.sign(ahead); auto = dir > 0 && edge.ring !== null; }   /* on a round one push is enough, from one question to the next */
        else {
          /* Across towards a branch the train has ruled out there is
             nothing to choose. Step off at once, even on a short press. */
          const gap = TRACK.gap * s;
          across = edge.ring === null && walk.shut(nearest({ x: p.x + gap * v.x, y: p.y + gap * v.y }).edge, Infinity) ? ACROSS : dt;
        }
      }
    } else if (across > 0) across += dt;
    if (!push) outward = 0; else if (!fresh && outward) outward = edge.ring === null || discAt(p) && v.x > CLEAR ? 0 : outward + dt;
    if (Math.max(across, outward) >= ACROSS - 1e-8) { away = stick; leave(); return want; }
    if (dir < 0) walk.open();
    if (!dir) { early = null; return stop(); }
    if (choice) flash = Math.max(0, flash - dt);   /* it has been lit for a moment, also while he was still coming */
    return along(m, want, dt, p, stop);
  }

  /** On along his edge, and over the points onto the next one as soon as it is known. */
  function along(m, want, dt, p, stop) {
    const at = closest(edge.pts, p.x, p.y).s;
    /* Stop at a tapped piece. A tap on the round itself runs on to the disc, or to the
       first unanswered fork. E and a single push towards the round do just the same. */
    if (trip && !trip.home && !trip.way.length && edge === trip.to.edge && !(dir > 0 && edge === out && trip.to.s > edge.length - .5 * s)) {
      if (edge.ring !== null && dir > 0) { trip = null; auto = true; }
      else if ((trip.to.s - at) * dir < THERE) { trip = null; dir = 0; return stop(); }
      else return run(m, want, dt, at, trip.to.s);
    }
    const n = dir > 0 ? edge.to : edge.from, next = points[n], push = held !== null, ready = walk.reading.ready;
    const list = dir > 0 ? next.out : backs(n), returning = next.disc && edge.part === 'round' && dir > 0;
    /* What he pushes already counts for the points he comes to: he need not stop there first. Straight ahead is no answer to a fork. */
    early = again === next.disc && again ? next.arm : dir > 0 && !choice && !trip && asked && (next.disc || next.fork && Math.abs(asked.x) < CLEAR) && branch(n, asked, 1) || null;
    if (early && !push && early !== next.arm) early = null;
    const asks = dir > 0 ? returning : next.disc && ready && !trip && !guest;
    if (asks && !returning && early !== next.arm) early = null;
    /* Back he goes the way he came, and is never asked which. */
    const straight = early ?? (!choice && (!trip || trip.home) && !asks && (next.disc && dir > 0 ? next.on : dir < 0 ? likest(list, held && !trip && page(net.x + want.x, net.z + want.z)) : list.length === 1 && list[0]) || null);
    const onward = straight ?? (flash > 0 ? null : choice);
    if (distance(p, nodes[n]) > THERE && !(onward && Math.abs(at - end(edge, dir)) < 1e-6)) return run(m, want, dt, at, end(edge, dir), onward);
    /* Both ends are stops: he stands there until he lets go of the key. */
    if (n === net.start && guest) { leave(); return want; }
    if (n === net.start || n === net.end) { hold(edge, false); if (n === net.start) walk.begin(); else if (!walk.reading.over) walk.end(); return stop(); }
    if (!choice && trip?.way?.length) {
      const a = trip.way.shift();
      if (a.dir > 0 && (next.fork || a === next.arm)) pick(a);
      else choice = a;
    }
    if (!choice) {
      if (!straight) { arrive(m, n); return stop(); }
      choice = straight;
    }
    if (flash > 0) return stop();
    cross(choice, choice === straight);
    return along(m, want, dt, p, stop);
  }
  /** Over the points. What he has asked for further on stays. plain: they were none for him. */
  function cross(a, plain) { const keep = plain && !early ? asked : null, more = a === early ? null : again; start(a); asked = keep; again = more; }

  const waits = () => !!edge && !dir && !across && !walk.reading.over;
  return {
    walk, drive, round, home: back, pointed, clear(far = true) { away = null; leave(); held = null; played = rattled = false; if (far) came = false; },
    /* The end answers as he comes into its circle, and not only when he stands there. */
    feel() {
      if (!edge || walk.reading.over) return;
      if (toward && Math.abs(along_() - end(edge, dir)) < 1e-6) { const a = toward; toward = null; cross(a, a !== choice); }
      const at = along_(); walk.on(edge, at); if (edge === out && dir > 0 && walk.news && out.length - at < 1.1 * foot) walk.end();
    },
    get on() { return !!edge && (!!dir || !walk.reading.over && (mine || edge === lead || edge === out)); }, get waiting() { return waits(); }, get led() { return auto || !!trip?.home || choice?.edge.part === 'round'; }, get lost() { return lost || !!edge && !dir && !walk.reading.ready; }, get strays() { return !!strays; }, get calls() { return strays || null; },
    get above() { return this.on || this.ends || stood >= STAND; },
    /** How many letters are left to him if he goes on back, as soon as he has turned back, also while he stands at a disc and thinks about it. null: he does not go back, or has nothing to lose */
    get keeps() { if (!edge || !(retreats || dir < 0) || dir > 0 || walk.reading.over) return null; return walk.keeps(home() ? edge.to : points[edge.from].disc && distance(feet(), nodes[edge.from]) < THERE ? edge.from : null); },
    get returns() { return !!edge && (dir < 0 || !dir && retreats); },
    get homes() { return !!trip?.home; }, get ends() { return edge === out && !dir && (!mine || walk.reading.over); },
    get light() { const a = choice ?? early ?? (again && points[again.n].arm); return a && a.edge.part !== 'join' ? a.edge : (edge?.part === 'fork' && dir ? edge : null); },
    get asks() { const list = waits() && points[edge.to].fork && points[edge.to].out; return list && list.length > 1 && distance(feet(), nodes[edge.to]) < .2 * foot ? list.map(a => a.edge) : null; },
    get ring() {
      const { ring = null } = (choice?.edge.part === 'round' ? choice.edge : edge) ?? {}; if (ring === null || !walk.reading.ready || dir < 0 && choice?.edge.part !== 'round' || across || this.asks) return null;
      return net.discs.find(o => o.path === ring) ?? null;
    }
  };
}
