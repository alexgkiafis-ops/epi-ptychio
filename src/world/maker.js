/* The one who makes the game, in the yard: he stands at his easel and draws the yard (MAKER in layout.js says where). He is there for everybody and always, and asks nothing: no goal, no arrow, no call.
   Whoever talks to him may go to the test floor (src/trials), and comes back beside him. What he says is MAKER in src/content/talk.js, how he looks is `maker` in src/people/cast.js: the only human here, and his paper is src/people/maker.js.
     createMaker(game, yard) → Promise of { him, spot, goal, start(from), stop(), update(dt) }   put into the yard by src/world/spots.js, a moment after the yard itself is there
       start(from): whoever comes back from the floor the first time hears a word      goal: what the task line says while he talks with him, { text }, and else null: then it is the yard's own */
import { MAKER as SAYS } from '../content/talk.js';
import { costume } from '../engine/paint.js';
import { slices } from '../game/next.js';
import { turn } from '../trials/page.js';
import { role } from '../people/cast.js';
import { DOORS, MAKER } from './layout.js';
import { TREE, drawnAt, easel } from './easel.js';

const ROUND = 9, DRAWS = 5.5, STROKE = .75;   /* seconds: once round, of that at the board, and from one stroke to the next */
const NEAR = 6, ASIDE = 1.1, HEARD = 9;       /* metres within which his eyes follow the player, how far round (radians) without turning his body after them, and metres from which nobody hears a pencil */
/* Metres from which one may talk to him, whichever way one looks. Granny sits on a kerb that stops whoever comes, so one stands before her face and looks at her. He stands free with his back to the yard, and one comes to stand beside
   him looking past him: a stranger tapped on him twice there and nothing happened (27/12/2026). OWN: the least light on him, of 1 in the sun. */
const REACH = 2, TAP = 7, OWN = .45;   /* TAP: and a finger on him from further off, as far as this, brings one to him (called() in src/main.js) */

/** Eyes that follow whoever is near, while the body goes on with what it does. to: { x, z, y }, where they are else. Also for the test floor. */
export function follows(actor, hero, to) {
  const x = hero.x - actor.x, z = hero.z - actor.z, off = Math.atan2(x, z) - actor.yaw;
  actor.look(Math.hypot(x, z) < NEAR && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < ASIDE ? 'hero' : to);
}

export async function createMaker(game, yard) {
  const { x, z, draws, looks, easel: E } = MAKER, wall = { ...DOORS.find(d => d.id === 'k25'), y: 5 }, spot = drawnAt(E, ...TREE), mem = game.mem;   /* spot: the tree he has rubbed out three times. There his pencil is, and there he looks */
  const rest = slices(game.breathe), stand = await costume(rest, () => easel(E)), who = await costume(rest, () => role('maker'));
  yard.scene.add(stand);
  /* He is in black and stands in the shade of the south building, before a dark window: with the light of that place alone he would be a hole in the picture. As his easel, he has some of his own. */
  const him = game.actor({ ...who, x, z, yaw: draws, give: 0, lightAt: (px, pz) => Math.max(OWN, yard.lightAt?.(px, pz) ?? 1) });
  him.sheet(spot);
  let clock = 0, stroke = 0, at = null, busy = false, said = false, trips = 0, goal = null;   /* at: 'write' or 'think', null: he begins anew. busy: he is asked something. said: his last word is still on the screen */
  const word = text => { said = true; him.pose('talk'); him.look(null); game.say({ who: him, text }); };
  async function talk() {
    busy = true; at = null; him.look(null); goal = SAYS.goals.hear; game.hero.face(him.x, him.z);
    game.prepare?.('trials');   /* so that it is there when he has said yes */
    const first = !mem.maker, [yes, no] = SAYS.answers;
    const go = await game.scene('maker', async s => {
      try {
        stand.close(true); s.look(him, { dist: 3.5, height: 1.68 });
        if (first) { mem.maker = true; game.keep(); s.pose(him, 'talk'); for (const line of SAYS.first) await s.say(him, line); }
        s.pose(him, 'idle'); if (s.left) return;
        goal = SAYS.goals.answer; return await s.ask(him, first ? SAYS.ask : SAYS.again, [yes, no]) === 0;
      } finally { busy = false; }
    }, { always: true, free: true });
    if (go === undefined) { goal = null; stand.close(false); return; }
    if (!go) { goal = null; stand.close(false); return word(SAYS.no); }
    /* The lens is still close, so his board stays whole until the sheet lies over it. */
    at = null;   /* and he goes back to it */
    if (!await turn(game, true, () => game.travel('trials', { lost: { who: him, text: SAYS.lost } }))) { goal = null; stand.close(false); said = true; him.pose('talk'); him.look(null); }
  }
  return {
    him, spot: him.spot({ do: talk, when: () => !busy, reach: REACH, round: REACH, tap: TAP }), get goal() { return goal; },
    start(from) { busy = said = false; at = goal = null; stand.close(false); const text = from === 'trials' && SAYS.back[trips++]; if (text) word(text); },
    stop() { him.talk(false); him.place(x, z, draws); },
    update(dt) {
      if (said && !game.ui.saying) { said = false; at = null; }
      if (busy || said) return;
      if (at === null) clock = 0; else clock = (clock + dt) % ROUND;
      const now = clock < DRAWS ? 'write' : 'think';
      if (now !== at) { at = now; stroke = STROKE; if (now === 'think' || him.posed !== 'think') him.pose(now === 'think' ? now : 'idle'); const yaw = now === 'write' ? draws : looks; him.face(him.x + Math.sin(yaw), him.z + Math.cos(yaw)); }
      /* First he turns to the sheet, and then his pencil goes to it. */
      if (now === 'write' && him.posed !== 'write' && Math.abs(Math.atan2(Math.sin(him.yaw - draws), Math.cos(him.yaw - draws))) < .02) him.pose('write');
      follows(him, game.hero, now === 'write' ? spot : wall);
      if (now === 'write' && (stroke -= dt) <= 0) { stroke += STROKE; if (game.mode !== 'title' && Math.hypot(game.hero.x - x, game.hero.z - z) < HEARD) game.sound('pencil', { x, z, far: 2.5, gain: .7 }); }
    }
  };
}
