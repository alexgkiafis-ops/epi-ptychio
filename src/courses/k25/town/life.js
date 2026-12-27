/* One stride for both pictures of a person. The small people keep their
   own colours, heights and ears and share one moving mesh. Nobody jumps to a new spot when changing scale.
   hold(id, fn) borrows somebody from DAY: fn(dt) gives a point as DAY does and may supply its own tool. With null he walks back and his watch starts again.
   says(id, fn) answers E with fn() instead of his own lines: a line, a list, or { lines or lesson, shows, hideGoal, holds }. Null gives him his lines back.
   visit() lets each standing neighbour greet grandma once, as soon as his hands are free. tick gets her only on this bank. */
import { slices } from '../../../game/next.js';
import { costume } from '../../../engine/paint.js';
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { ink } from '../../../engine/ink.js';
import { detail } from '../../../engine/pace.js';
import { soft } from '../../../engine/samples.js';
import { block, loft, shape } from '../../../engine/shapes.js';
import { herd, sieve } from '../../../engine/sieve.js';
import { person } from '../../../people/people.js';
import { bake, createSteam } from '../plain/look.js';
import { DAY } from './rounds.js';
import { LINES } from './lines.js';
import { CAN } from './carousel.js';
import { BLUE, GOLD, MILK, INK, RED } from './kit.js';

const TEAL = '#327a70', NAVY = '#373957', ROSE = '#c74d65';
const folk = [
  ['baker', 'Φουρνάρισσα', 'hedgehog', 'round', 'apron', RED, 'skirt', ['bun']],
  ['post', 'Ταχυδρόμος', 'stork', 'tall', 'uniform', BLUE, 'trousers', ['bag']],
  ['master', 'Μάστορας', 'owl', 'broad', 'vest', '#7b4739', 'trousers', ['glasses', 'bowtie']],
  ['lad', 'Κάλφας', 'mouse', 'short', 'shirt', '#5185dc', 'shorts', ['cap']],
  ['gold', 'Γατάκι', 'cat', 'short', 'tee', GOLD, 'shorts', [], '#cb793b'],
  ['grey', 'Γατάκι', 'cat', 'short', 'tee', '#59bcc2', 'shorts', [], '#9d9398'],
  ['wash', 'Πλύστρα', 'cat', 'student', 'apron', '#365ca1', 'skirt', ['shawl'], '#b09684'],
  ['boxes', 'Κουρδίστρα', 'fox', 'thin', 'blazer', TEAL, 'skirt', ['glasses']],
  ['bear', 'Καρουζελάς', 'bear', 'broad', 'uniform', RED, 'trousers', ['bowtie', 'cap']],
  ['gear', 'Γραναζάς', 'goat', 'tall', 'apron', '#734932', 'trousers', ['glasses']],
  ['donkey', 'Γάιδαρος', 'donkey', 'tall', 'tweed', BLUE, 'trousers', ['straw']],
  ['tortoise', 'Χελώνα', 'tortoise', 'short', 'vest', ROSE, 'shorts', ['glasses']]
];
const line = id => ['gold','grey'].includes(id) ? 'twins' : ['donkey','tortoise'].includes(id) ? 'bench' : id;
const words = id => LINES[line(id)].map((s, i) => [line(id) === 'bench' ? i === 1 ? 'tortoise' : 'donkey' : id, s]);

/* Whoever greets has something in his hands. It goes down first and comes up again after: on the ground before him, on the bench, or into the pocket of an apron. So far before him, and so high. LAY: seconds.
   It was gone while he waved, and back in the same frame. A tray full of buns and an open oil can are finished with first. */
