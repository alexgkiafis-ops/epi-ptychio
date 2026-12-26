/* The station mistress's brass whistle, in the pigeon's own units. The same parts fit his skin and Lena's little rig (plain/whistle.js).
   whistleParts() and cordJoints(parent) for rig(). NAPE: the piece of the cord that lies under his feathers, for whoever sees it only when it flies. hang(j, left, right) runs the two loose ends from the collar to the eye.
   whistlePose(j, q, warm, away) follows the tie, or the end of the beak. The slot is on top when he blows. away: 0 to 1, how far it has gone over his right shoulder on to his back, for as
   long as he holds a book before his breast. warm: he wears the scarf, whose long end hangs there too. */
import * as THREE from 'three';
import { fill, paint } from '../engine/paint.js';
import { block, placed, shape } from '../engine/shapes.js';
import { INK } from '../engine/ink.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
const brass = ['#7a3614', '#bc6219', '#ec9c24', '#ffcf45', '#ffed81', '#fffbd5'];
const gold = (w, h, draw) => paint(w, h, [...brass, INK], draw, { grain: 5 });
/* A rolled barrel with a punched window on the curve, a stamped rim and a glint on either cheek. */
function barrel() {
  const end = gold(18, 18, (g, w, h) => {
    fill(g, w, h, ...brass.slice(1).reverse());
    g.lineWidth = 1.5; g.strokeStyle = brass[1]; g.beginPath(); g.arc(9, 9, 6.5, 0, TAU); g.stroke();
    g.fillStyle = brass[5]; g.fillRect(4, 3, 5, 2); g.fillRect(3, 5, 2, 2); g.fillRect(9, 7, 2, 2);
    g.fillStyle = INK; g.fillRect(0, 7, 6, 5);
  });
  const side = paint(40, 10, [...brass, INK], (g, w, h) => {
    fill(g, w, h, brass[1], brass[4], brass[3], brass[2], brass[5], brass[2]);
    g.fillStyle = INK; g.fillRect(0, 0, 3, 10); g.fillRect(38, 0, 2, 10);
    g.fillStyle = brass[5]; g.fillRect(3, 1, 2, 8);
  });
  const edge = (i, z, face) => {
    const a = i * TAU / 10, x = -Math.cos(a), y = -Math.sin(a);
    return [.079 * x, .079 * y, .056 * z, ...face ? [.5 + .5 * x, .5 + .5 * y] : [i / 10, .5 + .5 * z]];
  };
  return [['brass', shape(tri => {
    for (let i = 0; i < 10; i++) for (const z of [-1, 1])
      tri(edge(i, z, true), edge(i + z, z, true), [0, 0, .056 * z, .5, .5]);
  }), end], ['brass', shape(tri => {
    for (let i = 0; i < 10; i++) {
      const a = edge(i, -1), b = edge(i + 1, -1), c = edge(i + 1, 1), d = edge(i, 1);
      tri(a, b, c); tri(a, c, d);
    }
  }), side]];
}

/* Two faces of a little eyelet, without the wall inside its hole: it is as wide as a straw. The knot at the top is where both ends of the cord meet. */
const ring = () => shape(tri => {
  const p = (i, r, z = 0) => [r * Math.cos(i * TAU / 6), .094 + r * Math.sin(i * TAU / 6), z, .5, r > .02 ? 1 : 0];
  for (let i = 0; i < 6; i++) {
    const a = p(i, .037), b = p(i + 1, .037), c = p(i + 1, .017, .011), d = p(i, .017, .011), e = p(i + 1, .017, -.011), f = p(i, .017, -.011);
    tri(a, b, c); tri(a, c, d); tri(b, a, f); tri(b, f, e);
  }
});
const strand = () => shape(tri => {
  const p = (i, y) => [.019 * Math.cos(i * TAU / 3), y, -.019 * Math.sin(i * TAU / 3), i / 3, y];
  for (let i = 0; i < 3; i++) { tri(p(i, 0), p(i + 1, 0), p(i + 1, 1)); tri(p(i, 0), p(i + 1, 1), p(i, 1)); }
});
const axis = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), eye = new THREE.Vector3(), turn = new THREE.Quaternion();
function span(from, to, q, scale) {
  d.subVectors(to, from);
  scale.set(1, d.length(), 1);
  q.setFromUnitVectors(axis, d.normalize());
}
export const cordJoints = parent => Object.fromEntries(['brass', 'loop', 'cordL', 'cordR'].map(name => [name, [parent, 0, 0, 0]]));
export const LEFT = new THREE.Vector3(.205, .66, .563), RIGHT = new THREE.Vector3(-.205, .66, .563);
let parts, air;
export const NAPE = 8;
export function whistleParts() {
  if (parts) return parts;
  const line = strand(), red = paint(6, 6, ['#ab1821', '#ec2424', '#ff5635'], (g, w, h) => fill(g, w, h, '#ff5635', '#ec2424', '#ab1821'));
  const lip = gold(10, 12, (g, w, h) => { fill(g, w, h, brass[1], brass[4], brass[2]); g.fillStyle = brass[5]; g.fillRect(1, 0, 2, h); });
  parts = [...barrel(), ['brass', block(.012, .074, -.165, -.028, -.048, .048, { size: 0, skip: 'Y' }), lip],
    ['brass', ring(), lip], ['cordL', line, red], ['cordR', line, red]];
  const back = [LEFT, new THREE.Vector3(.298, .754, .302), new THREE.Vector3(.19, .784, .046),
    new THREE.Vector3(-.19, .784, .046), new THREE.Vector3(-.298, .754, .302), RIGHT];
  const size = new THREE.Vector3();
  for (let i = 1; i < back.length; i++) {
    span(back[i - 1], back[i], turn, size);
    parts.push(['loop', placed(line, new THREE.Matrix4().compose(back[i - 1], turn, size)), red]);
  }
  return parts;
}

