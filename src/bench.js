/* Measures speed on the computer it runs on. Open the game with ?bench at the end of the address and wait half a minute.
   npm run fps uses the same views, so the numbers can be compared. */
const deg = Math.PI / 180;
const VIEWS = [
  { name: 'αρχή', x: -4.6, z: 1.4, yaw: 116, pitch: 9 },
  { name: 'όλη η αυλή από τη γωνία', x: -13, z: 10.5, yaw: 135, pitch: 6 },
  { name: 'θρανία και στοά', x: 9, z: 2, yaw: 90, pitch: 6 },
  { name: 'πόρτα της Κ25', x: 5, z: -4, yaw: 180, pitch: 6 },
  { name: 'τρέξιμο με γυριστή κάμερα', x: -8, z: 3, yaw: 90, pitch: 9, run: true },
  { name: 'όλη η αυλή, λιγότερες γραμμές', x: -13, z: 10.5, yaw: 135, pitch: 6, lines: 'low' }
];

/** Counts the frames the browser really shows. */
export const count = (secs, each) => new Promise(done => {
  const times = [];
  let last = performance.now(), sum = 0;
  requestAnimationFrame(function frame(now) {
    const t = now - last;
    last = now; each?.();
    if (times.push(t) > 1) sum += t;
    if (sum < secs * 1000) return requestAnimationFrame(frame);
    const list = times.slice(1).sort((a, b) => a - b);
    done({ fps: 1000 * list.length / sum, slow: list[Math.floor(list.length * .98)] });
  });
});

/** Milliseconds for one frame, from the first line of code until the picture is really there. Below 16.7 there is room for 60 fps.
    Counting frames alone does not show it: the browser takes orders for pictures faster than they get painted. */
export function cost(game, each) {
  const gl = game.view.renderer.getContext(), one = new Uint8Array(4), list = [];
  game.held = true;
  for (let i = 0; i < 24; i++) {
    const from = performance.now();
    each?.(); game.step(1 / 60);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
    if (i > 3) list.push(performance.now() - from);
  }
  game.held = false;
  return list.sort((a, b) => a - b)[list.length >> 1];
}

export async function run(game, secs = 4, tell = () => {}) {
  const lines = game.settings.lines, out = [], wait = ms => new Promise(r => setTimeout(r, ms));
  game.begin(); game.glide = 1;
  for (const v of VIEWS) {
    tell(v.name);
    game.choose('lines', v.lines ?? 'normal');
    game.warp(v.x, v.z, v.yaw * deg, v.pitch * deg);
    await wait(700);
    const move = v.run && (() => { game.input.ahead = 1; game.input.turnX += .03; });
    const r = await count(secs, move), ms = cost(game, move), { calls, triangles } = game.view.renderer.info.render;
    game.input.clear();
    out.push({ name: v.name, ...r, ms, calls, triangles, size: `${game.view.width}×${game.view.height}` });
  }
  game.choose('lines', 'normal');
  tell('αίθουσα');
  await game.travel('k25'); await wait(1200);
  out.push({ name: 'αίθουσα', ...await count(secs), ms: cost(game), calls: game.view.renderer.info.render.calls, triangles: game.view.renderer.info.render.triangles, size: `${game.view.width}×${game.view.height}` });
  /* Everybody is back. */
  if (game.place.fill) {
    game.place.fill({ count: 12 }); await wait(600);
    const r = await count(secs), ms = cost(game), { calls, triangles } = game.view.renderer.info.render;
    out.push({ name: 'αίθουσα, όλοι μέσα', ...r, ms, calls, triangles, size: `${game.view.width}×${game.view.height}` });
  }
  /* The floor below, and the inside of a head. */
  for (const [name, place, o] of [['θυρωρείο', 'k25/lodge'], ['κεφάλι του Καινούργιου', 'k25/head', { with: { door: 'neos' } }]]) {
    tell(name); await game.travel(place, o); await wait(2500);
    const r = await count(secs), ms = cost(game), { calls, triangles } = game.view.renderer.info.render;
    out.push({ name, ...r, ms, calls, triangles, size: `${game.view.width}×${game.view.height}` });
  }
  game.choose('lines', lines);
  return out;
}

/** The version for people: runs by itself and leaves the numbers on the screen. */
export async function show(game) {
  const gl = game.view.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), box = document.createElement('pre');
  box.style.cssText = 'position:fixed;inset:auto 0 0 0;margin:0;padding:16px 20px;background:#14181ff2;color:#f4efe4;font:16px/1.5 ui-monospace,monospace;white-space:pre-wrap;z-index:99;user-select:text;cursor:text';
  document.body.append(box);
  const results = await run(game, 4, name => { box.textContent = `Μέτρηση: ${name}…\nΜην αλλάξεις καρτέλα.`; });
  document.exitPointerLock?.();
  box.textContent = [`Κάρτα: ${ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'άγνωστη'}`, `Επεξεργαστής: ${navigator.hardwareConcurrency} νήματα. Παράθυρο: ${innerWidth}×${innerHeight}`, '',
    ...results.map(r => `${r.fps.toFixed(0).padStart(4)} fps  ${r.ms.toFixed(1).padStart(5)} ms το καρέ  (αργά καρέ ${r.slow.toFixed(0)} ms, ${r.size})  ${r.name}`), '',
    'Ο browser δεν ξεπερνάει τα Hz της οθόνης: 60 fps σημαίνει 60 ή παραπάνω. Πόσο περισσεύει το δείχνουν τα ms: κάτω από 16,7 χωράνε 60 fps.'].join('\n');
}
