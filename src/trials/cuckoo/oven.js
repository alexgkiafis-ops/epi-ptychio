/* Everything on the tiles except the people and the drawing. The sill, sand and weight move on game time, so a pause in the middle of
   a turn leaves exactly as much sand to run. The brass on the glass turns with it, the two bearings stay still. */
import * as THREE from 'three';
import { box } from '../../engine/physics.js';
import { card } from '../../world/kit.js';
import { block, loft, placed, pose } from '../../engine/shapes.js';
import { C, knob, lying, moving, thing } from '../../courses/k25/land/tools.js';
import { COLOURS } from '../look.js';

const { yellow, ink, paper, pencil } = COLOURS, dark = '#34202b', green = '#175257', trim = '#73b69e', brick = '#b3452e', cream = '#ffe1a3';
const buns = ['#f3ead6', '#e6c488', '#dfab58', '#dc7526', '#241f1c'];
const part = (x, y, z, w, h, d, colour, line = true, angle = 0) =>
  [placed(block(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2), pose(x, y, z, 0, 1, 0, angle)), colour, { line }];
const clamp = x => Math.max(0, Math.min(1, x)), smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const ball = (x, y, z, r, color) => [knob(x, y, z, r), color];
const move = (parent, g, x, y, z) => { parent.add(g); g.position.set(x, y, z); return g; };

export function tiles(group, at) {
  /* All the grout and all the tiles together cost one surface to draw. */
  const floor = [[block(-6.43, 6.43, -.01, .003, -6.43, 6.43), '#ab5943', { line: false }]];
  for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) {
    const x = (i - 12.5) * .494, z = (j - 12.5) * .494, edge = i * j * (25 - i) * (25 - j) === 0;
    floor.push([card([-.243, 0, .243], [.243, 0, .243], [.243, 0, -.243], [-.243, 0, -.243], [0, 0, 1, 1]), edge ? '#b95840' : ['#d5825d', '#de8964', '#d27c56', '#d6815e'][(i + 3 * j + i * j % 7) % 4],
      { at: pose(x, .006, z), line: false }]);
  }
  group.add(thing(floor));
  const { x, z } = at(0, 0), solid = (a, b, w, d, h) => box(x + a - w / 2, x + a + w / 2, z + b - d / 2, z + b + d / 2, 0, h, { cam: false });
  /* The knob and the hanging lamp stick out past the case. Leave room for his beak when he stands at the chain. */
  return [solid(0, -5.39, 2.64, 1.8, 1.53), solid(-4.6, -3.9, .38, 1.4, 1.79), solid(5.25, -5.02, 2.5, 2.96, 2.3)];
}

function hearth(group) {
  const parts = [
    part(0, .28, -5.65, 2.6, .54, 1.22, brick), part(0, .79, -5.74, 2.59, 1.32, 1.08, dark),
    part(0, 1.4, -5.73, 2.72, .24, 1.22, brick), part(0, 1.52, -5.7, 2.8, .08, 1.34, cream),
    part(0, .51, -5.04, 2.76, .13, 1.02, '#7b4840'), part(0, .57, -5.04, 2.82, .05, 1.06, '#f2bb7c'),
    part(0, .77, -5.19, 1.74, .4, .04, '#e34b20', false), part(0, .69, -5.16, 1.71, .22, .04, '#ffb11a', false)
  ];
  for (let i = -4; i <= 4; i++) {
    const a = i * .29;
    parts.push(part(Math.sin(a) * .93, .78 + Math.cos(a) * .5, -5.06, .295 - .02 * Math.abs(i), i ? .24 : .34, .27, i ? '#e78149' : cream, true, -.61 * a));
  }
  for (const s of [-1, 1]) {
    parts.push(part(s * 1.16, .95, -5.09, .3, .71, .29, brick), part(s * .92, .74, -5.07, .27, .29, .3, '#e78149'));
    for (let i = 0; i < 3; i++) parts.push(part(s * (.23 + i * .42), .3, -5.025, .4, .24, .08, i % 2 ? brick : '#d16035', false));
  }
  /* A half-drawn sun on his board. From the oven one can see where his pencil is. */
  parts.push(part(-4.6, 1.06, -3.9, .095, 1.46, 1.28, C.wood), part(-4.53, 1.1, -3.9, .05, 1.2, 1.16, paper),
    part(-4.45, .45, -3.9, .35, .08, 1.4, C.plank), part(-4.39, .53, -3.52, .035, .04, .31, pencil));
  for (const s of [-1, 1]) parts.push(part(-4.6, .25, -3.9 + s * .49, .15, .49, .12, C.wood));
  const rays = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const ray = move(group, moving([[block(-.02, .02, -.09, .09, -.014, .014), pencil, { line: false }]]),
      -4.49, 1.3 + .28 * Math.cos(a), -3.9 + .28 * Math.sin(a));
    ray.rotation.x = a; ray.visible = i < 2; rays.push(ray);
  }
  parts.push([lying(loft([[0, .15], [.02, .15]], 12), -4.5, 1.3, -3.9, Math.PI / 2, Math.PI / 2), yellow, { line: false }]);
  group.add(thing(parts, .014));
  const flames = moving(Array.from({ length: 8 }, (_, i) => [loft([[0, .115], [.2, .084], [.32 + (i % 3) * .06, .005, .005, .04]], 5),
    i % 2 ? '#ff741a' : yellow, { at: pose(i * .202 - .7, 0, 0), lit: false, line: false }]));
  move(group, flames, 0, .64, -5.14);
  let strokes = 2;
  return { flames, sketch(dt) {
    if (strokes >= rays.length) return;
    strokes += dt * .82;
    for (const [i, ray] of rays.entries()) {
      ray.visible = strokes > i;
      ray.scale.y = clamp(strokes - i);
    }
  } };
}

