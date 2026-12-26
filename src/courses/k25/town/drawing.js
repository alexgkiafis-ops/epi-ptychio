/* The cuckoo on the landing. Every arrow is editable once the path closes. Taking one keeps its old destination until
   it is laid elsewhere, so cancelling, walking away and leaving by the menu all give the same drawing back. */
import { button, row } from '../../../ui/pieces.js';
import { save } from '../../../game/save.js';
import { keepText } from '../coast/play.js';
import { createDiscs } from '../land/discs.js';
import { SLIP } from '../land/plan.js';
import { SEE } from './oven.js';
import { BIRD, CARDS as C, ORDER as G } from './lines.js';
import { chain, calls, judge, WORDS } from './play.js';

export const FLOOR = {
  id: 'cuckoo', face: Math.PI, r: 1.2, pitch: 1.24, rows: 2, near: true, alphabet: ['a'], start: 'p0',
  /* The three angles found by plan.js. Leave out its search on the walk over the bridge. */
  places: [{ id: 'p0', name: C.names[0], x: -2.1, y: 22.4, loop: 0, stubs: { a: 240 }, side: 'down' },
    { id: 'p1', x: 2.1, y: 22.4, loop: 45, stubs: { a: 120 }, side: 'down' }, { id: 'p2', x: 0, y: 26.1, loop: 90, stubs: { a: 250 }, side: 'down' }],
  post: { x: -6.68, z: 22.88, face: 0, tall: 1 + 2 * SLIP, rows: 2, wide: true, tilt: .69, asks: C.asks }
};
export const EDGE = { x: 5.9, z: 23.86, yaw: -1.72 }, VIEW = [...SEE, { ...EDGE, up: 1.5 }];
export const side = i => calls(i) ? 'yes' : 'no';

export async function drawing(game, room, story, test, rest) {
  const { mem, hero: h } = game, { oven } = room;
  let path, red, was, ready, replay, open, first;
  const D = await createDiscs(game, FLOOR, { y: 3.05, passes: false, see: VIEW, silent: true, on: {
    take(e) { was = e.was; if (red?.blame.arrow?.[0] === e.from) D.blame(null); game.sound('lift'); controls(); },
    drop(e) { if (was) D.wire([[e.from, 'a', was]]); if (red) D.blame(red.blame); controls(); },
    lay(e) {
      game.sound('mark'); store(e.from);
      replay = path.ids.slice(1).concat(path.to ?? []); D.lamp('p0'); controls();
    },
    final(id, yes) { game.sound(yes ? 'mark' : 'unmark'); store(id); controls(); }
  } }, rest);
  room.scene.add(D.group); room.world.solids.push(...D.solids); room.world.grid = null;
  game.writing({ on: D.group, at: { x: 0, y: 3.065, z: 20.25 }, face: 'up', look: Math.PI, w: 4.12, h: .59, fine: 90, tint: '#321a20',
    draw(p) { p.text(C.sign, 2.06, .3, { size: .44, ink: '#fff', wide: 4.12 }); } });
  function name() {
    path = chain(D.machine);
    for (const id of path.drop) D.sink(id);
    path.ids.forEach((id, i) => D.name(id, C.names[i]));
  }
  function store(id) {
    name();
    /* Moving an earlier arrow can give the red circle another meaning, even if it stays up. */
    const next = red && path.to && judge(D.machine);
    if (red && (id === (red.blame.arrow?.[0] ?? red.target) || red.type !== next?.type || red.word !== next.word || red.target !== next.target || red.blame.arrow?.[0] !== next.blame.arrow?.[0])) {
      red = null; D.blame(null); delete mem.red;
    }
    keepText(mem, 'cuckoo', D.text()); game.keep();
  }
  function wrong(d) {
    red = d; mem.red = d; D.blame(d.blame); D.blame({ word: d.word }); game.keep();
  }
  function sign() { D.sign(mem.sheets?.cuckoo ? C.language + '\n' + C.chalk : null); }
  function load() {
    open = replay = first = false; D.load(mem.cuckoo?.text ?? ''); name();
    ready = path.ids.length > 1 || !!path.to; red = mem.red;
    D.hang(null); D.light(null); D.glow(null); D.blame(red?.blame); D.hint(null); D.may(null);
    WORDS.slice(0, mem.hung ?? mem.called ?? 0).forEach((w, i) => D.hang(w, side(i)));
    D.blame({ word: red?.word ?? null }); D.lamp(ready ? 'p0' : null); sign();
  }
  const help = () => red && mem.fails?.[red.type] >= 3;
  const socket = () => path.to ? null : [path.last, 'a'];
  function controls() {
    const on = open && !replay && ready && !story.talking, guide = help(), a = guide ? red.blame.arrow : socket();
    const to = guide ? red.target ? [red.target] : D.down : null;
    D.may(!on ? null : { arrows: a ? [a] : !guide, centre: a ? null : 'final', to });
    D.hint(!on ? null : !a ? guide && { state: red.target } : !D.held ? { socket: a } : guide && { states: to });
    if (!on) return story.panel(null);
    const id = D.held?.from ?? a?.[0], i = path.ids.indexOf(id);
    story.panel('cuckoo ' + i + !!D.held + !!guide, () => {
      const parts = [];
      if (i >= 0) { const el = document.createElement('p'); el.className = 'piece asks'; el.textContent = C.questions[i]; parts.push(el); }
      if (D.held) parts.push(button('Άκυρο', () => D.drop(), { key: 'KeyQ' }));
      else if (path.to && !guide) parts.push(button(C.test, () => { if (!D.held && open && !replay && !story.talking) test(judge(D.machine)); }, { key: 'KeyT' }));
      if (!parts.length) return null;
      const r = row(...parts); r.classList.add('cuckoo-arrow'); return r;
    });
  }
  function update(active) {
    if (active && !open && ready && !D.lit) D.lamp('p0');
    open = active;
    if (!open && D.held) D.drop();
    if (!open && replay) { replay = null; D.hurry(); }
    if (open && !ready && !story.talking && D.over === 'p0') {
      ready = true; D.lamp('p0'); oven.chain();
      const p = save.course('k25').places['k25/plain'];
      if (!p?.entered && !p?.entry) {
        first = true;
        story.tell('granny', BIRD.arrows, { between: i => D.hint(i ? { states: D.down } : null) }).then(() => { first = false; });
      }
    }
    if (replay && D.lit) {
      if (replay.length) { replay.shift(); oven.chain(); D.roll('a'); } else replay = null;
    }
    if (!first) controls();
  }
  function goal() {
    if (!ready) return { ...G.start, at: D.where({ state: 'p0' }) };
    if (D.held) return G.lay;
    if (red) return red.blame.arrow ? G.fix : G.change;
    if (path.to) return D.finals.length ? G.try : G.ring;
    const g = document.getElementById?.('ui')?.dataset?.hands === 'touch' ? G.touch : G.arrow;
    return { ...g, text: g.text.replace(C.names[0], D.words(path.last)), at: D.where({ socket: socket() }) };
  }
  const line = () => red ? BIRD.second[red.type] : !path.to || D.held ? BIRD.granny.arrow : D.finals.length ? BIRD.granny.try : BIRD.granny.ring;
  return { D, load, update, wrong, sign, goal, line, get open() { return open; }, get rolling() { return !!replay; },
    begun: () => !mem.sings && !!D.machine.moves.length,
    restart() { delete mem.cuckoo; delete mem.fails; delete mem.red; game.keep(); } };
}
