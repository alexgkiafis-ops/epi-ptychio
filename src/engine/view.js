/* Draws the 3D small and scales it up by a whole number, so every pixel stays square. */
import * as THREE from 'three';
import { LINES } from '../config.js';
import { LENS } from './camera.js';
import { pixel } from './ink.js';

/* Colours reach the screen exactly as painted, like in the demo. It is also the cheapest path. */
THREE.ColorManagement.enabled = false;

/** three.js divides light by π. Multiply by this to get the brightness you asked for. */
export const LIGHT = Math.PI;

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  const camera = new THREE.PerspectiveCamera(LENS.fov, 1, LENS.near, LENS.far);
  camera.rotation.order = 'YXZ';

  const view = { renderer, camera, width: 0, height: 0, lines: LINES.normal };
  view.fit = () => {
    const dpr = devicePixelRatio || 1, w = Math.max(1, innerWidth * dpr), h = Math.max(1, innerHeight * dpr);
    /* The nearest whole scale: 1080 → 360 lines, 768 → 384, 1440 → 360.
       A picture narrower than 16:9 gets more lines, so that a phone held upright shows as many pixels as one on its side. */
    const k = Math.max(1, Math.ceil(Math.min(h, Math.sqrt(w * h * 9 / 16)) / (view.lines * 7 / 6)));
    view.width = Math.ceil(w / k); view.height = Math.ceil(h / k);
    renderer.setSize(view.width, view.height, false);
    canvas.style.width = view.width * k / dpr + 'px';
    canvas.style.height = view.height * k / dpr + 'px';
    camera.aspect = view.width / view.height;
    /* Tall narrow windows see less to the sides, so open the lens a little. */
    const half = Math.max(Math.tan(LENS.fov * Math.PI / 360), Math.min(1, .62 / camera.aspect));
    camera.fov = Math.atan(half) * 360 / Math.PI;
    camera.updateProjectionMatrix();
    pixel.value = 2 * half / view.height;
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
