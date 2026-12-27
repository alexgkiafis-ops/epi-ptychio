/* Painted pieces cut from the same wood. One batch per moving piece, with the light baked into its faces. */
import * as THREE from 'three';
import { batch, lean } from '../../engine/batch.js';
import { block, loft, pose } from '../../engine/shapes.js';
import { box } from '../../engine/physics.js';
import { COLOURS } from '../look.js';
import { RAIL, width } from './line.js';
import { LAMPS } from './words.js';

export const ink = '#392b2c', milk = '#fff0c8', oak = '#ba7042', red = '#d44032', teal = '#168782', blue = '#39689c', brass = '#db9141', yellow = COLOURS.yellow;
export function wood() {
  const b = batch(([x, y, z]) => { const l = .69 + .31 * y + .15 * z - .12 * x; return [l, l, l]; }), m = lean();
  const add = (s, tint, at) => b.add(s, m, { tint, at });
  return {
    bar(x, y, z, w, h, d, colour, yaw = 0, tilt = 0, roll = 0) {
      /* Grain and other flat paint have no sides. Most of the pieces are seen from above. */
      const skip = h <= .016 && !tilt && !roll || y - h / 2 <= 0 && h < .07 && w > 10 ? 'xXyzZ' : '';
      add(block(-w / 2,w / 2,-h / 2,h / 2,-d / 2,d / 2,{ size:0,skip }),colour,pose(x,y,z,yaw,1,tilt,roll));
    },
    turn(x, y, z, rings, colour, tilt = 0, roll = 0, n = 8) { add(loft(rings, n, true), colour, pose(x, y, z, 0, 1, tilt, roll)); },
    build(parent, x = 0, y = 0, z = 0) { const g = b.build(); g.matrixAutoUpdate = true; g.position.set(x, y, z); parent.add(g); return g; }
  };
}
export function solid(at, x, z, w, d, h) {
  const p = at(x, z);
  return box(p.x - w / 2, p.x + w / 2, p.z - d / 2, p.z + d / 2, 0, h, { cam: false });
}
/* The three blocks share the lower edge so the portrait view of the drawing can stay still. */
export const blockX = i => 2.8 + .9 * i, blockZ = 6;
export function table({ group, at, game }) {
  const b = wood(), { bar, turn } = b, solids = [], solidAt = (...a) => solids.push(solid(at, ...a));
  /* The dark seams and the grain run along the rails. Keep the middle plain enough for the drawing. */
  for (let i = 0; i < 13; i++) {
    bar(0, -.024, i - 6, 12.82, .058, 1, ['#e4b682', '#e9bd89', '#e8b982', '#e6b781'][i % 4]);
    for (let j = 0; j < 11; j++) bar(4.7 * Math.sin(i * 83 + j * 7), .006, i - 6.43 + j * .08, .45 + 2.8 * Math.sin(i * 4 + j) ** 2, .002, .013, j % 3 ? '#e1ae78' : '#f1c893');
    if (i) bar(0, .007, i - 6.5, 12.82, .003, .016, '#cd965e');
  }
  for (let x = -5.8; x < 6; x += .265) bar(x, .024, RAIL, .119, .03, .61, '#895436');
  for (const s of [-1, 1]) {
    bar(.1, .051, RAIL + s * .15, 12, .043, .048, ink);
    bar(.1, .074, RAIL + s * .15, 12, .005, .029, '#f3d9b8');
  }
  bar(-6, .18, RAIL, .2, .34, .68, red); bar(-6, .355, RAIL, .12, .015, .62, milk); solidAt(-6, RAIL, .2, .68, .35);
  bar(6.19, .14, RAIL, .18, .24, .62, oak); solidAt(6.19, RAIL, .18, .62, .26);
  bar(-4.65, .081, -4.495, 2.5, .156, 1.31, '#537581'); solidAt(-4.65, -4.495, 2.5, 1.31, .16);
  const planks = wood();
  for (let i = 0; i < 10; i++) planks.bar(-5.775 + i * .25, .156, -4.495, .241, .012, 1.3, milk);
  const platform = planks.build(group).children[0].material.color;
  const bright = yes => platform.set(yes ? '#ffde65' : '#9eb6dd');
  bright(false);
  bar(-4.65, .168, -3.895, 2.5, .012, .105, yellow); bar(-3.45, .168, -4.55, .1, .012, 1.2, yellow);
  bar(-1.8, .045, -4.5, 3.2, .07, .13, ink);
  for (let i = 0; i < 3; i++) {
    const x = -2.94 + i * 1.09;
    for (let j = 0; j < 5; j++) rock(b, x + Math.cos(j * 1.6) * (j ? .26 : 0), j ? 0 : .18, -5.3 + Math.sin(j * 1.6) * .22, j);
    solidAt(x, -5.3, .87, .78, .43);
  }
  bar(3.2, .04, -4.8, 1.2, .07, .8, '#854a2b');
  for (const s of [-1, 1]) { bar(3.2, .31, -4.8 + s * .36, 1.2, .59, .08, oak); bar(3.2 + s * .56, .31, -4.8, .08, .59, .64, '#df9050'); }
  bar(3.2, .4, -5.39, 1.2, .8, .08, '#df9050', 0, .34); bar(3.2, .4, -4.394, .18, .15, .026, ink); solidAt(3.2, -4.96, 1.2, 1.14, .75);
  const paint = wood();
  paint.bar(0,.512,0,.51,.004,.51,yellow);
  const top = paint.build(group);
  for (let i = 0; i < 3; i++) {
    const z = blockZ, x = blockX(i);
    bar(x, .26, z, .5, .5, .5, [teal, red, blue][i]); solidAt(x, z, .5, .5, .51);
    for (const top of [true, false]) game.writing({ on: group, at: { x, y: top ? .516 : .26, z: z + (top ? 0 : .256) }, face: top ? 'up' : 0, w: .4, h: .42, text: String(i + 1), ink: milk });
  }
  /* The upright ends behind the lower board. A post all the way to the top would cover the green lettering. */
  bar(1.15, .925, -4.5, .12, 1.85, .14, ink); bar(1.15, .1, -4.5, .46, .18, .36, ink); solidAt(1.15, -4.5, .38, .36, 2.3);
  turn(1.15, 1.3, -4.37, [[-.14,.09],[.12,.15]], ink, Math.PI / 2);
  /* The two boards lean back together so even the eye above the post can see the lower one. */
  const head = new THREE.Group(), boards = wood();
  group.add(head); head.position.set(1.15,0,-4.5);
  solids.push({ ...solid(at,1.15,-4.5,.88,.86,2.32),y0:1.45 });
  const lamps = LAMPS.map((text, i) => {
    const y = 2.11 - i * .405, z = -.16 + i * .34;
    boards.bar(0,y,z,.88,.53,.12,ink,0,-.7);
    return game.writing({ on: head, at: { x: 0, y:y + .052, z:z + .065 }, tilt:.7,w: .8, h: .4, text, ground: i ? '#ed3022' : '#1ab871', ink: '#ffffff' });
  });
  let lit;
  const lamp = yes => { lit = yes; lamps.forEach((m, i) => m.tint(yes === 'both' || yes === !i ? '#ffffff' : '#877870')); };
  /* The tabletop covers most of the squared paper. Draw it first and spare the software renderer the hidden dots. */
  lamp(null); b.build(group).renderOrder = -1; boards.build(head);
  return { solids, lamp, get lit() { return lit; }, bright, head, mark(i) { top.position.set(blockX(i),0,blockZ); } };
}
function rock(b, x, y, z, i) {
  b.turn(x, y, z, [[0,.124,.12],[.08,.177,.142],[.21,.113,.1,.036],[.246,.064,.043]], ['#70747a', '#535268', '#adb1af'][i % 3], 0, 0, 6);
}
export function rim(parent, wide, hooks = false) {
  const b = wood(), d = wide ? .83 : .51;
  for (const s of [-1, 1]) {
    b.bar(0, 0, s * d / 2, .815, .04, .055, yellow); b.bar(s * .38, 0, 0, .055, .04, d, yellow);
    if (hooks) b.bar(s * .44, 0, 0, .14, .06, .08, yellow);
  }
  const g = b.build(parent); g.visible = false; return g;
}
export function toy(group, kind, i) {
  const b = wood(), { bar, turn } = b, half = width({ kind }) / 2, pegs = [], car = new THREE.Group();
  group.add(car);
  for (const s of [-1, 1]) {
    for (const x of [-.22, .22]) {
      turn(x, .162, s * .157, [[-.027,.094],[.027,.094]], ink, Math.PI / 2);
      turn(x, .162, s * .189, [[-.007,.049],[.007,.049]], brass, Math.PI / 2);
    }
    bar(s * .38, .178, 0, .04, .046, .075, ink);
  }
  const colour = i ? '#b83860' : blue;
  bar(0, .198, 0, .72, .07, half * 2, kind === 'Ε' ? red : kind === 'π' ? oak : colour);
  let flap, load;
  if (kind === 'Ε') {
    turn(-.117, .335, 0, [[-.224,.137],[.22,.137]], teal, 0, Math.PI / 2);
    turn(-.235, .41, 0, [[0,.064],[.128,.065],[.146,.092],[.21,.092]], ink);
    turn(-.235, .621, 0, [[0,.06],[.003,.06]], '#1a1b24');
    bar(.19,.354,0,.293,.277,.337,red); bar(.19,.498,0,.34,.06,.394,ink);
    for (const s of [-1, 1]) bar(.19,.391,s * .171,.155,.112,.014,milk);
  } else if (kind === 'π') {
    for (const s of [-1,1]) { bar(0,.238,s * .333,.72,.052,.054,red); bar(s * .33,.238,0,.06,.052,.612,red); }
    /* The load leaves with the crane. The same three stones painted on the bed still identify the wide wagon. */
    for (const [x,z,c] of [[-.138,-.116,'#70747a'],[.137,-.07,'#535268'],[-.015,.149,'#adb1af']])
      turn(x,.234,z,[[0,.127],[.002,.127]],c,0,0,6);
    const l = wood(); rock(l,-.138,0,-.116,0); rock(l,.137,0,-.07,1); rock(l,-.015,0,.149,2); load = l.build(car,0,.234,0);
  } else {
    bar(0,.284,.177,.72,.132,.046,colour);
    for (const s of [-1,1]) {
      bar(s * .33,.284,0,.06,.132,.315,colour);
      const p = wood();
      p.turn(0,0,0,[[0,.087],[.04,.087],[.15,.06]],colour);
      p.turn(0,0,0,[[.131,.046],[.185,.104],[.263,.104],[.305,.071]],milk);
      p.turn(0,0,0,[[.27,.11],[.31,.1],[.335,.062]],i ? '#ff9672' : '#75d9e8');
      for (const side of [-1,1]) p.bar(.043 * side,.219,.096,.022,.035,.02,ink);
      pegs.push(p.build(car,s * .147,.236,0));
    }
    const door = wood(); door.bar(0,.067,0,.6,.134,.037,colour); door.bar(0,.116,0,.595,.03,.04,milk);
    flap = door.build(car,0,.225,-.18);
  }
  b.build(car);
  return { car, pegs, load, flap };
}
