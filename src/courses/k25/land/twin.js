/* The board with two columns (docs/places/tower.md, 4): the same machine M′ tried out twice, on the left with an M that halts, on the right with one that
   does not. Under each heading the ribbon of that M, six words with a little lamp each, and at the bottom the answer to the question of somebody in the queue.

     const twin = createTwin(game, { id, at: { x, y, z }, face, left: { head, ribbon, name }, right: { … }, words: ['', 'a', …], question: 'Δέχεται κάποιο παλίνδρομο;' });
     scene.add(twin.group);  world.solids.push(...twin.solids);  twin.update(dt, time)
       at       the floor under its middle, on the wall. face: where it looks. up: how high its lower edge is, 1.75, so that a bench with its title fits in front of it. It is 4.7 wide and 3 high
       ribbon   a machine of src/theory/turing.js, or a list of strings. name: '⟨⟨Α⟩⟩', written before it. note: 'w = aa', beside it
     twin.set({ words, question, left, right })   other words for the next in the queue. Only what is told changes. Everything goes out
     await twin.show({ left: ['', 'a'], right: [] }, { left: true, right: false }, { fast })
                       which words M′ accepts ('' is ε) and what is answered. They light one by one, the left column first, then its answer, then the right one.
                       fast: () => s.skipped. A word that stays dark has a line through its lamp once its column is done
     twin.clear()      all lamps out        twin.ask(false)   the columns are covered: only the board
     twin.shown        { left, right } what is lit now, or null          twin.where('left' | 'right' | 'answer')     twin.frame   for game.frame(): a still picture
                       from 6.3 m in front of it, over the heads of whoever stands there */
import { C, PIECES, THREE, away, bar, fitted, lamp, rounded, sheet, stand, thing } from './tools.js';
import { code } from './tapes.js';

const W = 4.7, H = 3.05, COL = 2.14, X = 1.16;   /* the board, a column, and how far its middle is from the middle of the board */

