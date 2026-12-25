/* Plays the yard of the station (src/courses/k25/mountain/station.js) for tools/play/mountain.mjs, whose head says what the kit is.
     tools/turn.sh node tools/play.mjs tools/play/mountain.mjs <folder> --from=pile --to=ground [--way=mistakes|strays] [--phone] [--size=390x844]
   intended   to the wagonette, onto the drawing, aaabb, ΟΧΙ, the last sack, ΝΑΙ, the letter
   mistakes   the drawing before the wagonette, every row of lines.PILE.wrong but allAtOnce, the talk of everybody on the way
   strays     nobody listens: he pushes against wagonette and wall, runs over the drawing while they still talk, closes the page with a sack on the pile, loads all three at once, and runs off while the wagonette leaves */
export default kit => {
  const { p, ok, wrong, L, get, mem, until, quiet, settle, heard, hears, showing, wants, shot, seen, go, onto, says, shuts, again } = kit, T = L.PILE, G = L.GOALS.pile, I = L.IDLE, P = 'game.place.probe', M = `${P}.things.hoist`, N = T.wrong;
  const text = l => Array.isArray(l) ? l[1] : l, word = () => get(`${M}.reading?.word ?? null`), stands = () => until(`${M}.reading && !${M}.reading.led && !${M}.reading.pressed`, 4), rest = () => p.wait(3.4);
  const lie = async (wagon, pile, cart) => { const now = await get(`(r => [r.sacks.wagon, r.pile.items.length, r.sacks.cart])(${P}.room)`); ok(`${wagon} on the train, ${pile} on the pile, ${cart} in the wagonette`, String(now) === String([wagon, pile, cart]), String(now)); };
  const takes = async (arrow, w) => { await onto('hoist', { arrow }); await stands(); const now = await word(); ok(`arrow ${arrow}: his word is ${w}`, now === w, now); }, ends = async () => { if (p.phone) await p.click('.panel [data-key=KeyT]'); else await p.key('KeyT'); await p.wait(.9); };
  /** An arrow that does not take him: nothing is read, and she says why. */
  const refused = async (arrow, line, name) => { const was = await word(); await onto('hoist', { arrow }); await p.wait(1.1); if (name) await shot(name); await quiet(); heard(line); ok('and nothing was read', (await word()) === was); await stands(); };
  const board = async says => { const w = (await p.state()).writing?.map(o => o.text) ?? []; ok(`the board says ${says}`, w.includes(says), w.join(' | ').slice(0, 200)); };
  const gone = async () => { await until(`${P}.room.cart.at === 'edge'`, 12); ok('it is written down the moment it is said', (await mem()).cart); };

  /** From ΝΑΙ until he is on his way with the letter. */
  async function leaves() {
    await gone(); await p.wait(1.5); await shot('leaves'); await hears(T.done[0]); await showing(T.done[0], 'why-yes'); await showing(text(T.letter), 'letter'); await settle();
    for (const l of [...T.done, T.letter]) heard(l); ok('he has the letter on his head', await get(`!!game.hero.carrying && ${P}.S.pile.probe.letter`)); ok('the way out is open', await get(`!${P}.room.gate.shut`)); await p.wait(1); await shot('out');
  }
  const pile = async () => {
    if (!(await mem()).blocked) {
      await wants(G.out.text, true);
      if (wrong) { await go({ x: 48.8, z: 11.6 }, .9); await hears(text(T.gate[1])); await showing(text(T.gate[1]), 'drawing-first'); }
      else { await go({ x: 44.8, z: .6 }, .7); await hears(text(T.gate[0])); await seen(); await shot('gate'); await showing(text(T.gate[2]), 'gate-drawing'); heard(text(T.gate[0])); }
      await quiet(); heard(text(T.gate[1])); heard(text(T.gate[2])); ok('he knows what it waits for', (await mem()).blocked);
    }
    if (!wrong) { await wants(G.plan.text, true); await shot('to-the-drawing'); await says('granny', I.plan); }
    await onto('hoist', { state: 'q_0' }); await hears(T.hello[0]); await seen(); await shot('hello'); await showing(T.hello[1], 'stack'); await showing(T.hello[2], 'cells'); await quiet(); for (const l of T.hello) heard(l);
    await wants(G.down(1).text, true); if (wrong) await refused(1, N.early, 'early');
    await onto('hoist', { arrow: 0 }); await p.wait(1.1); await shot('first-comes'); await hears(T.first[0]); await p.wait(1.2); await shot('first'); await quiet(); for (const l of T.first) heard(l); await lie(2, 1, 4);
    await wants(G.down(2).text, true); await takes(0, 'aa'); if (wrong) await says('granny', I.down); await takes(0, 'aaa'); await hears(T.three); await shot('three'); await quiet(); heard(T.three); await lie(0, 3, 4); await wants(G.fool.text, true);
    if (wrong) { await refused(0, N.fourth, 'fourth'); await ends(); await board('ΟΧΙ'); await hears(N.none); await p.wait(1); await shot('none'); await quiet(); heard(N.none); await says('driver', L.PEOPLE.driver[0]); }
    await onto('hoist', { arrow: 1 }); await p.wait(1.3); await shot('slides'); await hears(T.loaded[0]); await p.wait(.9); await shot('loaded'); await showing(T.loaded[1], 'on-top'); await quiet(); for (const l of T.loaded) heard(l); await lie(0, 2, 5);
    if (wrong) await refused(0, N.back, 'back');
    await takes(2, 'aaabb'); await rest(); await wants(G.fool.text); await ends(); await board('ΟΧΙ'); await hears(T.found); await p.wait(1.2); await shot('no'); await quiet(); heard(T.found); ok('he has seen that it is not fooled', (await mem()).fooled); await wants(G.rest.text, true); await says('granny', I.load);
    await takes(2, 'aaabbb'); await rest(); if (wrong) { await refused(2, N.emptyPile, 'empty'); await says('granny', N.emptyPile); } await lie(0, 0, 7); await ends(); await board('ΝΑΙ'); await shot('yes'); await leaves();
  };
  const strays = async () => {
    await shuts('wall', L.BARRIERS.wall, { x: 45, z: -2.6 }, [0, 1]).catch(() => {});
    await go({ x: 43.6, z: .3 }, .6); await p.walk(-.7, .7, .8); await until('game.mem.blocked', .1); await shot('runs-on');
    /* He does not press E once, and walks the arrows. */
    for (const w of ['a', 'aa', 'aaa']) await takes(0, w); await rest(); await lie(0, 3, 4); await shot('nobody-listened');
    await takes(1, 'aaab'); await rest(); await lie(0, 2, 5); await again(); ok('the page was closed: his word is still there', (await word()) === 'aaab', await word()); await lie(0, 2, 5); await shot('again');
    await takes(2, 'aaabb'); await takes(2, 'aaabbb'); await ends(); await board('ΝΑΙ'); await gone(); await p.walk(0, 1, 2.5); await shot('runs-off'); await settle(); heard(N.allAtOnce); for (const l of [...T.done, T.letter]) heard(l); ok('he has the letter all the same', await get(`!!${P}.S.pile.probe.letter`)); await p.wait(1); await shot('off');
  };
  return { pile, strays: { pile: strays } };
};