const DOWN = { boxes: [.62, 0], wash: [.6, .37], master: [.72, .95], gear: [.02, .8], lad: [.02, .7] }, LAY = .24;
/* So fast they turn on the spot. In one frame round to her and in one back again they were dolls on a stick. */
const TURN = 9;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** One indexed mesh of coats, faces and caps. Two open trouser legs cost the same sixteen triangles as the old single block. */
function little(scene, all, eye) {
  const pos = [], colors = [], indices = [], list = [];
  for (const q of all) {
    const from = pos.length / 3, add = (s, color) => {
      const c = new THREE.Color(color);
      for (let k = 0; k < s.pos.length; k += 3) { indices.push(pos.length / 3); pos.push(...s.pos.slice(k, k + 3)); colors.push(c.r, c.g, c.b); }
    };
    for (const x of [-.093, .093]) add(block(x - .061, x + .061, 0, .34, -.072, .072, { skip: 'yY' }), NAVY);
    add(loft([[.26, .24], [.69, .18]], 5), q.color);
    add(loft([[.66, .18], [.84, .23], [1, .14]], 5), q.fur ?? '#c59165');
    if (q.id === 'post') add(block(-.05, .05, .75, .83, 0, .51), RED);
    if (['wash','boxes','gold','grey'].includes(q.id)) for (const s of [-.15, .15]) add(loft([[.89, .087, .08, s], [1.12, .01, .01, s]], 3), q.fur ?? RED);
    list.push({ from, to: pos.length / 3, box: [0, -300, 0, 0, -300, 0] });
  }
  const geo = new THREE.BufferGeometry(), xyz = new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', xyz); geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.setIndex(indices);
  const mesh = new THREE.Mesh(geo, flat()), made = herd(list, geo.index.array), sift = sieve(mesh, { made });
  mesh.name = 'people down the street'; mesh.frustumCulled = false; scene.add(mesh);
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (...args) { before.call(this, ...args); sift(eye); };
  /* Strike only the picture in use. The hip stays put and the two hems pass each other, one off the ground.
     Hide the other picture at once, even if the change of scale falls between two poses. */
  all.forEach((q, j) => {
    const { a, p } = q, { model } = a, { strike } = model, { from, to, box } = list[j];
    q.small = () => {
      const { x, y, z, yaw, seat } = p, h = q.full || q.distance > 98 * detail.reach ? 0 : model.tall;
      if (!h && !q.drawn) return;
      q.drawn = !!h;
      const c = Math.cos(yaw), s = Math.sin(yaw), step = h && a.stride ? a.stride * Math.PI * 2 : 0;
      const swing = step ? .14 * Math.cos(step) : 0, lift = .075 * Math.sin(step);
      box[0] = x - 1; box[1] = h ? y : -300; box[2] = z - 1; box[3] = x + 1; box[4] = h ? y + 3 : -300; box[5] = z + 1;
      made.box.set(box, j * 6);
      for (let i = from; i < to; i++) {
        const u = pos[i * 3], v = pos[i * 3 + 1], foot = v === 0 ? Math.sign(u) : 0;
        const across = u * h, ahead = (pos[i * 3 + 2] + foot * swing) * h;
        xyz.setXYZ(i, x + across * c + ahead * s, y + (v * (seat ? .79 : 1) + Math.max(0, -foot * lift)) * h, z + ahead * c - across * s);
      }
      xyz.needsUpdate = true; eye.turn++;
    };
    model.strike = (pose, t, more) => { if (q.full) strike(pose, t, more); else q.small(); };
  });
}

