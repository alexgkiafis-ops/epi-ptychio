/* He has been in the sea and drips: drops run off him wherever he stands, many at first and then fewer, and each leaves a dark spot on the stone that dries. One object for the
   drops and one for the spots, and nothing is drawn as long as he is dry.
     const wet = createWet(scene, { sound })     wet.start()  from now on, for DRIPS seconds     wet.stop()     wet.update(dt, { x, y, z })  every frame
                                                 sound(at): one drop that is heard              wet.much       1 when he has just come out … 0 dry: he is darker by that */
import * as THREE from 'three';

const DRIPS = 5, N = 26, FALL = 11, RATE = 12;   /* seconds · how many drops · metres a second, each second · steps a second, like everything that moves here */

export function createWet(scene, { sound = () => {} } = {}) {
  const drops = [], pos = new Float32Array(N * 3).fill(-99), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const falling = new THREE.Points(g, new THREE.PointsMaterial({ color: '#d4f1ff', size: .17, fog: false })), m = new THREE.Matrix4();
  const spots = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4a2f44', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N);
  for (const o of [falling, spots]) { o.frustumCulled = false; o.visible = false; scene.add(o); }
  falling.name = 'drops'; spots.name = 'wet spots';
  let left = 0, beat = 0, heard = 0;
  const off = () => { left = 0; drops.length = 0; falling.visible = spots.visible = false; };
  const drop = ({ x, y, z }) => { const a = Math.random() * Math.PI * 2, r = .2 + .2 * Math.random(); return { x: x + Math.cos(a) * r, y: y + .3 + .8 * Math.random(), z: z + Math.sin(a) * r, floor: y + .02, v: 0, dry: 0, size: .07 + .07 * Math.random() }; };
  return {
    get much() { return Math.max(0, left / DRIPS); },
    start() { off(); left = DRIPS; beat = 0; },
    stop: off,
    update(dt, who) {
      if (left <= 0 && !drops.length) return void (falling.visible && off());
      left -= dt; heard -= dt;
      for (const d of drops) {
        if (d.y <= d.floor) { d.dry += dt; continue; }
        d.v += FALL * dt; d.y = Math.max(d.floor, d.y - d.v * dt);
        if (d.y === d.floor && heard < 0) { heard = .45; sound(d); }
      }
      if ((beat += dt * RATE) < 1) return;
      beat %= 1;
      while (drops.length && drops[0].dry > 2.4) drops.shift();
      for (let i = 0; i < 2; i++) if (left > 0 && drops.length < N && Math.random() < .12 + this.much) drops.push(drop(who));
      for (let i = 0; i < N; i++) {
        const d = drops[i], air = d && d.y > d.floor, k = d && !air ? d.size * Math.min(1, .6 + d.dry * 4) * Math.max(0, 1 - Math.max(0, d.dry - 1.2) / 1.2) : 0;
        pos.set(air ? [d.x, d.y, d.z] : [0, -99, 0], i * 3); spots.setMatrixAt(i, m.makeScale(k, 1, k).setPosition(d?.x ?? 0, d?.floor ?? -99, d?.z ?? 0));
      }
      g.attributes.position.needsUpdate = spots.instanceMatrix.needsUpdate = true; falling.visible = spots.visible = true;
    }
  };
}