export function hang(j, left = LEFT, right = RIGHT) {
  eye.set(0, .12, 0).applyQuaternion(j.brass.quaternion).add(j.brass.position);
  for (const c of [j.cordL, j.cordR]) {
    c.position.copy(c === j.cordL ? left : right);
    span(c.position, eye, c.quaternion, c.scale);
  }
}

/* The four short darts are flat, like the lines of a drawing. In their own joint they can flicker with the pea. */
export function airParts() {
  if (air) return air;
  const white = paint(4, 4, ['#fffdee'], (g, w, h) => fill(g, w, h, '#fffdee', '#fffdee'));
  return air = [['air', shape(tri => {
    for (const [rise, long] of [[.82, .18], [.29, .28], [-.23, .25], [-.76, .16]]) {
      const p = (z, y) => [.48 * z, z * rise + y, z, .5, .5];
      const a = p(.135, -.025), b = p(.135, .025), c = p(.135 + long, 0);
      tri(c, b, a); tri(a, b, c);
    }
  }), white]];
}

const left = LEFT.clone(), right = RIGHT.clone(), flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const tip = new THREE.Vector3(), lips = new THREE.Vector3(), up = new THREE.Quaternion(), angle = new THREE.Euler();
/* On his back: outside the feathers, between the end of the scarf and the bag. Where the cord comes out from under the collar there, and how far round it goes: an angle about his neck, 0 before him. */
const NECK = .27, side = p => Math.atan2(p.x, p.z - NECK), round = (p, a, out, y) => p.set(out * Math.sin(a), y, NECK + out * Math.cos(a)), mix = (a, b, k) => a + (b - a) * k;
function behind(j, warm, k) {
  const w = j.brass, up = Math.sin(k * Math.PI), end = Math.PI + (warm ? .22 : -.19), a = side(w.position), out = Math.hypot(w.position.x, w.position.z - NECK);
  round(w.position, mix(a, -end, k), mix(out, .76, k) + .16 * up, mix(w.position.y, .43, k) + .5 * up);
  tipped.setFromEuler(angle.set(.16 * k, -end * k, -.46 * (1 - k) - .14 * k, 'YXZ')); w.quaternion.slerp(tipped, Math.min(1, 3 * k));
  for (const [p, by] of [[left, .17], [right, -.17]]) round(p, mix(side(p), -end + by, k), mix(Math.hypot(p.x, p.z - NECK), .38, k), mix(p.y, .8, k));
}
const tipped = new THREE.Quaternion();
export function whistlePose(j, q, warm, away = 0) {
  const lift = q.lift ?? 0, w = j.brass, k = Math.min(1, Math.max(0, (q.tie - 5) / 55)), swing = q.sway ?? 0;
  /* The silk cannot go through the brass. When he lifts it the tie is free to fly past his other cheek. */
  j.tie.rotation.set(-Math.min((q.tie + q.lean * .6) * RAD, .17 + .38 * k + 1.05 * lift + 2 * away), 0, -.55 * lift, 'ZXY');
  j.loop.scale.set(warm ? 1.22 : 1, 1, 1);
  w.position.set(.007 * q.twist + swing, .316 + .09 * k, .69 + .165 * k + Math.abs(swing) * .6 + (q.bounce ?? 0));
  w.rotation.set(-.12 - .38 * k, -.19, -.46 - .012 * q.twist + swing * 2, 'ZXY');
  if (lift) {
    j.neck.updateMatrix(); j.head.updateMatrix();
    tip.set(0, -.104, .468).applyMatrix4(j.head.matrix).applyMatrix4(j.neck.matrix);
    up.setFromEuler(angle.set((q.headX - q.lean + 5) * RAD, 0, -Math.PI / 2, 'XYZ')).multiply(flat);
    lips.set(.043, -.165, 0).applyQuaternion(up);
    w.position.lerp(tip.sub(lips), lift); w.position.z += .19 * Math.sin(lift * Math.PI);
    w.quaternion.slerp(up, lift);
  }
  if (q.puff) {
    j.air.position.copy(w.position);
    j.air.scale.setScalar(q.puff);
    j.air.rotation.x = (q.headX - q.lean) * RAD;
  }
  left.copy(LEFT).multiply(j.loop.scale); right.copy(RIGHT).multiply(j.loop.scale);
  if (away) behind(j, warm, away);
  hang(j, left, right);
}