export function createTwin(game, { id = 'twin', at, face = 0, up = 1.75, left = {}, right = {}, words = [], question = '', silent = false } = {}) {
  const S = stand(at, face), { group } = S, sides = { left, right }, cols = {}, Y = up + H;
  group.name = `twin ${id}`;
  group.add(thing([[bar(-W / 2, W / 2, up, Y, .02, .1), C.slate], [bar(-W / 2 - .07, W / 2 + .07, Y, Y + .08, 0, .17), C.brass], [bar(-W / 2 - .07, W / 2 + .07, up - .08, up, 0, .2), C.brass],
    ...[-W / 2 - .035, W / 2 + .035].map(x => [bar(x - .035, x + .035, up, Y, 0, .15), C.brass]), [bar(-.03, .03, up, Y - .02, .1, .14), C.brass],
    ...[-1.9, 1.9].map(x => [bar(x - .06, x + .06, 0, up - .08, 0, .12, 'yY'), C.wood])]));
  const noise = (name, o) => { if (!silent) game.sound?.(name, { x: at.x, z: at.z, ...o }); };
  let shown = null, asks = true, turn = 0;
  const asked = sheet(game, group, { at: { x: 0, y: up + .62, z: .145 }, w: W - .3, h: .3, ground: C.cream, draw: () => {} });

  for (const side of ['left', 'right']) {
    const g = new THREE.Group(); g.position.set(side === 'left' ? -X : X, 0, .1); group.add(g);
    cols[side] = { g, bits: [], lamps: new Map(), yes: lamp(game, g, { x: -.42, y: up + .25, z: .01, w: .78, h: .36, words: 'ΝΑΙ' }), no: lamp(game, g, { x: .42, y: up + .25, z: .01, w: .78, h: .36, words: 'ΟΧΙ', yes: false }) };
  }
  function paint(side) {
    const { g, bits, lamps } = cols[side], o = sides[side], add = w => { bits.push(w); return w; };
    for (const b of bits.splice(0)) b.remove();
    lamps.clear();
    add(sheet(game, g, { at: { x: 0, y: Y - .26, z: .005 }, w: COL, h: .42, ground: C.cream, draw: p => fitted(p, o.head ?? '', COL / 2, .21, { wide: COL - .1, high: .42, most: .23 }) }));
    /* The machine of this column: its lines under each other, as they hung on the punch side by side. */
    const list = Array.isArray(o.ribbon) ? o.ribbon : o.ribbon?.moves ? code(o.ribbon).pieces : [], h = .19, lead = o.name || o.note ? .56 : 0, wide = COL - lead;
    list.forEach((t, i) => add(sheet(game, g, { at: { x: lead / 2, y: Y - .6 - i * (h + .015), z: .005 }, w: wide, h, ground: PIECES[i % PIECES.length], draw: p => { p.box(.008, .008, wide - .016, h - .016, { line: .012 }); rounded(p, t, wide / 2, h / 2, { size: h * .95, wide: wide * .96 }); } })));
    if (lead) add(sheet(game, g, { at: { x: -COL / 2 + lead / 2 - .02, y: Y - .6 - (h + .015), z: .005 }, w: lead - .04, h: h * 3 + .03, ground: C.white, draw: p => { const w = (lead - .04) / 2, all = h * 3 + .03; if (o.name) p.text(o.name, w, o.note ? all * .3 : all / 2, { size: .27, wide: lead - .1 }); if (o.note) p.text(o.note, w, o.name ? all * .74 : all / 2, { size: .2, wide: lead - .08 }); } }));
    /* The words: three beside each other. */
    const cw = COL / 3, ch = .38;
    words.forEach((word, i) => {
      const c = i % 3, r = Math.floor(i / 3), l = { word, lit: false, crossed: false };
      l.sign = add(sheet(game, g, { at: { x: (c - 1) * cw, y: Y - 1.42 - r * (ch + .05), z: .005 }, w: cw - .05, h: ch, ground: '#3b4270', draw: () => {} }));
      l.draw = () => l.sign.draw(p => {
        const w = cw - .05;
        p.box(0, 0, w, ch, { line: 0, fill: l.lit ? C.hot : '#3b4270' });
        p.ring(.13, ch / 2, .075, { line: .02, ink: l.lit ? '#3a2a10' : C.dim, fill: l.lit ? '#fff8c8' : '#23284a' });
        if (l.crossed) p.line([[.07, ch / 2 + .06], [.19, ch / 2 - .06]], { line: .022, ink: C.dim });
        p.text(word || 'ε', .22 + (w - .24) / 2, ch / 2, { size: .31, ink: l.lit ? '#2a1c08' : '#c9cdea', wide: w - .27 });
      });
      l.draw(); lamps.set(word, l);
    });
  }
  const ask = () => asked.draw(p => { p.box(0, 0, W - .3, .3, { line: 0, fill: C.cream }); p.text(question, (W - .3) / 2, .15, { size: .25, wide: W - .5 }); });
  paint('left'); paint('right'); ask();

  const dark = () => { for (const side in cols) { cols[side].yes.light(false); cols[side].no.light(false); for (const l of cols[side].lamps.values()) if (l.lit || l.crossed) { l.lit = l.crossed = false; l.draw(); } } shown = null; };
  let waits = [];
  const rest = secs => new Promise(ok => waits.push({ secs, ok }));
  const twin = {
    group, solids: [S.solid(0, .06, W + .1, .2, Y)],
    set(o) {
      turn++; dark();
      if (o.left) sides.left = { ...sides.left, ...o.left };
      if (o.right) sides.right = { ...sides.right, ...o.right };
      if (o.words) words = o.words;
      if (o.question !== undefined) question = o.question;
      paint('left'); paint('right'); ask();
      return twin;
    },
    async show(accepts, answers = {}, { fast = () => false, now = false } = {}) {
      const mine = ++turn, quick = () => now || fast();
      dark();
      for (const side of ['left', 'right']) {
        for (const l of cols[side].lamps.values()) if (accepts[side].includes(l.word)) {
          l.lit = true; l.draw(); if (!quick()) { noise('lay-a', { gain: .7 }); await rest(.28); }
          if (mine !== turn) return false;
        }
        for (const l of cols[side].lamps.values()) if (!l.lit) { l.crossed = true; l.draw(); }
        if (!quick()) await rest(accepts[side].length ? .5 : 1.1);
        if (mine !== turn) return false;
        if (answers[side] !== undefined && answers[side] !== null) { cols[side][answers[side] ? 'yes' : 'no'].light(true); if (!quick()) { noise(answers[side] ? 'yes' : 'no'); await rest(1); } }
        if (mine !== turn) return false;
      }
      shown = { left: [...accepts.left], right: [...accepts.right], answers: { ...answers } };
      return true;
    },
    clear() { turn++; dark(); return twin; },
    ask(yes = true) { asks = !!yes; for (const s in cols) cols[s].g.visible = asks; asked.show(asks); return twin; },
    get shown() { return shown; },
    where: what => what === 'answer' ? S.world(0, up + .9, .2) : S.world(what === 'left' ? -X : what === 'right' ? X : 0, Y + .3, .2),
get frame() { return { from: S.world(0, up + H / 2 + .5, 6.3), at: S.world(0, up + H / 2 - .25, 0), across: W + .5 }; },
    update(dt, time, who = game.hero) {
      const close = away(who, at) < 24;   /* from farther only the board is drawn */
      for (const s in cols) cols[s].g.visible = asks && close;
      asked.show(asks && close);
      for (const w of [...waits]) if ((w.secs -= dt) <= 0) { waits.splice(waits.indexOf(w), 1); w.ok(); }
      for (const s in cols) { cols[s].yes.update(dt, time); cols[s].no.update(dt, time); }
    }
  };
  return twin;
}