function prop(id) {
  const b = batch(bake), m = flat();
  if (id === 'baker') {
    b.add(block(-.39, .39, 0, .047, -.19, .23), m, { tint: INK });
    for (const x of [-.24, 0, .24]) b.add(loft([[.05, .11, .13, x], [.135, .076, .08, x]], 6), m, { tint: '#8f481b' });
  } else if (id === 'boxes') {
    b.add(block(-.15, .15, 0, .19, -.12, .12), m, { tint: BLUE });
    b.add(block(-.17, .17, .18, .24, -.13, .13), m, { tint: GOLD });
  } else if (id === 'master' || id === 'gear' || id === 'lad') {
    b.add(block(-.025, .025, -.04, .26, -.02, .02), m, { tint: GOLD });
    b.add(block(-.054, .054, .24, .38, -.04, .04), m, { tint: id === 'master' ? RED : NAVY });
  } else if (id === 'bear') {   /* his oil can. It hangs from his hands, and stands as high as it is */
    b.add(loft([[-.18, .085], [-.09, .08], [-.03, .03], [0, .03]], 7, true), m, { tint: GOLD, line: true });
    b.add(loft([[-.12, .02, .02, 0, .06], [.05, .009, .009, 0, .25]], 4, true), m, { tint: INK });
    b.add(block(-.012, .012, -.14, -.11, -.15, -.07), m, { tint: INK }); b.add(block(-.012, .012, -.14, -.02, -.165, -.14), m, { tint: INK }); b.add(block(-.012, .012, -.04, -.015, -.15, -.02), m, { tint: INK });
  } else if (id === 'wash') b.add(block(-.21, .21, -.37, .1, -.02, .04), m, { tint: MILK });
  else return null;
  return b.build();
}

