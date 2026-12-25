/* scratch, never committed: draws the real room without a browser. node test/zz-soft.mjs out.png view … */
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import * as THREE from 'three';
import { enter } from './kit/place.js';
export const g = await enter(await import('../src/courses/k25/land-deck/index.js'));
await g.run(.4);
const W0 = 1280, H0 = 720;
function png(file, w, h, rgb) {
  const crc = b => { let c, t = crc.t ??= Array.from({ length: 256 }, (_, n) => { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(body)); return Buffer.concat([l, body, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
/** cam: { from, at } */
export function draw(file, { from, at, w = W0, h = H0, fov = 55 }, scene = g.place.scene) {
  const cam = new THREE.PerspectiveCamera(fov, w / h, .1, 400); cam.position.set(from.x, from.y, from.z); cam.lookAt(at.x, at.y, at.z); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (!o.matrixAutoUpdate) o.updateMatrixWorld(true); });
  const rgb = new Uint8Array(w * h * 3), depth = new Float32Array(w * h).fill(Infinity), view = cam.matrixWorldInverse, f = 1 / Math.tan(fov * Math.PI / 360), v = new THREE.Vector3();
  for (let i = 0; i < w * h; i++) { rgb[i * 3] = 170; rgb[i * 3 + 1] = 120; rgb[i * 3 + 2] = 170; }
  const inside = (o, g) => { for (let p = o; p; p = p.parent) if (p === g) return !!g; return false; };
  let tris = 0; const seen = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  scene.traverse(o => {
    if (!o.isMesh || !seen(o)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; const drawn = m?.isShaderMaterial && (o.parent === globalThis.C?.group || o.parent === globalThis.D?.group || inside(o, globalThis.C?.group) || inside(o, globalThis.D?.group)) && !('line' in (m.uniforms ?? {})) && !m.transparent; if (!m || m.isShaderMaterial && !drawn || /ink/.test(m.name ?? '') || m.transparent && !o.isInstancedMesh && !/disc|tile|plate|rail|floor|lit|glass/.test((m.name ?? '') + (o.name ?? ''))) return;
    const geo = o.geometry, pos = geo.attributes.position, col = geo.attributes.color, idx = geo.index, base = drawn ? new THREE.Color(...(o.isInstancedMesh ? [.95, .93, .85] : [.93, .62, .12])) : m.color ?? new THREE.Color(1, 1, 1); if (!pos) return;
    for (let inst = 0; inst < (o.isInstancedMesh ? o.count : 1); inst++) {
    const im = new THREE.Matrix4(), ic = new THREE.Color(1, 1, 1); if (o.isInstancedMesh) { o.getMatrixAt(inst, im); if (o.instanceColor) o.getColorAt(inst, ic); }
    const mv = new THREE.Matrix4().multiplyMatrices(view, o.matrixWorld).multiply(im), n = idx ? idx.count : pos.count, end = Math.min(n, (geo.drawRange.start ?? 0) + (geo.drawRange.count ?? Infinity));
    const P = (i, out) => { const k = idx ? idx.getX(i) : i; v.fromBufferAttribute(pos, k).applyMatrix4(mv); out[0] = v.x; out[1] = v.y; out[2] = -v.z; if (col) { out[3] = col.getX(k); out[4] = col.getY(k); out[5] = col.getZ(k); } else { out[3] = out[4] = out[5] = 1; } return out; };
    const a = [], b = [], c = [];
    for (let i = geo.drawRange.start ?? 0; i + 2 < end; i += 3) {
      let poly = [P(i, a).slice(), P(i + 1, b).slice(), P(i + 2, c).slice()]; const near = .1;
      if (poly.every(p => p[2] < near)) continue;
      if (poly.some(p => p[2] < near)) { const out = []; poly.forEach((p, j) => { const q = poly[(j + 1) % poly.length]; if (p[2] >= near) out.push(p); if (p[2] >= near !== q[2] >= near) { const t = (near - p[2]) / (q[2] - p[2]); out.push(p.map((x, k) => x + (q[k] - x) * t)); } }); poly = out; }
      const s = poly.map(p => [(p[0] * f / (w / h) / p[2] + 1) / 2 * w, (1 - p[1] * f / p[2]) / 2 * h, 1 / p[2], p[3], p[4], p[5]]); tris++;
      for (let j = 1; j + 1 < s.length; j++) {
        const [A, B, C] = [s[0], s[j], s[j + 1]], area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-6 || area > 0 && m.side !== THREE.DoubleSide) continue;
        const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + .5, py = y + .5, w1 = ((px - A[0]) * (C[1] - A[1]) - (py - A[1]) * (C[0] - A[0])) / area, w2 = ((B[0] - A[0]) * (py - A[1]) - (B[1] - A[1]) * (px - A[0])) / area, w0 = 1 - w1 - w2; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const iz = w0 * A[2] + w1 * B[2] + w2 * C[2], z = 1 / iz, k = y * w + x; if (z >= depth[k]) continue; depth[k] = z;
          for (let q = 0; q < 3; q++) { const L = (w0 * A[3 + q] + w1 * B[3 + q] + w2 * C[3 + q]) * [base.r * ic.r, base.g * ic.g, base.b * ic.b][q]; rgb[k * 3 + q] = Math.max(0, Math.min(255, 255 * (L <= .0031308 ? L * 12.92 : 1.055 * L ** (1 / 2.4) - .055))); }
        }
      }
    } }
  });
  png(file, w, h, rgb); return tris;
}
export const behind = (x, y, z, yaw, { reach = 5.2, pitch = .16, up = 1.38 } = {}) => ({ from: { x: x - Math.sin(yaw) * Math.cos(pitch) * reach, y: y + up + Math.sin(pitch) * reach, z: z - Math.cos(yaw) * Math.cos(pitch) * reach }, at: { x, y: y + up, z } });
