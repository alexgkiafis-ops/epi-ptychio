/* A game on one of the five lines, in one line of text. Try
     node test/kit/mess.js "a*b*" "at end; left .6; E; right 2" [30]
   ba, a∪b, a*, (ba)* are the four in the yard. Everything else goes on the board (five:ba forces the fifth).
   at >, at end, at disc 0, at plate 0, at round 0 (half way round), at beside. Count from zero in drawing order.
   right .7, hold left up 1, tap down, wait 2, let go, E, E right .4, jump up, read (all the talk),
   away (3 m beyond the line), back (retrace it), away and back. A tap or an omitted time means .1 s.
   finish / rewind keep pushing to the end / >, letting go at stops and choosing the upper branch.
   Begin with "passing; at approach" to run through the yard with no lesson to do.
   wander(name, room, seed, steps) walks through a whole place. await player() builds the yard once. await play(text, game, { hz, frame, step }) starts afresh each time.
   frame(now, key) sees every single frame. step(now, command) sees the result of each command. */
import { enter, rate } from './place.js';
import { Group } from 'three';
import { parse } from '../../src/theory/regex.js';
import { point } from '../../src/courses/k25/land/track.js';

const { createWire, YARD } = await import('../../src/courses/k25/plain/wire.js'), { before } = await import('../../src/courses/k25/plain/play.js');
const { createStory } = await import('../../src/courses/k25/story.js'), lines = await import('../../src/courses/k25/plain/lines.js'), { button } = await import('../../src/ui/pieces.js');

/* A place for the kit with just the telegraph station. Same wire, five machines, obstacles, spots,
   feet and conversation queue. Leave out the fields and the train to town. Both speakers are already
   within earshot at the buffer, so a silent arrival can't be blamed on a long walk across the yard. */
function createPlace(game) {
  const scene = new Group(), world = { solids: [], floor: 1 }, laid = [], spots = [], room = { scene, world, boards: {}, views: {}, tape() {} };
  const WHO = { granny: { name: 'Γιαγιά' }, lena: { name: 'Λένα' } }, story = createStory(game, WHO, { camera() {} });
  function lay(thing) {
    laid.push(thing); scene.add(thing.group); world.solids.push(...thing.solids); spots.push(...thing.spots); return thing;
  }
  const wire = createWire({ game, room, lessons: story.lessons, walks: { send() {}, halt() {} }, mem: game.mem, hero: game.hero, WHO, lines, lay, button, keep: game.keep,
    P: { lena: { wire: {} }, telegraph: { x: 30, z: -30 } }, near: (a, b, d) => Math.hypot(a.x - b.x, a.z - b.z) < d,
    tell: story.tell, busy: story.busy, pause: story.pause, talking: () => story.talking });
  return { scene, world, spots, probe: wire.probe, spawn: { x: 17, z: -9, y: 1 },
    start() { game.frame({ yaw: Math.PI, pitch: 1.1, reach: 9 }, 0); story.clear(); wire.load(); },
    update(dt, time, who) { for (const t of laid) t.update(dt, time, who); wire.update(dt, time, who, true); },
    listen(end) { for (const w of Object.values(WHO)) Object.assign(w, end, { z: end.z + 2 }); }
  };
}

const compact = t => t.replace(/\s/g, '').replaceAll('|', '∪');
export const yard = [...YARD.map(y => compact(y.sign)), 'a*b*'];
const memory = text => ({ ...before('wire'), lena: 2, signs: [], board: { text, n: text.length } });
const directions = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
export function keys(command) {
  const parts = command.toLowerCase().replaceAll('+', ' ').split(/\s+/), timed = /^(?:\d*\.)?\d+$/.test(parts.at(-1)), secs = timed ? Number(parts.pop()) : .1;
  let x = 0, z = 0;
  for (const k of parts) {
    if (['tap', 'hold', 'let', 'go', 'wait', 'e', 'jump'].includes(k)) continue;
    if (!Object.hasOwn(directions, k)) throw Error('Unknown key ' + k);
    x += directions[k][0]; z += directions[k][1];
  }
  return { x, z, secs, e: parts.includes('e'), jump: parts.includes('jump') };
}

function stand(r, cmd) {
  const [, place, i = 0] = cmd.split(/\s+/), { net } = r;
  if (place === '>' || place === 'start') return r.where({ start: true });
  if (place === 'end') return r.where({ end: true });
  if (place === 'beside') return net.world(net.nodes[net.end].x / 2, net.box.y1 + 1);
  if (place === 'plate') {
    const e = net.edges.filter(e => e.plate)[i];
    if (!e) throw Error('There is no plate ' + i);
    return r.where({ path: e.path });
  }
  if (place === 'approach') return net.world(-2, 0);
  const d = net.discs[i];
  if (!d) throw Error('There is no disc ' + i);
  if (place === 'disc') return r.where({ disc: d.path });
  if (place === 'round') {
    /* At a fork the halfway point of the rectangle may be on bare ground. Walk the first arm. */
    const edges = [];
    let node = d.n;
    do {
      const e = net.out(node).find(a => a.ring === d.path);
      edges.push(e); node = e.to;
    } while (node !== d.n);
    let at = edges.reduce((sum, e) => sum + e.length, 0) / 2;
    for (const e of edges) {
      if (at <= e.length) { const p = point(e.pts, at); return net.world(p.x, p.y); }
      at -= e.length;
    }
  }
  throw Error('Unknown place ' + cmd);
}

