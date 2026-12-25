import * as THREE from 'three';
import { g } from './zz-soft.mjs';
const scene = g.place.scene, sphere = new THREE.Sphere();
export function cost({ from, at }, aspect = 16 / 9) {
  const cam = new THREE.PerspectiveCamera(55, aspect, .1, 160); cam.position.set(from.x, from.y, from.z); cam.lookAt(at.x, at.y, at.z); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), by = {}; let objects = 0, tris = 0;
  const own = o => { for (let p = o; p; p = p.parent) { if (p === C.group) return 'drawing 1'; if (p === D.group) return 'drawing 2'; for (const [n, a] of Object.entries(WHO)) if (p === a.model?.root) return n; for (const f of room.folk ?? []) if (p === f.actor.model?.root) return 'folk'; if (/^(rope|shadows of the rope)/.test(p.name)) return 'deck: ' + p.name; if (/^far/.test(p.name)) return 'far'; if (p.parent === scene) return p.name || 'scene child'; } return '?'; };
  (function walk(o) { if (!o.visible) return; if (o.isMesh || o.isSprite || o.isPoints || o.isLine) { let see = true; if (o.frustumCulled) { if (o.isSprite) see = true; else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sphere.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); see = F.intersectsSphere(sphere); } }
    if (see) { const n = o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0, r = o.geometry.drawRange, c = Math.min(n, r.count === Infinity ? n : r.count) / 3 * (o.isInstancedMesh ? o.count : 1); objects++; tris += c; const k = own(o) + (o.parent && /^(west|mid|east) /.test(o.parent.name) ? ' ' + o.parent.name : ''); (by[k] ??= [0, 0])[0]++; by[k][1] += c; } }
    for (const c of o.children) walk(c); })(scene);
  return { objects, tris: Math.round(tris), by };
}
if (process.argv[1].endsWith('zz-cost.mjs')) {
  const { behind } = await import('./zz-soft.mjs'), PI = Math.PI; show('bbbbaaaa'); await g.run(1);
  const views = { one: room.rope.frame, stand: behind(P.stand.x, 24, P.stand.z, PI), edge: behind(-53, 24, 15.4, PI / 2 + .1), arrive: behind(-53.4, 24, 11, PI * 1.5), ladder: behind(P.ladder.x, 24, P.ladder.z, PI) };
  for (const [n, v] of Object.entries(views)) { const c = cost(v); console.log(n, c.objects, c.tris, Object.entries(c.by).sort((a, b) => b[1][1] - a[1][1]).slice(0, n === 'one' ? 22 : 8).map(([k, [o, t]]) => `${k} ${o}/${Math.round(t)}`).join(' · ')); }
}
