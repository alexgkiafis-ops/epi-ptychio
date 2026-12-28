/* A pigeon with no respect for the arrows. The same twelve questions after every frame of a named
   or random game, then try to lose as many commands and frames as possible from each different fault.
   node --test test/mess.test.js     MESS=300 SEED=7 for five minutes. Each printed game plays in kit/mess.js.
   wander visits every real place under the same frame checks. We see his feet, the sign, the train and what E actually offers. No guesses from the reader's history. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from "../src/game/places.js";
import { player, wander, yard } from './kit/mess.js';
import { accepts, parse } from '../src/theory/regex.js';
import { closest } from '../src/courses/k25/land/track.js';

const station = parse('b*a*'), distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ground = p => p.high < .05, end = p => p.net.nodes[p.net.end], start = p => p.net.nodes[p.net.start];
const outside = ({ x, y, net: { box: b } }) => Math.max(b.x0 - x, x - b.x1, b.y0 - y, y - b.y1) > 1.7;
const quiet = k => !k.x && !k.z && !k.jump, left = k => k?.x === -1 && !k.z && !k.jump;
const nearDisc = p => p.net.discs.find(d => distance(p, d) < .55 * p.net.s);
const round = (p, d) => p.id + '-round-' + p.net.discs.indexOf(d);
/* The pigeon does not shrink as fast as a sixteen-sign drawing does. */
const touch = net => Math.max(.85 * net.s, .65 * net.foot) + .04;

/* Read the drawing as a nondeterministic machine. From every possible node after the shorter
   word, take one matching plate and flood along unlettered rails again. In (a∪ab)* the a alone
   can leave us both at the disc and before b. A single chosen route would lose one of those.
   A plate has width. While the bird is on it, either the old or the new word may be showing. */
function drawing(net) {
  const { edges, s } = net, first = net.reach(net.start), cache = new Map([['', first]]);
  function after(word) {
    if (!cache.has(word)) {
      const was = after(word.slice(0, -1)), next = new Set();
      for (const e of edges) if (e.letter === word.at(-1) && was.has(e.from)) for (const n of net.reach(e.to)) next.add(n);
      cache.set(word, next);
    }
    return cache.get(word);
  }
  function possible(p) {
    const { word } = p, before = after(word), pad = touch(net);
    if (!word && distance(p, start(p)) < 1.1) return true;
    if (net.discs.some(d => before.has(d.n) && distance(p, d) < .85 * s + .04)) return true;
    for (const e of edges) {
      const q = closest(e.pts, p.x, p.y);
      if (q.d > .7 * s + .04) continue;  /* the bed, including the step sideways onto it */
      if (before.has(e.from) && (!e.plate || q.s <= e.at + pad)) return true;
      if (e.plate && q.s >= e.at - pad && word.endsWith(e.letter) && after(word.slice(0, -1)).has(e.from)) return true;
    }
    return false;
  }
  return { first, after, possible };
}

