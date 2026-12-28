/* Somebody who lives in a place: stands, turns, looks at you, walks round the furniture, carries things, and gives way a little
   when you walk into them. The model is a person() from people.js; this is everything it does (docs/engine.md, «Χαρακτήρες»).

     createActor({ id, name, voice, model, x, z, yaw, y, scene, world, lightAt, give, shadow, bump }) → {
       id name voice model          as given          x y z yaw      where it is, kept up to date. r, tall: its size
       pose(name)                   what it does while it stands: idle talk sit sleep cheer sad angry point hold think wave stuck
                                    knit give (on a seat, Γιαγιά) teach write show (at a blackboard)        posed   what it does at this moment
       look('hero' | { x, z } | another actor | 'ahead' | null)    eyes, head, and if that is not enough the whole body
       walk(x, z, { run, yaw, y, through }) → Promise<true | false>   round whatever is in the way, up and down stairs. false: it could not get
                                    there, and waits as near as it got. y: the floor to end on, where one is above another. A new walk cuts the old.
                                    If it is the player who stands in the only way, it stops before him, looks at him and goes on when he has moved.
                                    through: true, straight there on the floor that is there, through whatever is solid, but never through the player: for
                                    somebody who found no way and has to arrive all the same, because something waits for it
       haste                        how many times as fast it goes, 1 as usual: for whoever is out of the picture and has to catch up
       riding, hopping              the ground moves, or it is in the air. Otherwise the ground it covers drives stride, in whole cycles and fractions of one
       face(x, z)                   turns that way        place(x, z, yaw, y)   there at once. Without y: on the floor that is there
       aboard({ x, y, z, yaw, ground, lean, ride, hop } | null)   led by hand: its feet are there and it looks that way, in
                                    every frame, and no floor, wall or push is asked. The place changes the numbers. ground: how high the floor under it is, where
                                    its shadow lies, if it is in the air. ride: the ground itself moves. hop: fraction of a leap, 0 to 1. easy: arms and legs never go faster than is natural to it.
                                    lean: radians it bends forwards. null, walk or place: on its own feet again
                                    aboard(deck, { now: true }): put there in a cut, no step across the intervening space
       carry(object3D | null) → what it carried before    seat(height | null)  what it sits on while its pose is 'sit'
       sheet({ x, y, z, out, up } | null)   what it draws on in its pose 'write', in the place: a spot of it, the way it looks and its own up, so that its pencil is on the paper and its hand not in it
       calls(on)                    only the mouth moves, for words over its head
       talk(on)                     the mouth moves       spot(more) → a spot for the place's list: { id, who, title, verb: 'Μίλα', reach, …more }
       stance() → how it holds itself at this moment: its pose and how far into it, where its eyes are, how it sways. stance(that): it holds itself so. For the same character in the next
                                    region, who takes over in the middle of a step (game/walks.js, meet)
       update(dt, time, who)        every frame. who: { x, y, z } of the player, and wx, wz: where he wants to go, also when something stops him
       remove()                     gone, and its model gives back what it held on the graphics card (free() in people.js)
     }
   Whoever talks, talks to the player: with look(null), as it begins, it turns to him by itself when its mouth moves, stays so while
   he is there to listen, and then stands again as it stood. Told to look at somebody or something else, it does that instead.
   look('ahead'): straight on whatever happens, for those who do not lift their eyes from their papers. Asleep, nobody looks.
   Two who talk stand APART from each other, so that no beak and no wing is in the other. He has come nearer than that: as it begins to talk it takes a step
   back from him, turned to him, and is at its post again when he has gone. Whoever sits, or has a wall or an edge behind, stays, and moves him that far.
   give: metres it lets itself be pushed off its post before it stands firm (default .45). bump(actor): called when the player walks into it.
   Who goes on walking against it for INSISTS seconds wants to get past: it steps out of his line, to the side where there is room, and then goes on with what
   it did: further on its way, or back to its post when he has gone. Whoever sits stays, and whoever has give 0, because he is there to be in the way.
   The circle that stops whoever walks into it is r * .78, or model.girth if the model has one: a bird, with its wings (people.js).
   model.berth, larger still, is for the player alone: how far off he is stopped, so that his beak is not in its face nor its beak in his
   breast. It never pushes him: where he is nearer already, because somebody came up to him, it grows only as he goes away.
   A bird whose beak (model.beak) reaches further ahead than BEAK, a stork, keeps it out of the player's face: while he stands before it
   and near, its head is turned aside, whether it talks to him, looks elsewhere or just stands there. A crow or a gull does so only
   when he is as near as he can get.
   lightAt(x, z): the place's own, so that it is darker in the shade. All its shadows in a scene are one draw call.
   Floors: it walks as the pigeon does, a step of .2 up or down at a time, and steps off a ledge of up to LEDGE (steer.js). Where the
   floor ends deeper than that it stops: it is never walked or pushed over an edge.
   place(x, z, yaw) stands it on the floor that is there: the one under the height it has now, and if that is inside something
   solid, a balcony or an island, on the nearest floor that has room for it. Never in it, beside it or in the air.
   place(x, z, yaw, y) is the word of whoever built the place: its feet are at y. In the air it falls from there, and what is solid at
   that height pushes it out sideways, as it always did: somebody who sits behind a desk stays there that way.
   A pose or a place to look that does not exist is said in the console, once (names.js). So is a walk that finds no way, and a
   place() that something solid pushed it away from. */
