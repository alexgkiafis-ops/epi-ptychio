/* After the lens moves, project the pigeon and each actor into the actual window.
   A test placement or a cut (one metre or .3 radians in one frame) starts a new shot.
   Actors in view in both frames can move half a metre. Those below ground are off stage.
   A free walk must keep part of him in view, allowing .9 s for the camera to travel.
   An insert may show the subject until he moves. Eight metres from leaving a machine
   or a talk he must have his own lens again. A drawing itself can be wider than that.
   Each line must belong to this task. A new task card waits until the reading ends.
   Count a second hearing from the same speaker within 30 seconds, except for another
   request or attempt. E must dismiss the line that was there. */
import { Quaternion, Vector3 } from 'three';
export function picture(g, fail, tracks) {
  const { game, hero, actors } = g, { camera } = game.view, point = new Vector3(), eye = new Vector3();
  const shown = (x, y, z) => {
    point.set(x, y, z).project(camera);
    return Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1;
  };
  const floors = Object.values(g.probe?.F ?? {}).filter(f => typeof f?.inside === 'function');
  const last = new Map(), heard = new Map(), turn = new Quaternion(), requests = new Map();
  let shot, out = 0, attempt = 0, action, pressed, open, topic;
  return {
    reset() { last.clear(); heard.clear(); shot = pressed = open = null; out = 0; },
    act(id) { action = id; requests.set(id, ++attempt); },
    wrong() { action = null; attempt++; },
    say(by, text, n, task) {
      topic = task;
      if (task != null && task !== (g.place.task?.() ?? game.name)) fail('expired task ' + task + ' ' + text);
      const speaker = by?.id ?? by?.name ?? by, key = speaker + '\n' + text, old = heard.get(key);
      const asked = old && (requests.get(speaker) > old.attempt || attempt > old.attempt && (!action || action === old.action));
      if (old && game.time - old.time < 30 && !asked) fail('repeated ' + text);
      heard.set(key, { time: game.time, attempt, action }); open = n;
    },
    next() { pressed = open; },
    hush() { open = null; },
    frame(dt, free, fixed) {
      if (game.stage.reading && game.asked && !g.sheet) fail('goal while reading');
      if (open && topic != null && topic !== (g.place.task?.() ?? game.name)) fail('still speaking about ' + topic + ' ' + g.talking?.text);
      if (pressed && open === pressed) fail('E did not close ' + g.talking?.text);
      pressed = null;
      const { x, y, z } = hero, q = camera.quaternion;
      const dark = g.probe?.all?.some(t => t.trial?.probe?.state?.dark);   /* inside the clock of the bakery one sees nothing at all */
      if (eye.distanceTo(camera.position) > 1 || turn.angleTo(q) > .3) last.clear();
      eye.copy(camera.position); turn.copy(q);
      for (const a of actors) {
        const { root } = a.model, p = root.position, old = last.get(a);
        if (dark || !root.visible || a.away || p.y + (a.tall ?? 2) < (g.place.world.floor ?? 0) || !shown(p.x, p.y + .8, p.z)) { last.delete(a); continue; }
        if (old && old.distanceTo(p) > .5) fail('jump ' + a.id + ' ' + old.distanceTo(p).toFixed(1));
        if (old) old.copy(p); else last.set(a, p.clone());
      }
      /* An insert can show the thing they discuss until he starts walking.
         Allow the lens its travel time. A long drawing can itself exceed 8 m. */
      const walking = game.motor.speed > .2, insert = fixed || game.stage.playing || g.talking;
      const visible = shown(x, y + .8, z) || shown(x, y + 1.4, z) || shown(x, y + .1, z);
      out = free && !visible && camera.zoom < 1.02 && (walking || out || !insert) ? out + dt : 0;   /* through a telescope one sees only what it is turned to */
      if (out > .9) fail('out of picture');
      if (!free || !fixed || tracks.some(t => t.beside(x, z) < .85) || floors.some(f => f.inside(x, z))) shot = null;
      else if (fixed !== shot?.fixed) shot = { x, z, fixed };
      else if (Math.hypot(x - shot.x, z - shot.z) > 8) fail('left lens behind');
    }
  };
}