const missing = new Set();
function observe(report) {
  let map, tree, previous, priorKey, beforeStep, held, still = 0, away = 0, chosen = false;
  let arrival, replies, press, returnFrom, cameFromEnd, push, lap, extra, lastTalk = -Infinity;
  function R1(p, k) {
    if (p.wagons !== undefined && p.wagons !== p.word) report('R1 The wagons spell something other than the word.');
    if (p.over && !accepts(tree, p.word)) report('R1 The train at the end cannot be made from this sign.');
    /* The rails may already have taken him a step before the >. */
    if (p.ready && !p.over && p.on && ground(p) && !k.jump && p.x >= 0 && !map.possible(p))
      report('R1 The word on the train cannot lead to this stretch of track.');
    if (!previous || k.at || k.jump || !p.on || !previous.on || !ground(p) || !ground(previous) || !p.ready || !previous.ready) {
      lap = null; return;
    }
    if (!p.word.startsWith(previous.word) && !previous.word.startsWith(p.word))
      report('R1 Stepping on a plate swaps out a wagon instead of adding one.');
    if (p.word.length > previous.word.length) {
      const plate = p.net.edges.some(e => e.plate && e.letter === p.word.at(-1) && distance(p, e.plate) <= touch(p.net) + .12);
      if (!plate) report('R1 A wagon appears without its plate underfoot.');
    }
    /* A whole circuit can spell a legal word even if *none* of its plates worked.
       On an unbranched round remember the two arms in order, and count the letters once.
       A reversal, a shortcut or jumping clear makes that evidence useless. */
    const d = nearDisc(previous);
    if (!lap && d && p.led && !previous.led) {
      const edges = p.net.edges.filter(e => e.ring === d.path);
      if (edges.every(e => e.part === 'sym' || e.part === 'round'))
        lap = { d, word: previous.word, add: edges.map(e => e.letter).join(''), far: edges.find(e => e.plate).plate.y };
    }
    if (lap) {
      const { d, far } = lap, x = (p.x - d.x) / p.net.s;
      if (p.y > d.y + p.net.s && x > 1) { if (lap.back) lap = null; else lap.out = true; }
      if (lap?.out && p.y >= far - .15 * p.net.s) lap.across = true;
      if (lap?.across && x < -1) lap.back = true;
      if (lap?.back && distance(p, d) < .45 * p.net.s) {
        if (p.word === lap.word) report('R1 A full round over the plates leaves exactly the same train.');
        else if (p.word.length > lap.word.length && p.word !== lap.word + lap.add)
          report('R1 A full round adds different letters from the ones on its plates.');
        lap = null;
      }
      if (!p.led) lap = null;
    }
  }

  /* Only a continuous, unambiguous push along the main line owes a stop. A fresh push on
     the disc, a jump, and the far side of a round (where left goes forward) are different. */
  function R2(p, k) {
    const { net } = p, s = net.s;
    if (left(k) && ground(p) && p.on) {
      for (const d of net.discs) if (net.edges.some(e => e.to === d.n && e.ring === null) &&
        held.x > d.x + s + .1 && Math.abs(held.y - d.y) < .15 * s && Math.abs(p.y - d.y) < .12 * s &&
        p.x < d.x - .82 * s && p.x > d.x - 2.2 * s)
        report('R2 Holding back carries the pigeon past a disc without a stop.');
    }
    if (!push && previous && k.z === 1 && !k.x && !k.jump && !k.e && previous.on && !previous.led && !previous.talking && priorKey.z !== 1) {
      const d = nearDisc(previous);
      if (d && (map.first.has(d.n) || map.after(previous.word).has(d.n))) push = { at: previous.time, d };
    }
    if (push && (k.jump || k.at || k.x || k.z < 0 || k.e || p.y > push.d.y + .6 * s)) push = null;
    if (push && p.time - push.at >= 1) {
      if (distance(p, push.d) < .55 * s) report('R2 Pushing into the round leaves the pigeon on the disc.');
      push = null;
    }
  }

  function R3(p, k) {
    if (left(k) && held.on && held.x > 1.1 && p.x < -.18 && Math.abs(p.y) < .12 && ground(p))
      report('R3 Holding back runs straight past the > and out of the game.');
    if (distance(p, start(p)) < .1 && ground(p) && !p.led && p.word)
      report('R3 The train is still carrying letters at the >.');
  }

  function R4(p, k) {
    if (!left(k)) cameFromEnd = null;
    else if (!left(priorKey) && previous?.over && distance(previous, end(p)) < .55 && ground(previous))
      cameFromEnd = previous.time;
    if (cameFromEnd != null && p.time - cameFromEnd > .35 && (p.over || !p.on && distance(p, end(p)) < .9))
      report('R4 Walking back from a finish leaves the train closed.');
  }

  function R5(p, k) {
    if (left(k) && distance(held, end(p)) < .25 && !held.over && ground(held) && p.time - held.time >= .3 && p.time - held.time < .55 && !p.on && !p.led)
      report('R5 A clear push back from the buffer fails to take the rails.');
  }

  function R6(p, k) {
    if ((!k.at && still < .18) || !ground(p) || p.talking || p.ready) return;
    const d = nearDisc(p);
    if (d && map.first.has(d.n)) report('R6 Stepping onto a disc that needs no letters fails to start the train.');
    if (distance(p, end(p)) < .2 && map.first.has(p.net.end))
      report('R6 The empty train cannot start at the buffer even though the sign allows it.');
  }

  function R7(p, k) {
    if (!ground(p) || (!k.at && still < .2) || p.talking || p.led) return;
    const d = nearDisc(p), buffer = distance(p, end(p)) < .2;
    const n = d?.n ?? (buffer ? p.net.end : p.net.edges.find(e => e.plate && distance(p, e.plate) < .25 * p.net.s)?.from);
    if (n == null || map.first.has(n)) return;
    if (k.at && !chosen && (p.word || p.ready)) report('R7 Joining beyond a missing letter invents a train.');
    if (!p.ready && p.hasHome && p.offered !== p.home)
      report('R7 Stranded beyond a missing letter, the pigeon gets no E to the >.');
  }

  function R8(p, k, fresh) {
    if (!p.hasHome) return;
    if (previous?.talking) lastTalk = p.time;
    if (fresh && k.e && previous?.over && previous.time - lastTalk < .12 && !previous.talking && !extra) extra = previous;
    if (extra && (!quiet(k) || p.time - extra.time > .6 || k.at || fresh && k.e && extra !== previous)) extra = null;
    if (extra && extra.x - p.x > .6) report('R8 One extra E after closing the last words sends the pigeon away.');
    if (p.over && !p.talking && distance(p, end(p)) < .2 && still > 1 && p.time - lastTalk > 1.1 && p.offered !== p.home)
      report('R8 There is no E to start again after the last words.');
    if (fresh && k.e && previous?.offered === p.home && !previous.talking && quiet(k)) returnFrom = previous;
    if (!returnFrom) return;
    if (!quiet(k) || k.at) returnFrom = null;
    else if (distance(p, start(p)) < .15) {
      if (p.word || p.over || !p.ready) report('R8 E returns to the > without an empty train ready to go.');
      returnFrom = null;
    } else if (p.time - returnFrom.time > 7 || p.time - returnFrom.time > .65 && distance(p, returnFrom) < .08)
      report('R8 E promises the > but never takes the pigeon there.');
  }

  function R9(p) {
    away = outside(p) && !(p.over && p.talking) ? away + 1 / p.hz : 0;
    if (away > .3 && (p.ready || p.word || p.wagons)) report('R9 The train stays behind after the pigeon leaves.');
    if (away > .3) chosen = false;
  }

  /* Answers include rattles. Conversation is a separate promise on a successful arrival.
     Give the speaker time to catch up, and never require the pigeon to wait for her. */
  const heard = new Set();
  function R10(p) {
    const buffer = distance(p, end(p));
    if (buffer > 1.5 || !ground(p) || previous?.over && !p.over) { arrival = null; replies = p.answers; return; }
    if (!arrival && p.over && !previous?.over && previous?.ready) {
      arrival = { time: p.time, count: previous?.saidCount ?? 0, word: p.word, fresh: !heard.has(p.word), talking: previous?.talking };
    }
    if (!arrival) return;
    const elapsed = p.time - arrival.time;
    if (p.answers !== undefined && elapsed > .25 && p.answers <= replies)
      report('R10 Reaching the buffer gets neither an answer nor a rattle.');
    if (p.answers !== undefined && p.answers > previous?.answers && previous.answers > replies && still > .3)
      report('R10 Standing still at the buffer gets several answers to the same train.');
    const speaker = p.id === 'five' ? 'Λένα' : 'Γιαγιά';
    if (p.said.slice(arrival.count).some(([who]) => who === speaker)) heard.add(p.word);
    if (arrival.fresh && elapsed > 4.3 && !p.said.slice(arrival.count).some(([who]) => who === speaker)) {
      if (arrival.talking) report('R10 The last train is still being discussed and the next gets no new words.');
      else if (p.id !== 'five') report('R10 Grandma says nothing about a finished train.');
      else if (!arrival.word) report('R10 Lena says nothing about the empty train.');
      else if (accepts(station, arrival.word)) report('R10 Lena says nothing about a train the station accepts.');
      else report('R10 Lena never explains why this train cannot enter the station.');
    }
  }

  function R11(p, k, fresh) {
    const d = nearDisc(p);
    if (d && still > .14 && !p.led && !p.talking && ground(p) && (map.first.has(d.n) || map.after(p.word).has(d.n)) && p.offered !== round(p, d))
      report(p.over ? 'R11 After finishing, there is no E on returning to a disc.' :
        p.word ? 'R11 Returning to an earlier disc with wagons leaves no E for another round.' :
        'R11 Standing on a playable disc with nobody speaking, the pigeon has no E for a round.');
    if (fresh && k.e && previous?.offered?.startsWith(p.id + '-round-') && !previous.talking && !previous.led && !press)
      press = previous;
    if (!press) return;
    if (k.at || !quiet(k) || distance(p, press) > .3 * p.net.s || p.word !== press.word) press = null;
    else if (p.time - press.time > .6) report('R11 Pressing the offered E leaves the pigeon and train motionless.');
  }

  function R12(p, k) {
    /* A step toward the > from a little to one side can already be on the bed. The metre
       at either mouth does not extend along the sleepers or across the rest of the yard. */
    const near = a => Math.min(distance(a, start(p)), distance(a, end(p))) <= 1.1 ||
      Math.abs(a.y) < .6 && (a.x < 0 && a.x >= -1.1 || a.x > end(p).x && a.x <= end(p).x + 1.1);
    if (k.at) chosen = false;
    if (near(p) || previous && !k.at && near(previous)) {
      /* Knowing the signs excuses him from the four lessons. His own board is still in play. */
      chosen = true;
    }
    if (k.e && (previous?.offered === p.home || previous?.offered?.startsWith(p.id + '-round-'))) chosen = true;
    if (previous && nearDisc(previous) && k.z === 1 && !k.x) chosen = true;
    if (!chosen && (p.on || p.led)) report('R12 The rails grab someone who is only crossing the yard.');
  }

  function frame(p, k) {
    if (!map) {
      map = drawing(p.net); tree = parse(p.text);
      if (p.wagons === undefined) missing.add('rails.wagons (wagon letters)');
      if (p.answers === undefined) missing.add('rails.answers (answer and rattle counts)');
      if (!p.hasHome) missing.add('<id>-home (E to the >)');
      replies = p.initialAnswers;
    }
    const fresh = previous?.index !== p.index;
    if (fresh) beforeStep = previous;
    if (!previous || !left(k) || !left(priorKey)) held = previous ?? p;
    still = previous && distance(p, previous) < .012 && ground(p) ? still + 1 / p.hz : 0;
    R1(p, k); R2(p, k); R3(p, k); R4(p, k); R5(p, k); R6(p, k); R7(p, k); R8(p, k, fresh);
    R9(p); R10(p); R11(p, k, fresh); R12(p, k);
    p.saidCount = p.said.length; previous = p; priorKey = k;
  }
  function step(p, command) {
    const q = beforeStep;
    if (!q || !ground(q) || q.led || !(q.on || distance(q, end(q)) < .2)) return;
    if (command === 'rewind' && q.x > .7 && (distance(p, start(p)) > .2 || p.word || !p.ready))
      report(p.x < -.2 ? 'R3 Holding back runs straight past the > and out of the game.' :
        'R3 Repeated pushes back fail to stop at the > with just the engine.');
    if (command === 'finish' && q.ready && !q.over && map.possible(q) && !p.over)
      report('R10 Pushing on and choosing at forks never finishes the train.');
  }
  return { frame, step };
}