function hourglass(group) {
  const frame = [part(0, -.33, 0, .7, .07, .38, C.wood), part(0, 0, 0, .68, .055, .065, C.brass)];
  const halves = [];
  for (const s of [-1, 1]) {
    frame.push(part(.32 * s, -.15, 0, .06, .37, .1, C.brass), ball(.32 * s, 0, 0, .069, C.brass));
    halves.push(part(0, .33 * s, 0, .48, .068, .43, C.brass), part(s * .214, 0, 0, .032, .63, .04, C.wood));
  }
  const stand = move(group, moving(frame, .012), 1, 1.93, -5.11);
  const pivot = move(stand, moving(halves, .01), 0, 0, 0);
  const cone = new THREE.CylinderGeometry(.177, .015, .287, 10).translate(0, .146, 0);
  const glass = new THREE.MeshBasicMaterial({ color: '#c4fafa', transparent: true, opacity: .31, depthWrite: false });
  for (const s of [-1, 1]) move(pivot, new THREE.Mesh(cone, glass), 0, 0, 0).rotation.z = s < 0 ? Math.PI : 0;
  const sand = new THREE.MeshBasicMaterial({ color: yellow }), top = move(pivot, new THREE.Mesh(cone, sand), 0, 0, 0);
  const pile = move(pivot, new THREE.Mesh(new THREE.CylinderGeometry(.018, .167, .27, 10).translate(0, .135, 0), sand), 0, -.28, 0);
  const stream = move(pivot, new THREE.Mesh(new THREE.BoxGeometry(.023, .26, .023), sand), 0, -.13, 0);
  let tilt = 1, flip = 0;
  return { flip() { flip = .3; }, update(dt, up, left) {
    tilt = clamp(tilt + (up ? -1 : 1) * dt * 3); flip = Math.max(0, flip - dt);
    /* The two halves are alike. At the turn the full lower cone becomes the full upper one. */
    pivot.rotation.z = Math.PI * (.5 * smooth(tilt) + smooth(flip / .3));
    top.scale.setScalar(Math.cbrt(clamp(left))); pile.scale.y = 1 - clamp(left);
    stream.visible = up && !flip && left > 0;
  } };
}