import * as THREE from 'three';
import { POSES } from '../config.js';
import { body, circle, floorAt } from '../engine/physics.js';
import { sheet } from '../engine/paint.js';
import { APART, ASKEW, LACK, NEARLY } from '../engine/shot.js';
import { miss, once } from './names.js';
import { LEDGE, clear, footing, pace, route } from './steer.js';

export const NUDGE = .04;   /* metres from where the feet last stood together */
const GRAVITY = 20, HERO = .34, TURN = 7, ARRIVE = .08;
/* A beak that reaches further ahead than BEAK is a long one: its owner turns its head aside by up to ASIDE while the player is before it
   within NEAR of its tip, whether it looks at him or not. One longer than SHORT does so only from BRIEF: when he is in its face. */
const BEAK = .55, SHORT = .4, ASIDE = .78, NEAR = .8, BRIEF = .3;
/* After its last word it goes on looking at the player for LINGER seconds, and longer if he has not gone away. */
const LINGER = 2.5, LOOKS = ['hero', 'ahead'], SEATED = ['sit', 'sleep', 'knit', 'give', 'puff'];
/* How fast one of two who talk makes room, until they stand APART, and how far from its post it goes for that. */
const YIELD = 1.25, YIELDS = 1.2, INSISTS = .7;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), cm = v => +v.toFixed(2);
/* world → those who keep the player further off than anybody else: { solid, own }. own: how wide their circle is for everybody but him */
const BERTHS = new WeakMap();

/* ---------- Shadows: one mesh for everybody in a scene ---------- */
const SHADES = new WeakMap(), ROOM = 64, m4 = new THREE.Matrix4(), flat = new THREE.Quaternion(), at = new THREE.Vector3(), wide = new THREE.Vector3();
let blot = null;
function shades(scene) {
  let s = SHADES.get(scene);
  if (s) return s;
  if (!blot) {
    const c = sheet(16, 16), g = c.getContext('2d'), r = g.createRadialGradient(8, 8, 2, 8, 8, 8);
    r.addColorStop(0, 'rgba(38,20,20,.6)'); r.addColorStop(.6, 'rgba(38,20,20,.4)'); r.addColorStop(1, 'rgba(38,20,20,0)');
    g.fillStyle = r; g.fillRect(0, 0, 16, 16);
    blot = new THREE.CanvasTexture(c); blot.magFilter = THREE.NearestFilter;
  }
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blot, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), ROOM);
  mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'shadows';
  scene.add(mesh);
  SHADES.set(scene, s = { mesh, owners: [] });
  return s;
}

