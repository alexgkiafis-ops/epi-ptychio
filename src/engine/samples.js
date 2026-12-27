/* What is left between the dots. A person across the plain still has every fold of his coat. Most of its triangles
   miss every pixel centre, even on a sharp screen. Ask where the corners fall in this very picture, including the
   bones of a figure and the extra width of its black edge. No waiting for an answer from the graphics card.

   samples(mesh, { far, line, moving }) for indexed triangles, one material, one sample per pixel. far: the country draws
   beyond the far plane. line: the ordinary edge of ink.js. moving(): the shader is moving the corners, leave them all.
   The sieve still owns the index between pictures. Both ends of the range can move (whistle at the beginning, bag at the end).
   Only where the processor paints (soft.on, engine/view.js): there every triangle costs more than asking for it here. With a graphics card it is the other way round, and in the heaviest view of the plain it cost 4 ms a frame
   to save the card what it does for nothing (measured 26/12/2026). */
import * as THREE from 'three';
import { stroke } from './ink.js';

/** Is there no graphics card? Then the picture is painted by the processor, and it is worth its while to leave out what nobody sees. */
export const soft = { on: false };
export const painted = name => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name ?? '');
const viewport = new THREE.Vector4(), mv = new THREE.Matrix4(), joint = new THREE.Matrix4(), transform = new THREE.Matrix4();
const D = .08;   /* leave room for rounding on the way to the card and the subpixel grid of the rasterizer */

/** Coordinates in pixels with integer centres. Above a few dots it is cheaper to let the card decide. */
function hits(ax, ay, bx, by, cx, cy, side, w, h) {
  const x = Math.ceil(Math.min(ax, bx, cx) - D), u = Math.floor(Math.max(ax, bx, cx) + D);
  if (x > u || x >= w || u < 0) return false;
  const y = Math.ceil(Math.min(ay, by, cy) - D), v = Math.floor(Math.max(ay, by, cy) + D);
  if (y > v || y >= h || v < 0) return false;
  const a = bx - ax, b = by - ay, c = cx - bx, d = cy - by, e = ax - cx, f = ay - cy, area = a * d - b * c;
  const p = D * (Math.abs(a) + Math.abs(b)), q = D * (Math.abs(c) + Math.abs(d)), r = D * (Math.abs(e) + Math.abs(f));
  if (area * side < -(p + q + r + .04)) return false;
  if (u - x > 2 || v - y > 2) return true;
  const s = area < 0 ? -1 : 1;
  for (let i = x; i <= u; i++) for (let j = y; j <= v; j++) {
    if ((a * (j - ay) - b * (i - ax)) * s >= -p && (c * (j - by) - d * (i - bx)) * s >= -q && (e * (j - cy) - f * (i - cx)) * s >= -r) return true;
  }
  return false;
}