export async function residents(game, room, spots, story) {
  /* Their black lines fade to nothing at so many metres. Where the processor paints, seven of them cost as much as a street of houses, and they go sooner. */
  const lined = soft.on ? 11 : 20;
  const rest = slices(game.breathe);
  const all = [], actors = {}, eye = room.eye;
  for (const [id, name, species, build, top, color, bottom, extras, fur] of folk) {
    const model = await costume(rest, () => person({ species, build, top: [top, color, id === 'gear' ? '#d9ac67' : MILK], bottom: [bottom, NAVY], shoes: [bottom === 'shorts' ? 'sneakers' : 'boots', '#573733'], extras, hat: color, ...(fur ? { fur } : {}) }));
    const p = DAY[id](0), a = actors[id] = game.actor({ id, name, voice: species === 'tortoise' ? 'turtle' : species === 'stork' ? 'crow' : species, model, ...p, z: p.z + (p.seat ? .88 : 0), give: .12 });
    const q = { id, color, fur, a, p, time: 0, full: false, tool: prop(id), down: 0 };
    if (q.tool && DOWN[id]) { q.laid = q.tool.clone(); q.laid.matrixAutoUpdate = true; q.laid.visible = false; room.scene.add(q.laid); }
    /* Keep their coats outlined until the line would be as wide as an arm. */
    const m = model.line.material;
    model.line.material = ink({ line: m.uniforms.line.value, gone: lined }); m.dispose();
    model.root.visible = false;
    all.push(q);
    await rest();
  }
  const place = () => { for (const q of all) q.a.aboard(q.p); };
  little(room.scene, all, eye);
  const cast = Object.fromEntries(all.map(q => [q.id, q]));
  function hold(id, fn) {
    const q = cast[id];
    if (!fn && q.held) q.back = true;
    q.held = fn; q.wave = 0;
  }
  function visit() { for (const q of all) { q.greeted = false; q.wave = 0; } }
  for (const q of all) {
    const doTalk = async () => {
      const reply = q.says?.() ?? words(q.id);
      if (reply.lesson) await story.lessons.say(reply.lesson, reply); else await story.tell(q.id, reply.lines ?? reply, reply);
    };
    spots.push({ ...q.a.spot({ reach: 2.3, do: doTalk }), get y() { return q.p.y; } });
  }
  /* A free watch stays stopped until he has got back to the very place he left it. The keeper's watch is the carousel. */
  function step(q, dt, speaking) {
    if (q.held) return { ...q.held(dt) };
    const { p, id } = q;
    if (id === 'bear') q.time = room.fair.at;
    else if (!q.back && (!q.wave && q !== speaking || p.hop != null)) q.time += dt;
    const next = DAY[id](q.time, game.hero);
    if (q.back) {
      const dx = next.x - p.x, dy = next.y - p.y, dz = next.z - p.z, k = Math.min(1, dt * 2.1 / (Math.hypot(dx, dy, dz) || .001));
      if (k < 1) return { x: p.x + k * dx, y: p.y + k * dy, z: p.z + k * dz, yaw: Math.atan2(dx, dz), pose: 'walk' };
      q.back = false;
    }
    return next;
  }
  /* The blue towel spends one trip on the line and one trip back in the basket. */
  const towel = new THREE.Mesh(new THREE.BoxGeometry(.61, .68, .055), new THREE.MeshBasicMaterial({ color: '#58a7be' }));
  towel.position.set(-18.4, 10.36, -1.571); room.scene.add(towel);
  /* What he oils with stands on the platform while he pushes. */
  const keeper = all.find(q => q.id === 'bear'), can = keeper.tool.clone(); can.matrixAutoUpdate = true; can.position.set(CAN.x, CAN.y + .18, CAN.z); room.scene.add(can);
  const hands = new THREE.Vector3();
  /** On its way down, down, or on its way up again. */
  function lay(q, dt, yes, waves) {
    if (!q.laid) return;
    if (yes && !q.down) q.laid.rotation.y = q.p.yaw;
    q.down = Math.max(waves ? .01 : 0, Math.min(1, q.down + (yes ? dt : -dt) / LAY));
    q.laid.visible = q.down > 0; if (!q.down) return;
    const { x, y, z } = q.p, [far, high] = DOWN[q.id], a = q.laid.rotation.y, k = q.down * q.down * (3 - 2 * q.down);
    q.a.model.hold.getWorldPosition(hands);
    q.laid.position.set(x + Math.sin(a) * far, y + high, z + Math.cos(a) * far).lerp(hands, 1 - k);
  }
  function tick(dt, who, granny) {
    const list = [], speaking = cast[story.speaker];
    for (const q of all) {
      const { p, a, id } = q, next = step(q, dt, speaking);
      q.fast = next.pose === 'run';
      if (id === 'bear') {
        /* He goes on with his round and talks as he goes. Where he stands or sits he turns to whoever speaks to him, and in time back to his work */
        const to = q === speaking && next.still ? Math.atan2(who.x - next.x, who.z - next.z) - next.yaw : 0, by = turn(0, to);
        q.aside = (q.aside ?? 0) + (Math.max(-1.9, Math.min(1.9, by)) - (q.aside ?? 0)) * (1 - Math.exp(-dt * 6)); next.yaw += q.aside;
      } else if (q === speaking && !q.held) { next.yaw = Math.atan2(who.x - p.x, who.z - p.z); if (!next.seat) next.pose = 'talk'; }
      /* Nobody calls her from another floor, in the middle of a stride, or while somebody has the word. */
      const still = !next.seat && !q.held && !next.tray && !next.oil && !['walk', 'push', 'run'].includes(next.pose);
      if (granny && (still || q.wave) && !story.talking && !game.ui?.saying) {
        const dx = granny.x - next.x, dz = granny.z - next.z;
        if (!q.greeted && Math.hypot(dx, granny.y - next.y, dz) <= 6) { q.greeted = true; q.wave = 1.2; }
        if (q.wave > 0) { next.yaw = Math.atan2(dx, dz); next.pose = 'wave'; next.lean = 0; q.wave = Math.max(0, q.wave - dt); }
      } else q.wave = 0;
      const hanging = (q.time + 11.35) % 16 < 8;
      if (id === 'wash') towel.visible = hanging && Math.hypot(who.x - p.x, who.z - p.z) < 40;
      if (!q.fast && (id !== 'bear' || next.still) && !q.held) next.yaw = p.yaw + turn(p.yaw, next.yaw) * (1 - Math.exp(-dt * TURN));
      const work = q.tool && (next.tray || next.oil || id === 'boxes' && q.time % 8.4 < 6.3 || id === 'wash' && !hanging && q.time % 8 > 1 || ['lad','master','gear'].includes(id));
      lay(q, dt, work && q.wave > LAY, work && next.pose === 'wave'); const carry = work && !q.down && next.pose !== 'wave', tool = next.tool ?? (carry ? q.tool : null);
      if (tool !== q.carry) { q.carry = tool; a.carry(tool); }
      if (id === 'bear') can.visible = !carry && Math.hypot(who.x - CAN.x, who.z - CAN.z) < 40;
      p.lean = 0; p.seat = p.ground = p.hop = p.ride = undefined;
      Object.assign(p, next);
      /* Walk and run on the timetable say when a greeting may begin. Only the actor knows whether a foot moved. */
      a.pose(p.pose === 'walk' || p.pose === 'run' ? 'idle' : p.pose); a.seat(p.seat ?? null);
      q.distance = Math.hypot(who.x - p.x, (who.y ?? 1) - p.y, who.z - p.z);
      if (q.distance < (q.fast ? 130 : Math.min(72, 45 * detail.reach)) || q === speaking || q.wave) list.push(q);
    }
    list.sort((a, b) => a.distance - b.distance);
    /* Keep two places for those who dash across the picture, even on the far roofs. */
    const near = [...list.filter(q => q.fast).slice(0, 2), ...list.filter(q => !q.fast).slice(0, 5)];
    for (const q of all) {
      const m = q.a.model, full = near.includes(q);
      if (full !== q.full) { q.full = full; q.small(); }
      m.root.visible = full; m.line.visible = full && q.distance < lined * detail.reach;
      q.a.distant = q.distance > (q.fast ? 60 : 40);
    }
  }
  return { all, actors, place, tick, visit, hold, says(id, fn) { cast[id].says = fn; }, get speaking() { return actors[story.speaker] ?? null; } };
}

