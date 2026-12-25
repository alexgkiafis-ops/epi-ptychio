/* Plays the bridge (src/courses/k25/mountain/arch.js): the ground of Δέσπω, the board of the crane with its three steps, the walk over it and the paper of Σταύρος. The kit is that of tools/play/mountain.mjs.
     intended   every step as it is meant                      mistakes   rows of the tables, one after the other, and for each the word of Δέσπω, what falls, and the help of grandma. --rows=all: every row
     strays     nobody listens: he runs past them, pulls the lever before anything is written, walks off with a stone, lets a line half done, goes away in the middle and comes back */
import { judge } from '../../../src/courses/k25/mountain/check.js';
import { JUN26_2A } from '../../../src/courses/k25/mountain/papers.js';
import { STAGE, WORD, despo } from '../../../src/courses/k25/mountain/play.js';

/* A board as he writes it: 'aSb ε' for the open lines of a step in their order. `·`: this line is left alone. */
const RIGHT = ['aSb ε', 'D dD ε', 'XY bYc ε'];
const WRONG = { pairs: ['aS ε', 'aSb ·', 'ab ε', 'aaSb ε', 'abS ε', 'bSa ε', 'aaSbb ε', 'aaabbb ·', 'ε ·', 'aSb aSbb'], middle: ['ε dD ε', 'D dD ·', 'D · ·', 'D d ·', 'D dDd ε', 'dS D ε', 'D ddd ·'], pieces: ['YX bYc ε', 'X bYc ε', 'XY bYc ·', 'XY · ·', 'XY bY ε', 'XY bc ·', 'XY bbYc ε', 'XY cYb ε', 'XY aYb ε', 'XY bbYcc ε', 'XY bcY ε', 'XY ε ·'] };
const FEW = { pairs: ['aS ε', 'aSb ·', 'aaSb ε'], middle: ['ε dD ε', 'D dD ·'], pieces: ['YX bYc ε', 'XY bbYc ε'] };

