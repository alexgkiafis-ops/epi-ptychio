/* The others who play at this moment, for src/main.js: the line to them (line.js), their pigeons (others.js), and what is written. Where there is no line, none of this does anything.
     createOnline({ style, name, said, count, gone, came }) → {
       style: his feathers. name: what he has called himself, or nothing. said({ id, name, text }): somebody has written. count(n): so many others play now, wherever they are, or null: there is no line. gone(id): he has
       left this place. came({ name, yes }): somebody has begun to play, or stopped (yes is false). bang({ x, z }): he has knocked somebody over there
       watch()                    the start screen is there: he sees who plays, and nobody sees him
       open()                     he has begun to play
       enter(name, place, from)   he is in this place now: only who is there too is seen. from: the room { name, place } he has just stepped out of, if it is drawn beside this one now (src/game/next.js): then nobody is gone
       sees(room)                 every frame: the room that is drawn beside the one he is in, or null. Whoever is there is seen as well, and whoever was in one that is not drawn any more is gone
       tell(m, { reads, free, still })     every frame, whatever the game does. free: he can be pushed. still: the game stands, and so does he
       show(dt, me, { eye, hide, start, step }) → how many of them are in the picture. Every frame that is drawn (others.js)
       meet(m, want, dt, free)    before every step of his: whom he bumps into, pushes, or is pushed by      head(id, o)   where their words belong (others.js)
       free(places)               nearest empty place on a bench, or null (seats.js)
       called                     his name for the others      call(name)   another one from now on. Empty: the one he was born with, nick
       say(text) → false: that is too much at once, and nobody has heard it. Else to everybody      paint(style)   he has other feathers now
       away(yes)                  the window is out of sight. After a while he is not there any more, and when he comes back he is */
import { hasBag } from '../content/bag.js';
import { hasScarf } from '../player/scarf.js';
import { createLine } from './line.js';
import { createOthers } from './others.js';

const LINES = 20, SPAN = 10e3;   /* so many lines in so many ms does the room pass on (online/room.js): nobody gets there who only talks, however fast (the user) */
const GONE = 60e3;   /* ms out of sight until he is gone for the others too */
const BACK = 8000;   /* ms to pick up a broken line before somebody says goodbye */

export function createOnline({ style, name = '', said = () => {}, count = () => {}, gone = () => {}, came = () => {}, bang = () => {}, now, line: make = createLine }) {
  const others = createOthers({ bang, now }), nick = `Περιστέρι ${style + 1}`;
  /* The room gives him a new number when his line comes back. Match by name, one departure per arrival, even when two share a name.
     The count never waits. Only the lines in the chat do. */
  const leaving = new Map();
  let me = null;
  function change([what, id, name]) {
    if (id === me) return;
    name = name || 'Περιστέρι';
    if (what === 'came') {
      for (const [timer, who] of leaving) if (name === who) { clearTimeout(timer); leaving.delete(timer); return; }
      came({ name, yes: true });
    } else {
      const timer = setTimeout(() => { leaving.delete(timer); came({ name, yes: false }); }, BACK);
      leaving.set(timer, name);
    }
  }
  const line = make({ hear(a) {
    if (a[0] === 'you') me = a[1];
    if (a[0] === 'came' || a[0] === 'went') return change(a);
    if (a[0] === 'say') return said({ id: a[1], name: a[2] || 'Περιστέρι', text: a[3] });
    if (a[0] === 'here') {
      if (a[1] === null) { for (const timer of leaving.keys()) clearTimeout(timer); leaving.clear(); }
      return count(a[1]);
    }
    if (a[0] === 'out') gone(a[1]); else if (!a.length) for (const id of others.all.keys()) gone(id);
    others.hear(a);
  } });
  let wrote = [], began = false, up = false, where = null, beyond = null, clock = null, called = '';
  globalThis.addEventListener?.('online', () => line.again());
  const o = {
    nick, get called() { return called; }, get on() { return line.on; }, get all() { return others.all; }, show: others.show, meet: others.meet, head: others.head, free: others.free,
    watch() { up = true; line.open(); }, open() { began = up = true; if (where) line.at(where, style, beyond); line.open(); },
    enter(name, place, from = null) {
      const stays = !!from && others.over(place, from);
      if (!stays) others.enter(place);
      where = name; beyond = stays ? from.name : null;
      if (began) line.at(name, style, beyond, stays); else line.look(name);
    },
    sees(room) {
      const name = room?.name ?? null;
      if (name === beyond || !began) return;
      beyond = name; for (const id of others.beside(room)) gone(id); line.sees(name);
    },
    tell(m, { reads, free, still }) { line.tell(m, { reads, free, still, ...others.push, bag: hasBag(), scarf: hasScarf() }); },
    call(name) { called = name?.trim() || nick; line.name(called); }, say(text) { const t = Date.now(); wrote = wrote.filter(w => t - w < SPAN); if (wrote.length >= LINES) return false; wrote.push(t); line.say(text); return true; }, paint(n) { style = n; line.paint(n); },
    away(yes) { clearTimeout(clock); if (yes) clock = setTimeout(() => line.close(), GONE); else if (up) line.open(); }
  };
  o.call(name);
  return o;
}