const more = ['ba*', 'b*a*', '(a*b*)*', '((ab)*b)*', '(a∪b)*a', 'a∪b∪aa', 'b(a∪b)a*', '(aa∪bb)*',
  'a*∪b*∪ab', '((a*b)*b)*', 'a(ba)*b', '(a∪(ba)*)b', '(a∪b)(a∪b)', 'ab'.repeat(8), 'a*'.repeat(8)];
const all = [...yard, ...more], rates = [10, 30, 60];
function* named() {
  const b = 'at >; right 1.9; E; wait 2', bb = b + '; E; wait 2', ab = 'at >; right .9; E; wait 2; right 1.1; E; wait 2';
  yield ['another b after the end', 'a*b*', bb + '; right 1.2; read; left .9; E; wait 2; right 1.2; wait 5'];
  yield ['past a and straight to the end with bb', 'a*b*', bb + '; right 1.2; wait 5'];
  yield ['straight past both stars with the engine alone', 'a*b*', 'at >; finish; wait 5'];
  yield ['enter from the end and make b', 'a*b*', 'at end; left .85; E; wait 2; right 2'];
  for (const [prefix, word] of [[ab, 'ab'], [b, 'b']]) for (const take of ['E', 'down 2'])
    yield ['back to a with ' + word + ', then ' + take, 'a*b*', prefix + '; left 1.1; wait .3; ' + take + '; wait 2; finish'];
  yield ['a train Lena must refuse', 'a*b*', ab + '; finish; wait 5'];
  yield ['the disc behind a compulsory b', 'ba*', 'at disc 0; wait .3; E; wait 8; finish'];
  yield ['the same disc after taking b', 'ba*', 'at >; right 1.35; E; wait 2; finish; rewind'];
  yield ['the other branch', 'a∪b', 'at >; right .6; down 1.2; left 1.6; let go; right .6; up 2'];
  yield ['back by the lower branch', 'a∪b', 'at >; right down 3; read; left 1.1; right 2'];
  yield ['back between two forks', '(a∪b)(a∪b)', 'at >; right .5; down 2; let go; rewind'];
  yield ['land on the return arm', '(aa∪bb)*', 'at >; right .2; jump down .6; right down .333; wait .5', 30];
  yield ['the empty space behind the b', 'ba', 'at >; right .47; down 1; wait 5; at plate 0; tap left; wait .2; up .8', 30];
  for (const t of yard) {
    const stars = t.includes('*'), mid = t === 'a∪b' ? 'right .5; down .8' : stars ? 'right ' + (t === '(ba)*' ? 1.1 : .9) + '; E; wait 2.5' : 'right .7';
    yield ['come in backwards', t, 'at end; wait .3; left 4; let go; right 4'];
    yield ['E at a fresh buffer', t, 'at end; wait 1.2; E; wait 8'];
    yield ['hold both ways', t, 'at >; right 4; left 5; let go; right 4'];
    yield ['taps on a sleeper', t, 'at >; ' + mid + '; tap left; tap right; tap left; tap right; E; finish'];
    yield ['finish three times', t, 'at >; finish; read; rewind; finish; rewind; finish; wait 5'];
    yield ['one E too many, then home', t, 'at >; finish; E; E; E; read; wait 1.2; E; wait 8; finish'];
    yield ['try E at both ends', t, 'at >; E; finish; read; wait 1.2; E; wait 8'];
    yield ['go away after finishing', t, 'at >; finish; away; read; wait 2; back; left 2'];
    const across = [1.55, 1.8, 1.7, 2.1, 2.7][yard.indexOf(t)];
    /* Pass inside the legs of the next row of signs. */
    yield ['return from the opposite end', t, 'at >; finish; away; read; up .35; wait .2; left ' + across + '; wait .2; back; finish'];
    yield ['come back to a different part', t, 'at >; ' + mid + '; away; wait 1; at end; E; wait 8'];
    yield ['return from the side', t, 'at >; ' + mid + '; away and back; E; right 2'];
    yield ['cross the sleepers', t, 'at beside; up 2; let go; down right 1'];
    yield ['only passing through', t, 'passing; at approach; right 3'];
    for (let i = 0; i < t.match(/[ab]/g).length; i++) yield ['E on plate ' + i, t, 'at plate ' + i + '; wait .3; E; wait 7; right up .6'];
    if (!stars) continue;
    for (let i = 0; i < t.match(/\*/g).length; i++) {
      const disc = 'at disc ' + i, take = 'at >; right ' + (i ? 1.9 : t === '(ba)*' ? 1.1 : .9);
      yield ['side entrance', t, disc + '; wait .3; E; wait 3; finish'];
      yield ['push from the side', t, disc + '; down 2.8; finish'];
      yield ['step onto the far side', t, 'at round ' + i + '; E; left .4; right .6; jump up 1'];
      yield ['overshoot and turn back', t, take + '; right .4; left .7; E; wait 2.6; finish'];
      yield ['push before the disc on the way back', t, take + '; right .5; left .4; down 2.6; finish'];
      yield ['turn in the middle', t, take + '; E; wait .65; right .8; left .5; wait 1; finish'];
      yield ['jump off a round', t, take + '; E; wait .6; jump down 1.5; up .8; E'];
      yield ['many quick presses', t, take + '; E; E; E; E; E; wait 3; finish'];
      yield ['hold an arrow with E', t, take + '; E right .5; wait 3; finish'];
    }
  }
}

