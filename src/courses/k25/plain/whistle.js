/* The station mistress's whistle: Lena wears it until she holds it out and throws it. Two close shots, joined in the air,
   so the length of the platform never matters. The boarding instruction survives a cut after the catch. benchView(seat) looks back up the train from the empty side of the open coach. */
import * as THREE from 'three';
import { PIGEON_SCALE, POSES } from '../../../config.js';
import { rig } from '../../../engine/rig.js';
import { free } from '../../../engine/shot.js';
import { LEFT, RIGHT, cordJoints, hang, whistleParts } from '../../../player/whistle.js';

export const benchView = ({ x, y, z }) => (w, h) => {
  const narrow = w < h;
  return { from: { x: x - (narrow ? 1.99 : 1.42), y: y + .76, z: z - (narrow ? .46 : .49) },
    at: { x, y: y + .84, z: z + .36 }, across: 1.97, cut: true, close: true };
};

/* From where one sees `who` best: round him, `out` metres away and `up` over his feet, as near to `toward` as may be. Neither a post nor the cart may cover him from his knees to his crown, and
   nobody else may stand between, or so near the lens that he fills the picture. Whoever is beside him or behind him is welcome. holds: how much each step away from there costs. → the yaw from him to the lens. */
const KNEES = [[0, .35], [-.3, .85], [.3, .85], [0, 1.45]];
function clear(world, { fov, aspect }, who, toward, out, up, holds = .4) {
  const wide = Math.tan(fov * Math.PI / 360) * aspect;   /* half of what this screen shows, a metre away */
  let best = toward, least = Infinity;
  for (let i = 0; i < 24; i++) {
    const by = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, yaw = toward + by, s = Math.sin(yaw), c = Math.cos(yaw), x = who.x + out * s, y = who.y + up, z = who.z + out * c;
    let cost = holds * Math.abs(by);
    for (const [side, high] of KNEES) if (!free(world, x, y, z, who.x + side * c, who.y + high, who.z - side * s)) cost += 3;
    for (const o of world.solids) if (o.tag === 'actor') {
      const dx = o.x - x, dz = o.z - z, deep = -dx * s - dz * c, aside = Math.abs(dx * c - dz * s);
      if (Math.hypot(o.x - who.x, o.z - who.z) < .3) continue;
      if (Math.hypot(dx, dz) < o.r + .12 || deep > 0 && deep < out && aside < wide * deep + o.r) cost += 3;
      else if (deep > 0 && deep < 2 * out && Math.abs(aside - wide * deep) < o.r) cost += 1;   /* cut in two by the edge */
    }
    if (cost < least) { least = cost; best = yaw; }
  }
  return best;
}

