/* A lever that one pulls with E, for every machine that is set going (docs/places/tower.md: the punch, ΝΑΙ and ΟΧΙ, the trial on the landing).

     const l = createLever(game, { id: 'yes', at: { x, y, z }, face, words: 'ΝΑΙ', title: 'Μοχλός ΝΑΙ', when: () => …, do() { … } });
     scene.add(l.group);  world.solids.push(...l.solids);  spots: [...l.spots]  l.update(dt, time)
       at     the floor under it. face: where it looks, 0 south, π/2 east. The player stands before it
       words  on a board behind the handle, may be left out. ground: the colour of that board      title  for the spot. verb: «Τράβα» if not told
       do     when the handle is down. It comes up again by itself. when: whether it can be pulled at all, else there is no spot
       refuse optional: () => true: it only moves a little and comes back (an empty place on the bench), and then do is not called but on.refuse
       sound  'lever' if not told, null: none
     l.pull()        as if E was pressed. → a promise: the handle is down           l.stay(true)  it stays down until told otherwise
     l.hint(true)    it blinks until told otherwise        l.where  { x, y, z } over the handle, for the arrow of a goal */
import { C, INK, bar, ease, moving, pulse, sheet, stand, thing } from './tools.js';
import { loft } from '../../../engine/shapes.js';

export function createLever(game, { id = 'lever', at, face = 0, words = null, ground = C.cream, title = 'Μοχλός', verb = 'Τράβα', when = () => true, refuse = null, sound = 'lever', do: act, on = {} }) {
  const S = stand(at, face), { group } = S, arm = moving([[bar(-.035, .035, 0, .62, -.035, .035), INK, { line: false }], [loft([[.58, .05], [.62, .1], [.76, .1], [.8, .05]], 8), '#e2452b']]);
  group.name = `lever ${id}`;
  group.add(thing([[bar(-.24, .24, 0, .78, -.2, .2, 'y'), C.steel], [bar(-.28, .28, .78, .86, -.24, .24), C.brass], ...words ? [[bar(-.46, .46, 1.62, 2.1, -.34, -.27), C.iron], [bar(-.05, .05, .5, 1.65, -.33, -.26, 'yY'), C.iron]] : []]));
  arm.position.set(0, .82, 0); group.add(arm);
  const board = words && sheet(game, group, { at: { x: 0, y: 1.86, z: -.27 }, w: .84, h: .4, ground, draw: p => { p.box(.02, .02, .8, .36, { line: .025 }); p.text(words, .42, .2, { size: .3, wide: .74 }); } });
  let t = 1, held = false, no = 0, hint = false, tilt = -.5, down = null;
  const pull = () => new Promise(ok => {
    down?.(); if (sound) game.sound?.(sound, { x: at.x, z: at.z });
    if (refuse?.()) { no = 1; on.refuse?.(); return ok(false); }
    t = 0; down = () => { down = null; ok(true); };
  });
  const l = {
    group, solids: [S.solid(0, 0, .56, .48, .86)], where: S.world(0, words ? 2.4 : 1.9, 0),
    spots: [{ id, x: at.x, z: at.z, y: at.y, w: .3, d: .3, reach: 1.25, peck: true, verb, title, when: () => t >= 1 && !held && when(), do: async () => { if (await pull()) act?.(); } }],
    pull, stay(yes = true) { held = !!yes; return l; }, hint(yes = true) { hint = !!yes; return l; },
    update(dt, time) {
      if (t < 1) { t = Math.min(1, t + dt / .9); if (t > .28) down?.(); }
      no = Math.max(0, no - dt * 1.8);
      const to = held || t < .5 ? .62 : -.5;
      tilt = ease(tilt, to, dt, to > 0 ? 16 : 6); arm.rotation.x = tilt + Math.sin(no * 20) * .18 * no;
      const k = hint && !held && t >= 1 ? pulse(time) : 0;
      arm.scale.setScalar(1 + .14 * k); board?.tint(k > .5 ? '#ffe680' : '#ffffff');
    }
  };
  return l;
}