function random(seed) {
  const pick = a => a[(seed = Math.imul(1664525, seed) + 1013904223 >>> 0) % a.length];
  return (t, lap) => {
    const discs = t.match(/\*/g)?.length ?? 0, plates = t.match(/[ab]/g).length;
    const where = discs ? 'at disc ' + pick([...Array(discs).keys()]) : 'at plate ' + pick([...Array(plates).keys()]);
    const start = pick(['at >', 'at >', 'at >', 'at end', where, lap ? 'at beside' : 'at >']);
    const list = [start, start === 'at >' ? 'right ' + pick([.4, .8, 1.1, 1.6]) : start === 'at end' ? 'left .5' : 'E'];
    for (let i = 0; i < (lap ? 24 : 9); i++) {
      const dir = pick(['right', 'left', 'down', 'right down', 'left', 'right', 'up', 'right up', 'down', 'left up', 'left down']);
      const move = dir + ' ' + pick([.1, .2, .4, .6, .9, 1.2, .3]);
      list.push(pick([move, move, move, move, move, 'tap ' + dir, 'let go', 'wait .5', 'E', 'E ' + move, 'jump ' + move]));
    }
    list.push(pick(['finish', 'rewind', 'wait 1', 'E', 'right 1.5']));
    return list;
  };
}

