/* Runs inside the page: paints the scene in warning colours and counts what should never be seen. It asks the renderer, with the player's own camera, so whatever a place
   leaves out of a picture (engine/sieve.js) is left out here too.

     await prepare(game) → edge     the place he is in now. From here on nothing moves by itself
     edge.skies               the names of the skies that are pictures, and can have gaps
     edge.look(points, yaws, pitches, { sky, closed, lens }) → { views, hole, behind, bare, out }     each a list of { n, at, x, y, z, yaw, pitch, cam }: how many dots, where in the picture, from where
                              hole     sky below the horizon, where there should be ground. closed: a room, where any sky at all is a hole. sky: gaps in the sky itself
                              behind   a wall seen from behind. Walls are what is named «building …». Where they meet or have an opening they lap a finger's width over it, so that no
                                       light shows through (LIP, as in world/mason.js): that much of a back is meant, and nothing of it is drawn
                              bare     out in the country (src/courses/k25/land/country.js) bare ground lies under everything, for the sake of the horizon: seen between two hills
                                       or through a floor it is a gap too. Up to SHORE metres from the water it is the shore
                              out      the lens itself is outside of all these boxes: lens: [[x0, x1, y0, y1, z0, z1]…]
     edge.feet(points)        those of them where nothing is drawn under his feet
     edge.weigh(points, yaws) → { calls, triangles }     the most of each in one picture, as { n, x, y, z, yaw }
     edge.pictures()          every picture that hangs on the place: { name, w, h, mb }
     edge.picture(view, sky)  the picture that look() judged, as a data: address         edge.show(view)   the same view as the player sees it */
import * as THREE from 'three';

export { THREE };
const W = 200, H = 112, SHORE = 14, DEEP = .8, LIP = .015, AWAY = 8;   /* DEEP: how far under the water that bare ground lies. AWAY: metres from which on a lip is less than a dot */
/* Many views go side by side on one sheet, which is fetched from the graphics card once: on a busy computer it is the waiting for each that takes the time, not the painting. */
const ACROSS = 6, DOWN = 6, FOOT = 9, FEET = 24;
const paints = { sky: '1., 0., 1.', bare: '0., 1., 0.', far: '0., 0., .5', near: '0., 0., 0.' };