/** A glint falls just beyond the plank and vanishes among the paving stones. */
export function air(room) {
  const { scene, fires } = room, smoke = createSteam(fires.length * 6);
  scene.add(smoke.mesh);
  const birds = [], wing = shape(tri => {
    for (const s of [-1, 1]) { tri([0, 0, -.23, 0, 0], [0, 0, .32, 0, 0], [s * .58, .24, .03, 0, 0]); }
  });
  const mat = flat(null, { side: THREE.DoubleSide }), b = batch();
  b.add(wing, mat, { tint: INK });
  const flock = b.build();
  for (let i = 0; i < 5; i++) { const bird = flock.clone(); bird.matrixAutoUpdate = true; birds.push(bird); scene.add(bird); }
  const screw = new THREE.Mesh(new THREE.BoxGeometry(.143, .23, .143), new THREE.MeshBasicMaterial({ color: GOLD }));
  scene.add(screw);
  return (time, watch) => {
    const t = Math.floor(time * 6) / 6;
    for (const [i, bird] of birds.entries()) {
      const a = t * .32 + i * .29;
      bird.position.set(Math.sin(a) * 32, 26 + Math.sin(a * 2) * 5 + i * .7, 9 + Math.cos(a) * 22);
      bird.rotation.y = a - Math.PI / 2; bird.scale.y = (t * 6 + i) % 2 ? 1 : -.46;
    }
    for (const [i, [x, y, z]] of fires.entries()) for (let j = 0; j < 6; j++) {
      const k = (t * .146 + i * .32 + j / 6) % 1;
      smoke.set(i * 6 + j, x + 4.7 * k * k, y + .24 + k * 5.2, z - .62 * k, .3 + .71 * k, k, .84);
    }
    const u = watch % 10 - 7;
    screw.visible = u > 0 && u < 2.23; screw.position.set(-5.96 + .28 * u, Math.max(14.09, 37.76 - 6.02 * u * u), -15.25 + .95 * u); screw.rotation.z = time * 11;
  };
}
