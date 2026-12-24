/* The machine that writes a machine as a word (docs/places/tower.md, 6.1): a slate with the table of M, a desk with one key for each line, engraved on it
   which sign becomes which, and over the desk the ribbon that comes out. 6 m wide: the slate on the left, the keys in the middle, the ribbon above them.
   The booth around it, the pipe that goes up and the lever are not in here (the lever: lever.js).

     const punch = createPunch(game, { id: 'punch', at: { x, y, z }, face, machine, name: 'Α', on });
     scene.add(punch.group);  world.solids.push(...punch.solids);  spots: [...punch.spots, …]  punch.update(dt, time)
       at       the floor under the middle of the desk. The slate stands 2.1 m to the left of it. face: where it looks, 0 south
       machine  as in src/theory/turing.js. What comes out is code(machine) of tapes.js
       on       press(i, order)   the key of line i was pressed, its piece is out. order: [i…] so far        again(i)   it was pressed before
     punch.press(i)     as if E was pressed on that key          punch.order   [i…]     punch.done    all of them are out     punch.busy  one is on its way
     punch.load(order)  the pieces that are out already, at once (from game.mem)        punch.crown(yes)   ⟨⟨Α⟩⟩ is written over the ribbon
     punch.hint(true | i | null)   the keys that are still to be pressed blink, or only this one
     await punch.send({ to: { x, y, z } })    a copy of the ribbon rolls up and leaves for there (the mouth of the pipe). The ribbon stays
     It is 3.25 high with its crown.
     punch.where('table' | 'ribbon' | i)      punch.frame   for game.frame() */
import { C, INK, PIECES, THREE, away, bar, ease, moving, pulse, rounded, sheet, stand, thing } from './tools.js';
import { code, rule } from './tapes.js';
import { loft } from '../../../engine/shapes.js';

const TX = -2.1, TW = 2.05, ROW = .37, RY = 2.78, RX = -.98, RW = 3.9, RH = .34, SLOW = 1.5;   /* the slate, the ribbon, seconds a line needs to become a piece */