export async function prepare(game) {
  game.held = true;
  const { view } = game, { renderer, camera } = view, { scene } = game.place, off = scene.userData.offset ?? null, BAY = off && (await import('/src/courses/k25/land/country.js')).BAY;
  const sheet = (w, h, across, down) => {
    const rt = new THREE.WebGLRenderTarget(w * across, h * down), all = new Uint8Array(w * across * h * down * 4), many = across * down; rt.scissorTest = true;
    return { many,
      /** The scene from this camera into place k. */
      take(k, eye) { const x = k % across * w, y = Math.floor(k / across) * h; rt.viewport.set(x, y, w, h); rt.scissor.set(x, y, w, h); renderer.setRenderTarget(rt); renderer.render(scene, eye); },
      fetch() { renderer.readRenderTargetPixels(rt, 0, 0, w * across, h * down, all); renderer.setRenderTarget(null); },
      /** The dots of place k, row by row from below. */
      give(k, to) { const x = k % across * w, y = Math.floor(k / across) * h; for (let r = 0; r < h; r++) { const from = ((y + r) * w * across + x) * 4; to.set(all.subarray(from, from + w * 4), r * w * 4); } return to; } };
  };
  const views = sheet(W, H, ACROSS, DOWN), pixels = new Uint8Array(W * H * 4), soles = sheet(FOOT, FOOT, FEET, FEET), sole = new Uint8Array(FOOT * FOOT * 4);
  /* Front of a wall: black. Back of a wall: red, and how far it is, up to AWAY. */
  const sides = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `void main() { gl_FragColor = gl_FrontFacing ? vec4(0., 0., 0., 1.) : vec4(1., 0., 0., min(1., 1. / gl_FragCoord.w / ${AWAY.toFixed(1)})); }` });
  const flat = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide, fog: false }), away = new THREE.MeshBasicMaterial({ visible: false }), made = new Map(), once = (m, how, make) => { const key = `${m.uuid} ${how}`; if (!made.has(key)) made.set(key, make()); return made.get(key); };
  /** Leaves, wires and railings keep their picture, painted black, so that their holes stay holes. */
  const cut = m => once(m, 'cut', () => { const k = new THREE.MeshBasicMaterial({ map: m.map, alphaTest: m.alphaTest || .5, side: THREE.DoubleSide, fog: false }); k.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(0., 0., 0., 1.);'); }; return k; });
  /** What has a way of its own to be put into the picture, as everything far has, keeps that, and gets one colour. */
  const dyed = (m, colour) => once(m, colour, () => { const k = m.clone(); Object.assign(k.uniforms, m.uniforms); k.fragmentShader = `void main() { gl_FragColor = vec4(${colour}, 1.); }`; return k; });
  /** 'holes': some of its dots are not drawn. 'fades': nor is what is right before the lens. Asked of the shader itself, whoever has written it (engine/batch.js, world/trees.js, coast/look.js). */
  const manner = m => {
    const { vertexShader, fragmentShader } = THREE.ShaderLib.basic, s = m.isShaderMaterial ? m : { uniforms: {}, vertexShader, fragmentShader };
    if (!m.isShaderMaterial && Object.hasOwn(m, 'onBeforeCompile')) m.onBeforeCompile(s, renderer);
    const some = /\bdiscard\b/.test(s.fragmentShader);
    return some && /gl_FragCoord/.test(s.fragmentShader) ? 'fades' : some || m.alphaTest ? 'holes' : 'whole';
  };
  const skies = [], own = new Map(), paint = new Map(), put = (o, m) => { own.set(o, o.material); paint.set(o, m); };
  scene.traverse(o => {
    if (!o.material) return;
    const m = [o.material].flat()[0];
    if (m.colorWrite === false) return;   /* it only clears the depth, and has to go on doing that */
    if (o.name === 'sky') { skies.push(o); return put(o, away); }
    if (/^far (sky|sun)$/.test(o.name)) return put(o, dyed(m, paints.sky));
    /* The wet floor is a mirror. What shows through its film is a reflection, so the film counts as ground. */
    if (o.name === 'film') return put(o, flat);
    /* People, outlines, reflections, light, and leaves that dissolve near the camera hide nothing we could count on. */
    if (!o.isMesh || o.isSkinnedMesh || m.side === THREE.BackSide || m.transparent || m.depthWrite === false) return put(o, away);
    if (o.name === 'far ground') { if (o.userData.chunk) o.userData.chunk.on = true; return put(o, dyed(m, paints.bare)); }   /* some regions do not draw it, because nobody sees it there: that is what we ask */
    if (o.parent?.name === 'country' && m.isShaderMaterial) return put(o, dyed(m, paints.far));   /* the far land and its water have no holes */
    const how = manner(m);
    if (how === 'fades' || how === 'holes' && m.isShaderMaterial) return put(o, away);
    if (m.isShaderMaterial) return put(o, dyed(m, paints.near));
    put(o, how === 'holes' ? cut(m) : /^building/.test(o.name) ? sides : flat);
  });
  /* Magenta behind everything, however the place likes to colour its sky meanwhile. */
  const magenta = new THREE.Color(1, 0, 1); magenta.setRGB = magenta.copy = magenta.lerp = () => magenta;
  /** Everything in warning colours. Returns a function that puts it all back. */
  const warn = sky => {
    const old = scene.background, fog = scene.fog;
    scene.background = magenta; scene.fog = null;
    for (const [o, m] of paint) if (!sky || !skies.includes(o)) o.material = m;
    return () => { scene.background = old; scene.fog = fog; for (const [o, m] of own) o.material = m; };
  };
  const stand = ({ x, y, z, yaw, pitch }) => { game.warp(x, z, yaw, pitch, y); const c = game.camera; view.aim(c.x, c.y, c.z, c.yaw, c.tilt); return { x: c.x, y: c.y, z: c.z, yaw: c.yaw, tilt: c.tilt }; };
  /** Is the bare ground there no further than SHORE from the water? c: the camera, u, v: where in the picture, as tangents. */
  function shore(c, u, v) {
    const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw), st = Math.sin(c.tilt), ct = Math.cos(c.tilt), fall = st - v * ct;
    if (fall < 1e-4) return true;   /* at the horizon */
    const k = (c.y + off.y + DEEP) / fall, x = c.x + off.x + (sin * (ct + v * st) - u * cos) * k, z = c.z + off.z + (cos * (ct + v * st) + u * sin) * k;
    return BAY.some(([a, b], i) => { const [e, f] = BAY[(i + 1) % BAY.length], dx = e - a, dz = f - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - t * dx, z - b - t * dz) < SHORE; });
  }
  const red = i => pixels[i] > 200 && pixels[i + 1] < 60 && pixels[i + 2] < 60, empty = i => pixels[i] > 200 && pixels[i + 1] < 60 && pixels[i + 2] > 200, soil = i => pixels[i] < 60 && pixels[i + 1] > 200 && pixels[i + 2] < 60;
  /* Single pixels where two pieces meet are nothing. A patch of 3 × 3, about 10 × 10 in the game, is something. r: how far it has to reach from its middle. */
  const patch = (is, x, y, i, r = 1) => {
    if (x < r || y < r || x >= W - r || y >= H - r) return false;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (!is(i + (b * W + a) * 4)) return false;
    return true;
  };

  return {
    skies: skies.map(o => o.name),
    look(points, yaws, pitches, { sky = false, closed = false, lens = null } = {}) {
      const haze = scene.fog?.far ?? Infinity, bad = { hole: [], behind: [], bare: [], out: [] }, back = warn(sky), list = points.flatMap(p => yaws.flatMap(yaw => pitches.map(pitch => ({ x: p.x, y: p.y, z: p.z, yaw, pitch }))));
      for (let from = 0; from < list.length; from += views.many) {
        const some = list.slice(from, from + views.many), cams = some.map((v, k) => { const c = stand(v); views.take(k, camera); return c; });
        views.fetch();
        some.forEach((v, k) => judge(v, cams[k], views.give(k, pixels)));
      }
      function judge(v0, c) {
        const top = Math.tan(camera.fov * Math.PI / 360), side = top * camera.aspect, sin = Math.sin(c.tilt), cos = Math.cos(c.tilt), n = { hole: 0, behind: 0, bare: 0, out: 0 }, at = {};
        const count = (kind, x, y) => { n[kind]++; at[kind] ??= [Math.round(x / W * 100), Math.round(100 - y / H * 100)]; };
        if (lens && !lens.some(([x0, x1, y0, y1, z0, z1]) => c.x > x0 && c.x < x1 && c.y > y0 && c.y < y1 && c.z > z0 && c.z < z1)) count('out', 0, 0);
        for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
          if (pixels[i] < 200 && pixels[i + 1] < 200) continue;
          const u = (2 * (x + .5) / W - 1) * side, v = (2 * (y + .5) / H - 1) * top;
          if (red(i)) { if (!sky && patch(red, x, y, i, Math.max(1, Math.ceil(LIP / (2 * top * pixels[i + 3] / 255 * AWAY / H) / 2)))) count('behind', x, y); }
          else if (soil(i)) { if (off && patch(soil, x, y, i) && !shore(c, u, v)) count('bare', x, y); }
          else if (!empty(i)) continue;
          else if (closed) { if (patch(empty, x, y, i)) count('hole', x, y); }
          else {
            /* Sky below the horizon is right only where the ground is so far that the haze has swallowed it. */
            const up = (v * cos - sin) / Math.hypot(u, v, 1);
            if (sky ? up < .3 : up < -.004 && c.y / -up < haze) count('hole', x, y);
          }
        }
        for (const kind in n) if (n[kind] > (kind === 'hole' && !closed ? 2 : 0)) bad[kind].push({ n: n[kind], at: at[kind], ...v0, cam: [c.x, c.y, c.z].map(q => +q.toFixed(2)) });
      }
      back();
      return { views: list.length, ...bad };
    },
    feet(points) {
      /* From over his head straight down, 30 cm round the middle of him, from his knees to DEPTH below his feet. So deep because somebody who sleeps over his desk is solid as a box: whoever climbs
         on him stands a little over his back. What this finds is a floor that nobody has drawn. */
      const DEPTH = 1.2, back = warn(false);
      /* A board that dissolves before the lens does not dissolve under him, and a drawing on the ground (land/look.js) that is put away because he is far off is there when he stands on it. */
      for (const [o, m] of own) if (m.userData?.fades) o.material = flat;
      const near = []; scene.traverse(o => { if (o.name === 'floor' && !o.isMesh) for (const g of [o, ...o.children.filter(c => c.isGroup && !c.visible && c.children.length)]) if (!g.visible) { g.visible = true; near.push(g); } });
      const down = new THREE.PerspectiveCamera(2 * Math.atan(.3 / 1.6) * 180 / Math.PI, 1, 1.25, 1.6 + DEPTH), out = [];
      down.rotation.set(-Math.PI / 2, 0, 0);
      for (let from = 0; from < points.length; from += soles.many) {
        const some = points.slice(from, from + soles.many);
        some.forEach((p, k) => { down.position.set(p.x, p.y + 1.6, p.z); down.updateMatrixWorld(); soles.take(k, down); });
        soles.fetch();
        some.forEach((p, k) => { if (off && p.y + off.y < 0) return;   /* he wades, and what is under the water is not drawn */ soles.give(k, sole); for (let i = 0; i < sole.length; i += 4) if (sole[i + 1] < 60 && sole[i + 2] < 60) return; out.push(p); });   /* black, or a wall */
      }
      for (const g of near) g.visible = false;
      back();
      return out;
    },
    weigh(points, yaws, pitch = .1) {
      const { place } = game, { update, exit, passages } = place, info = renderer.info.render, best = { calls: { n: 0 }, triangles: { n: 0 } };
      /* He himself and whoever lives there are in the picture, as always. But nothing begins, and nobody is taken away, while he only stands there to be measured. */
      Object.assign(place, { update: undefined, exit: null, passages: [] });
      try {
        for (const p of points) for (const yaw of yaws) {
          game.warp(p.x, p.z, yaw, pitch, p.y); game.glide = 1; game.step(1 / 60);
          for (const k in best) if (info[k] > best[k].n) best[k] = { n: info[k], ...p, yaw };
        }
      } finally { Object.assign(place, { update, exit, passages }); }
      return best;
    },
    pictures() {
      const all = new Map(), see = (v, name) => { if (v?.isTexture) { if (!all.has(v)) all.set(v, v.name || name); } else if (Array.isArray(v)) for (const x of v) see(x, name); };
      scene.traverse(o => { for (const m of [o.material ?? []].flat()) for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map(u => u?.value)]) see(v, o.name || m.name); });
      const bytes = { [THREE.RedFormat]: 1, [THREE.RGFormat]: 2 };
      return [...all].map(([t, name]) => { const w = t.image?.width ?? 0, h = t.image?.height ?? 0; return { name, w, h, mb: w * h * (bytes[t.format] ?? 4) * (t.generateMipmaps || t.mipmaps.length > 1 ? 4 / 3 : 1) / 1e6 }; });
    },
    picture(v, sky = false) {
      const back = warn(sky); stand(v); views.take(0, camera); views.fetch(); views.give(0, pixels); back();
      const paper = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = paper.getContext('2d'), img = g.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(pixels.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
      g.putImageData(img, 0, 0);
      return paper.toDataURL();
    },
    show(v) { stand(v); view.draw(scene); }
  };
}