const duration = cmd => Number(/ ([.\d]+)$/.exec(cmd)?.[1] ?? .1);
const hold = cmd => !cmd.startsWith('at ') && / [\d.]+$/.test(cmd);
const lasting = (cmd, secs) => cmd.replace(/ [\d.]+$/, ' ' + +secs.toFixed(3));
const cost = a => a.length * 100 + a.reduce((n, c) => n + (c.startsWith('at ') ? 0 : duration(c)), 0);
const shorter = (a, b) => cost(a) < cost(b) || cost(a) === cost(b) && a.join().length < b.join().length;
async function shrink({ line, hz, commands }, fails, until, holds) {
  let a = commands;
  const tryIt = async b => {
    if (!b.length || performance.now() >= until || !await fails(line, b, hz)) return false;
    a = b; return true;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const key = a[i].replace(/ [\d.]+$/, '');
    if (/^(right|left|up|down|wait)$/.test(key) && hold(a[i]) && a[i - 1].replace(/ [\d.]+$/, '') === key && hold(a[i - 1]))
      await tryIt(a.toSpliced(i - 1, 2, lasting(a[i], duration(a[i - 1]) + duration(a[i]))));
  }
  for (let size = Math.floor(a.length / 2); size; size >>= 1)
    for (let i = a.length - size; i >= 0; i--) await tryIt(a.toSpliced(i, size));
  if (holds) for (let i = 0; i < a.length; i++) {
    const c = a[i]; if (!hold(c)) continue;
    let lo = 0, hi = Math.round(duration(c) * hz);
    while (hi > lo + 1) {
      const mid = lo + hi >> 1;
      if (await tryIt(a.with(i, lasting(c, mid / hz)))) hi = mid;
      else lo = mid;
    }
  }
  return a;
}

