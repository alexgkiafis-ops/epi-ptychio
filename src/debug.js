/* Shows the collision shapes as lines, to compare them with what is drawn. */
import * as THREE from 'three';
export function outlines(solids) {
  const p = [];
  for (const s of solids) {
    const pts = s.edges ? s.points : Array.from({ length: 10 }, (_, i) => [s.x + s.r * Math.cos(i * Math.PI / 5), s.z + s.r * Math.sin(i * Math.PI / 5)]);
    pts.forEach(([x, z], i) => { const [a, b] = pts[(i + 1) % pts.length]; for (const y of [s.y0, s.y1]) p.push(x, y, z, a, y, b); p.push(x, s.y0, z, x, s.y1, z); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ff00ff', depthTest: false, fog: false }));
  m.renderOrder = 99;
  return m;
}