export function createPunch(game, { id = 'punch', at, face = 0, machine, name = 'Α', silent = false, on = {} } = {}) {
  const S = stand(at, face), { group } = S, made = code(machine), n = machine.moves.length, pitch = Math.min(.58, 1.75 / n), pw = Math.min(1.5, RW / n) - .015;
  const near = new THREE.Group(); group.add(near);   /* what is written: from far only the desk is drawn */
  group.name = `punch ${id}`;
  const TY = 2.5, noise = (what, o) => { if (!silent) game.sound?.(what, { x: at.x, z: at.z, ...o }); }, tall = .5 + n * ROW + .1;

  /* ---------- Desk, slate, the rod for the ribbon ---------- */
  const keyX = i => (i - (n - 1) / 2) * pitch;
  group.add(thing([
    [bar(-.98, .98, 0, .1, -.55, .3, 'y'), C.dark], [bar(-.9, .9, .1, .82, -.5, .22, 'yY'), C.steel], [bar(-1, 1, .82, .92, -.56, .32), C.brass],
    [bar(-1, 1, .92, 2.4, -.56, -.3), C.steel], [bar(-1.03, 1.03, 2.4, 2.48, -.6, -.24), C.brass], [bar(-.6, .6, 2.48, 2.54, -.5, -.36), C.iron],
    [bar(RX - .06, RX + RW + .06, RY + RH / 2 + .02, RY + RH / 2 + .07, -.42, -.37), C.brass], [bar(RX - .06, RX - .01, 2.48, RY + RH / 2 + .05, -.42, -.37), C.brass], [bar(RX + RW + .01, RX + RW + .07, 0, RY + RH / 2 + .07, -.43, -.36, 'y'), C.brass],
    [bar(TX - TW / 2 - .06, TX + TW / 2 + .06, TY - tall - .06, TY + .06, -.36, -.3), C.wood], ...[-1, 1].map(k => [bar(TX + k * .85 - .05, TX + k * .85 + .05, 0, TY - tall, -.37, -.29, 'yY'), C.wood])
  ]));
  const lineY = i => TY - .5 - ROW * (i + .5);
  let lit = null;   /* the line whose piece comes out just now */
  const slate = sheet(game, near, { at: { x: TX, y: TY - tall / 2, z: -.3 }, w: TW, h: tall, ground: C.slate, ink: C.cream, draw: () => {} });
  const table = () => slate.draw(p => {
    p.text(`Μηχανή ${name}`, TW / 2, .26, { size: .34, ink: C.cream });
    machine.moves.forEach((m, i) => {
      const y = .5 + ROW * (i + .5), hot = lit === i;
      p.box(.08, y - ROW / 2 + .02, TW - .16, ROW - .04, { line: 0, fill: hot ? PIECES[i % PIECES.length] : '#363d68' });
      p.box(.08, y - ROW / 2 + .02, .27, ROW - .04, { line: 0, fill: PIECES[i % PIECES.length] }); p.text(String(i + 1), .215, y, { size: .28, ink: INK });
      rounded(p, rule(m), .42 + (TW - .54) / 2, y, { size: .3, wide: TW - .56, ink: hot ? INK : C.cream });
    });
  });
  /* Which sign becomes which. The four that went into the piece that came out last are lit. */
  const all = [...Object.entries(made.states), ...Object.entries(made.symbols)], per = Math.ceil(all.length / 2), cw = 1.86 / per, ch = .43, label = sheet(game, near, { at: { x: 0, y: 1.9, z: -.3 }, w: 1.9, h: .92, fine: 200, ground: C.cream, draw: () => {} });
  let used = null;
  const codes = () => label.draw(p => all.forEach(([sign, c], j) => {
    const x = .02 + (j % per) * cw, y = .03 + Math.floor(j / per) * ch, hot = used !== null && made.parts[used].includes(c);
    p.box(x + .01, y + .01, cw - .02, ch - .02, { line: .012, ink: '#c9b27a', fill: hot ? PIECES[used % PIECES.length] : C.cream });
    p.text(`${sign}: ${c}`, x + cw / 2, y + ch / 2, { size: .215, wide: cw - .05 });
  }));
  table(); codes();

  /* ---------- Keys ---------- */
  const keys = machine.moves.map((m, i) => {
    sheet(game, near, { at: { x: keyX(i), y: 1.17, z: -.3 }, w: .3, h: .3, ground: PIECES[i % PIECES.length], text: String(i + 1) });
    const g = moving([[loft([[0, .17], [.05, .19], [.12, .19], [.15, .15]], 10), PIECES[i % PIECES.length]]]); g.position.set(keyX(i), .92, .06); group.add(g);
    const sign = sheet(game, g, { at: { x: 0, y: .15, z: 0 }, w: .24, h: .24, face: 'up', look: Math.PI, text: String(i + 1) });
    return { g, sign, down: 0 };
  });

  /* ---------- Pieces ---------- */
  const order = [], pieces = [], goes = [];   /* goes: copies on their way up the pipe */
  const slot = k => ({ x: RX + (pw + .015) * (k + .5), y: RY, z: -.33 });
  const face2 = (i, words) => p => { p.box(.012, .012, pw - .024, RH - .024, { line: .018 }); rounded(p, words, pw / 2, RH / 2, { size: RH * .8, wide: pw * .92 }); };
  function add(i, now) {
    const g = new THREE.Group(), to = slot(order.length), o = { i, g, to, t: now ? 1 : 0, coded: !!now, sign: null };
    o.sign = sheet(game, g, { at: { x: 0, y: 0, z: 0 }, w: pw, h: RH, fine: 200, ground: PIECES[i % PIECES.length], draw: face2(i, now ? made.pieces[i] : rule(machine.moves[i])) });
    near.add(g); order.push(i); pieces.push(o); place(o);
  }
  const soft = t => t * t * (3 - 2 * t);
  function place(o) {
    const k = soft(Math.min(1, o.t / .6)), turn = Math.max(0, (o.t - .6) / .4);
    o.g.position.set(TX + .2 + (o.to.x - TX - .2) * k, lineY(o.i) + (o.to.y - lineY(o.i)) * k + Math.sin(k * Math.PI) * .25, -.24 + (o.to.z + .24) * k + Math.sin(k * Math.PI) * .3);
    o.g.scale.set(1, turn && turn < 1 ? Math.max(.03, Math.abs(Math.cos(turn * Math.PI))) : 1, 1);
    if (!o.coded && turn >= .5) { o.coded = true; o.sign.draw(face2(o.i, made.pieces[o.i])); used = o.i; codes(); noise('flip'); }
  }
  let crown = null, hint = null;
  function press(i) {
    if (order.includes(i)) { keys[i].down = .5; noise('stuck'); on.again?.(i); return false; }
    if (!machine.moves[i] || pieces.some(o => o.t < 1)) return false;
    keys[i].down = 1; lit = i; table(); noise('tear'); add(i);
    pieces.at(-1).tell = true;
    return true;
  }
  const punch = {
    group, solids: [S.solid(0, -.13, 2, .86, 2.4), S.solid(TX, -.33, TW, .16, TY), S.solid(RX + RW + .04, -.4, .1, .1, 3)],
    spots: machine.moves.map((m, i) => { const p = S.world(keyX(i), 0, .3); return { id: `${id}-${i}`, x: p.x, z: p.z, y: at.y ?? 0, w: .2, d: .2, reach: 1, peck: true, verb: 'Πάτα', title: `Πλήκτρο της γραμμής ${i + 1}`, when: () => !order.includes(i) && pieces.every(o => o.t >= 1), do: () => { press(i); } }; }),
    press, code: made, get order() { return [...order]; }, get done() { return order.length === n && pieces.every(o => o.t >= 1); }, get busy() { return pieces.some(o => o.t < 1) || goes.length > 0; },
    load(list = []) { for (const o of pieces.splice(0)) { o.sign.remove(); o.g.removeFromParent(); } order.length = 0; lit = null; used = null; for (const i of list) if (machine.moves[i] && !order.includes(i)) add(i, true); table(); codes(); return punch; },
    crown(yes = true) { crown ??= sheet(game, near, { at: { x: RX + RW / 2, y: RY + RH / 2 + .32, z: -.36 }, w: 1.1, h: .42, ground: C.white, draw: p => { p.box(.015, .015, 1.07, .39, { line: .025 }); p.text(`⟨⟨${name}⟩⟩`, .55, .21, { size: .36 }); } }); crown.show(yes); return punch; },
    hint(what = true) { hint = what === false ? null : what; return punch; },
    send({ to } = {}) {
      const g = new THREE.Group(), s = Math.sin(face), c = Math.cos(face), dx = (to?.x ?? at.x) - at.x, dz = (to?.z ?? at.z) - at.z, end = { x: dx * c - dz * s, y: (to?.y ?? 3) - (at.y ?? 0), z: dx * s + dz * c };
      const signs = pieces.map(o => sheet(game, g, { at: { x: o.to.x - RX - RW / 2, y: 0, z: 0 }, w: pw, h: RH, ground: PIECES[o.i % PIECES.length], draw: face2(o.i, made.pieces[o.i]) }));
      group.add(g); noise('reel');
      return new Promise(ok => goes.push({ g, signs, end, t: 0, ok }));
    },
    where(what) { return typeof what === 'number' ? S.world(keyX(what), 1.05, .06) : what === 'table' ? S.world(TX, TY + .3, -.3) : what === 'ribbon' ? S.world(RX + RW / 2, RY + .5, -.3) : S.world(0, 2.7, -.3); },
    get frame() { const c = S.world(-.1, 0, 0); return { yaw: face + Math.PI, pitch: .24, reach: 5, across: 6.6, about: { x: c.x, z: c.z, k: .6 } }; },
    update(dt, time, who = game.hero) {
      near.visible = away(who, at) < 26;
      for (const o of pieces) if (o.t < 1) { o.t = Math.min(1, o.t + dt / SLOW); place(o); if (o.t === 1 && o.tell) { o.tell = false; lit = null; table(); noise('lay-a'); on.press?.(o.i, [...order]); } }
      keys.forEach((k, i) => {
        k.down = ease(k.down, 0, dt, 6); const out = order.includes(i), want = !out && (hint === true || hint === i), b = want ? pulse(time) : 0;
        k.g.position.y = .92 - .1 * Math.min(1, k.down * 1.6) - (out ? .07 : 0); k.g.scale.setScalar(1 + .12 * b); k.sign.tint('#ffffff');
      });
      for (const o of [...goes]) {
        o.t = Math.min(1, o.t + dt / 1.3); const k = soft(o.t), z = 1 - .93 * k;
        o.g.position.set(RX + RW / 2 + (o.end.x - RX - RW / 2) * k, RY + (o.end.y - RY) * k + Math.sin(k * Math.PI) * .3, -.3 + (o.end.z + .3) * k + Math.sin(k * Math.PI) * .5); o.g.scale.set(z, Math.max(.2, z), 1); o.g.rotation.z = -k * 1.4;
        if (o.t === 1) { goes.splice(goes.indexOf(o), 1); for (const s of o.signs) s.remove(); o.g.removeFromParent(); o.ok(); }
      }
    }
  };
  return punch;
}
