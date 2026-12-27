/* The round (docs/places/plain.md, 2, line 6; every word: docs/script-plain.md). Before Tasos has his letter the lantern does on the drawing of the silo what the letter says: it walks a word of its own that fools the
   machine as far as the last circle, goes round there as often as he sends it, one sack more each time, and then down again. However often that was, the machine says ΝΑΙ. On the screen lie the three pieces of
   the word with the names the course has for them, x, y and z: so the Pumping Theorem is something he has done before any paper asks for it. Walking away cancels the controls and the unfinished example. Only the final light and ramp count. The saved number of rounds restores the ramp and x, y, z until the theorem is read. What it looks like in signs is in the notebook.

     const round = createRound(ctx, { C, sack, clears, lies, sacks })      C: the counter. sack(letter): one comes down, or goes into the wagon. clears(): whatever lies there goes into the wagon. lies() → a promise,
                                                                           kept when all of them are where they belong. sacks(name) → the ramp as a piece of the panel, put(n) look(k)
     await round()                                                         true if he stayed for the example and its explanation */
const MOST = 12, LEAST = 2;   /* so many rounds find room on the ramp · from two on he has seen that nothing changes */
const LOOK = `.round{display:flex;align-items:flex-start;gap:.5rem}.round :is(.xyz,.acts){display:flex;gap:.4rem}.round .word{--cell:1.25rem;--fit:12;gap:.5rem}.round .word .tag{color:var(--yellow);font-size:1.6rem;text-transform:none}#ui .round .main:not(:disabled){border-color:var(--yellow)}
[data-hands=touch] .round{flex-direction:column;align-items:center;gap:6px}[data-hands=touch] .round .word{flex-direction:row;align-items:center;gap:.35rem;--cell:.95rem;padding:.2rem .4rem}[data-hands=touch] .round .press{white-space:nowrap}[data-hands=touch] .round .sacks .tag{display:none}[data-hands=touch] .round .sacks svg{height:1.6rem}
@media(max-height:480px){[data-hands=touch] .round{flex-direction:row}}`;

export function createRound({ game, room, lessons, mem, act, tell, panel, word, button, lines: L }, { C, sack, clears, lies, sacks }) {
  const T = L.ROUNDS; lessons.add(null, { pump: T.after }); let answer = null;
  const press = yes => { if (!answer || game.ui?.saying) return false; answer(yes); };
  const more = button(T.more, () => press(true), { key: 'KeyE' }), enough = button(T.enough, () => press(false), { key: 'KeyT' }); more.classList.add('main');
  /* On a phone held upright along the row, from the last circle to 0: so the circle with the round is large and near, and the ramp with the sacks lies behind it. He does not stand on the row, so its own window would not go along
     with the lantern. */
  const view = () => { const a = C.where({ state: '0' }).x, b = C.where({ state: `${C.upto}` }).x, x = (a + b) / 2, tall = { from: { x: b + 6.4, y: 9, z: 23 }, at: { x: x + 1, y: 1, z: 15 }, across: 12 }; return (w, h) => w < h ? tall : C.frame; };
  const box = (name, ...inside) => { const e = document.createElement('div'); e.className = name; e.append(...inside); return e; };
  /* The same decomposition, even when he has come back halfway through the proof. */
  lessons.moment('pump', {
    place: () => ({ x: -81, y: 1, z: 12, yaw: Math.PI }), picture: view,
    before(arg) {
      const n = C.upto, k = Number(arg), ramp = sacks('Ράμπα'), style = document.createElement('style'); style.textContent = LOOK;
      room.ramp.put(k); C.lamp('0'); C.light('yes'); ramp.put(k); ramp.look('hot');
      const xyz = box('xyz', word('a'.repeat(n), { name: 'x' }), word('a'.repeat(k), { name: 'y' }), word('b'.repeat(n), { name: 'z' }), ramp);
      panel('proof', () => box('round', style, xyz));
    },
    finish() { if (!C.reading?.ready) { panel(null); C.light(null); clears(); } }
  });
  return () => {
    const look = view(), { x, z } = game.hero, left = () => Math.hypot(game.hero.x - x, game.hero.z - z) > 2;
    return act(L.GOALS.silo.round, async s => {
      const n = C.upto, X = word('', { name: 'x' }), Y = word('', { name: 'y' }), Z = word('', { name: 'z' }), ramp = sacks('Ράμπα'), style = document.createElement('style'), all = box('round', style, box('xyz', X, Y, Z, ramp), box('acts', more, enough));
      let rounds = 0, there = 0, on = true; style.textContent = LOOK; Y.hidden = Z.hidden = more.disabled = enough.disabled = true;
      /** Once more? */
      const asks = async () => {
        more.disabled = rounds >= MOST; enough.disabled = rounds < LEAST; await s.wait(.3);
        game.keys({ KeyE: () => press(true), Enter: () => press(true), Space: () => press(true), KeyT: () => press(false) }, { free: false });
        let yes;
        answer = v => { if (v ? !more.disabled : !enough.disabled) yes = v; };
        while (yes === undefined && !left()) await s.wait(.04);
        answer = null;
        more.disabled = enough.disabled = true; game.keys(null); return yes;
      };
      function* letters() { for (let i = 0; i < n && !left(); i++) yield 'a'; while (on && !left()) yield 'a'; for (let i = 0; i < n && !left(); i++) yield 'b'; }
      C.rest(); C.light(null); clears(); await lies(); panel('round', () => all);
      await tell('granny', T.before);
      await C.run(letters(), { async each(l, i) {
        sack(l); ramp.put(there += l === 'a' ? 1 : -1);
        if (i < n) { X.set('a'.repeat(i + 1)); if (i < n - 1) return; await lies(); await tell('granny', T.circle(n)); }
        else if (l === 'a') { Y.hidden = false; Y.set('a'.repeat(++rounds)); }
        else { Z.hidden = false; Z.set('b'.repeat(i + 1 - n - rounds)); return; }
        on = await asks();
      } });
      if (left()) { C.rest(); C.light(null); panel(null); clears(); return; }
      await lies(); await s.wait(0); ramp.look('hot');
      mem.round = true; lessons.owe('pump:' + rounds); game.won(['loop-gives-xyz'], { spot: 'silo' });
      await s.wait(.5); await lessons.read('pump:' + rounds); return !left();
    }, look);
  };
}