test('everything a pigeon can do wrong on the five little lines', async t => {
  const seconds = Number(process.env.MESS) || 0, seed = Number(process.env.SEED ?? 7);
  const started = performance.now(), until = started + (seconds || 6.4) * 1000;
  const play = await player(), games = random(seed), best = new Map(), reduced = new Set(), cache = new Map();
  let count = 0, frames = 0;
  async function run(line, commands, hz, name, wanted) {
    const key = hz + '/' + line + '/' + commands.join(';');
    if (wanted && cache.has(key)) return cache.get(key).has(wanted);
    const found = new Set();
    let i = 0, beginning = 0, now, carrying = false, leftAt, crossing;
    function report(problem) {
      if (found.has(problem)) return;
      found.add(problem);
      if (wanted) return;
      const game = commands.slice(0, i + 1);
      /* No later frame of a hold can have caused this failure. */
      if (hold(game[i]) && now > beginning && now - beginning < duration(game[i])) game[i] = lasting(game[i], now - beginning);
      if (best.has(problem) && !shorter(game, best.get(problem).commands)) return;
      best.set(problem, { line, hz, commands: game, name }); reduced.delete(problem);
    }
    const check = observe(report);
    const full = await play(line, commands, { hz, frame(p, key) {
      i = p.index; now = p.time; check.frame(p, key);
      if (!wanted) frames++;
      if (line === 'ba' && p.word && !p.over) carrying = true;
    }, step(p, c) {
      check.step(p, c); beginning = p.time;
      /* The old reader forgets the word even while a wagon still bars the way. Walk the
         same last few steps in an empty yard too. This needs no view of the wagons. */
      if (carrying && outside(p) && !p.ready) leftAt ??= p.time;
      if (c === 'at plate 0' && p.time - leftAt > .8 && !p.ready) crossing = i;
    } });
    if (crossing != null && commands.at(-1).startsWith('up ')) {
      const free = await play(line, commands.slice(crossing), { hz });
      if (full.y < -1 && free.y < full.y - .5 && !full.ready && !free.ready)
        report('R9 An abandoned train still blocks a walk that is clear on a fresh line.');
    }
    if (wanted) cache.set(key, found);
    return found.has(wanted);
  }
  for (const [name, line, game, hz = 10] of named()) {
    await run(line, game.split('; '), hz, name); count++;
  }
  let lap = 0;
  do {
    for (const hz of rates) for (const line of all) {
      if (lap && performance.now() >= until) break;
      await run(line, games(line, lap), hz, 'seed ' + seed); count++;
    }
    /* Give every fault a turn at losing whole commands before spending the rest of the
       time on individual frames. Shorter holds can make more commands unnecessary. */
    for (let pass = 0; reduced.size < best.size && performance.now() < until; pass++) {
      for (const [problem, game] of best) if (!reduced.has(problem)) {
        const fails = (line, a, hz) => run(line, a, hz, null, problem);
        const next = await shrink(game, fails, until, pass > 0);
        if (pass && game.commands === next) reduced.add(problem);
        game.commands = next;
      }
    }
    cache.clear(); lap++;
  } while (seconds && performance.now() < until);
  /* Always try the actual one-line reproductions afresh, even after a timed search. */
  for (const [problem, { line, commands, hz }] of best)
    assert.ok(await run(line, commands, hz, null, problem), 'Could not replay ' + problem + ' ' + line + ' ' + commands.join('; ') + ' at ' + hz);
  if (missing.size) t.diagnostic('Unavailable here, skipped once for the suite — ' + [...missing].join(', '));
  t.diagnostic(count + ' games, ' + frames + ' frames before shrinking, seed ' + seed);
  const failures = [...best].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })).map(([problem, game]) =>
    problem + ' (from ' + game.name + ')\nnode test/kit/mess.js "' + game.line + '" "' + game.commands.join('; ') + '" ' + game.hz);
  if (failures.length) assert.fail('\n' + failures.join('\n'));
});