export default kit => {
  const { p, ok, way, wrong, L, get, mem, quiet, settle, heard, hears, showing, wants, shot, go, use, says, shuts, fill, again } = kit, P = 'game.place.probe', B = `${P}.things.crane`, G = L.GOALS, bridge = () => get(`${P}.room.bridge.word`);
  const at = async (name, dx = 0, dz = 0) => { const q = await get(`${P}.P.${name}`); return { x: q.x + dx, z: q.z + dz }; }, lines = () => get(`${B}.lines`), key = async (code, secs) => { await p.key(code, secs); await p.wait(.12); }, step = async () => (await mem()).step ?? 0;

  /* ---------- On the ground ---------- */
  const pair = async n => {
    await wants(G.ground.take.text, true); await use('heap-a'); await p.wait(.5); ok('he has a stone on his head', await get('!!game.hero.carrying')); await wants(G.ground.lay(n).text, true); if (n === 1) await shot('carries');
    await use('lay-a'); await p.wait(1.2); if (n < 3) await shot(`pair-${n}`); await p.until(`(game.mem.ground ?? 0) >= ${n}`, 15); await settle(); for (const [, t] of L.GROUND.laid[n - 1]) heard(t); ok(`${n} pairs lie there`, (await mem()).ground === n && !await get('!!game.hero.carrying'));
  };
  async function ground() {
    await hears(L.GROUND.hello[0][1]); await p.wait(1.6); await shot('stavros-up'); await showing(L.GROUND.hello[2][1], 'opening'); await quiet(); for (const [, t] of L.GROUND.hello) heard(t);
    await wants(G.ground.give.text, true); await use('despo'); await p.wait(.6); await shot('letter'); await showing(L.GROUND.letter[1][1], 'stones-stand'); await quiet(); for (const [, t] of L.GROUND.letter) heard(t); ok('the letter is read', (await mem()).letter);
    await wants(G.ground.there.text, true); await go(await at('layA'), .5); await hears(L.GROUND.here); await p.wait(1); await shot('row'); await quiet(); heard(L.GROUND.here);
    for (const n of [1, 2, 3]) await pair(n);
    await wants(G.ground.close.text, true); await shot('no-place-left'); await use('sign-s'); await p.wait(1.5); await shot('closed'); await settle(); heard(L.GROUND.done); ok('the S is gone', (await mem()).ground === 4);
  }

  /* ---------- For the crane ---------- */
  /** He writes the board, line by line, over whatever stands there. */
  async function writes(text) {
    const want = text.split(' ');
    for (const [k, body] of want.entries()) {
      if (body === '·') continue;
      const all = await lines(), open = all.flatMap((l, i) => l.open ? [i] : []), i = open[k], now = all[i].body?.join('') ?? null; if (now === (body === 'ε' ? '' : body)) continue;
      if (await get(`${B}.writing`) === null) { await use('crane-slab'); await p.wait(.4); await quiet(); }
      for (let t = 0; t < 8 && await get(`${B}.writing`) !== i; t++) await key('ArrowDown');
      for (let t = 0; t < 8 && await get(`${B}.lines[${i}].body !== null`); t++) await key('KeyZ');
      const signs = await get(`[...document.querySelectorAll('.slate .signs .press')].map(b => b.innerText.replace(/\\s/g, '').slice(-1))`);
      for (const c of body) { const at = signs.indexOf(c); if (p.phone) await p.click(`.slate .signs .press:nth-child(${at + 1})`); else await key(`Digit${at + 1}`); }
      ok(`line ${i + 1} says ${body}`, await get(`${B}.lines[${i}].body?.join('')`) === (body === 'ε' ? '' : body), JSON.stringify((await lines())[i])); if (k === 0) await shot('writes');
      if (p.phone) await p.click('.slate .main'); else await key('KeyE'); await p.wait(.3); await quiet();
    }
    if (await get(`${B}.writing`) !== null) { if (p.phone) await p.click('.slate .acts .press:nth-child(4)'); else await key('KeyQ'); await p.wait(.4); }
  }
  /** What the crane does with it. pics: at these moments a picture. */
  async function pulls(name, { pics = [], fast } = {}) {
    await use('crane-lever'); await p.wait(.3);
    const t0 = p.now?.() ?? 0; let i = 0, shown = false;
    for (; i < 400 && await get(`!!${P}.doing`); i++) {
      if (await get(`!!game.ui?.saying`)) { if (!shown && pics.includes('says')) { shown = true; await p.wait(1); await shot(`${name}-says`); } await kit.quiet(); continue; }
      if (fast && i === 6) await p.key('KeyE');
      if (pics.includes(i)) await shot(`${name}-${i}`);
      await p.wait(.5);
    }
    ok(`${name}: the crane comes to an end`, i < 400); await settle(); return i / 2;
  }
  async function wrongs(stage, list) {
    let n = 0;
    for (const text of list) {
      const t = text.split(' '); await writes(text); n++;
      const v = judge(await get(`${B}.rules()`), stage); console.log(`  ${stage}: ${text} → ${v.row}, ${v.word}, ${v.end.how}`);
      if (v.ok || v.row === 'atLeast') { ok(`${text} is a mistake`, false, v.row); continue; }
      const was = await step(), secs = await pulls(`${stage}-${v.row}`, { pics: ['says', ...n === 1 ? [12, 20] : [16]], fast: n > 2 }); for (const line of despo(stage, v)) heard(line);
      const T = L.CRANE[stage].help; if (n > 2) heard(T.third); else if (n === 2) ok('grandma helps', p.heard.some(o => [T.second, T.line].includes(o.text))); if (stage === 'pairs' && v.steps.length) heard(L.CRANE.dips[Math.min(n, 3) - 1]);
      ok(`${text}: ${secs} s, and he may write again`, await step() === was && await get(`!${B}.locked`)); void t;
    }
  }
  const right = async (stage, name) => { await writes(RIGHT[STAGE.indexOf(stage)]); if (stage === 'pairs') heard(L.CRANE.pairs.chooses); await wants(G.crane[stage].lever.text, true); const secs = await pulls(name, { pics: [14, 24, 36, 50, 70] }); console.log(`  ${name}: ${secs} s`); ok(`${stage}: it stands`, await bridge() === WORD[STAGE.indexOf(stage)], await bridge()); };
  async function crane() {
    if (!await step()) {
      await wants(G.crane.pairs.go.text, true); await go(await at('board'), 1); await hears(L.CRANE.pairs.hello[0]); await p.wait(.8); await shot('board'); await quiet(); for (const t of L.CRANE.pairs.hello) heard(t); await wants(G.crane.pairs.rule.text, true);
      if (wrong) await wrongs('pairs', p.options.rows === 'all' ? WRONG.pairs : FEW.pairs);
      if (way === 'atLeast') { await writes('aSb ab'); await pulls('at-least', { pics: ['says', 20, 30] }); for (const t of L.CRANE.pairs.atLeast) heard(t); } else await right('pairs', 'pairs');
      for (const [, t] of L.CRANE.pairs.done) heard(t);
    }
    if (await step() === 1) {
      if (!(await mem()).gap) { await wants(G.crane.middle.look.text, true); await go(await at('edge', .6, 2.2), 1.4).catch(() => {}); await hears(L.CRANE.middle.hello[0][1]); await p.wait(1.2); await shot('gap'); await showing(L.CRANE.middle.hello[1][1], 'steep'); await quiet(); for (const [, t] of L.CRANE.middle.hello) heard(t); }
      await wants(G.crane.middle.go.text, true); await go(await at('board'), 1); await hears(L.CRANE.middle.board); await p.wait(1.4); await shot('board-middle'); await quiet(); heard(L.CRANE.middle.board); await wants(G.crane.middle.rule.text, true);
      if (wrong) await wrongs('middle', p.options.rows === 'all' ? WRONG.middle : FEW.middle);
      await right('middle', 'middle'); heard(L.CRANE.middle.done[0][1]);
    }
    if (await step() === 2) {
      for (const [, t] of L.CRANE.pieces.hello) heard(t); await wants(G.crane.pieces.rule.text, true); await go(await at('board'), 1); await p.wait(.6); await shot('board-pieces');
      if (wrong) await wrongs('pieces', p.options.rows === 'all' ? WRONG.pieces : FEW.pieces);
      await right('pieces', 'pieces'); heard(L.CRANE.pieces.second); for (const [, t] of L.CRANE.pieces.done) heard(t);
    }
    ok('all three steps are right', await step() === 3);
  }

  /* ---------- Over it ---------- */
  async function crossing() {
    await wants(G.crossing.cross.text, true);
    for (const x of [24.4, 16.4, 12.2]) { await go({ x, z: 0 }, .4); await shot(`over-${Math.round(x)}`); }
    await go({ x: 8.4, z: 0 }, .5); await hears(L.CROSSING.done[0]); await p.wait(2.4); await shot('mates'); await quiet(); for (const t of L.CROSSING.done) heard(t); ok('he is over it', (await mem()).crossed);
    await wants(G.crossing.paper.text, true); await use('stavros'); await fill('stavros', JUN26_2A, `!!game.mem.sheets?.stavros`); heard(L.CROSSING.written); await settle(); heard(L.ROPE.up); await says('stavros', L.PEOPLE.stavros[2]);
  }

  /* ---------- Nobody listens ---------- */
  const strays = {
    async ground() {
      await shuts('gap.water', null, { x: 30.6, z: 4 }, [0, 1]).catch(() => {}); await go(await at('layA'), .6); ok('nothing lies there yet, and nothing answers', !await get(`!!game.spot && ['heap-a', 'lay-a'].includes(game.spot.id)`));
      await use('despo'); await quiet(); await p.wait(.4); if (!(await mem()).letter) { await use('despo'); await quiet(); } ok('the letter is read, whatever came before', (await mem()).letter); await go(await at('layA'), .5); await settle();
      await use('heap-a'); await p.wait(.5); await go({ x: 37, z: 1.6 }, 1); ok('he walks off with it, and it stays with him', await get('!!game.hero.carrying')); await again(); ok('whoever comes back has none', !await get('!!game.hero.carrying'));
      await go(await at('layA'), .5); await settle(); for (const n of [1, 2]) { await use('heap-a'); await p.wait(.4); await use('lay-a'); await p.until(`game.mem.ground >= ${n}`, 15); } await again(); ok('two pairs are still there', (await mem()).ground === 2); await go(await at('layA'), .5); await settle();
      await use('heap-a'); await p.wait(.4); await use('lay-a'); await p.until('game.mem.ground >= 3', 15); await settle(); await use('sign-s'); await p.until('game.mem.ground === 4', 10); await settle();
    },
    async crane() {
      await pulls('empty', { pics: ['says'] }); heard(L.CRANE.pairs.empty); await writes('aS ·'); await again(); ok('a line half done is still there', (await lines())[0].body?.join('') === 'aS'); await use('crane-lever'); await p.wait(4); await again(); ok('gone in the middle of it: the old stones stand there', await bridge() === 'aabb', await bridge());
      await writes('aSb ε'); await use('crane-lever'); await p.wait(2); await p.key('KeyE'); await p.until('game.mem.step === 1', 40); await settle(); await pulls('early', {}); ok('the lever before he has looked: he hears what is missing', (await mem()).gap); await writes('D dD ε'); await pulls('middle', { fast: true }); ok('two steps', await step() === 2);
      await again(); await writes('XY bYc ε'); await pulls('pieces', { fast: true }); ok('three steps', await step() === 3);
    },
    async crossing() { await go({ x: 20, z: 0 }, .6); await go({ x: 32, z: 1.6 }, 1); await go({ x: 8, z: 0 }, .6); await quiet(); ok('he is over it', (await mem()).crossed); await go({ x: 7.4, z: 9.8 }, 1); await go({ x: -6.4, z: 11 }, 1.2); await quiet(); heard(L.ROPE.up); ok('the paper stays with Σταύρος, and the way goes on', (await mem()).over?.stavros); }
  };
  return { ground, crane, crossing, strays };
};
