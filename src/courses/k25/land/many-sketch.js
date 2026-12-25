/* A drawing that is copied onto the ground with a piece of chalk, stroke after stroke (many.js): round a circle, along an arrow, the two strokes of the >, the second ring. Behind the chalk the
   thing itself comes: the disc out of the ground, the brass into its groove.

     const sketch = createSketch(look, plan)
     await sketch.draw(steps, secs, { fast, done })     steps: [{ pts: [[x, y]…] on the page, …anything }]. done(step): the chalk has just finished it
     sketch.busy      it is at work      sketch.update(dt, time)    sketch.hurry()    all of it is there at once
     sketch.lies([x, y] | null)          nothing is drawn yet: the chalk lies there, ready for somebody, large enough to be seen from above */
import * as THREE from 'three';
import { block, placed, pose } from '../../../engine/shapes.js';
import { batch, flat } from '../../../engine/batch.js';
import { stroke } from './look.js';

const WIDE = .17, REST = .16, LARGE = 2.1;   /* REST: from one stroke to the next, in parts of a stroke. LARGE: the chalk that lies there, beside the one that draws */
const long = pts => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

export function createSketch(look, plan) {
  const line = () => {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { upto: { value: 0 }, much: { value: 0 } },
      vertexShader: 'attribute vec2 at; varying vec2 p; varying vec2 q; void main() { p = at; q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      /* chalk: grains that did not take, and an edge that is not cut */
      fragmentShader: `uniform float upto, much; varying vec2 p, q; float h(vec2 v) { return fract(sin(dot(floor(v), vec2(12.99, 78.23))) * 43758.5); }
        void main() { if (p.x > upto) discard; float g = h(q * 26.), e = abs(p.y) / ${(WIDE / 2).toFixed(3)}; gl_FragColor = vec4(1., .99, .94, much * (g < .16 + e * .35 ? .35 : 1.)); }`
    }), mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
    mesh.position.y = .03; mesh.renderOrder = 4; mesh.frustumCulled = false; mesh.visible = false; look.group.add(mesh);
    return { mesh, u: m.uniforms, on: false };
  };
  const pool = [], b = batch(([, ny]) => { const k = .8 + .2 * ny; return [k, k, k]; });
  b.add(placed(block(-.07, .07, 0, .5, -.07, .07, { size: 0 }), pose(0, 0, 0, 0, 1, 0)), flat(), { tint: '#fffdf2', line: true });
  const chalk = new THREE.Group(); chalk.add(b.build({ line: .02 })); chalk.visible = false; look.group.add(chalk);
  let list = [], now = null, wait = 0, finish = null, quick = null, told = null, ready = null;
  function next() {
    const step = list.shift();
    if (!step) { now = null; chalk.visible = false; const f = finish; finish = null; return f?.(); }
    let o = pool.find(l => !l.on); if (!o) pool.push(o = line());
    o.mesh.geometry.dispose(); o.mesh.geometry = stroke(step.pts, WIDE, { edge: 0 }); o.on = true; o.fade = 0; o.u.much.value = 1; o.u.upto.value = 0; o.mesh.visible = true;
    now = { step, o, s: 0, long: long(step.pts) };
  }
  const over = () => { const { step, o } = now; o.u.upto.value = 1e3; o.fade = 1; told?.(step); };
  const at = (pts, s) => { for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-6; if (s <= l) return [a[0] + (c[0] - a[0]) * s / l, a[1] + (c[1] - a[1]) * s / l]; s -= l; } return pts.at(-1); };
  let speed = 8;
  const me = {
    get busy() { return !!now; }, lies(at) { ready = at; },
    draw(steps, secs = 6, { fast = null, done = null } = {}) {
      me.hurry(); list = [...steps]; quick = fast; told = done; ready = null; chalk.scale.setScalar(1);
      const all = steps.reduce((n, s) => n + long(s.pts), 0); speed = all / Math.max(.1, secs) * (1 + REST); wait = 0;
      return new Promise(ok => { finish = ok; next(); });
    },
    hurry() { while (now) { over(); next(); } for (const o of pool) { o.on = false; o.mesh.visible = false; } },
    update(dt, time) {
      if (now && quick?.()) me.hurry();
      let left = dt;
      if (!now) { chalk.visible = !!ready; if (ready) { chalk.scale.setScalar(LARGE); chalk.position.set(ready[0], .15, ready[1]); chalk.rotation.set(0, .5, Math.PI / 2); } }
      if (now && wait > 0) { wait -= dt; left = 0; if (wait <= 0) next(); }
      if (now && wait <= 0) {
        now.s += left * speed; now.o.u.upto.value = now.s;
        const [x, y] = at(now.step.pts, now.s); chalk.visible = true; chalk.position.set(x, .06 + Math.abs(Math.sin(time * 22)) * .02, y); chalk.rotation.set(-.5 + Math.sin(time * 26) * .07, 0, -.45 + Math.cos(time * 19) * .07);
        if (now.s >= now.long) { over(); wait = Math.max(.001, now.long * REST / speed); }
      }
      for (const o of pool) if (o.on && o.fade) { o.u.much.value = Math.max(0, o.u.much.value - dt * 1.5); if (o.u.much.value <= 0) { o.on = false; o.mesh.visible = false; o.fade = 0; } }
    }
  };
  return me;
}