export function samples(mesh, { far = false, line = false, moving } = {}) {
  const skin = mesh.isSkinnedMesh, last = new THREE.Matrix4(), lens = new THREE.Matrix4();
  let src, out, points, stamp, turn = 0, version, start, count, drawn, w, h, bones, saved, dot, width, reach;
  mesh.onBeforeRender = function (renderer, scene, camera, g, material) {
    const order = g.index;
    if (!soft.on || !order || !camera.isPerspectiveCamera || !renderer.getCurrentViewport || !scene.userData.eye || scene.userData.eye.whole || renderer.getRenderTarget() || moving?.()) {
      if (order && version !== undefined) { order.clearUpdateRanges(); order.needsUpdate = true; version = undefined; }
      return;
    }
    renderer.getCurrentViewport(viewport);
    const W = viewport.z, H = viewport.w, index = order.array, first = g.drawRange.start, n = Math.min(index.length - first, g.drawRange.count), map = camera.projectionMatrix;
    const B = skin && this.skeleton.boneMatrices, gone = line && material.userData.gone, seen = gone && material.uniforms.seen.value;
    mv.multiplyMatrices(camera.matrixWorldInverse, this.matrixWorld);
    if (src !== index || skin && bones.length !== B.length) {
      src = index; out = index.slice(); version = -1;
      const size = g.attributes.position.count;
      points = new Float32Array(size * 3); stamp = new Uint32Array(size);
      if (skin) bones = B.slice();
    }
    let same = version === order.version && start === first && count === n && W === w && H === h && lens.equals(map) && last.equals(mv)
      && (!line || reach === seen && dot === stroke.value && width === material.uniforms.line.value);
    if (skin && same) for (let i = 0; i < B.length; i++) if (bones[i] !== B[i]) { same = false; break; }
    if (!same) {
      last.copy(mv); lens.copy(map); start = first; count = n; w = W; h = H; turn++;
      const pos = g.attributes.position.array, nor = line && g.attributes.normal.array, ids = skin && g.attributes.skinIndex.array;
      const m = map.elements, sx = w * .5 * m[0], sy = h * .5 * m[5], ox = (w * (1 - m[8]) - 1) * .5, oy = (h * (1 - m[9]) - 1) * .5;
      const side = material.side === THREE.DoubleSide ? 0 : (material.side === THREE.BackSide ? -1 : 1) * (this.matrixWorld.determinant() < 0 ? -1 : 1);
      reach = seen; dot = stroke.value; width = line && material.uniforms.line.value;
      let matrix = mv.elements, bone = -1;
      if (skin) { bones.set(B); transform.multiplyMatrices(mv, this.bindMatrixInverse); }
      drawn = start;
      for (let i = start; i < start + n; i += 3) {
        for (let j = i; j < i + 3; j++) {
          const k = index[j]; if (stamp[k] === turn) continue; stamp[k] = turn;
          if (skin && ids[k * 4] !== bone) {
            bone = ids[k * 4]; joint.fromArray(B, bone * 16).premultiply(transform); matrix = joint.elements;
          }
          const t = k * 3, x = pos[t], y = pos[t + 1], z = pos[t + 2], a = matrix;
          let X = a[0] * x + a[4] * y + a[8] * z + a[12], Y = a[1] * x + a[5] * y + a[9] * z + a[13], Z = -(a[2] * x + a[6] * y + a[10] * z + a[14]);
          if (line) {
            const l = nor[t], b = nor[t + 1], c = nor[t + 2], u = a[0] * l + a[4] * b + a[8] * c, v = a[1] * l + a[5] * b + a[9] * c, f = a[2] * l + a[6] * b + a[10] * c;
            const px = dot * Math.max(.05, Z), scale = Math.min(px * 2.5, Math.max(px, width)) / (Math.sqrt(u * u + v * v + f * f) || 1);
            const edge = Math.max(Math.abs(u), Math.abs(v)) * scale, expand = scale * (edge > .12 * px ? Math.max(1, px * 1.04 / edge) : 1);
            /* Match the easing of the outline in ink.js before asking which triangles miss every dot. */
            const end = gone && (gone === true ? g.attributes.gone.array[k] : gone) * reach;
            const fade = end ? Math.min(1, Math.max(0, (1 - Math.sqrt(X * X + Y * Y + Z * Z) / end) / .3)) : 1, ease = fade * fade * (3 - 2 * fade);
            X += u * expand * ease; Y += v * expand * ease; Z -= f * scale * ease;
          }
          points[t] = ox + sx * X / Z; points[t + 1] = oy + sy * Y / Z; points[t + 2] = Z;
        }
        const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
        const near = Math.min(points[a + 2], points[b + 2], points[c + 2]);
        if (!far && near > camera.far + .1) continue;
        if (near > 1 && !hits(points[a], points[a + 1], points[b], points[b + 1], points[c], points[c + 1], side, w, h)) continue;
        out[drawn++] = index[i]; out[drawn++] = index[i + 1]; out[drawn++] = index[i + 2];
      }
      drawn -= start;
      order.clearUpdateRanges(); if (drawn) order.addUpdateRange(start, drawn); order.needsUpdate = true; version = order.version;
    }
    saved = g.drawRange.count; g.drawRange.count = drawn; order.array = out;
  };
  mesh.onAfterRender = function (r, s, c, g) {
    if (g.index?.array === out && out) { g.index.array = src; g.drawRange.count = saved; }
  };
  return mesh;
}

/** An ordinary batch of moving things, with its outline. For one little box the test costs more than drawing it. */
export function sampleBatch(group) {
  for (const o of group.children) if (o.geometry.index.count >= 72) samples(o, { line: o.material.isShaderMaterial });
  return group;
}
