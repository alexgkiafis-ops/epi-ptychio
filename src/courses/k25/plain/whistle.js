/* The station mistress's whistle: Lena wears it until she holds it out and throws it. Two close shots, joined in the air,
   so the length of the platform never matters. benchView(seat) looks back up the train from the empty side of the open coach. */
import * as THREE from 'three';
import { PIGEON_SCALE, POSES } from '../../../config.js';
import { rig } from '../../../engine/rig.js';
import { free } from '../../../engine/shot.js';
import { LEFT, RIGHT, cordJoints, hang, whistleParts } from '../../../player/whistle.js';

export const benchView = ({ x, y, z }) => (w, h) => {
  const narrow = w < h;
  return { from: { x: x - (narrow ? 1.99 : 1.42), y: y + .76, z: z - (narrow ? .46 : .49) },
    at: { x, y: y + .84, z: z + .36 }, across: 1.97, cut: true };
};

/* Find a clear side of the post, the sacks or whoever has come up beside him. He turns to the throw while she has the picture. */
function catches(room, h, { lena, granny }) {
  const { x, z, y } = h, toward = x > 46 ? Math.PI : Math.atan2(lena.x - x, lena.z - z);   /* under the clock, clear of the cart */
  for (const space of [.42, .12, 0]) for (const by of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, Math.PI]) {
    const yaw = toward + by, from = { x: x + 1.87 * Math.sin(yaw), y: y + 1.43, z: z + 1.87 * Math.cos(yaw) };
    /* free() allows the lens inside a person (the speaker). Here even grandma must be clear of it. */
    if (space && (Math.hypot(granny.x - from.x, granny.z - from.z) < 1 ||
      Math.hypot(lena.x - from.x, lena.z - from.z) < 1 || !free(room.world, from.x, from.y, from.z, x, y + 1, z, space))) continue;
    h.yaw = yaw + .19;
    return { from, at: { x, y: y + 1.28, z }, across: 1.7, cut: true };
  }
}

export function createWhistle({ game, room, WHO, shared, hero, walks, tell, act, keep, lines }, story) {
  const { lena } = WHO, [take, board] = lines.EXIT.whistle;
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
    const hers = (w, h) => ({ from: { x: lena.x + .94, y: lena.y + 1.34, z: lena.z + 1.83 },
      at: { x: lena.x, y: lena.y + (w > h && h < 480 ? .66 : .88), z: lena.z }, across: 1.8, alone: true, cut: true });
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
      story.doing.view = catches(room, hero, WHO);
      const yaw = hero.yaw;
      root.rotation.set(0, yaw, 0);
      j.loop.scale.set(1.34, 1.34, 1.45);
      j.brass.rotation.set(-.24, -.19, -.46); j.brass.position.set(0, .35, .9);
      hang(j, l.copy(LEFT).multiply(j.loop.scale), r.copy(RIGHT).multiply(j.loop.scale));
      await pose(6, i => {
        const f = 1 - i / 6, z = .2 * f;
        root.position.set(hero.x + z * Math.sin(yaw), hero.y + S * 1.05 + .63 * f, hero.z + z * Math.cos(yaw));
      });
      shared.whistle = true; keep(); root.visible = false; chest.add(root);
      await s.wait(10 / POSES);
      story.doing.view = hers; await s.wait(1 / POSES);
      await tell('lena', board, { shows: [hers], hideGoal: true });
      showing = false; lena.look(null);
      game.ui.keys?.(false); hero.freeze(false);
    }, hers);
  }
  return { wear, give, get showing() { return showing; } };
}