export function createWhistle({ game, room, WHO, shared, hero, walks, tell, act, hurries, lines }, story) {
  const { lena } = WHO, { take, board } = lines.EXIT.whistle.parts;
  story.lessons.add('lena', { board });
  const { root, joints: j, body, line } = rig(cordJoints(null), whistleParts(), { line: .009 });
  const { chest, propR, armR, foreR } = lena.model.joints, { strike, free: leave } = lena.model;
  const S = PIGEON_SCALE, l = LEFT.clone(), r = RIGHT.clone();
  root.name = 'whistle'; root.scale.setScalar(S);
  let throwing = null, showing = false;

  /* A hand with the loop pinched between two fingers. The brass still hangs straight down. */
  lena.model.strike = (...args) => {
    strike(...args);
    if (throwing === null) return;
    armR.rotation.set(-1.36 - throwing, 0, -.16); foreR.rotation.set(-.71, .28, 0);
    if (root.parent === propR) {
      propR.updateWorldMatrix(true, false);
      propR.getWorldQuaternion(root.quaternion).invert();
    }
  };
  /* Her own free() disposes of the geometry she wears. These are the only separate materials and bones. */
  lena.model.free = () => { leave(); body.material.map.dispose(); body.material.dispose(); line.material.dispose(); body.skeleton.dispose(); };
  function wear() {
    showing = false; throwing = null; root.visible = !shared.whistle;
    chest.add(root); root.rotation.set(0, 0, 0); root.position.set(0, .012, -.025);
    j.loop.position.set(0, 0, 0); j.loop.scale.set(.79, .98, .66);
    j.brass.position.set(0, .346, .413); j.brass.rotation.set(-.09, -.12, -.46);
    hang(j, l.copy(LEFT).multiply(j.loop.scale), r.copy(RIGHT).multiply(j.loop.scale));
  }
  wear();
  function offer() {
    throwing = 0;
    propR.add(root); root.position.set(0, 0, 0);
    j.loop.scale.setScalar(.001);
    j.brass.position.set(0, -.39, 0); j.brass.rotation.set(0, 0, -.36);
    hang(j, l.set(.07, 0, 0), r.set(-.055, 0, 0));
    lena.model.strike('idle', 0);
  }
  function give() {
    if (shared.whistle) return tell('lena', board);
    const side = clear(room.world, game.view.camera, lena, .475, 2.06, 1.34, 4);
    const hers = (w, h) => ({ from: { x: lena.x + 2.06 * Math.sin(side), y: lena.y + 1.34, z: lena.z + 2.06 * Math.cos(side) },
      at: { x: lena.x, y: lena.y + (w > h && h < 480 ? .66 : .88), z: lena.z }, across: 1.8, alone: true, cut: true, close: true });
    return act(null, async s => {
      showing = true; hero.freeze('calm'); game.ui.keys?.(true);
      walks.halt(lena); lena.place(lena.x, lena.z, .72, lena.y); lena.look('ahead');
      offer();
      await tell('lena', take, { shows: [hers], hideGoal: true });
      const pose = (n, each) => s.wait(n / POSES, k => each(Math.round(k * n)));
      await pose(5, i => { throwing = [0, -.28, -.55, -.34, .18, .64][i]; });
      room.scene.attach(root);
      const start = root.position.clone();
      await pose(3, i => {
        root.position.copy(start).add(l.set(.12 * i, .14 * i, .21 * i));
        root.rotation.z = -.36 * i;
      });
      throwing = null;
      /* He turns to the throw while she has the picture. Under the clock he has the board with his own number over him, and the train behind. */
      const { x, y, z } = hero, to = clear(room.world, game.view.camera, hero, x > 46 ? .9 : Math.atan2(lena.x - x, lena.z - z), 1.87, 1.43), yaw = to + .19;
      hero.yaw = yaw;
      story.doing.view = { from: { x: x + 1.87 * Math.sin(to), y: y + 1.43, z: z + 1.87 * Math.cos(to) }, at: { x, y: y + 1.28, z }, across: 1.7, cut: true, close: true };
      root.rotation.set(0, yaw, 0);
      j.loop.scale.set(1.34, 1.34, 1.45);
      j.brass.rotation.set(-.24, -.19, -.46); j.brass.position.set(0, .35, .9);
      hang(j, l.copy(LEFT).multiply(j.loop.scale), r.copy(RIGHT).multiply(j.loop.scale));
      await pose(6, i => {
        const f = 1 - i / 6, z = .2 * f;
        root.position.set(hero.x + z * Math.sin(yaw), hero.y + S * 1.05 + .63 * f, hero.z + z * Math.cos(yaw));
      });
      shared.whistle = true; story.lessons.owe('board'); root.visible = false; chest.add(root);
      await s.wait(4 / POSES);
      await Promise.race([s.wait(6 / POSES), new Promise(hurries)]); game.keys?.(null); game.ui.keys?.(true);   /* he looks down at it, and E goes on */
      story.doing.view = hers; await s.wait(1 / POSES);
      await story.lessons.read('board', { shows: [hers], hideGoal: true });
      showing = false; lena.look(null);
      game.ui.keys?.(false); hero.freeze(false);
    }, hers);
  }
  return { wear, give, get showing() { return showing; } };
}
