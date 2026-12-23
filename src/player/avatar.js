/* Joins the motor (where the pigeon is) to the model (what you see). */
import * as THREE from 'three';
import { PIGEON_SCALE } from '../config.js';
import { sheet } from '../engine/paint.js';
import { ACTS, blend } from './moves.js';
import { phase } from './motor.js';
import { pigeon } from './pigeon.js';

/** A dark spot on the ground: the only shadow a character has. */
export function spot(size = 1.2) {
  const c = sheet(16, 16), g = c.getContext('2d'), r = g.createRadialGradient(8, 8, 2, 8, 8, 8);
  r.addColorStop(0, 'rgba(38,20,20,.6)'); r.addColorStop(.6, 'rgba(38,20,20,.4)'); r.addColorStop(1, 'rgba(38,20,20,0)');
  g.fillStyle = r; g.fillRect(0, 0, 16, 16);
  const map = new THREE.CanvasTexture(c);
  map.magFilter = THREE.NearestFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.renderOrder = 1;
  return m;
}

export function avatar() {
  const model = pigeon(), shadow = spot(), tone = model.body.material.color;
  model.root.scale.setScalar(PIGEON_SCALE);
  let act = null, shown = null, from = null, light = 1;
  const a = { root: model.root, shadow, triangles: model.triangles, strikes: 0 };

  a.enter = scene => { scene.add(model.root, shadow); };
  /** light: 0 in deep shade, 1 in the sun. */
  a.show = (m, dt, lit = 1) => {
    const b = m.body, x = b.x + m.soft.x, y = b.y + m.soft.y, z = b.z + m.soft.z;
    model.root.position.set(x, y, z);
    model.root.rotation.y = m.yaw;
    if (m.fresh) {
      const q = ACTS[m.act === 'land' ? 'jump' : m.act].pose(phase(m));
      /* The first pose of a new act is halfway from the last one. */
      if (m.act !== act) { from = shown; act = m.act; } else from = null;
      shown = from ? blend(from, q, .5) : q;
      model.strike(shown);
      m.fresh = false; a.strikes++;
    }
    const up = Math.max(0, y - b.ground);
    shadow.position.set(x, b.ground + .015, z);
    shadow.scale.setScalar(1 - Math.min(.5, up * .45));
    light += (lit - light) * Math.min(1, dt * 8);
    tone.setRGB(.62 + .38 * light, .64 + .36 * light, .76 + .24 * light);
  };
  a.hide = hidden => { model.root.visible = !hidden; };
  return a;
}
