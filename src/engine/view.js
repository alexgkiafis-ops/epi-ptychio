/* Fits the picture to the screen. One drawn pixel covers a whole square of screen pixels, usually just one. */
import * as THREE from 'three';
import { LINES } from '../config.js';
import { LENS } from './camera.js';
import { pixel } from './ink.js';
import { painted, soft } from './samples.js';

/* Colours reach the screen exactly as painted, like in the demo. It is also the cheapest path. */
THREE.ColorManagement.enabled = false;

/** three.js divides light by π. Multiply by this to get the brightness you asked for. */
export const LIGHT = Math.PI;

/** How many pixels of a screen of w × h one drawn pixel is wide. With a card only the number of dots matters, whichever way the screen is turned.
    Without one, and for tools: aim for a number of lines. For 360 lines: 1080 → 360, 768 → 384, 1440 → 360.
    A picture narrower than 16:9 gets more lines, so that a phone held upright shows as many pixels as one on its side.
    Whoever wants more lines than usual gets at least one step more, however small the window is. */
export function whole(w, h, lines) {
  /* Two full HD screens side by side still get every dot. A 4K screen has four times as many as one. */
  if (lines === LINES.every) return Math.max(1, Math.ceil(Math.sqrt(w * h / (2 * 1920 * 1080))));
  const k = n => Math.max(1, Math.ceil(Math.min(h, Math.sqrt(w * h * 9 / 16)) / (n * 7 / 6)));
  return lines > LINES.low ? Math.max(1, Math.min(k(lines), k(LINES.low) - 1)) : k(lines);
}

/** A canvas may run a fraction beyond the window. Labels, fingers and the telescope need its size in CSS pixels, even if a resize kept the very same buffer. */
export function fit(view, w, h, dpr) {
  const k = whole(w, h, view.lines), every = view.lines === LINES.every;
  view.width = Math.ceil(w / k); view.height = Math.ceil(h / k);
  view.cssWidth = view.width * k / dpr; view.cssHeight = view.height * k / dpr;
  const { camera } = view;
  camera.aspect = view.width / view.height;
  /* Tall narrow windows see less to the sides, so open the lens a little. */
  const usual = Math.tan(LENS.fov * Math.PI / 360), half = Math.max(usual, Math.min(1, .62 / camera.aspect));
  camera.fov = Math.atan(half) * 360 / Math.PI;
  camera.updateProjectionMatrix();
  pixel.value = 2 * half / (view.height * camera.zoom);
  /* A phone has several dots to a stroke. A distant object takes as many dots as it did in the 630-line window this much further away.
     The telescope has its own reach. Leave the old distances alone where the processor paints. */
  pixel.weight = every ? Math.max(1, dpr / k) : 1;
  pixel.further = every ? Math.max(1, view.height * usual / (630 * half)) : 1;
}

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  { const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'); soft.on = painted(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); }
  /* To ask whether a shader is right costs a tenth of a second for each one on a weak computer, because the whole game waits for the answer. So only we
     ask, while we work on it. ?fast: like the players (tools/fps.mjs). */
  renderer.debug.checkShaderErrors = !!import.meta.env?.DEV && !new URLSearchParams(location.search).has('fast');
  const camera = new THREE.PerspectiveCamera(LENS.fov, 1, LENS.near, LENS.far);
  camera.rotation.order = 'YXZ';

  const view = { renderer, camera, width: 0, height: 0, lines: LINES.normal };
  view.fit = () => {
    const dpr = devicePixelRatio || 1, w = Math.max(1, innerWidth * dpr), h = Math.max(1, innerHeight * dpr);
    fit(view, w, h, dpr);
    renderer.setSize(view.width, view.height, false);
    canvas.style.width = view.cssWidth + 'px';
    canvas.style.height = view.cssHeight + 'px';
  };
  /** yaw: direction to look along, pitch > 0 looks down. */
  view.aim = (x, y, z, yaw, pitch, roll = 0) => {
    camera.position.set(x, y, z);
    camera.rotation.set(-pitch, yaw + Math.PI, roll);
  };
  view.setLines = n => { if (n !== view.lines) { view.lines = n; view.fit(); } };
  view.draw = scene => renderer.render(scene, camera);
  addEventListener('resize', view.fit);
  view.fit();
  return view;
}