export function oven(group) {
  const { flames, sketch } = hearth(group), glass = hourglass(group);
  const tray = move(group, moving([part(0, 0, 0, 1.29, .072, .53, '#536371'), part(0, -.01, .25, 1.32, .09, .05, '#abc1c3')], .016), 0, .652, -4.9);
  const bread = moving([-.4, 0, .4].map(x => [loft([[0, .15], [.065, .189], [.145, .18], [.223, .134], [.255, .058]], 12), '#ffffff', { at: pose(x) }]), .013);
  move(tray, bread, 0, .04, 0);
  const crust = bread.children[0].children[0].material;
  const cuts = move(tray, moving([-.4, 0, .4].flatMap(x => [-1, 1].map(s => part(x + .055 * s, .274, .055, .031, .025, .128, '#ffe8a4', false)))), 0, 0, 0);
  const smoke = Array.from({ length: 7 }, () => move(tray, new THREE.Mesh(new THREE.DodecahedronGeometry(.1), new THREE.MeshBasicMaterial({ color: '#463a3b', transparent: true, depthWrite: false })), 0, 0, 0));
  let colour = -1, recipe = 2, hot = 0, out = 0, fresh = 0;
  function show(n, ready = 2) {
    if (colour === n && recipe === ready) return;
    recipe = ready;
    colour = n; crust.color.set(buns[n >= ready ? n + 3 - ready : n]); cuts.visible = n === ready || recipe === 3; hot = 0;
    /* The next recipe is already on the sill when he first mentions it. Three long, scored loaves. */
    bread.scale.z = cuts.scale.z = recipe === 3 ? 1.48 : 1;
  }
  return { show, load(n) { show(0, n); fresh = 1; }, get colour() { return colour; }, flip: glass.flip, update(dt, time, up, left, away, empty, painting) {
    if (painting) sketch(dt);
    glass.update(dt, up, left); flames.scale.y = .91 + .2 * Math.sin(time * 10) + .09 * Math.cos(time * 27);
    tray.visible = !empty; out = clamp(out + (away ? 1 : -1) * dt * 2.6); tray.position.z = -4.91 + .62 * smooth(out);
    fresh = Math.max(0, fresh - dt * 2);
    tray.position.x = -.97 * smooth(fresh); tray.position.y = .65 + Math.sin(Math.PI * out) * .07;
    hot += dt;
    const puff = colour <= recipe, lift = Math.sin(Math.PI * clamp(hot / .33));
    bread.scale.y = (puff ? 1 + .32 * colour / recipe : .75) + lift * .3; cuts.position.y = .075 + lift * .07;
    for (const [i, p] of smoke.entries()) {
      p.visible = !puff;
      if (p.visible) {
        const f = (hot * .62 + i / smoke.length) % 1;
        p.position.set(.13 * Math.sin(f * 9 + time) - .24 * f, .22 + 1.7 * f, .1 + .3 * f); p.scale.setScalar(.54 + f * 1.45); p.material.opacity = .78 * (1 - f);
      }
    }
  } };
}

