/* The stack of a stack machine as a thing that stands on the ground (docs/places/mountain.md): two iron rods on a base, open at the top, and weights that are threaded on both of them. So one
   sees that they go in and come out only up there. Every weight has its symbol on its sides, and the one on top also on its lid, large, for whoever looks down on the whole machine: the machine
   sees no other either. It does what it is told, and has no opinion.

     const pile = createPile(game, { id: 'hoist', x, z, y: 0, face, most: 8, silent });   scene.add(pile.group), world.solids.push(...pile.solids), pile.update(dt, time)
       face    where it looks, 0 south, π/2 east. It takes 1.5 × 1.2 m and is most × .45 m high and half a metre more      name   on its foot, 'Στοίβα' if not told
     pile.push('a')            a weight comes in at the top. false: it is full       pile.pop()   the one on top goes out → its symbol, or null. It may come back while it is still in the air
     pile.set(['a', 'a'])      from the bottom to the top, at once                    pile.items   the same list      pile.top   the symbol on top, or null
     pile.blink(true | false)  its weights blink: they should not be there any more   pile.shake()  it was asked for a weight and has none
     pile.hint(true)           all of it blinks: «κοίτα τη στοίβα»                    pile.show(false)   it is not there
     pile.hurry()              whatever moves is there at once                        pile.where   { x, y, z } over it, for the arrow of a goal, .topAt of its top weight
     Sounds, unless silent: 'push' when a weight has landed (a thud), 'pop' when one goes out (the same, higher), 'stuck' from the coast for shake()
   Another pile may stand in its place, of true things: the sacks of the station. createStacker(…, { pile }) moves it by nothing but push pop set items blink shake hint hurry where. What it
   has to keep: items is right as soon as push(), pop() or set() is over, also while the thing is still on its way, and push() gives false only if there is no room. push(symbol, { back })
   and pop({ back }): back is true when a letter is taken back, and then the thing goes to where it had come from, a sack onto the train and not into the wagonette. where is there from the
   beginning: the picture of the machine is made with it */
import { C, THREE, bar, ease, knob, moving, pulse, sheet, stand, thing } from './tools.js';

const H = .45, W = .96, D = .9, FOOT = .32;   /* a weight: how high it is, wide and deep. The base */
const ROD = { x: .62, z: -.33, r: .045 }, EAR = .13;   /* behind the letters for whoever reads the machine from the front and from above */