test('pressing on, losing the way and pressing E in every place', async () => {
  let seed = Number(process.env.SEED ?? 7);
  for (const [name, place] of Object.entries(PLACES)) await wander(name, await place.load(), seed++, 36);
});

test('one push too soon at the disc, crossing the engine, playing past unfinished explanations', async () => {
  const { enter } = await import('./kit/place.js'), { plays } = await import('./kit/small.js');
  const { before } = await import('../src/courses/k25/plain/play.js');
  const g = await enter(await PLACES['k25/plain'].load(), { name: 'k25/plain', mem: before('wire') });
  const p = g.probe, { yard, five } = p.S.wire.probe;
  const visit = (stage, extra) => g.back({ from: 'k25/town', how: { seamless: true }, at: { x: 50, z: -61, y: 1 }, mem: { ...before(stage), ...extra } });
  for (const r of [...yard, five]) {
    await visit('wire', { lena: 2 });
    const a = r.where({ start: true }); g.stand(a.x, a.z, Math.PI); await g.run(.5);
    await g.push(0, -1, .85); await g.push(0, -1, .9); assert.ok(g.hero.z < a.z - 4);
  }
  for (const t of [.8, .85, .9]) {
    await visit('wire', { lena: 2 }); g.stand(35.6, -13.6, Math.PI); await g.run(.5);
    await g.push(1, 0, t); await g.push(0, 1, .33); await g.run(.5); const { x, z } = g.hero;
    await g.push(1, 0, 1.3); assert.ok(Math.hypot(g.hero.x - x, g.hero.z - z) > 2, [t, x, z, g.hero.x, g.hero.z].join());
  }
  for (const [i, sign, w] of [[2, 'a*', 'a'], [3, '(ba)*', 'ba']]) {
    const empty = 'rail-' + sign + '-empty', { WIRE } = await import('../src/courses/k25/plain/lines.js');
    await visit('wire', { lena: 2, owed: [empty] });
    await plays(g, yard[i], '>', '0', 'on'); await g.run(1);
    assert.equal(yard[i].wagons, w); assert.ok(!WIRE.signs[sign]('').includes(g.talking?.text)); await g.read();
  }
  await visit('entry', { lena: 1, owed: ['lena'] });
  const q = p.things.entry.where({ state: 'p0' }); g.stand(q.x, q.z);
  assert.ok(await g.until(() => g.talking, 9)); assert.equal(g.goal, null); await g.read(); assert.ok(g.goal?.text);
  await visit('silo', { atStop: true, owed: ['closure'] });
  const t = p.WHO.tasos; g.stand(t.x + 1.2, t.z + .6); assert.ok(await g.until(() => g.talking));
  await g.push(1, 0, 5); await g.run(3); assert.ok(g.goal?.at, 'whoever walks on sees where to'); assert.ok(await g.until(() => !g.talking, 25));
  g.stand(t.x + 1.2, t.z + .6); g.face(t); await g.run(.4); await g.read();
  assert.ok(g.mem.tasos); g.leave();
  const c = await enter(await PLACES['k25/coast'].load(), { mem: { seen: true, hill: 'told', heard: true, met: true, pier: true, at: { n: 1, text: 'turnstile' } } });
  c.place.spots.find(s => s.id === 'slot').do(); await c.until(() => c.talking); await c.act();
  await c.push(1, 0, 6); await c.run(4); assert.ok(c.goal?.at); assert.ok(await c.until(() => !c.talking, 25));
  assert.ok(!c.mem.owed); c.leave();
});