export function createActor({ id, name = '', voice = 'door', model, x = 0, z = 0, yaw = 0, y = 0, scene, world, lightAt = null, give = .45, shadow = true, bump = null }) {
  const r = model.r, b = body(x, y, z, r * .8, model.tall * .9), root = model.root, shade = shadow ? shades(scene) : null;
  /* Others cannot walk through it, but the camera can. A bird is an egg with a wing at each side, wider than its build: its girth. */
  const solid = circle(x, z, model.girth ?? r * .78, 0, model.tall * .9, { tag: 'actor', cam: false }), own = solid.r, full = Math.max(own, model.berth ?? 0);
  if (!BERTHS.has(world)) BERTHS.set(world, []);
  const berths = BERTHS.get(world), berth = { solid, own };
  berths.push(berth);
  /* A beak as long as a stork's would be in the face of whoever it looks at from near. From there it looks with one eye, as birds do. */
  const beak = (model.beak ?? 0) > SHORT ? model.beak : 0, wary = beak > BEAK ? NEAR : BRIEF;
  const a = { id, name, voice, model, x, y, z, yaw, r, tall: model.tall, bump, haste: 1 };
  const post = { x, z }, sway = { x: 0, z: 0, vx: 0, vz: 0 }, aim = [0, 0, 0], extra = { look: null, talk: false, seat: undefined, carry: false, sheet: null };
  let eye = 1;   /* which way a long beak is turned aside */
  let standing = 'idle', act = 'idle', began = 0, shown = -1, target = null, way = null, turning = null, seat = null, paper = null, light = 1, cells = -1, pushed = 0, calm = 9, pressed = 0, slot = -1;
  /* heed: it talks to the player, or did a moment ago. quiet: seconds since its mouth stopped. near: while he is within this, he is
     still listening. back: how it stood before it turned to him. */
  let heed = false, quiet = 0, near = 0, back = null, deck = null;   /* deck: where it is carried to, see aboard() */
  let parts = false, firm = false;   /* parts: it makes room for a talk now. firm: it cannot go back, so he does */
  const tone = model.body?.material.color;

  /* ---------- Where it is ---------- */
  function settle() {
    solid.x = b.x; solid.z = b.z; solid.x0 = b.x - solid.r; solid.x1 = b.x + solid.r; solid.z0 = b.z - solid.r; solid.z1 = b.z + solid.r; solid.y0 = b.y; solid.y1 = b.y + model.tall * .9;
    /* The physics remembers who is near each square of the ground: tell it only when this one changes squares. */
    const sq = v => Math.floor(v / 2) + 512, now = sq(solid.x0 - .7) + sq(solid.x1 + .7) * 1024 + sq(solid.z0 - .7) * 1048576 + sq(solid.z1 + .7) * 1073741824;
    if (now !== cells) { cells = now; world.grid = null; }
    a.x = b.x; a.y = b.y; a.z = b.z;
  }
  /* Its own solid must not stop it: it is put out of the way while its owner moves, or looks for a way. And the berth of the others is not meant for it. */
  let foot = 0, top = 0;
  const aside = () => { foot = solid.y0; top = solid.y1; solid.y0 = solid.y1 = -1e6; for (const o of berths) { o.was = o.solid.r; o.solid.r = o.own; } }, again = () => { solid.y0 = foot; solid.y1 = top; for (const o of berths) o.solid.r = o.was; };
  /** As wide as he leaves it room for, once it stands. On its way, or put somewhere, it is as narrow as for anybody (thin). */
  const widen = who => { const to = Math.min(full, Math.hypot(who.x - b.x, who.z - b.z) - HERO - .08); if (to > solid.r) { solid.r = to; settle(); } }, thin = () => { solid.r = own; };
  function step(dt) { aside(); pace(world, b, dt, GRAVITY); again(); }
  /** A step of its own feet, or a shift of dx, dz. false: the floor ends there, deeper than a ledge, and it has stayed where it was. */
  function tread(dt, dx = 0, dz = 0) {
    const x = b.x, y = b.y, z = b.z, firm = b.grounded;
    b.x += dx; b.z += dz;
    step(dt);
    if (!firm || b.grounded || b.y - b.ground <= LEDGE) return true;
    b.x = x; b.y = y; b.z = z; b.vy = 0; b.grounded = true;
    step(0);   /* and if it was the floor that went from under it, it falls like anybody */
    return false;
  }
  /** The same without a wall that stops it: only the floor counts, step by step. Where that ends deeper than a ledge it goes on at the height it has, and comes down when it is there. */
  function wade(dt, dx = 0, dz = 0) {
    b.x += b.vx * dt + dx; b.z += b.vz * dt + dz;
    const floor = floorAt(world, b.x, b.z, b.r * .8, b.y), up = floor - b.y;
    if (up >= -LEDGE) b.y += Math.sign(up) * Math.min(Math.abs(up), dt * 4);
    b.ground = floor; b.vy = 0; b.grounded = true;
  }
  function show() {
    const sin = Math.sin(a.yaw), cos = Math.cos(a.yaw);
    root.position.set(b.x, b.y, b.z);
    /* it leans the way it was pushed, whichever way it faces */
    root.rotation.set((sway.x * sin + sway.z * cos) * .5 + (deck?.lean ?? 0), a.yaw, (sway.z * sin - sway.x * cos) * .5, 'YXZ');
    shadowAtFeet();
  }
  /* 27/12/2026. A person in the way of the film takes his shadow with him, even in the shared mesh. */
  a.visible = yes => { root.visible = yes; shadowAtFeet(); };
  function shadowAtFeet() {
    if (shade && slot >= 0) {
      const size = r * 3.1;
      shade.mesh.setMatrixAt(slot, m4.compose(at.set(b.x, b.ground + .015, b.z), flat, wide.set(root.visible ? size : 0, 1, root.visible ? size : 0)));
      shade.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* ---------- Walking ---------- */
  function stop(arrived) {
    const { done, own } = way ?? {};
    way = null; b.vx = b.vz = 0;
    if (own === 'aside') { pushed = 1; calm = 0; }
    done?.(arrived);
  }
  /** him: the player, who does not make room. Then only a way that goes round him counts, from here, or from where it was when it came up to him: it may have gone into a corner. */
  function plan(him = null) {
    way.round = him && !way.through ? { x: him.x, z: him.z } : null;
    if (way.through) { way.points = [way.to]; way.whole = true; way.i = 0; way.still = 0; way.near = Infinity; return true; }
    const post = him && circle(him.x, him.z, HERO - .03, him.y ?? b.y, (him.y ?? b.y) + 1.6), from = way.met;
    if (post) { world.solids.push(post); world.grid = null; }
    aside();
    let path = route(world, b, way.to, b.r, { y: b.grounded ? b.y : b.ground, h: b.h });
    if (post && !path.whole && from) { path = route(world, from, way.to, b.r, { h: b.h }); path.points.unshift(from); }
    again();
    if (post) { world.solids.splice(world.solids.indexOf(post), 1); world.grid = null; if (!path.whole) return false; }
    way.points = path.points; way.whole = path.whole; way.i = 0; way.still = 0; way.near = Infinity;
    if (!path.whole && !way.own && !way.tries) once(`${name || id} finds no way from ${cm(b.x)}, ${cm(b.z)} to ${cm(way.to.x)}, ${cm(way.to.z)}${way.to.y === undefined ? '' : `, height ${way.to.y}`}: ${path.points.length ? 'it goes as near as it can' : 'it stays where it is'}`, `no way ${id} ${way.to.x} ${way.to.z} ${way.to.y}`);
    return path.points.length > 0;
  }
  function begin(name) { if (name !== act) { act = name; began = -1; } }

  function walk(dt, who) {
    if (way.waits) {
      /* He stands in the only way: it stays before him, turned to him, and looks again when he is somewhere else */
      const { x, z } = way.waits, gap = who ? Math.hypot(who.x - b.x, who.z - b.z) : Infinity;
      if (!b.grounded || b.y > b.ground) step(dt);
      if (who) a.yaw += turn(a.yaw, Math.atan2(who.x - b.x, who.z - b.z)) * Math.min(1, dt * TURN);
      if (who && Math.hypot(who.x - x, who.z - z) < .2 || (way.still += dt) < .3) return;
      way.still = 0; way.tries = 0;
      if (gap < r + HERO + .5) { if (!plan(who)) { way.waits = { x: who.x, z: who.z }; return; } } else if (!plan()) return stop(false);
      way.waits = null; way.rounds = 0;
    }
    const p = way.points[way.i], dx = p.x - b.x, dz = p.z - b.z, far = Math.hypot(dx, dz), speed = model.gait.speed[way.run ? 'run' : 'walk'] * a.haste, tramp = way.through ? wade : tread;
    if (far < Math.max(ARRIVE, speed * dt)) {
      if (p.aside) { way.tries = 0; if (!plan(who)) { way.waits = { x: who?.x, z: who?.z }; b.vx = b.vz = 0; } return; }   /* out of his line: on from here, round him */
      if (++way.i < way.points.length) return;
      if (way.whole) { b.x = p.x; b.z = p.z; }
      const end = way.yaw;
      stop(way.whole);
      if (end !== undefined) turning = end;
      return;
    }
    let vx = dx / far, vz = dz / far, his = false;
    /* The player is in the way: go round, on the side that is nearer to where we are going. */
    if (who) {
      const hx = who.x - b.x, hz = who.z - b.z, gap = Math.hypot(hx, hz), ahead = (hx * vx + hz * vz) / (gap || 1);
      if (gap < r + HERO + .5 && ahead > .2 && Math.abs((who.y ?? 0) - b.y) < model.tall) {
        his = true; way.met ??= { x: b.x, y: b.y, z: b.z };
        /* A way that was looked for round him is walked as it is, as long as he stands there: beside it there may be a wall. */
        if (!way.round || Math.hypot(who.x - way.round.x, who.z - way.round.z) > .3) {
          const side = hx * vz - hz * vx > 0 ? 1 : -1, k = Math.min(1, (r + HERO + .5 - gap) / .4) * 1.3;
          const px = -vz * side, pz = vx * side, l = Math.hypot(vx + px * k, vz + pz * k) || 1;
          vx = (vx + px * k) / l; vz = (vz + pz * k) / l;
        }
      }
    }
    b.vx = vx * speed; b.vz = vz * speed;
    tramp(dt);
    if (who) {
      /* never through the player */
      const hx = b.x - who.x, hz = b.z - who.z, gap = Math.hypot(hx, hz), least = b.r + HERO;
      if (gap < least && gap > 1e-4 && Math.abs((who.y ?? 0) - b.y) < model.tall) tramp(0, who.x + hx / gap * least - b.x, who.z + hz / gap * least - b.z);
    }
    a.yaw += turn(a.yaw, Math.atan2(b.vx || vx, b.vz || vz)) * Math.min(1, dt * TURN * 1.4);
    if (!his) way.met = null;
    /* Not getting any nearer. Because of him: another way, round where he stands, or else wait. Otherwise look for another way, twice, then give up. */
    const left = Math.hypot(p.x - b.x, p.z - b.z);
    if (left < way.near - .02) { way.near = left; way.still = 0; }
    else if ((way.still += dt) > (his ? .4 : .9)) {
      if (his) { if (++way.rounds > 2 || !plan(who)) { way.waits = { x: who.x, z: who.z }; way.still = 0; b.vx = b.vz = 0; return; } }
      else if (++way.tries > 2 || !plan()) return stop(false);
    }
  }

  /* ---------- Being walked into ---------- */
  function shove(dt, who) {
    const hx = b.x - who.x, hz = b.z - who.z, gap = Math.hypot(hx, hz), touch = solid.r + HERO + .07;
    const near = gap < touch && Math.abs((who.y ?? 0) - b.y) < model.tall * .9;
    if (near) {
      const nx = gap > 1e-4 ? hx / gap : Math.sin(a.yaw), nz = gap > 1e-4 ? hz / gap : Math.cos(a.yaw), k = (touch - gap) / .07;
      /* rocks away from you like a toy with a round bottom, and steps back if it may */
      sway.vx += nx * k * dt * 9; sway.vz += nz * k * dt * 9;
      if (calm > .6) { bump?.(a); a.bumps = (a.bumps ?? 0) + 1; }
      calm = 0;
      if (!way && give > 0 && who.moving !== false && Math.hypot(b.x + nx * .05 - post.x, b.z + nz * .05 - post.z) < give) {
        b.vx = nx * .9; b.vz = nz * .9;
        tread(dt);
        b.vx = b.vz = 0; pushed = 1;
      }
    } else calm += dt;
    /* back to its post, once you have gone */
    if (pushed && !way && calm > 1.2 && gap > Math.max(touch + .6, APART + .4)) { pushed = 0; go(post.x, post.z, { yaw: a.yaw, own: 'home' }); }
  }

  /** He goes on walking where it stands: out of his line. */
  function yields(dt, who) {
    const { wx = 0, wz = 0 } = who, wish = Math.hypot(wx, wz), hx = b.x - who.x, hz = b.z - who.z, gap = Math.hypot(hx, hz);
    const against = give > 0 && wish > .3 && gap < solid.r + HERO + .12 && hx * wx + hz * wz > .6 * gap * wish && !SEATED.includes(act) && Math.abs((who.y ?? 0) - b.y) < model.tall * .9;
    pressed = against ? pressed + dt : 0;
    if (pressed < INSISTS) return;
    pressed = 0;
    /* u: where he wants to go. On that side of the line where it is already, or else on the other, or a little further on */
    const ux = wx / wish, uz = wz / wish, on = hx * ux + hz * uz, side = hz * ux < hx * uz ? -1 : 1, off = own + HERO + .25, at = (s, l) => ({ x: who.x + ux * l - uz * s * off, y: b.y, z: who.z + uz * l + ux * s * off });
    aside(); const to = [at(side, on), at(-side, on), at(side, on + .8), at(-side, on + .8), at(0, on + 1.2)].find(p => clear(world, b.x, b.z, p.x, p.z, b.r, b.y, b.h)); again();
    if (!to) return;
    if (way && !way.own) Object.assign(way, { points: [{ ...to, aside: true }], i: 0, whole: false, waits: null, rounds: 0, still: 0, near: Infinity }); else go(to.x, to.z, { own: 'aside' });
  }

  /** He stands too near for a talk: a step back from him. What is solid behind it, or the end of the floor, stops it, and then its circle grows and moves him. → true: it is at it */
  function part(dt, who) {
    const hx = b.x - who.x, hz = b.z - who.z, gap = Math.hypot(hx, hz) || 1e-4, lack = APART - gap, by = Math.min(lack, YIELD * dt);
    if (lack < (parts ? NEARLY : LACK) || !parts && who.moving || Math.abs((who.y ?? 0) - b.y) > model.tall * .9) { parts = false; return false; }
    parts = true;
    if (!firm) {
      const { x, z } = b;
      if (Math.hypot(x - post.x, z - post.z) < YIELDS && tread(0, hx / gap * by, hz / gap * by) && Math.hypot(b.x - who.x, b.z - who.z) > gap + by * .5) { pushed = 1; calm = 0; return true; }
      b.x = x; b.z = z; firm = true;
    }
    /* never further than he can go: with a wall behind him too he would tremble between the two */
    if (solid.r < gap - HERO + .06) { solid.r = Math.max(solid.r, gap - HERO) + by; settle(); }
    return true;
  }

  /* Whoever stands on something that moves is where that is. A floor of its own there would be a frame late, and without one it falls a little in every frame. */
  function carried() { b.x = deck.x; b.y = deck.y; b.ground = deck.ground ?? deck.y; b.z = deck.z; b.vx = b.vy = b.vz = 0; b.grounded = true; a.yaw = deck.yaw ?? a.yaw; turning = null; }

  /* Measure after everybody has had a hand in moving it, even between two pictures. Keep the fraction of a
     stride when the pace changes. A turn, or a nudge back and forth inside a few centimetres, costs no step.
     One frame at a corner may cover no ground at all. Give the raised foot time to come down. */
  let lastX, lastZ, plantedX, plantedZ, stride, speed, still, going, since, covered;
  function plant() {
    plantedX = lastX = b.x; plantedZ = lastZ = b.z;
    stride = speed = still = since = covered = 0; going = false;
  }
  function feet(dt) {
    if (a.hopping || a.riding) { plant(); return begin(a.hopping ? 'hop' : standing); }
    const d = Math.hypot(b.x - lastX, b.z - lastZ), pace = dt > 0 ? d / dt : 0;
    lastX = b.x; lastZ = b.z;
    /* Hold the last picture through a momentary halt. Filtering zero as a new speed
       would turn a stopped run into a single picture of a walk before the feet settle. */
    if (going && d < 1e-8) {
      if ((still += dt) >= .1) { plant(); begin(standing); }
      return;
    }
    still = 0;
    const work = standing === 'push' || standing === 'mow';
    let metres = d;
    if (!going) {
      metres = Math.hypot(b.x - plantedX, b.z - plantedZ);
      if (metres < (work ? 1e-6 : NUDGE)) return begin(standing);
      going = true; speed = pace;
    } else speed += (pace - speed) * (1 - Math.exp(-dt * 12));
    /* No minimum speed. Even a very slow step keeps getting further from where it started.
       After a stop, shaking back and forth inside the same footprint must not keep the legs going. */
    covered += metres; since += dt;
    if (since >= .16 && covered < .15 && Math.hypot(b.x - plantedX, b.z - plantedZ) < Math.min(NUDGE, covered * .4)) {
      plant(); return begin(standing);
    }
    if (since >= .16) { plantedX = b.x; plantedZ = b.z; covered = since = 0; }
    const g = model.gait, quick = speed > (g.speed.walk + g.speed.run) * (act === 'run' ? .43 : .55);
    const kind = standing === 'mow' ? 'mow' : !work && quick ? 'run' : 'walk';
    /* easy (28/12/2026, «she is moving her arms and legs fast, before she was normal, now she is flash»). Beside him she covers the ground up to twice as fast as her short legs do by themselves, and legs that made up
       for it whirled: a whole run in five pictures. Hers never go faster than is natural to them. Then a foot slides a little, which nobody sees. Slower they do go, so that she never glides. */
    stride += (deck?.easy ? Math.min(metres / g.speed[kind], dt) : metres / g.speed[kind]) / (g[kind] ?? 1);
    begin(work ? standing : kind);
  }

  /* ---------- Every frame ---------- */
  a.update = (dt, time, who) => {
    if (who && !deck) yields(dt, who);
    if (deck) carried(); else if (who && !way) { if (!(heed && quiet < 1 && part(dt, who))) { shove(dt, who); if (full > own) widen(who); } }
    if (way) walk(dt, who);
    else if (!deck && (!b.grounded || b.y > b.ground)) step(dt);
    feet(dt);
    if (heed) {
      const far = who ? Math.hypot(who.x - b.x, who.z - b.z) : Infinity;
      if (extra.talk) { quiet = 0; near = Math.min(7, Math.max(r + 3.2, far + 1.5)); }
      else if ((quiet += dt) > LINGER && far > near) {
        heed = false; if (!way && !deck) { thin(); settle(); }
        if (back !== null) { if (way) way.yaw = back; else turning = back; back = null; }
      }
    }
    /* the body turns when the eyes cannot follow any more, or when it was told to */
    const hero = target === 'hero' || (heed || way?.waits) && target === null && act !== 'sleep', t = hero ? who : target === 'ahead' ? null : target;
    if (!way) {
      if (turning !== null) { const d = turn(a.yaw, turning); a.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * TURN * .7); if (Math.abs(d) < .01) turning = null; }
      else if (t && !SEATED.includes(act) && Math.abs(turn(a.yaw, Math.atan2(t.x - b.x, t.z - b.z))) > ASKEW) {
        if (target === null && back === null) back = a.yaw;
        turning = Math.atan2(t.x - b.x, t.z - b.z);
      }
    }
    /* the rocking dies down */
    sway.vx -= (sway.x * 60 + sway.vx * 7) * dt; sway.vz -= (sway.z * 60 + sway.vz * 7) * dt; sway.x += sway.vx * dt; sway.z += sway.vz * dt;
    if (way || pushed || b.x !== a.x || b.z !== a.z || b.y !== a.y) settle();
    show();

    const p = Math.floor(time * POSES);
    /* At the extra distance every other pose is enough. His feet and his place in the world still change every frame. */
    if (p === shown || a.distant && p === shown + 1 && shown >= 0) return;
    shown = p;
    if (began < 0) began = p;
    /* how far a beak has to be from the player, as an angle: he is before it, and near */
    let clear = 0, off = 0;
    if (beak && who && act !== 'sleep' && Math.abs((who.y ?? 0) - b.y) < model.tall) {
      const dx = who.x - b.x, dz = who.z - b.z;
      off = turn(a.yaw, Math.atan2(dx, dz));
      if (Math.abs(off) > .2) eye = off > 0 ? -1 : 1;
      clear = ASIDE * Math.max(0, Math.min(1, (beak + HERO + wary - Math.hypot(dx, dz)) / wary)) * (hero ? 1 : Math.max(0, Math.min(1, (1.4 - Math.abs(off)) / .4)));
    }
    if (t) {
      const dx = t.x - b.x, dz = t.z - b.z, far = Math.hypot(dx, dz);
      /* the player's eyes, another actor's, or the point itself */
      const high = hero ? (t.y ?? b.y) + 1.36 : t.tall ? t.y + t.tall * .8 : t.y ?? b.y + model.eye;
      aim[0] = turn(a.yaw, Math.atan2(dx, dz)); aim[1] = Math.atan2(high - b.y - model.eye, Math.max(.3, far));
      /* looking at him, it turns one eye to him. Looking elsewhere, its head goes on by what is missing */
      const by = Math.max(-1.5, Math.min(1.5, aim[0])) * .66 - off;
      aim[2] = hero ? eye * clear : Math.abs(by) < clear ? (Math.abs(by) > .1 ? Math.sign(by) : eye) * (clear - Math.abs(by)) : 0;
      extra.look = Math.abs(aim[0]) < 2 ? aim : null;
    } else if (clear) { aim[0] = aim[1] = 0; aim[2] = (Math.abs(off) > .1 ? -Math.sign(off) : eye) * Math.max(0, clear - Math.abs(off)); extra.look = aim; }
    else extra.look = null;
    extra.seat = seat ?? undefined; extra.carry = model.hold.children.length > 0;
    if (paper && act === 'write') { const s = Math.sin(a.yaw), c = Math.cos(a.yaw), mine = (x, y, z) => [x * c - z * s, y, x * s + z * c]; extra.sheet = { at: mine(paper.x - b.x, paper.y - b.y, paper.z - b.z), out: mine(...paper.out), up: mine(...paper.up) }; } else extra.sheet = null;
    let elapsed = (p - began) / POSES;
    if (act === 'hop') elapsed = deck.hop;
    else if (going || act === 'push' || act === 'mow') elapsed = stride * (model.gait[act === 'push' ? 'walk' : act] ?? 1);
    model.strike(act, elapsed, extra);
    if (tone && lightAt) { light += (lightAt(b.x, b.z) - light) * .4; tone.setRGB(.62 + .38 * light, .64 + .36 * light, .76 + .24 * light); }
  };

  /* ---------- What it is told ---------- */
  /* Sent somewhere or turned some way, it has other things to do than to listen: it will not turn back to the player, nor to how it stood. */
  const obey = () => { heed = parts = false; back = null; };
  a.pose = name => {
    if (model.poses && !model.poses.includes(name)) { miss('pose', name, model.poses); name = 'idle'; }
    standing = name === 'walk' || name === 'run' || name === 'hop' ? 'idle' : name;
    if (!going && !a.hopping) begin(standing);
  };
  a.look = to => {
    if (typeof to === 'string' && !LOOKS.includes(to)) { miss('place to look', to, [...LOOKS, '{ x, z }', 'another actor', 'null']); to = null; }
    target = to ?? null;
    if (target !== null) back = null;
  };
  /** The mouth alone, for a call in the middle of what he is doing: he does not turn to anybody and makes no room. */
  a.calls = on => { extra.talk = !!on; };
  a.talk = on => { extra.talk = !!on; if (on) { if (!heed) firm = SEATED.includes(act); heed = true; quiet = 0; } };
  a.seat = h => { seat = h; };
  a.sheet = s => { paper = s ?? null; };
  a.stance = s => {
    if (!s) return { act, standing, began, stride, speed, still, going, target: LOOKS.includes(target) ? target : null, heed, quiet, near, eye, light, sway: { ...sway } };
    ({ act, standing, began, stride, speed, still, going, target, heed, quiet, near, eye, light } = s); Object.assign(sway, s.sway); back = null; shown = -1;
  };
  a.face = (fx, fz) => { obey(); turning = Math.atan2(fx - b.x, fz - b.z); };
  a.aboard = (to, options) => {
    obey(); if (way) stop(false); deck = to ?? null; thin();
    if (deck) { carried(); if (options?.now) { plant(); begin(standing); } settle(); show(); }
    else { post.x = b.x; post.z = b.z; pushed = 0; step(0); }
  };
  a.place = (px, pz, toYaw = a.yaw, py) => {
    obey(); if (way) stop(false); deck = null; thin();
    aside();
    b.x = px; b.z = pz; b.y = b.ground = py ?? footing(world, px, pz, b.r, b.y, b.h); b.vx = b.vy = b.vz = 0; b.grounded = true;
    pace(world, b, 0, GRAVITY);
    again();
    a.yaw = toYaw; turning = null; post.x = b.x; post.z = b.z; pushed = 0;
    if (Math.hypot(b.x - px, b.z - pz) > r) once(`${name || id} was put at ${cm(px)}, ${cm(pz)}, height ${cm(py ?? b.y)}, where something solid is: it stands beside it, at ${cm(b.x)}, ${cm(b.z)}`);
    plant(); begin(standing); settle(); show();
  };
  /* own: 'aside' 'home': it goes by itself, out of his way or back to its post, which stays where it is */
  const go = (tx, tz, { run = false, yaw: end, y: floor, through = false, own = null } = {}) => new Promise(done => {
    if (way) stop(false);
    if (!own) { post.x = tx; post.z = tz; pushed = 0; }
    way = { to: { x: tx, y: floor, z: tz }, run, yaw: end, through, own, done, tries: 0, rounds: 0, waits: null, met: null };
    turning = null; thin();
    if (!plan()) stop(Math.hypot(tx - b.x, tz - b.z) < ARRIVE * 2 && (floor === undefined || Math.abs(floor - b.y) < LEDGE));
  });
  a.walk = (tx, tz, o) => { obey(); deck = null; return go(tx, tz, o); };
  a.carry = object => { const old = model.hold.children[0] ?? null; if (old) model.hold.remove(old); if (object) model.hold.add(object); return old; };
  a.spot = more => ({ id, who: a, title: name, verb: 'Μίλα', reach: r + 1.3, ...more });
  a.remove = () => {
    if (way) stop(false);
    scene?.remove(root);
    const i = world.solids.indexOf(solid);
    if (i >= 0) { world.solids.splice(i, 1); world.grid = null; }
    berths.splice(berths.indexOf(berth), 1);
    if (shade && slot >= 0) {
      const other = shade.owners.pop();
      if (other !== moved) { shade.owners[slot] = other; other(slot); }
      shade.mesh.count = shade.owners.length; slot = -1;
    }
    model.free?.();
  };
  /* When somebody leaves, the last shadow of the scene takes its place in the list. */
  const moved = i => { slot = i; show(); };
  Object.defineProperties(a, {
    walking: { get: () => !!way }, posed: { get: () => act }, stride: { get: () => stride },
    riding: { get: () => !!deck?.ride }, hopping: { get: () => deck?.hop != null }
  });

  scene?.add(root);
  world.solids.push(solid); world.grid = null;
  if (shade && shade.owners.length < ROOM) { slot = shade.owners.push(moved) - 1; shade.mesh.count = shade.owners.length; }
  step(0); plant();
  settle(); show();
  return a;
}
