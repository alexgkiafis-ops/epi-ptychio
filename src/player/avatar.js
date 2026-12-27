/* Joins the motor (where the pigeon is) to the model (what you see), and looks after what it carries on its head or in its wings.

     avatar(style, { scarf }) → { root, shadow, triangles, strikes,      style: its feathers (plumage.js). scarf(): does it wear one? Left out: what the player has. Somebody else's says it himself (src/online/others.js)
       enter(scene)   show(m, dt, light)   hide(hidden)
       follow(m | null)      the motor it has from now on. Every place has a new one, and the one before is given up (motor.js:
                             quit): its flight and its move end, cut short. enter() and show() see to it, and so does the hero
                             before it promises anything. On entering, what was in the air lands at once, in the scene it was thrown in
       carry(object3D | null, { weight, hold, sink, back, arms, from }) → what it carried before. carrying: what it has now, or null
           The thing stands on the head on the middle of its own underside, whatever its origin is, and keeps its size and its turn.
           From then on it moves: a batch, which stands still for ever (matrixAutoUpdate = false), is told to follow its position.
           weight: 0 to 1, how much the neck gives. Left out, it is guessed from the size: a letter .15, a desk 1.
           hold: both wings go up to steady it. Left out: for anything heavier than .3
           sink: metres the head goes up into it, for a hat, or for a desk that rests on its top with the legs hanging down
           back: metres behind the crown. The head leans further forward than he can walk up to a wall, and a thin board on it goes in and out of the wall
           arms: hold a board upright against the breast, facing out. from: lift off a pile (arms.js), otherwise he already holds it
       model, pose, again()  for whoever poses it by hand for a while (src/book/lap.js): the rig itself, the pose it stands in, and «it is the motor's again»
       paint(style)          other feathers on the same pigeon, at once
       free()                it is gone for good, and gives back what it has on the graphics card
       m.whistle             the station mistress’s whistle. It lands once, then swings with his stride and settles when he stops. m.slung: over his shoulder, on his back
       bag(yes)              its bag, on its back or not. The scarf (scarf.js) it puts on by itself, as soon as it is his
       laid   what lies there now, or null        lay({ x, y, z, yaw, flat, lean, back })   puts what he carries down there while his wings are busy (the book, src/main.js): a board flat on its back, anything else as it stood. true if there was something. settle(dt)
                             moves it there, for whoever does not call show() meanwhile, and says whether it still moves. lift() takes it up again, as he had it
       launch(m, to, done)   lets go: it flies in an arc and comes to stand at `to` ({ x, y, z }), in the scene. Then done(object),
                             or done(null) if there was nothing. stick: one turn from the wings, no bounce
     }
   What is carried moves at the pigeon's own sixteen poses a second. What is thrown moves on every frame, like the world. */
import * as THREE from 'three';
import { PIGEON_SCALE } from '../config.js';
import { sheet } from '../engine/paint.js';
import { brace, clear, grip } from './arms.js';
import { TIP, burden, sway } from './load.js';
import { quit } from './motor.js';
import { blend, figure } from './moves.js';
import { pigeon } from './pigeon.js';
import { hasScarf } from './scarf.js';

const S = PIGEON_SCALE;
/** A throw that nobody aimed lands this far ahead. Its arc is as high as this much gravity makes it. */
const JOLT = [.05, .13, .22, .16];   /* how much the body gives, last first */
const THROW = 3.6, FALL = 16, BOUNCE = .2;

/** A dark spot on the ground: the only shadow a character has. */
export function spot(size = 1.2) {
  const c = sheet(16, 16), g = c.getContext('2d'), r = g.createRadialGradient(8, 8, 2, 8, 8, 8);
  r.addColorStop(0, 'rgba(38,20,20,.6)'); r.addColorStop(.6, 'rgba(38,20,20,.4)'); r.addColorStop(1, 'rgba(38,20,20,0)');
  g.fillStyle = r; g.fillRect(0, 0, 16, 16);
  const map = new THREE.CanvasTexture(c);
  map.magFilter = THREE.NearestFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.renderOrder = 1;
  return m;
}