export function createPile(game, { id = 'pile', x = 0, y = 0, z = 0, face = 0, most = 8, name = 'Στοίβα', silent = false } = {}) {
  const S = stand({ x, y, z }, face), { group } = S, tall = FOOT + most * H, noise = (what, o) => { if (!silent) game.sound?.(what, { x, z, ...o }); };
  group.name = `pile ${id}`;
  const guide = moving([
    [bar(-.72, .72, 0, FOOT - .05, -.58, .56, 'y'), C.steel], [bar(-.66, .66, FOOT - .05, FOOT, -.52, .5, 'y'), C.brass],
    ...[-1, 1].flatMap(a => [[bar(a * ROD.x - ROD.r, a * ROD.x + ROD.r, FOOT, tall + .3, ROD.z - ROD.r, ROD.z + ROD.r, 'y'), C.iron], [knob(a * ROD.x, tall + .36, ROD.z, .1), C.brass]])
  ]);
  group.add(guide);
  sheet(game, group, { at: { x: 0, y: FOOT / 2 - .02, z: .56 }, w: 1.2, h: .25, ground: C.cream, draw: p => p.text(name, .6, .125, { size: .24, wide: 1.1 }) });

  /* ---------- Weights ---------- */
  const lying = [], leaving = [], spare = [];   /* spare: they have been here, and the next one with the same symbol is one of them */
  const h = H - .03, body = thing([[bar(-W / 2, W / 2, 0, h, -D / 2, D / 2), '#c99a4a'], ...[-1, 1].map(a => [bar(...[a * W / 2, a * (ROD.x + EAR)].sort((p, q) => p - q), h * .3, h * .7, ROD.z - EAR, ROD.z + EAR), '#a87a30'])]);
  let blink = false, hint = false, shake = 0, seen = true;
  function cast(sign) {
    const g = new THREE.Group(), paper = { on: g, ground: '#f0cf86', fine: 130, ink: '#1c1208' }, label = (face, x, z, w) => game.writing({ ...paper, face, at: { x, y: h / 2, z }, w: w - .06, h: h - .06, text: sign }); g.add(body.clone());
    const lid = game.writing({ ...paper, face: 'up', look: Math.PI, at: { x: 0, y: h, z: 0 }, w: W - .06, h: D - .06, draw: p => p.text(sign, (W - .06) / 2, (D - .06) / 2, { size: .95 }) });
    return { sign, g, lid, signs: [label(0, 0, D / 2, W), label(Math.PI / 2, W / 2, .12, D - .3), label(-Math.PI / 2, -W / 2, .12, D - .3), lid], tint: '' };
  }
  function weight(sign) { const i = spare.findIndex(o => o.sign === sign), o = i < 0 ? cast(sign) : spare.splice(i, 1)[0]; group.add(o.g); return Object.assign(o, { y: 0, k: 1, fall: null }); }
  const away = o => { o.g.removeFromParent(); spare.push(o); }, seat = i => FOOT + i * H;
  const place = o => { o.g.position.y = o.y; o.g.scale.setScalar(Math.max(.02, o.k)); };

  const pile = {
    group, solids: [S.solid(0, 0, 1.44, 1.16, tall)],
    get items() { return lying.map(o => o.sign); }, get top() { return lying.at(-1)?.sign ?? null; }, get full() { return lying.length >= most; },
    push(sign) {
      if (lying.length >= most) { pile.shake(); return false; }
      const o = leaving.at(-1)?.sign === sign ? leaving.pop() : Object.assign(weight(sign), { y: Math.max(tall + .1, (lying.at(-1)?.y ?? 0) + H) });   /* above one that is still falling */
      o.k = 1; o.fall = 0; lying.push(o); place(o);
      return true;
    },
    pop() { const o = lying.pop(); if (!o) { pile.shake(); return null; } leaving.push(o); noise('pop'); return o.sign; },
    set(list) { for (const o of [...lying.splice(0), ...leaving.splice(0)]) away(o); for (const s of [...list].slice(0, most)) { const o = weight(s); o.y = seat(lying.length); o.fall = null; lying.push(o); place(o); } return pile; },
    blink(yes = true) { blink = !!yes; return pile; }, hint(yes = true) { hint = !!yes; return pile; }, shake() { shake = 1; noise('stuck'); return pile; },
    show(yes = true) { seen = !!yes; group.visible = seen; return pile; },
    hurry() { lying.forEach((o, i) => { o.y = seat(i); o.fall = null; place(o); }); for (const o of leaving.splice(0)) away(o); return pile; },
    where: S.world(0, tall + .7, 0), get topAt() { return S.world(0, seat(Math.max(0, lying.length - 1)) + H / 2, 0); },
    update(dt, time) {
      shake = Math.max(0, shake - dt * 1.8);
      guide.rotation.z = Math.sin(shake * 24) * .035 * shake; guide.scale.setScalar(1 + (hint ? .05 * pulse(time) : 0));
      lying.forEach((o, i) => {
        const to = seat(i);
        if (o.fall !== null) { o.fall += dt * 16; o.y -= o.fall * dt; if (o.y <= to) { o.y = to; o.fall = null; noise('push'); } place(o); } else if (o.y !== to) { o.y = to; place(o); }
        const top = i === lying.length - 1; o.lid.show(top);
        const tint = blink ? pulse(time) > .5 ? C.bad : '#ffffff' : top ? '#ffffff' : '#d9c7a4';
        if (tint !== o.tint) { o.tint = tint; for (const s of o.signs) s.tint(tint); }
      });
      for (const o of [...leaving]) { o.y += dt * 7; if (o.y > tall) o.k = ease(o.k, 0, dt, 11); place(o); if (o.k < .05) { away(o); leaving.splice(leaving.indexOf(o), 1); } }
    }
  };
  return pile;
}