/** One cupboard. The dial faces the opening of the square, the little door looks across at the oven. */
export function clock(group, drawing) {
  const parts = [part(5.2, 1.09, -4.5, 1.55, 2.17, 1.55, green), part(5.2, .14, -4.5, 1.7, .23, 1.67, C.wood),
    part(5.2, 2.17, -4.5, 1.77, .16, 1.69, trim), part(5.2, 2.29, -4.5, 1.59, .09, 1.53, C.wood),
    part(4.41, 1.55, -4.46, .06, .65, .71, C.brass), part(4.37, 1.55, -4.46, .05, .56, .57, ink),
    part(4.28, 1.22, -4.46, .55, .07, .78, C.wood), part(4.24, 1.08, -3.58, .048, 1.95, .048, C.brass),
    part(4.53, 1.16, -3.56, .044, 1.65, .044, C.brass)];
  const face = (r, z, color) => [lying(loft([[0, r], [.04, r]], 24), 5.26, 1.34, z), color];
  parts.push(face(.625, -3.69, C.brass), face(.55, -3.64, cream));
  for (let i = 1; i <= 12; i++) {
    const a = i * Math.PI / 6;
    parts.push(part(5.26 + .465 * Math.sin(a), 1.34 + .465 * Math.cos(a), -3.58, .033, i % 3 ? .075 : .12, .02, ink, false, -a));
  }
  const hands = [.28, .41].map(l => move(group, moving([part(0, .5 * l, 0, .056, l, .05, ink, false)]), 5.26, 1.34, -3.55));
  parts.push(ball(5.26, 1.34, -3.52, .063, yellow));
  group.add(thing(parts, .013));
  const flap = move(group, moving([part(0, 0, .264, .08, .53, .53, brick), part(-.05, 0, .264, .04, .39, .39, '#f5863d'), ball(-.105, 0, .43, .04, yellow)], .012), 4.31, 1.55, -4.72);
  /* The same light outlines the door on either side of the case. */
  const rim = move(group, moving([-1, 1].flatMap(s => [
    part(0, .304 * s, 0, .04, .055, .66, '#fff8ac', false),
    part(0, 0, .304 * s, .04, .56, .055, '#fff8ac', false)
  ])), 4.32, 1.55, -4.46);
  const bird = move(group, moving([part(.35, -.185, 0, .97, .057, .12, C.brass), part(.02, -.03, 0, .45, .32, .33, yellow),
    part(-.13, .14, 0, .28, .25, .31, cream), part(-.34, .065, 0, .16, .08, .12, brick),
    ball(-.19, .16, .151, .035, ink), ball(-.19, .16, -.151, .035, ink), part(.065, .012, .15, .26, .17, .08, brick, true, .32)], .012), 4.71, 1.54, -4.46);
  const pull = move(group, moving([ball(0, 0, 0, .156, '#ff3428')]), 4.24, .45, -3.58);
  const weight = move(group, moving([[loft([[-.24, .04], [0, .14], [.16, .09], [.2, .04]], 8), C.brass]]), 4.53, .45, -3.56);
  /* The lamp comes off the hook and is handed over to the drawing at the end of the fall. */
  const lamp = drawing.group.getObjectByName('rolling lantern').clone();
  move(group, lamp, 4.07, .38, -4.42); lamp.visible = true; lamp.scale.setScalar(.78);
  lamp.traverse(o => { if (o.material?.color) o.material = o.material.clone(); });
  const wave = move(group, new THREE.Mesh(new THREE.RingGeometry(.88, 1, 40), new THREE.MeshBasicMaterial({ color: '#fff889' })), 0, .18, 0);
  wave.rotation.x = -Math.PI / 2; wave.visible = false;
  let flash = 0, call = 2, winch = 2, glow = 0, fall = 0, hung = true, dial = 0, aim = 0;
  function light(on) { lamp.traverse(o => { if (o.material?.color) o.material.color.setScalar(on ? 1 : .24); }); }
  function hang() { hung = true; fall = 0; winch = call = 2; glow = 0; light(false); }
  hang();
  return { hang, light, call() { call = 0; }, tick() { aim++; flash = .7; },
    wind(duration) { winch = 0; fall = duration; hung = false; light(true); aim += 12; },
    get lantern() { return lamp; },
    ripple(x, z) { wave.position.set(x, .23, z); glow = .52; },
    update(dt, showDoor, pointing) {
      flash = Math.max(0, flash - dt);
      rim.visible = flash > 0 || showDoor && Math.sin(call * 4) > 0;
      winch += dt; call += dt; glow -= dt; wave.visible = glow > 0;
      /* Sweep around once as the lantern finds the start, then a tick for each turn of the glass. */
      dial = Math.min(aim, dial + dt * 5);
      hands[0].rotation.z = -Math.PI * (1.2 + dial / 72);
      hands[1].rotation.z = -Math.PI * (.4 + dial / 6);
      if (wave.visible) wave.scale.setScalar(1.11 * smooth(1 - glow / .52));
      const f = smooth(call * 8) * (1 - smooth((call - 1.03) * 6)), l = smooth((call - .09) * 5) * (1 - smooth((call - .87) * 5));
      flap.rotation.y = showDoor ? -.73 + .24 * Math.sin(call * 4) : -1.92 * f; bird.position.x = 4.79 - 1.15 * l; bird.visible = l > .02;
      bird.rotation.z = .29 * Math.max(0, Math.sin((call - .15) * 2 * Math.PI / .38));
      pull.position.y = .52 - .31 * Math.sin(Math.PI * clamp(winch / .46));
      weight.position.y = .54 + (hung ? 0 : .3 * smooth(winch / .45) * (1 - smooth((winch - .7) / 2)));
      lamp.visible = hung || winch < fall;
      if (lamp.visible) {
        const k = hung ? 0 : smooth(winch / fall);
        lamp.scale.setScalar(pointing ? 1.22 + .13 * Math.sin(call * 6) : .78);
        lamp.position.set(4.07 - k * 7.77, .41 - Math.min(1, k * 4) * .32, -4.42 + k * 3.32);
        lamp.rotation.y = 6 * k;
      }
    } };
}
