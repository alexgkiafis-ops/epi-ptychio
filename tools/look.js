/* Runs inside the page: paints the scene in warning colours and counts what should never be seen. */
import * as THREE from 'three';

export { THREE };
const W = 200, H = 112;
export function prepare(game) {
  game.held = true;
  const rt = new THREE.WebGLRenderTarget(W, H), pixels = new Uint8Array(W * H * 4), { view } = game, { renderer, camera } = view, scene = game.place.scene;
  /* Front of a wall: black. Back of a wall: red. */
  const sides = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = gl_FrontFacing ? vec4(0., 0., 0., 1.) : vec4(1., 0., 0., 1.); }' });
  const flat = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide, fog: false });
  /* Leaves, wires and railings keep their picture, painted black, so that their holes stay holes. */
  const cut = m => { const k = new THREE.MeshBasicMaterial({ map: m.map, alphaTest: m.alphaTest || .5, side: THREE.DoubleSide, fog: false }); k.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(0., 0., 0., 1.);'); }; return k; };
  const sky = [], solid = [], extra = [], paint = new Map(), own = new Map();
  scene.traverse(o => {
    if (o.isSprite || o.isPoints || o.isLine) return extra.push(o);
    if (!o.isMesh) return;
    const m = o.material, ours = /^building/.test(o.name);
    if (o.name === 'sky') return sky.push(o);
    /* The wet floor is a mirror. What shows through its film is a reflection, so the film counts as ground. */
    if (o.name === 'film') { solid.push(o); own.set(o, m); return paint.set(o, flat); }
    /* People, outlines, reflections and leaves that dissolve near the camera hide nothing we could count on. */
    if (o.isSkinnedMesh || m.side === THREE.BackSide || m.transparent || Object.hasOwn(m, 'onBeforeCompile')) return extra.push(o);
    solid.push(o); own.set(o, m);
    paint.set(o, m.alphaTest ? cut(m) : ours ? sides : flat);
  });
  /* Everything in warning colours, against magenta. Returns a function that puts it all back. */
  const warn = withSky => {
    const old = scene.background, fog = scene.fog, seen = [...sky, ...extra].map(o => [o, o.visible]);
    scene.background = new THREE.Color(1, 0, 1); scene.fog = null;
    for (const o of sky) o.visible = withSky;
    for (const o of extra) o.visible = false;
    for (const o of solid) o.material = paint.get(o);
    return () => {
      scene.background = old; scene.fog = fog;
      for (const [o, v] of seen) o.visible = v;
      for (const [o, m] of own) o.material = m;
    };
  };
  const shoot = (x, z, yaw, pitch) => {
    game.warp(x, z, yaw, pitch);
    const c = game.camera;
    view.aim(c.x, c.y, c.z, c.yaw, c.tilt);
    renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.readRenderTargetPixels(rt, 0, 0, W, H, pixels); renderer.setRenderTarget(null);
    return c;
  };
  return {
    skies: sky.map(o => o.name),
    /** The picture that look() judged, as a data: address. */
    picture(x, z, yaw, pitch, withSky) {
      const back = warn(withSky);
      shoot(x, z, yaw, pitch); back();
      const sheet = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = sheet.getContext('2d'), img = g.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(pixels.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      g.putImageData(img, 0, 0);
      return sheet.toDataURL();
    },
    /** closed: a room, where any background at all is a hole. */
    look(list, yaws, pitches, withSky, closed) {
      const haze = scene.fog?.far ?? Infinity, bad = { hole: [], behind: [] }, back = warn(withSky);
      let views = 0;
      for (const p of list) for (const yaw of yaws) for (const pitch of pitches) {
        const c = shoot(p.x, p.z, yaw, pitch);
        views++;
        const top = Math.tan(camera.fov * Math.PI / 360), side = top * camera.aspect, sin = Math.sin(c.tilt), cos = Math.cos(c.tilt);
        let hole = 0, behind = 0, at = null;
        const red = i => pixels[i] > 200 && pixels[i + 1] < 60 && pixels[i + 2] < 60, empty = i => pixels[i] > 200 && pixels[i + 1] < 60 && pixels[i + 2] > 200;
        /* Single pixels where two pieces meet are nothing. A patch of 3 × 3, about 10 × 10 in the game, is something. */
        const patch = (is, x, y, i) => {
          if (!x || !y || x === W - 1 || y === H - 1) return false;
          for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (!is(i + (b * W + a) * 4)) return false;
          return true;
        };
        for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
          if (pixels[i] < 200 || pixels[i + 1] > 60) continue;
          const here = [Math.round(x / W * 100), Math.round(100 - y / H * 100)];
          if (pixels[i + 2] < 60) { if (!withSky && patch(red, x, y, i)) { behind++; at ??= here; } continue; }
          if (closed) { if (patch(empty, x, y, i)) { hole++; at ??= here; } continue; }
          /* Sky below the horizon is right only where the ground is so far that the haze has swallowed it. */
          const u = (2 * (x + .5) / W - 1) * side, v = (2 * (y + .5) / H - 1) * top, up = (v * cos - sin) / Math.hypot(u, v, 1);
          if (withSky ? up < .3 : up < -.004 && c.y / -up < haze) { hole++; at ??= here; }
        }
        const where = n => ({ n, at, x: p.x, z: p.z, yaw, pitch, cam: [c.x, c.y, c.z].map(v => +v.toFixed(2)) });
        if (hole > (closed ? 0 : 2)) bad.hole.push(where(hole));
        if (behind) bad.behind.push(where(behind));
      }
      back();
      return { views, ...bad };
    }
  };
}