export async function player() {
  const g = await enter({ createPlace }, { name: 'k25/plain', mem: memory(yard[4]) });
  return async function play(line, script, { hz = 30, frame, step } = {}) {
    const text = compact(line.replace(/^five:/, '')), i = line.startsWith('five:') ? -1 : yard.slice(0, 4).indexOf(text);
    if (!/^[ab∪()*]{1,16}$/.test(text)) throw Error('The board takes up to sixteen signs from ab∪()*');
    parse(text);
    const commands = (Array.isArray(script) ? script : script.split(';')).map(s => s.trim()).filter(Boolean);
    const passing = commands[0] === 'passing';
    if (!(hz > 0 && Number.isFinite(hz))) throw Error('Expected frames per second');
    rate(hz); g.leave(); await g.back({ mem: { ...memory(i < 0 ? text : yard[4]), known: passing } });
    const r = i < 0 ? g.probe.five : g.probe.yard[i], id = i < 0 ? 'five' : 'line-' + i, { net } = r, end = r.where({ end: true });
    g.place.listen(end);
    const home = id + '-home', hasHome = g.game.spots.some(s => s.id === home), initialAnswers = r.answers;
    let key, from, stop, index = 0, ticks = 0, last;
    function see() {
      const { x, y, z } = g.hero, p = net.page(x, z), w = r.wagons;
      return { net, text, id, home, hasHome, hz, index, passing, time: ticks / hz, x: p.x, y: p.y, high: y - 1, on: r.on, led: r.led,
        ...r.reading, wagons: Array.isArray(w) ? w.join('') : w, answers: r.answers, initialAnswers, offered: g.offered(), talking: !!g.talking, said: g.said };
    }
    const push = async (k, until) => {
      key = k; stop = until;
      if (k.e) await g.act(0);
      await g.push(k.x, k.z, Math.max(k.secs, 1 / hz), k.jump);
      g.halts = false; stop = null;
    };
    g.watch = () => { ticks++; last = see(); frame?.(last, key); if (stop?.()) g.halts = true; };
    last = see();
    /* A real held key, including a little too long at each stop. A blocked player gets a
       second try, never a lift to his destination. */
    async function through(forward) {
      let prevStop; const goal = net.nodes[forward ? net.end : net.start];
      for (let i = 0; i < net.nodes.length + 2; i++) {
        let still = 0, prev = last;
        const node = net.nodes.findIndex(n => Math.hypot(last.x - n.x, last.y - n.y) < .12);
        const ways = net.out(node).filter(e => e.part !== 'round');
        /* On the far side of a star, the next disc can be to the left. */
        const backwards = ways.length && net.nodes[ways[0].to].x < net.nodes[node].x;
        const key = forward && ways.length > 1 ? 'up' : forward !== !!backwards ? 'right' : 'left';
        await push(keys(key + ' 10'), () => {
          still = Math.hypot(last.x - prev.x, last.y - prev.y) < .002 ? still + 1 / hz : 0; prev = last;
          return still > .35 || last.x < -.7 || last.x > net.nodes[net.end].x + .7;
        });
        if (Math.hypot(last.x - goal.x, last.y - goal.y) < .2 || !last.on || prevStop && Math.hypot(last.x - prevStop.x, last.y - prevStop.y) < .05) break;
        prevStop = last;
        await push(keys('let go'));
      }
    }
    async function walk(cmd) {
      key = { x: 0, z: 0 };
      if (cmd === 'passing') await g.run(.1);
      else if (cmd === 'rewind' || cmd === 'finish') await through(cmd === 'finish');
      else if (cmd.startsWith('at ')) {
        const p = stand(r, cmd); g.stand(p.x, p.z, Math.PI); key.at = true; await g.run(.1);
      } else if (cmd === 'read') await g.read();
      else if (cmd === 'away and back') { await walk('away'); await walk('back'); }
      else if (cmd === 'away' || cmd === 'back') {
        if (cmd === 'away') { from = g.hero.z; await push(keys('let go .2')); }
        const to = cmd === 'away' ? r.box.z1 + 3 : from ?? end.z, z = Math.sign(to - g.hero.z);
        /* On a disc down alone asks for another round. */
        await push({ x: 0, z, secs: 4, jump: cmd === 'away' && last.on }, () => (to - g.hero.z) * z < .18);
        await push(keys('wait .3'));
      } else await push(keys(cmd));
    }
    for (const command of commands) {
      await walk(command); step?.(last, command); index++;
    }
    g.watch = null;
    return last;
  };
}

if (import.meta.main) {
  const [, , line, script, hz = 30] = process.argv, play = await player();
  let said = 0;
  await play(line, script, { hz: Number(hz), step(p, command) {
    const talk = p.said.slice(said).map(a => a.join(' ')).join(' / '); said = p.said.length;
    console.log(command, '(' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ')', p.on ? 'on' : 'free',
      'word', p.word || (p.ready ? 'ε' : '—'), p.over ? 'finished' : '', 'wagons', p.wagons ?? '?', 'E', p.talking ? 'read' : p.offered ?? '—', 'answers', p.answers ?? '?', talk);
  } });
}

/** Through a real door, wander off the route or head for the current arrow. Repeat E, too.
    The place kit checks the same three promises during the walk, the pause and the answer. */
export async function wander(name, room, seed, steps) {
  rate(30);
  const g = await enter(room, { name, course: name === 'yard' ? 'campus' : 'k25', from: 'yard' });
  const toss = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  for (let i = 0; i < steps; i++) {
    if (g.asked) g.answer(0);
    if (g.talking || g.offered() && toss() < .8) await g.act();
    const a = g.goal?.at, d = Math.floor(toss() * 8) * Math.PI / 4, t = .1 + toss();
    if (a && toss() < .55) await g.push(a.x - g.hero.x, a.z - g.hero.z, t);
    else await g.push(Math.round(Math.cos(d)), Math.round(Math.sin(d)), t, toss() < .08);
    if (toss() < .2) await g.run(.7);
  }
  await g.run(1); g.leave();
}