export function avatar(style = 0, { scarf = hasScarf } = {}) {
  const model = pigeon(style), shadow = spot(), tone = model.body.material.color;
  const seat = new THREE.Group(), pivot = new THREE.Group(), crown = new THREE.Vector3(), box = new THREE.Box3();
  model.root.scale.setScalar(S);
  seat.scale.setScalar(1 / S); model.root.add(seat);
  pivot.rotation.order = 'YXZ';
  let look = null, shown = null, light = 1, lift = 0, flash = 0, since = 0, again = false, scene = null, load = null, flight = null, bagged = false, scarfed = false, jolt = 0;
  let worn = false, catchAt = 0, settle = 0;
  const by = { x: 0, z: 0, wasX: 0, wasZ: 0 };   /* what the board takes for itself between him and a wall */
  let last = null;   /* the motor it follows */
  let watching = 0;   /* he keeps looking up for a moment after the clap */
  /* Somebody took it off the head without a word: then it is not carried any more. */
  const held = () => { if (load !== null && load.object.parent !== seat) { load = null; again = true; } return load; };
  const a = { root: model.root, shadow, model, triangles: model.triangles, strikes: 0, get carrying() { return held()?.object ?? null; }, get load() { return held(); }, get pose() { return shown; }, get laid() { return laid?.o ?? null; }, again() { again = true; } };

  /* Somebody has just hung it on, and that shows: the knees give for a few poses, whatever the legs are doing. */
  a.bag = yes => { if (yes && !bagged) jolt = JOLT.length; bagged = !!yes; model.bag(bagged); again = true; };

  /* ---------- On the head or in the wings ---------- */

  a.carry = (object, { weight, hold, sink = 0, back = 0, arms = false, from } = {}) => {
    there(); laid = null;
    const old = held()?.object ?? null;
    if (old) { seat.remove(old); old.position.set(0, 0, 0); }
    load = null; again = true;
    if (!object) return old;
    /* Caught out of the air: for whoever threw it, it has landed. */
    if (flight?.o === object) land();
    /* Without this a batch keeps the matrix of the place where it stood, and is measured and shown over there. */
    object.matrixAutoUpdate = true;
    object.removeFromParent(); object.position.set(0, 0, 0);
    if (arms) object.rotation.set(0, 0, 0);   /* it may have been lying flat or turning in flight on the last visit */
    object.updateMatrixWorld(true);
    box.setFromObject(object);
    if (box.isEmpty()) { box.min.set(-.15, 0, -.15); box.max.set(.15, .3, .15); }
    object.position.set(-(box.min.x + box.max.x) / 2, -box.min.y - sink, -(box.min.z + box.max.z) / 2 - back);
    seat.add(object);
    load = burden(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z, { weight, hold, sink, arms });
    if (arms) {
      object.position.y -= load.tall / 2;
      load.from = from;
    }
    load.object = object; load.how = { weight, hold, sink, back, arms };
    return old;
  };
  function rest() {
    const l = load, tip = model.crown(crown);
    seat.position.set(crown.x + l.x / S, crown.y + Math.max(0, l.y) / S, crown.z + l.z / S);
    seat.rotation.set(tip * .5 + l.z * TIP, 0, -l.x * TIP);
  }

  /* ---------- On the ground beside him ---------- */

  /* laid: what lies there, or is on its way down. rises: what is on its way up again: it hangs in his wings already, and comes from where it lay. */
  const HOP = .3, soft = k => k * k * (3 - 2 * k), over = new THREE.Matrix4(), size = new THREE.Vector3(); let laid = null, rises = null;
  a.lay = ({ x, y, z, yaw = 0, flat = false, lean = false, back = false }) => {
    const l = held(); if (!l || !scene) return false;
    there(); const o = l.object, own = o.quaternion.clone(), scale = o.scale.clone(); seat.updateWorldMatrix(true, false); scene.attach(o); load = null; again = true;
    const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(lean ? -.22 : flat || l.arms ? -Math.PI / 2 : 0, yaw, 0, 'YXZ')), p1 = new THREE.Vector3(x, y, z); if (!lean && (flat || l.arms)) p1.add(new THREE.Vector3(0, -l.tall / 2, l.depth / 2 + .012).applyQuaternion(q1));
    /* 27/12/2026. With nowhere for a plate on the ground, sling it across his
       back. This joint follows his torso all the way down and back up. */
    if (back) {
      model.joints.torso.attach(o); p1.set(0, -.2, -.82); q1.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    }
    laid = { o, own, scale, back, how: l.how, t: 0, p0: o.position.clone(), q0: o.quaternion.clone(), p1, q1 }; return true;
  };
  a.settle = dt => {
    if (!laid || laid.t === 1) return false;
    const { o, p0, p1, q0, q1 } = laid, k = soft(laid.t = Math.min(1, laid.t + dt / HOP)); o.position.lerpVectors(p0, p1, k); if (laid.back) o.position.x -= 1.25 * Math.sin(Math.PI * k); o.position.y += .5 * k * (1 - k); o.quaternion.slerpQuaternions(q0, q1, k); return true;
  };
  a.lift = () => {
    const l = laid; if (!l) return; laid = null; if (l.o.parent !== (l.back ? model.joints.torso : scene)) return;   /* the place has taken it back meanwhile */
    l.o.updateWorldMatrix(true, false); const from = l.o.matrixWorld.clone(); l.o.quaternion.copy(l.own); l.o.scale.copy(l.scale); a.carry(l.o, l.how); rises = { o: l.o, from, t: 0, p: l.o.position.clone(), q: l.o.quaternion.clone() };
  };
  /** What is on its way up is there at once. */
  function there() { if (!rises) return; const { o, p, q } = rises; rises = null; if (o.parent === seat) { o.position.copy(p); o.quaternion.copy(q); } }
  function rise(dt) {
    const r = rises; if (r.o.parent !== seat || (r.t += dt / HOP) >= 1) return there();
    const k = soft(r.t); seat.updateWorldMatrix(true, false); over.copy(seat.matrixWorld).invert().multiply(r.from).decompose(r.o.position, r.o.quaternion, size); r.o.position.lerp(r.p, k); r.o.quaternion.slerp(r.q, k);
  }

  /* ---------- Through the air ---------- */

  a.launch = (m, to, done) => {
    there(); const l = held(), b = m.body;
    if (!l || !scene) return done?.(null);
    land();
    load = null; again = true;
    seat.updateWorldMatrix(true, false);
    const o = l.object, e = seat.matrixWorld.elements, half = l.tall / 2, y0 = l.arms ? e[13] : e[13] - l.sink + half;
    to ??= { x: b.x + Math.sin(m.yaw) * THROW, y: b.ground, z: b.z + Math.cos(m.yaw) * THROW };
    /* It turns over about its middle, so that is the point that flies. */
    pivot.position.set(e[12], y0, e[14]); pivot.rotation.set(0, m.yaw, 0);
    scene.add(pivot); pivot.add(o);
    if (!l.arms) o.position.y += l.sink - half;
    if (l.arms && to.stick) {
      /* Start in the exact pose of the last grip, and turn once about the board's middle. */
      seat.getWorldQuaternion(pivot.quaternion);
      flight = { o, done, scene, stick: true, t: 0, secs: .78, x0: e[12], y0, z0: e[14], x1: to.x, y1: to.y + half, z1: to.z,
        high: .48, turns: 1, pitch: pivot.rotation.x, yaw: pivot.rotation.y < 0 ? pivot.rotation.y + 2 * Math.PI : pivot.rotation.y };
      return;
    }
    const far = Math.hypot(to.x - e[12], to.z - e[14]), secs = Math.max(.4, Math.min(1.1, .32 + far * .09));
    flight = { o, done, scene, half, t: 0, secs, x0: e[12], y0, z0: e[14], x1: to.x, y1: (to.y ?? b.ground) + half, z1: to.z, high: FALL * secs * secs / 8, turns: far > 1.5 ? 1 : 0, down: false };
  };
  function fly(m, dt) {
    const f = flight, u = (f.t += dt) / f.secs, v = (f.t - f.secs) / BOUNCE;
    if (u < 1) {
      pivot.position.set(f.x0 + (f.x1 - f.x0) * u, f.y0 + (f.y1 - f.y0) * u + 4 * f.high * u * (1 - u), f.z0 + (f.z1 - f.z0) * u);
      pivot.rotation.x = u * f.turns * Math.PI * 2;
      if (f.stick) {
        /* Leave space in front of the clock for the far rim to come round. */
        pivot.position.z += 4 * .42 * u * (1 - u);
        pivot.rotation.x += (1 - u) * f.pitch;
        pivot.rotation.y = Math.PI + (f.yaw - Math.PI) * (1 - u);
      }
    } else if (f.stick) { watching = .42; land(); }
    else if (v < 1) {
      if (!f.down) { f.down = true; m.events.push({ type: 'drop', x: f.x1, z: f.z1 }); }
      pivot.position.set(f.x1, f.y1 + .5 * f.high * v * (1 - v), f.z1);
      pivot.rotation.x = 0;
    } else land();
  }
  /* Where it was going, at once. */
  function land() {
    const f = flight;
    if (!f) return;
    flight = null;
    pivot.position.set(f.x1, f.y1, f.z1); pivot.rotation.x = 0;
    if (f.stick) pivot.rotation.y = Math.PI;
    /* Taken out of the air meanwhile, it stays where they put it. */
    if (f.o.parent === pivot) f.scene.attach(f.o);
    f.scene.remove(pivot);
    f.done?.(f.o);
  }

  /* ---------- Every frame ---------- */

  /* A motor that it does not follow any more will never be driven again, and whoever waits for it has to hear that. */
  a.follow = m => {
    const old = last;
    if (m === old) return;
    last = m; watching = 0;
    if (old !== null) quit(old);
  };
  a.enter = s => { a.follow(null); land(); there(); if (laid?.back || laid?.o.parent === scene) laid.o.removeFromParent(); laid = null; scene = s; s.add(model.root, shadow); };
  /** light: 0 in deep shade, 1 in the sun. */
  a.show = (m, dt, lit = 1) => {
    const b = m.body, x = b.x + m.soft.x, y = b.y + m.soft.y, z = b.z + m.soft.z;
    if (worn !== !!m.whistle) {
      worn = !!m.whistle; model.whistle(worn); again = true;
      catchAt = worn && last === m && look ? 10 : 0;
    }
    a.follow(m);
    since += dt; watching = Math.max(0, watching - dt);
    if (scarfed !== scarf()) { scarfed = !scarfed; model.scarf(scarfed); again = true; if (scarfed) jolt = JOLT.length; }
    if (m.fresh || again || load?.from && load.from.pose !== load.pose) {
      if (held()) {
        if (load.from?.pose >= 8) load.from = null;
        sway(load, m, since);
      }
      const q = figure(m, load?.arms ? null : load), give = m.fresh && jolt > 0 ? JOLT[--jolt] : 0, d = m.doing, now = d ? d.name : m.act;
      /* The first pose of a new act is halfway from the last one. A blow and a spell do not wait, and a blow shows white. */
      const sudden = now === 'hurt' || now === 'frozen';
      flash = now === 'hurt' && look !== 'hurt' ? 2 : Math.max(0, flash - 1);
      shown = now !== look && shown && !sudden ? blend(shown, q, .5) : q;
      if (worn) {
        if (look === 'run' && now === 'idle') settle = 6;
        if (now !== 'idle') settle = 0;
        if (settle) shown.sway = [0, -.025, -.06, 0, .08, .125][--settle];
        if (catchAt) {
          const i = 10 - catchAt--, dip = [.18, .07, 0][Math.min(2, i)];
          shown.hips -= dip; shown.squash -= .5 * dip;
          shown.headY = 0; shown.headX = [6, 22, 38, 42, 42, 39, 26, 6, -8, 0][i];
          shown.bounce = [.02, .13, .07, .01, .04, 0][Math.min(5, i)];
        }
      }
      look = now;
      if (give) shown = { ...shown, hips: shown.hips - give, squash: shown.squash * (1 - give * .6), lean: shown.lean + give * 60, headX: shown.headX + give * 70 };
      if (load?.arms || flight?.stick || watching) shown = brace(shown, m, load, flight?.stick ? flight.t : Infinity);
      model.slung = !!m.slung; model.strike(shown);
      lift = shown.air * S;
      if (load?.arms) { grip(model, seat, shown, m, load); load.pose = load.from?.pose; }
      else if (load) rest();
      m.fresh = again = false; since = 0; a.strikes++;
    }
    model.root.position.set(x, y + lift, z);
    model.root.rotation.y = m.yaw; model.root.rotation.z = m.bank ?? 0;
    clear(model.root, m, load, by, dt);
    const floor = b.under ?? b.ground, up = Math.max(0, y + lift - floor);   /* under: he sits on something that is smaller than his shadow */
    shadow.position.set(model.root.position.x, floor + .015, model.root.position.z);
    shadow.scale.setScalar(1 - Math.min(.5, up * .45));
    light += (lit - light) * Math.min(1, dt * 8);
    /* White for the two poses after a blow, and cold for as long as something holds it. */
    const glow = flash > 0 ? 1.7 : 1, cold = look === 'frozen' ? 1 : 0;
    tone.setRGB((.62 + .38 * light) * glow * (1 - .2 * cold), (.64 + .36 * light) * glow, (.76 + .24 * light) * glow * (1 + .22 * cold));
    if (flight) fly(m, dt); if (rises) rise(dt); if (laid) a.settle(dt);
  };
  a.hide = hidden => { model.root.visible = !hidden; };
  /* The shape is the same for all of them, only the picture on it is another. */
  a.paint = style => {
    const other = pigeon(style), mine = model.body.material;
    mine.map.dispose(); mine.map = other.body.material.map;
    for (const o of [other.body, other.line]) { o.geometry.dispose(); o.material.dispose(); }
    other.body.skeleton.dispose();
  };
  a.free = () => {
    a.follow(null); model.root.removeFromParent(); shadow.removeFromParent(); model.body.skeleton.dispose();
    for (const o of [model.body, model.line, shadow]) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }
  };
  return a;
}
