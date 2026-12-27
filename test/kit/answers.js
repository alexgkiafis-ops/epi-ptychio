/* Three promises of a playable frame. A full place has two seconds to put up its card
   outside scenes, films, papers and menus. Isolated machines have no story card.
   A place can allow a blank card with goalOptional. Any card it shows still counts. A
   destination must resolve to an arrow. Local instructions and the end have no destination.
   E has a second to change the picture, paper, speech, player or machine. A held direction
   has half a second to move him, stop at a marked choice, rattle or meet a solid obstacle.
   Toys that disappear under the camera aren't obstacles. Count time in the game, never on the host. */
import { picture } from './picture.js';
import { nearby, overlap } from '../../src/engine/physics.js';

const faults = new Map();
let frames = 0;
process.on('exit', () => {
  if (process.env.STUDY_STEPS) console.log('Answers', frames);
  if (faults.size) { for (const msg of faults.values()) console.error(msg); process.exitCode = 1; }
});

export function answers(g) {
  const { game, place, hero, probe: p } = g;
  const wire = p?.S?.wire?.probe ?? (p?.yard && p.five ? p : null);
  const tracks = wire ? [...wire.yard, wire.five] : [];
  let quiet = 0, push, press, response = 0, contact = -10;
  const stamp = () => [response, g.said.length, game.log.length, game.stage.holds, !!g.sheet, hero.carrying, g.panel, game.motor.doing, g.goal?.text, JSON.stringify(g.mem)];
  function fail(what) {
    const key = game.name + ' ' + what;
    if (!faults.has(key)) faults.set(key, key + ' at ' + [hero.x, hero.z, game.time].map(n => n.toFixed(2)) + ' ' + (g.goal?.text ?? ''));
  }
  /* Of a small line only the buffer is always visible. A hidden train cannot excuse a stall. */
  function wall(b, x, z) {
    const r = b.r + .09;
    return nearby(place.world, b.x, b.z).some(s => !s.veil && s.y1 > b.y + .2 && s.y0 < b.y + b.h &&
      overlap(s, b.x + x * .12, b.z + z * .12, r) && !tracks.some(t => t.solids.includes(s) && t.solids[0] !== s));
  }
  function stop(t) {
    if (!t.waiting && !t.reading?.over) return false;
    const q = t.net.page(hero.x, hero.z);
    return t.net.nodes.some(n => Math.hypot(n.x - q.x, n.y - q.y) < .22);
  }
  const view = picture(g, fail, tracks);
  return {
    view,
    sound(id) { response++; if (['wrong', 'no', 'blame'].includes(id)) view.wrong(); if (['stuck','blame','wrong','knock'].includes(id)) contact = game.time; },
    change() { response++; },
    reset() { view.reset(); quiet = 0; push = press = null; },
    act(id) { view.act(id); press ??= { id, was: stamp(), x: hero.x, z: hero.z, t: game.time }; },
    frame(dt, want, free, fixed) {
      frames++;
      const { x, z } = hero, m = game.motor, b = m.body;
      const moved = p => Math.hypot(x - p.x, z - p.z) > .035;
      if (press) {
        if (moved(press) || stamp().some((v, i) => v !== press.was[i])) press = null;
        else if (game.time - press.t >= 1) { fail('silent E ' + press.id); press = null; }
      }
      free &&= !m.frozen && !m.flight && !game.stage.holds && !g.sheet && !g.asked && game.mode === 'play';
      view.frame(dt, free, fixed);
      if (free && game.hasGoals && (game.asked || !place.goalOptional) && !game.stage.playing && !g.talking && !p?.film && !p?.doing) {
        const a = game.asked;
        if (a?.text?.trim() && (!a.at || Number.isFinite(g.goal.at?.x + g.goal.at?.z))) quiet = 0;
        else if ((quiet += dt) > 2.001) fail(a?.text ? 'missing arrow' : 'missing goal');
      } else quiet = 0;
      if (!free || !b.grounded || m.doing || !(want.x || want.z)) { push = null; return; }
      if (!push || want.x * push.dx + want.z * push.dz < .98 || moved(push)) push = { dx: want.x, dz: want.z, x, z, t: game.time - dt };
      if (push.answered || game.time - push.t < .499) return;
      if (contact < push.t - dt && !wall(b, want.x, want.z) && !tracks.some(stop))
        fail('no step ' + [want.x, want.z].map(v => v.toFixed(1)));
      push.answered = true;
    }
  };
}
