/* The stack of a stack machine as a thing that stands on the ground (docs/places/mountain.md, 1 and 5): an iron guide, open at the top, with weights that go
   in and come out only there. Every weight has its symbol on its four sides. It does what it is told, and has no opinion.

     const pile = createPile(game, { id: 'hoist', x, z, y: 0, face, most: 8, silent });   scene.add(pile.group), world.solids.push(...pile.solids), pile.update(dt, time)
       face    where it looks, 0 south, π/2 east. It takes .8 × .8 m and is most × .45 m high and a little more      name   on its foot, 'Στοίβα' if not told
     pile.push('a')            a weight comes in at the top. false: it is full       pile.pop()   the one on top goes out → its symbol, or null. It may come back while it is still in the air
     pile.set(['a', 'a'])      from the bottom to the top, at once                    pile.items   the same list      pile.top   the symbol on top, or null
     pile.blink(true | false)  its weights blink: they should not be there any more   pile.shake()  it was asked for a weight and has none
     pile.hint(true)           the whole guide blinks: «κοίτα τη στοίβα»              pile.show(false)   it is not there
     pile.hurry()              whatever moves is there at once                        pile.where   { x, y, z } over it, for the arrow of a goal, .topAt of its top weight
     Sounds, unless silent: 'push' and 'pop' (a thud, and the same higher), 'stuck' from the coast for shake()
   Another pile may stand in its place, of true things: the sacks of the station. createStacker(…, { pile }) moves it by nothing but push pop set items blink shake hint hurry where. What it
   has to keep: items is right as soon as push(), pop() or set() is over, also while the thing is still on its way, and push() gives false only if there is no room. push(symbol, { back })
   and pop({ back }): back is true when a letter is taken back, and then the thing goes to where it had come from, a sack onto the train and not into the wagonette */
import { C, THREE, bar, ease, moving, pulse, sheet, stand, thing } from './tools.js';

const H = .45, W = .6, FOOT = .32, HALF = .4;   /* a weight, how wide it is, the foot of the guide, half of its side */

export function createPile(game, { id = 'pile', x = 0, y = 0, z = 0, face = 0, most = 8, name = 'Στοίβα', silent = false } = {}) {
  const S = stand({ x, y, z }, face), { group } = S, tall = FOOT + most * H, noise = (what, o) => { if (!silent) game.sound?.(what, { x, z, ...o }); };
  group.name = `pile ${id}`;
  /* Four posts, open in front and at the sides, and nothing on top: one sees that a weight can only go in and out there. */
  const guide = moving([
    [bar(-HALF - .08, HALF + .08, 0, FOOT - .04, -HALF - .08, HALF + .08, 'y'), C.steel], [bar(-HALF, HALF, FOOT - .04, FOOT, -HALF, HALF, 'y'), C.brass],
    ...[-1, 1].flatMap(a => [-1, 1].map(b => [bar(a * HALF - .035, a * HALF + .035, FOOT, tall + .22, b * HALF - .035, b * HALF + .035, 'y'), C.iron])),
    ...[-1, 1].flatMap(a => [[bar(-HALF, HALF, tall + .16, tall + .22, a * HALF - .03, a * HALF + .03), C.brass], [bar(a * HALF - .03, a * HALF + .03, tall + .16, tall + .22, -HALF, HALF), C.brass]])
  ]);
  group.add(guide);
  sheet(game, group, { at: { x: 0, y: FOOT / 2 - .02, z: HALF + .08 }, w: .86, h: .24, ground: C.cream, draw: p => p.text(name, .43, .12, { size: .23, wide: .8 }) });

  /* ---------- Weights ---------- */
  const lying = [], leaving = [];
  let blink = false, hint = false, shake = 0, seen = true;
  function weight(sign) {
    const g = new THREE.Group(), h = H - .03, signs = [];
    g.add(thing([[bar(-W / 2, W / 2, 0, h, -W / 2, W / 2), '#c99a4a']]));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; signs.push(game.writing({ on: g, face: a, at: { x: Math.sin(a) * W / 2, y: h / 2, z: Math.cos(a) * W / 2 }, w: W - .04, h: h - .04, ground: '#f0cf86', fine: 130, ink: '#1c1208', text: sign })); }
    /* From above, as one looks at a floor, only the one on top is read. */
    const lid = game.writing({ on: g, face: 'up', look: Math.PI, at: { x: 0, y: h, z: 0 }, w: W - .04, h: W - .04, ground: '#f0cf86', fine: 130, ink: '#1c1208', text: sign });
    signs.push(lid); group.add(g);
    return { sign, g, signs, lid, y: 0, k: 1, tint: '' };
  }
  const away = o => { for (const s of o.signs) s.remove(); o.g.removeFromParent(); }, seat = i => FOOT + i * H;
  const place = o => { o.g.position.y = o.y; o.g.scale.setScalar(Math.max(.02, o.k)); };

  const pile = {
    group, solids: [S.solid(0, 0, .96, .96, tall)],
    get items() { return lying.map(o => o.sign); }, get top() { return lying.at(-1)?.sign ?? null; }, get full() { return lying.length >= most; },
    push(sign) {
      if (lying.length >= most) { pile.shake(); return false; }
      const o = leaving.at(-1)?.sign === sign ? leaving.pop() : Object.assign(weight(sign), { y: Math.max(tall + .1, (lying.at(-1)?.y ?? 0) + H) });   /* above one that is still falling */
      o.k = 1; o.fall = 0; lying.push(o); place(o); noise('push', { delay: .16 });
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
        if (o.fall !== null) { o.fall += dt * 16; o.y -= o.fall * dt; if (o.y <= to) { o.y = to; o.fall = null; } place(o); } else if (o.y !== to) { o.y = to; place(o); }
        const top = i === lying.length - 1; o.lid.show(top);
        const tint = blink ? pulse(time) > .5 ? C.bad : '#ffffff' : top ? '#ffffff' : '#d9c7a4';
        if (tint !== o.tint) { o.tint = tint; for (const s of o.signs) s.tint(tint); }
      });
      for (const o of [...leaving]) { o.y += dt * 7; if (o.y > tall) o.k = ease(o.k, 0, dt, 11); place(o); if (o.k < .05) { away(o); leaving.splice(leaving.indexOf(o), 1); } }
    }
  };
  return pile;
}
