/* Plays the Κάμπος (docs/places/plain.md) from the bridge to the train for the Mountain. Three ways:
     tools/turn.sh node tools/play.mjs tools/play/plain.mjs /tmp/plain [--way=intended|mistakes|strays] [--from=road|entry|wire|paper|hour|exit|marina|switch|silo|letter|leave] [--to=…] [--breaks] [--hour-pictures] [--phone] [--size=390x844] [--limit=900]
   intended   as the design has it: every step, every line read
   mistakes   every small train answered wrong once, one of them three times, and looked at again, every arrow of the entry laid wrong three times, the wrong rings, the arrows ε in the wrong place, wrong expressions, a wrong piece in every hole of a paper, a paper put away in the middle
   strays     nobody listens: he runs past everybody, gets on where nothing goes yet, gets off, goes back the whole way, lets every machine lie in the middle and closes the page. He takes no paper
   --from     begins with what is remembered by then (before() of play.js)      --to: stops before that station. paper, marina and letter are the second halves of wire, exit and silo: a run stays short
   --hour-pictures   check the whole way but take pictures only between the paper of Lena and the whistle
   --cuckoo   on the way back with the plate, play the whole bakery errand, including June 2015
   --breaks   leaves by the menu, reloads, and starts the machine again before every station: what he did stays, and there is always a goal
   What has to happen is checked in game.mem, what has to be said in the lines that were heard. Whoever says something has to be in the picture, and he and the pigeon with nothing before them.
   Every picture is looked at: with the lens inside something it has hardly any colours. What else is wrong with it only the eye sees.
   At the end it says how many goal lines there were, and that none of them was gone before it could be read. */
import { ASKED, STATIONS, TRAINS, before, goes, lets } from '../../src/courses/k25/plain/play.js';
import * as L from '../../src/courses/k25/plain/lines.js';
import { ROAD as LANE } from '../../src/courses/k25/town/plan.js';
import { GOALS as TOWN, PLATE } from '../../src/courses/k25/town/lines.js';
import * as PAPERS from '../../src/courses/k25/plain/papers.js';
import { JUN21_1A } from '../../src/courses/k25/sheets/abb.js';

export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', from = p.options.from || 'road', to = p.options.to ?? null, P = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null, until = (code, secs = 25) => p.until(code, secs);

  /* ---------- What is said ---------- */
  let asked = null;   /* who asks something now, with the answers */
  const said = [], read = async () => { const all = await p.read(), l = all.map(o => o.text); asked = all.ask ?? null; if (asked) said.push(asked.text); said.push(...l); return l; };
  const heard = part => ok(`«${part}»`, p.heard.some(o => o.text?.includes(part)), p.heard.slice(-4).map(o => o.text).join(' | '));
  const quiet = async () => { for (let i = 0; i < 12; i++) { await read(); if (asked) return; await p.wait(.35); if (!await get(`${P}.talking`)) return; } };
  /** All that is said and shown, until he has something to do again. */
  const settle = async (secs = 60) => { await p.wait(.3); for (let t = 0; t < secs && await get(`${P}.talking || ${P}.thinks || ${P}.busy && !${P}.paper && !${P}.bench.may`); t += .3) { await read(); if (asked) return; await p.wait(.3); } await p.wait(.3); };
  /** On, line by line, until this one is in the box and the camera has come to what it speaks of. */
  const showing = async (part, name) => { for (let i = 0; i < 9 && !p.heard.at(-1)?.text?.includes(part); i++) { await p.act(); await p.wait(.3); } await p.wait(3.6); await shot(name); };
  const LAST = 'Η ιστορία φτάνει ως εδώ για την ώρα, και μπορείς να τριγυρίσεις όσο θες';   /* here nothing is wanted any more, so there is no reason */
  /** The goal: the line may come a moment later, whatever stood there before stands for two seconds. at: 'seen' 'edge' null, or true for its arrow being somewhere */
  const wants = async (part, arrow) => {
    let g = await goal(); for (let i = 0; i < 40 && !g?.includes(part); i++) { if (await get(`${P}.talking`)) await read(); await p.wait(.2); g = await goal(); }
    ok(`goal: ${part}`, g?.includes(part), g); const w = await get(`${P}.asks`); ok('  and it says what is wanted and why', !!w.want && (!!w.why || part === LAST), JSON.stringify(w));
    if (arrow !== undefined && !(w.at && await get(`Math.hypot(${w.at.x} - game.hero.x, ${w.at.z} - game.hero.z) < 6`))) ok('  and its arrow is there', !!(await p.state()).goal?.mark === arrow);   /* not over what he stands at, where a box of the screen may lie over it (src/ui/goal.js) */
  };
  /** Somebody begins with this. Whoever walks reads what is said meanwhile, so it may have been said already. */
  const hears = async part => { for (let i = 0; i < 60 && !p.heard.some(o => o.text?.includes(part)); i++) { if (await get(`${P}.talking`)) { await p.wait(.2); if (await get('!!game.ui?.saying')) break; } await p.wait(.2); } };
  let pictures = !('hour-pictures' in p.options), shots = 0; const shot = async (name, few = false) => {   /* few: a picture of a few plain things from close by */
     if (!pictures) return;
     /* The letters he is being shown must survive the dialogue, including on the small screen. */
     if (p.phone && name === 'small-letters') ok('the card is visible above the words', await get(`(() => {
       const card = document.querySelector('.panel .word'), talk = document.querySelector('.talk');
       return !!card && card.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && card.getBoundingClientRect().bottom < talk.getBoundingClientRect().top;
     })()`));
     await p.shot(`${String(++shots).padStart(2, '0')}-${name}`); const { colours } = p.picture; if (colours !== null && colours < (few ? 30 : 60)) ok(`${name}: the lens is not inside something`, false, `${colours} colours in the whole picture`); };
  /** Whoever has the word is in the picture, unless the picture is of what he speaks of. The driver is seen through the window of his cab, which play.hidden() takes for a wall. */
  const seen = async () => { if (await get(`!!${P}.shown`)) return; const s = await get(`(w => { const a = ${P}.WHO[${P}.speaker]; if (!a) return { who: null }; const c = game.view.camera, v = new c.position.constructor(a.x, a.y + 1.2, a.z).project(c); return { who: ${P}.speaker, x: v.x, y: v.y, z: v.z, d: Math.hypot(a.x - game.hero.x, a.z - game.hero.z) }; })()`); if (s.who) ok(`${s.who} is seen while speaking`, s.z < 1 && Math.abs(s.x) < 1 && Math.abs(s.y) < 1.1, JSON.stringify(s)); const n = s.who && await get(`play.hidden([${s.who === 'driver' ? '' : `${P}.WHO.${s.who}, `}game.hero].flatMap(o => [.7, 1.3].map(up => [o.x, o.y + up, o.z])))`); if (n > 1) ok(`  and nothing stands before ${s.who} and the pigeon`, false, `${n} of 4 points of them are hidden`); };

  /* ---------- What the hands do ---------- */
  const F = id => `${P}.things['${id}']`, where = (id, o) => get(`${F(id)}.where(${JSON.stringify(o)})`), over = id => get(`!!${F(id)}?.inside(game.hero.x, game.hero.z, .4)`);
  const far = async w => { for (let i = 0; i < 14; i++) { const h = await get('({ x: game.hero.x, z: game.hero.z })'), d = Math.hypot(w.x - h.x, w.z - h.z); if (d < 26) return; const a = [[0, 0], [0, 6], [0, -6]]; for (const [dx, dz] of a) { const r = await p.go(h.x + (w.x - h.x) * 18 / d + dx, h.z + (w.z - h.z) * 18 / d + dz, { near: 3 }).then(() => true, () => false); if (r) break; } } };
  const go = async (w, near = .5) => { await far(w); await p.go(w.x, w.z, { near }); }, onto = async (id, o, near = .45) => { const w = await where(id, o); p.still = await over(id); await go(w, near); p.still = false; await p.wait(.15); };
  const use = async id => { const s = await get(`(s => s && { x: s.who?.x ?? s.x, z: s.who?.z ?? s.z })(game.place.spots.find(s => s.id === '${id}'))`); if (s) { await far(s); if (!await get(`game.place.spots.find(s => s.id === '${id}').when?.() ?? true`)) await p.go(s.x, s.z, { near: 6 }).catch(() => {}); } await p.wait(1.1); await p.use(id); };   /* whoever has just spoken answers again after a moment, and whoever is behind a house as soon as one sees him */
  const grab = async (id, q, l) => { await onto(id, { socket: [q, l] }, .3); await p.act(); await p.wait(.3); };
  const drop = async (id, to) => { await onto(id, { state: to }, .5); await p.act(); await p.wait(.4); };

  /** On the bench: he blows the whistle himself. */
  const rides = async name => { await use('train'); await p.wait(1.2); await shot(`${name}-sits`); await wants('Σφύριξε για να ξεκινήσει το τρένο'); await quiet(); await until("game.spot?.id === 'whistle'", 6); await p.wait(.4); await p.act(); await p.wait(.7); await shot(`${name}-blows`); };
  const down = async name => { await p.act(); await p.wait(1.2); ok('he is down', await get(`!${P}.bench.on && game.hero.grounded`)); await shot(name); ok('grandma is with him', await get(`Math.hypot(${P}.WHO.granny.x - game.hero.x, ${P}.WHO.granny.z - game.hero.z) < 6`)); };
  /** The page is closed and opened again. */
  const again = async () => { await p.reload(); await p.begin(); await p.travel('k25/plain'); await p.wait(1.5); await quiet(); };

  /* ---------- A paper ---------- */
  /** From its first E to the last. With mistakes: a wrong piece first in every hole, and once it is put away and taken again. */
  const fill = async (id, sheet, done) => {
    const bad = new Set(), gaps = sheet.parts.flatMap(x => Object.values(x.gaps ?? {})), plain = t => t.replace(/[^Ͱ-Ͽἀ-῿]/g, ''); let left = !wrong, n = 0, pics = 0;
    await until(`!!${P}.paper`, 25); await p.wait(.8); await shot(`${id}-paper`);
    for (; n < 140 && (!await get(done) || await get(`!!${P}.paper`)); n++) {
      const [ask, q, ids, late] = await get(`(e => e ? [e.dataset.ask ?? null, e.innerText, [...e.querySelectorAll('[data-do^="piece:"]:not([disabled])')].map(b => b.dataset.do.slice(6)), !!e.querySelector('[data-do=later]')] : [null, '', [], false])(document.querySelector('.exam-sheet'))`);
      if (!q) { if (await get(done)) break; if (n > 3 && !await get(`${P}.busy || ${P}.talking`)) await use(id); await quiet(); await p.wait(.4); continue; }
      if (ask === 'gap' && ids.length) {
        const g = gaps.find(x => plain(q).includes(plain(x.ask)) && x.choices.length >= ids.length), no = g?.choices.findIndex(c => !c.ok), yes = g?.choices.findIndex(c => c.ok), key = g?.ask, first = wrong && !bad.has(key) && no >= 0;
        if (late && !left && bad.size > 0) { left = true; await p.wait(.6); if (p.phone) await p.click('.exam-sheet [data-do=later]'); else await p.key('KeyQ'); await p.wait(1.4); await quiet(); ok(`${id}: he has put it away, and nothing is lost`, await get(`!document.querySelector('.exam-sheet') && !!game.mem.drafts`)); await use(id); await quiet(); continue; }
        if (pics < 2) { pics++; await shot(`${id}-gap-${pics}`); }
        const pick = [String(first ? no : yes)].find(i => ids.includes(i)) ?? ids[0]; if (first) bad.add(key); await p.click(`.exam-sheet [data-do="piece:${pick}"]`);
      } else { const tap = p.phone && await get(`['.lines li.bad[data-do]', '[data-do=read]', '[data-do=next]'].find(q => document.querySelector('.exam-sheet ' + q)) ?? null`); if (tap) await p.click(`.exam-sheet ${tap}`); else await p.key('KeyE'); }
      await p.wait(.55);
    }
    ok(`${id}: the paper is written`, await get(done), `${n} rounds`); await shot(`${id}-written`); await quiet();
  };

  /** The paper that is drawn: for each arrow the circle where it goes, or the empty place. With mistakes: a wrong one first, every time. */
  const draws = async (id, { finds, machine }, done) => {
    const asks = what => until(`(e => e?.classList.contains('live') && e.dataset.ask === '${what}')(document.querySelector('.exam-sheet'))`, 30), on = async () => { await asks('next'); if (p.phone) await p.click('.exam-sheet .now button'); else await p.key('KeyE'); };
    const circle = q => get(`(g => { const r = g?.querySelector('.dw-fill').getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; })([...document.querySelectorAll('.exam-sheet .dw-state.dw-on')].find(g => g.classList.contains('dw-empty') ? '${q}' === '+' : g.querySelector('.dw-name').textContent === '${q}'))`);
    await until(`!!${P}.paper`, 25); await p.wait(.8); await shot(`${id}-paper`); await on(); const there = [machine.start];
    for (const [from, l] of finds) {
      const to = machine.moves.find(m => m[0] === from && m[1] === l)[2], yes = there.includes(to) ? to : '+', no = there.find(q => q !== to) ?? '+';
      if (wrong) { await asks('circle'); await p.click(await circle(no)); await p.wait(.4); await asks('circle'); ok(`${id}: ${l} from ${from} does not go to ${no}, and it says why`, await get(`document.querySelector('.exam-sheet .why').classList.contains('bad')`)); }
      await asks('circle'); await p.click(await circle(yes)); await p.wait(.4); if (yes === '+') { there.push(to); await p.wait(.6); await shot(`${id}-${to}`); }
    }
    await asks('next'); await shot(`${id}-written`); await on(); await until(done, 10); ok(`${id}: the paper is drawn`, await get(done));
    if (id === 'lena') { for (let i = 0; i < 10 && p.heard.at(-1)?.text !== L.HOUR.first[0][1]; i++) { await p.act(); await p.wait(.4); } }
    else await quiet();
  };

  /* ================ The stations ================ */
  const NAME = L.CIRCLES, id = async name => get(`${F('entry')}.find(${JSON.stringify(NAME[name])})`);
  const parts = {
    road: async () => {
      const ROAD = L.GOALS.road.go.text; await shot('bridge'); await wants(ROAD, true); await p.go(40, 56, { near: 1 }); await p.wait(1.5); await seen(); await shot('from-here'); await quiet(); heard(L.ROAD.bridge[0]);
      await go({ x: 40, z: 34 }, 1); await wants(ROAD, true); await shot('road'); ok('grandma walks beside him', await get(`Math.hypot(${P}.WHO.granny.x - game.hero.x, ${P}.WHO.granny.z - game.hero.z) < 4`)); await use('granny'); await quiet(); heard('Βλέπεις εκεί τα κόκκινα κεραμίδια και το ρολόι;'); ok('and nobody knows anything about the train', !p.heard.some(o => /κόκκινο|στέκεται|σήμα/.test(o.text ?? '')) && !(await mem()).seen);
      await go({ x: 40, z: 16 }, 1); await hears(L.ROAD.seen[0][1]); await p.wait(1.4); await shot('stands'); await showing(L.ROAD.seen[1][1], 'stands-granny'); await seen(); await quiet(); heard(L.ROAD.seen[0][1]); heard(L.ROAD.seen[1][1]); await wants(L.GOALS.road.ask.text); await go({ x: 40, z: 9 }, 1); await p.wait(.5); await wants(L.GOALS.road.ask.text, true); await shot('platform');
      await use('lena'); await p.wait(1.2); await seen(); await shot('lena'); await showing(L.ROAD.lena[1][1], 'lena-signal'); await showing(L.ROAD.lena[3][1], 'lena-granny'); await seen(); await showing(L.ROAD.lena.at(-1)[1], 'lena-plan'); await quiet(); for (const [, l] of L.ROAD.lena) heard(l); ok('she has told him', (await mem()).lena === 1); await wants(L.GOALS.entry.go.text, true);
    },
    entry: async () => {
      const J = L.ENTRY.judge, S = `${P}.S.entry.probe.small`, press = async yes => { if (p.phone) await p.click(yes === null ? J.more : yes ? J.yes : J.no); else await p.key(yes === null ? 'KeyT' : yes ? 'KeyE' : 'KeyQ'); }, asked_ = async () => { for (let i = 0; i < 90 && !await get(`!!${S}?.asking`); i++) { if (await get(`${P}.talking`)) await read(); await p.wait(.25); } ok('he is asked', await get(`!!${S}?.asking`)); await p.wait(.6); };
      await go({ x: 17, z: -9 }, 1.2); await hears(L.ENTRY.hello[0][1]); await p.wait(1.4); await seen(); await shot('entry-hello'); await showing(L.ENTRY.hello[2][1], 'entry-lever'); await quiet(); for (const [, l] of L.ENTRY.hello) heard(l);
      await wants(L.GOALS.entry.lever.text, true); await go(await get(`${P}.P.lever`), .4);
      for (const [i, w] of TRAINS.entries()) {
        const name = `small-${i + 1}-${w || 'e'}`; if (i > 2) { await until(`!!${S} && ${S}.i === ${i}`, 20); if (i === 3) { await hears(J.eye); await p.wait(.6); await seen(); await shot('small-eye-says'); await quiet(); } await until(`${P}.doing?.goal?.text === ${JSON.stringify(L.GOALS.entry.eye.text)}`, 12); await p.wait(2.9); await shot(`${name}-goes-by`, true); await p.wait(1.5); await shot(`${name}-goes-by-2`, true); } else if (!i) { await hears(J.letters); await p.wait(1.1); await seen(); await shot('small-letters'); }
        await asked_(); await wants(L.GOALS.entry.judge(i + 1).text); await shot(name); if (i > 2 && wrong) { await press(null); await p.wait(1); await asked_(); }
        if (wrong) for (let n = 0; n < (i === 1 ? 3 : 1); n++) {
          await press(!lets(w)); await until(`${P}.talking`, 12); await p.wait(1); await seen(); await shot(`${name}-wrong-${n + 1}`); await quiet(); heard(J.wrong[w]); if (n === 1) heard(J.look); if (n === 2) heard(J.together[lets(w) ? 'yes' : 'no']); ok('  and it does not count', ((await mem()).judged ?? 0) === i); await asked_();
          if (i === 2 && !n) { await go({ x: 6, z: -8 }, .8); await p.wait(2.2); await wants(L.GOALS.entry.lever.text, true); await shot('small-waits'); await go(await get(`${P}.P.lever`), .4); await asked_(); await again(); await go(await get(`${P}.P.lever`), .4); await asked_(); ok('  after a reload he goes on with the same one', await get(`${S}.i === ${i}`)); }
        }
        if (i === 1 && wrong) await shot('small-only'); await press(lets(w)); await p.wait(.8); await shot(`${name}-right`); await until(`game.mem.judged === ${i + 1}`, 10);
      }
      await hears(J.over[0]); await p.wait(.6); await seen(); await shot('small-over'); await quiet(); J.over.forEach(heard);
      await wants(L.GOALS.entry.stand.text, true); await onto('entry', { state: 'p0' }); await hears(L.ENTRY.first[0]); await p.wait(1); await shot('entry-first'); await showing(L.ENTRY.first.at(-1), 'entry-first-empty'); await quiet(); for (const l of L.ENTRY.first) heard(l);
      const empty = async () => get(`${F('entry')}.down.at(-1)`);
      for (const [i, [q, l]] of ASKED.entries()) {
        const Q = L.ENTRY.arrows[`${q} ${l}`], right = goes(q, l), fresh = !await id(right), at = await id(q);
        await wants(p.phone && !i ? 'Πάτα το βέλος b, και μετά πάτα τον κύκλο όπου πρέπει να πάει' : `Πιάσε το βέλος ${l}, δίπλα στον κύκλο «${NAME[q]}»`, true); await p.wait(1.2); await shot(`entry-${i + 1}-asks`); await quiet();
        await grab('entry', at, l); await wants(L.GOALS.entry.lay('').text); if (!i) await shot('entry-held');
        if (wrong) {
          const no = Object.keys(Q.no), to = async k => k === 'fresh' ? empty() : id(k);
          for (let n = 0; n < 3; n++) { const k = no[n % no.length]; await drop('entry', await to(k)); await p.wait(1.1); await shot(`entry-${i + 1}-wrong-${n + 1}`); await settle(); heard(Q.no[k][1]); ok('  and the arrow is in his beak again', await get(`${F('entry')}.held?.letter === '${l}'`)); if (n === 1) [Q.hint].flat().forEach(heard); }
          heard(fresh ? L.ENTRY.fresh : L.ENTRY.together(NAME[right])); await wants(L.GOALS.entry.lay('', fresh ? 'fresh' : right).text, true); if (fresh) { await onto('entry', { state: at }); await p.wait(.7); ok('  and where she has refused it there is no button any more', !/Βάλε/.test((await p.state()).prompt ?? '')); await shot(`entry-${i + 1}-told`); }
          if (i === 2) { await again(); ok('what was right is still there, and nothing else', await get(`${F('entry')}.machine.moves.length === 2`)); await onto('entry', { state: await id(q) }); await quiet(); await grab('entry', at, l); }
        }
        await drop('entry', fresh ? await empty() : await id(right)); await p.wait(.7); await shot(`entry-${i + 1}-right`); await settle(); for (const [who, line] of Q.yes) { heard(line); ok(`  by ${who}`, p.heard.find(o => o.text === line)?.who === { lena: 'Λένα', granny: 'Γιαγιά' }[who]); } ok(`${q} ${l} stays`, !await get(`!!${F('entry')}.held`));
      }
      heard('Κι αυτός ο κύκλος είναι παγίδα.'); await wants('Κάνε διπλό έναν κύκλο που αφήνει το τρένο να μπει'); await shot('entry-finals');
      if (wrong) for (let n = 0; n < 2; n++) { await onto('entry', { state: await id('mess') }); await p.act(); await p.wait(.8); await shot(`entry-final-wrong-${n + 1}`); await settle(); heard(L.ENTRY.finals.no[n]); }
      L.ENTRY.finals.say.forEach(heard); await onto('entry', { state: await id('clear') }); await p.act(); await settle(); heard(L.ENTRY.finals.yes.clear); await wants('Κάνε διπλό και τον άλλον κύκλο'); await onto('entry', { state: await id('cargo') }); await p.act(); await quiet(); heard(L.ENTRY.finals.yes.cargo);
      await until(`${P}.busy`, 10); await wants('Κοίτα το τρένο που μπαίνει στον σταθμό'); await p.wait(1); await seen(); await shot('train-comes'); for (let i = 0; i < 6 && !(await mem()).entered; i++) { await p.wait(1.6); await shot(`train-comes-${i + 1}`); }
      await until('game.mem.entered', 40); await p.wait(1.5); await shot('train-in'); await until(`${P}.speaker === 'marina'`, 20); await p.wait(1.2); await seen(); await shot('marina-out'); await showing(L.ENTRY.comes[2][1], 'granny-whole'); await seen(); await showing(L.WIRE.call[0], 'wire-arms'); await showing(L.WIRE.call.at(-1), 'wire-call'); await seen(); await settle(); heard('ένα σκιάχτρο απέναντί μου'); heard('δεν χρειάζεται να ρωτάει τον πύργο για κάθε βαγόνι');
    },
    wire: async () => {
      if (await get(`!${P}.S.wire.talk`)) { await until(`${P}.station === 'hour'`, 30); return; }
      const rail = (i, o) => get(`${P}.things['line-${i}'].where(${JSON.stringify(o)})`), at = async (i, o, near = .3) => { const w = await rail(i, o); await far(w); p.still = true; await p.go(w.x, w.z, { near }); p.still = false; };
      /* At a fork the rails wait for a choice: right as far as that, then up or down. */
      const branch = async i => { await p.walk(1, 0, 1); await p.walk(0, i === '0' ? 1 : -1, .6); };
      /* From its end E runs him back to the >. */
      const begins = async i => { const R = `${P}.things['line-${i}']`; if (!await get(`!!${R}.reading?.over && ${R}.inside(game.hero.x, game.hero.z, 0)`)) return at(i, { start: true }); await until(`game.spot?.id === 'line-${i}-home'`, 8); await shot(`line-${i}-home`); await p.act(); await until(`${R}.waiting && !${R}.reading.word`, 8); ok('E brings him back to the >, and the train is an engine alone', await get(`!${R}.wagons && ${R}.reading.ready`)); };
      const line = async (i, steps, name) => { await begins(i); await p.wait(.6); if (!/^line-(star|pair)/.test(name)) await wants(L.GOALS.wire.walk.text); for (const s of steps) if (s === 'E') { await p.wait(.2); await p.act(); await p.wait(.4); await until(`!${P}.things['line-${i}'].led`, 9); await p.wait(.3); } else if (i === 1) await branch(s.path); else await at(i, s); await at(i, { end: true }, .7); await until(`${P}.talking`, 9); await p.wait(.9); await seen(); await shot(name); await quiet(); };
      await hears(L.WIRE.call.at(-1)); await quiet(); for (const l of L.WIRE.call) heard(l); await wants(L.GOALS.wire.go.text, true); const T = await get(`${P}.P.telegraph`); await go({ x: 24, z: -14 }, 1.5); await go({ x: T.x + 1, z: T.z + 1.4 }, 1); await until(`${P}.talking`, 25); await p.wait(1.2); await shot('wire-tape'); await showing(L.WIRE.asks[2][1], 'wire-ribbon'); await showing(L.WIRE.asks[3][1], 'wire-pigeon'); await showing(L.WIRE.asks.at(-1)[1], 'wire-keys');
      for (let i = 0; i < 12 && !asked; i++) { await read(); await p.wait(.3); } for (const [, l] of L.WIRE.asks) heard(l); await p.wait(1.2); await seen(); await shot('wire-asks'); await p.choose(1); asked = null; await p.wait(1.4); await shot('wire-lines'); await quiet(); heard(L.WIRE.no[0][1]); await wants(L.GOALS.wire.star.text, true);
      const type = async s => { for (const c of s) { await p.key({ a: 'KeyA', b: 'KeyB', '∪': 'KeyU', '*': 'Digit8', '(': 'Digit9', ')': 'Digit0', '<': 'KeyX' }[c]); await p.wait(.12); } }, sits = async () => { await go({ x: T.x + .4, z: T.z + .9 }, .6); await use('telegraph'); await p.wait(1.4); }, send = async name => { await p.wait(.7); if (p.phone) await p.click('.telegraph .main'); else await p.key('KeyE'); await until(`${P}.S.wire.probe.sending`, 3); await p.wait(3.2); await shot(name); await settle(); };
      if (wrong) { await sits(); await type('a*b*'); await send('wire-1'); heard('Έχει επιβάτες πίσω από το φορτίο'); await type('<<<<bb'); await send('wire-2'); heard('Κάτσε να το δούμε μαζί.'); heard(L.WIRE.hints.star ?? L.WIRE.star); await p.key('KeyQ'); await p.wait(.6); await wants(L.GOALS.wire.star.text); }
      if (wrong) { await line(2, [{ disc: '' }], 'line-star-0'); heard(L.WIRE.signs['a*']('')[0]); heard(L.WIRE.round); await wants(L.GOALS.wire.round.text); ok('and it does not count yet', !(await mem()).signs?.includes('a*')); await line(2, [{ disc: '' }, 'E', 'E'], 'line-star'); heard(L.WIRE.signs['a*']('aa')[0]); }
      else { await line(2, [{ disc: '' }, 'E', 'E'], 'line-star'); heard(L.WIRE.signs['a*']('aa')[0]); heard(L.WIRE.straight); await wants(L.GOALS.wire.straight.text, true); ok('and it does not count yet', !(await mem()).signs?.includes('a*')); await line(2, [{ disc: '' }], 'line-star-0'); heard(L.WIRE.signs['a*']('')[0]); }
      ok('now it counts', (await mem()).signs?.includes('a*')); await shot('line-star-chalk'); await go({ x: 30, z: -20 }, 1.2); await wants(L.GOALS.wire.try(3).text, true); await line(0, [{ path: '0' }, { path: '1' }], 'line-ba'); heard(L.WIRE.signs.ba()[0]); await line(1, [{ path: '1' }], 'line-or'); heard('Αυτό το ∪ ανάμεσά τους σημαίνει «ή».');
      await line(3, [{ disc: '' }], 'line-pair-0'); heard(L.WIRE.round); await wants(L.GOALS.wire.round.text); await line(3, [{ disc: '' }, 'E', 'E'], 'line-pair'); for (const l of L.WIRE.signs['(ba)*']('ba')) heard(l); await p.wait(1.4); await shot('line-pair-chalk'); await wants((wrong ? L.GOALS.wire.fix : L.GOALS.wire.write).text, true);
      await p.walk(0, 1, .8); await go({ x: 24, z: -20 }, 1.5); await sits(); await shot('wire-writes'); if (wrong) { await type('<<'); await type('b*('); await send('wire-open'); await type('<'); await send('wire-3'); heard('Μα το bba μόλις μπήκε στον σταθμό'); heard('Οι επιβάτες γράφονται b*'); await type('<<bba'); await send('wire-4'); heard('τρένα που έχουν μόνο φορτίο'); heard('Έλα, θα το γράψουμε μαζί.'); await type('<<<'); }
      await type('b*a*'); await p.wait(.6); await shot('wire-right'); if (p.phone) await p.click('.telegraph .main'); else await p.key('KeyE'); await until('game.mem.sent', 20); await p.wait(2.4); await shot('wire-green'); await settle(); heard('Άναψε! Άναψε πράσινο για το Βουνό!'); heard('Κανονική έκφραση.'); heard('τη λέμε κανονική'); await wants('Γύρνα στη Λένα, στην αποβάθρα', true);
    },
    paper: async () => {
      if (from !== 'paper') { await go({ x: 23.4, z: -8 }, 1.5); await go({ x: 23.6, z: 7.6 }, 1); } await go({ x: 31, z: 8.4 }, 1); await wants('Δείξε στη Λένα πώς βρίσκεις τους κύκλους', true); await until(`!${P}.walks.on(${P}.WHO.lena)`, 25); await use('lena'); await p.wait(1.2); await seen(); await shot('lena-gives'); await quiet(); await draws('lena', JUN21_1A, '!!game.mem.sheets?.lena'); heard('Α, το κατάλαβα! Σε κάθε γράμμα κοιτάς');
    },
    hour: async () => {
      const along = async list => { for (const [x, z] of list) await p.go(x, z, { near: .67 }); };
      const withHer = async where => {
        const d = await get(`(a => Math.hypot(a.x - game.hero.x, a.y - game.hero.y, a.z - game.hero.z))(${P}.WHO.granny)`);
        ok('grandma came ' + where, d < 6, d);
      };
      const refused = async n => {
        for (const id of way === 'strays' ? ['train', 'driver'] : ['train', 'lena', 'driver']) { await use(id); await quiet(); heard(L.HOUR[id === 'lena' ? id : 'driver'][n]); }
        ok('no boarding without a change of time', await get(`!${P}.bench.on && !game.mem.hung`));
      };
      if (!await get('game.shared.plate') || await get(`${P}.talking`)) {
        await hears(L.HOUR.first[0][1]);
        for (const [i, name] of ['driver', 'departure', 'clock', 'stuck', 'another', 'hill'].entries()) await showing(L.HOUR.first[i][1], name);
        await quiet();
      }
      for (const [, text] of L.HOUR.first) heard(text);
      await wants(L.GOALS.hour.go.text, true);
      if (wrong || way === 'strays') await refused(0);
      await along([[45, 8.6], [48, 9.1], [52.4, 9], [54.7, 7.6], [54.7, 4]]); await quiet(); heard(L.HOUR.along); await withHer('to the crossing'); await shot('boards');
      await along([[54.7, 1.8], [50, 0], [50, -19], [50, -38], [50, -58]]);
      await withHer('to the bridge'); await shot('uphill'); await p.go(50, -63.45); await until(`game.name === 'k25/town'`, 15); await p.wait(.6);
      await wants(TOWN.ask.text, true);
      const up = [...LANE.slice(1), [0, 20], [0, 8], [0, -5], [6, -10], [11.1, -11.2]];
      await along(up.slice(0, 6)); await shot('street'); await withHer('to the stairs');
      /* The first greeting is free. Read it here, before turning the camera to go up the stairs. */
      if (await get(P + '.talking')) {
        if ('cuckoo' in p.options) {
          const { BIRD } = await import('../../src/courses/k25/town/lines.js');
          for (const [i, name] of ['welcome', 'burnt', 'sorry', 'closed'].entries()) await showing(BIRD.first[i][1], name);
        }
        await quiet();
      }
      await along(up.slice(6)); await p.wait(1); await withHer('to the square'); await shot('square');
      if (way === 'strays') { await p.go(12.54, -11.42, { near: .27 }); await use('pile'); await quiet(); heard(PLATE.look); await p.go(11.04, -11.35, { near: .27 }); }
      await use('master');
      for (const [i, name] of ['master', 'request', 'pile', 'paint'].entries()) await showing(PLATE.first[i][1], name);
      await quiet(); await wants(TOWN.take.text, true);
      if (wrong) { await use('master'); await quiet(); heard(PLATE.again); }
      await p.wait(1.5); await p.go(12.54, -11.42, { near: .27 }); await use('pile'); await until('game.shared.plate === 2', 2);
      for (const [i, name] of ['old', 'granny', 'ate'].entries()) await showing(i < 2 ? PLATE.old[i][1] : PLATE.ate[0], name);
      await quiet(); await wants(TOWN.back.text, true); ok('old friends', await get('game.mem.old && game.shared.plate === 2 && !!game.hero.carrying'));
      if (wrong) { await p.go(11.04, -11.35, { near: .27 }); await use('master'); await quiet(); heard(PLATE.back); }
      await along([...up].reverse().slice(1, 5)); await withHer('downstairs'); await shot('return');
      if ('cuckoo' in p.options) {
        const { default: cuckoo } = await import('./cuckoo.mjs');
        await quiet(); await cuckoo(p, true); await p.go(0, 23); await quiet();
      }
      await along([...up].reverse().slice(5)); await along([[64, 93.8]]); await p.go(64, 97.65); await until(`game.name === 'k25/plain'`, 15); await p.wait(.6);
      await wants(L.GOALS.hour.hang.text, true); ok('the plate came over with him', await get('!!game.hero.carrying'));
      await along([[50, -41], [50, -21], [50, 0], [54.7, 2], [54.7, 7.9], [52, 9]]);
      await withHer('back to the platform');
      if (wrong || way === 'strays') { await along([[52, 10.1], [48, 10.4]]); await refused(1); await along([[48, 10.4], [51.3, 10.4]]); }
      await use('hang'); await until('game.shared.plate === 3', 2); await shot('hung'); await until(`${P}.talking`, 5); await p.wait(3); await shot('on-time'); await showing(L.EXIT.whistle[0], 'whistle'); await settle(); heard(L.HOUR.ready); L.EXIT.whistle.forEach(heard);
      ok('his wings are free and the train can go', await get(`!game.hero.carrying && game.shared.plate === 3 && game.mem.hung && ${P}.station === 'exit'`));
    },
    exit: async () => {
      await go({ x: 36, z: 8.6 }, 1); if (from === 'exit') { await hears(L.EXIT.whistle[0]); await p.wait(1); await seen(); await shot('whistle'); } await settle(); L.EXIT.whistle.forEach(heard); await wants('Ανέβα στο ανοιχτό βαγόνι του τρένου', true);
      await rides('exit'); for (let i = 0; i < 6 && !await get(`${P}.talking`); i++) { await p.wait(1.4); await shot(`backs-out-${i + 1}`); }
      await until(`${P}.talking`, 30); await p.wait(1.2); await seen(); await shot('red'); await quiet(); heard('Μα από εδώ μόλις μπήκαμε'); heard('πέρασε πρώτο το τελευταίο βαγόνι'); ok('red', (await mem()).red); await wants('Κατέβα και πήγαινε δίπλα στον δρόμο', undefined);
      await down('down'); await wants('Πήγαινε δίπλα στον δρόμο, για να φτιάξεις το σχέδιο για τα τρένα που βγαίνουν'); await use('lena'); await p.wait(.8); await seen(); await quiet(); heard('Για αυτά που φεύγουν δεν έχουμε φτιάξει ακόμα κανένα'); await use('marina'); await p.wait(.8); await seen(); await shot('marina-waits'); await quiet(); heard('Μη μου πεις ότι κόλλησε πάλι το τρένο!');
      await go({ x: 16, z: 13 }, 1); await hears('Για κοίτα το τρένο μας.'); await p.wait(1); await shot('exit-abb'); await showing('Μα αυτό είναι το bba ανάποδα', 'exit-marina'); await quiet(); heard('δεν χρειάζεται να φτιάξουμε καινούργιο σχέδιο'); await wants('Αντίγραψε εδώ το πρώτο σχέδιο'); await p.act(); await p.wait(2.5); await shot('exit-copies'); await until('game.mem.copied', 20); await settle(); heard('πρέπει να γυρίσουμε κι εμείς τα βέλη ανάποδα'); await shot('exit-copied');
      await wants('Γύρνα ανάποδα ένα βέλος', true); await onto('exit', { plate: ['cargo', 'a', 'cargo'] }, .3); await p.act(); await quiet(); heard('Αυτό άσ’ το');
      await onto('exit', { plate: ['clear', 'a', 'cargo'] }, .3); await p.act(); await p.wait(.8); await shot('exit-turn-1'); await wants('Γύρνα ανάποδα και το άλλο βέλος', true); await onto('exit', { plate: ['cargo', 'b', 'mess'] }, .3); await p.act(); await p.wait(.8); await shot('exit-turn-2'); await settle(); heard('Βγάλ’ τη');
      await wants('Βγάλε τον κύκλο «Λάθος σειρά»', true); await onto('exit', { state: 'mess' }); await shot('exit-trap'); await p.act(); await p.wait(.7); ok('it is out', await get(`!${F('exit')}.machine.states.includes('mess')`)); await settle(); heard('Βάλε έναν καινούργιο κύκλο'); await wants('Βάλε έναν καινούργιο κύκλο με το >', true); await shot('exit-place');
      await onto('exit', { state: 'fresh' }); await p.act(); await p.wait(.7); ok('the new circle is up, and has the >', await get(`${F('exit')}.start === 'fresh'`)); await settle(); heard('Βλέπεις αυτά τα δύο βέλη που γράφουν ε;'); await p.wait(.5); await shot('exit-new');
      await wants('Βάλε ένα βέλος ε που να πηγαίνει σε διπλό κύκλο', true); const eps = async (n, to) => { await onto('exit', { socket: ['fresh', n ? 'ε2' : 'ε'] }, .3); await p.act(); await p.wait(.3); await quiet(); await onto('exit', { state: to }, .5); await p.act(); await p.wait(.5); };
      if (wrong) { await eps(0, 'fresh'); await settle(); heard('από αυτόν τον κύκλο ξεκινάει το βέλος'); await p.key('KeyQ'); await p.wait(.3); }
      await eps(0, 'clear'); await wants('Βάλε και το άλλο βέλος ε', true); await shot('exit-e-1'); if (wrong) { await eps(1, 'clear'); await settle(); heard(L.EXIT.twice); await p.key('KeyQ'); await p.wait(.3); }
      await eps(1, 'cargo'); await p.wait(.6); await shot('exit-ends'); await settle(); heard('εκεί πρέπει τώρα να τελειώνουν'); await wants('Άφησε διπλό μόνο τον κύκλο «Χωρίς φορτίο»'); await shot('exit-single'); if (wrong) { await onto('exit', { state: 'clear' }); await p.act(); await p.wait(.6); await settle(); heard('αυτόν άφησέ τον διπλό'); }
      await onto('exit', { state: 'cargo' }); await p.act(); await p.wait(1); await wants('Κοίτα πώς διαβάζει το φανάρι το abb'); await shot('exit-run'); await showing('Βλέπεις που έγιναν δύο τα φανάρια;', 'exit-run-two'); await showing('Το ένα φανάρι έσβησε', 'exit-run-a'); await showing('Ένα φανάρι τελείωσε σε διπλό κύκλο', 'exit-run-yes'); await showing('το λέμε μη ντετερμινιστικό', 'exit-run-name'); for (let i = 0; i < 9 && !await get(`${P}.speaker === 'driver'`); i++) { await p.act(); await p.wait(.5); } await p.wait(1.2); await seen(); await shot('exit-green'); await settle(); heard('Ελάτε όποτε θέλετε'); ok('out', (await mem()).out);
    },
    marina: async () => {
      await wants('Ανέβα στο ανοιχτό βαγόνι του τρένου', true); await go({ x: 21.6, z: 12.6 }, 1);
      await hears('Στάσου λίγο!'); await p.wait(1); await seen(); await shot('marina-calls'); await quiet(); heard('Έχω μαζί μου το θέμα.'); await use('marina'); await p.wait(1.2); await seen(); await shot('marina-gives'); await quiet(); await fill('marina', PAPERS.SEP25_1B, '!!game.mem.sheets?.marina'); heard('Επιτέλους το κατάλαβα, σ’ ευχαριστώ!'); await p.wait(2); await shot('marina-goes');
    },
    switch: async () => {
      await wants('Ανέβα στο ανοιχτό βαγόνι του τρένου', true); await rides('switch'); await p.wait(3); await shot('ride-1'); await wants('Ξεκουράσου ώσπου να σταματήσει το τρένο'); await p.wait(3); await shot('ride-2'); await quiet(); heard('ώσπου να φτάσουμε'); await p.act(); await until(`${P}.speaker === 'driver'`, 60); await p.wait(1.4); await seen(); await shot('switch-driver'); await showing('Βλέπετε όμως εκείνα τα δύο φώτα;', 'switch-lights'); await quiet();
      await wants('Κατέβα και πήγαινε στα δύο σχέδια'); await p.walk(0, 1, .4); await p.wait(1.2); ok('he is down', await get(`!${P}.bench.on`)); await shot('switch-down'); await wants('Πήγαινε στα δύο σχέδια'); await use('driver'); await p.wait(1); await seen(); await quiet(); heard('Ακόμα δεν άναψε το φως για το Βουνό.');
      await go({ x: -52, z: 12.5 }, 1); heard('Στο σιλό πάω μόνο όταν κουβαλάω φορτίο'); await hears('Αυτό το σχέδιο είναι για το σιλό'); await p.wait(1); await shot('switch-hello'); await quiet(); heard('δεν έχει βάλει κανείς διπλούς κύκλους'); await wants('Βρες πού τελειώνουν τα τρένα που πάνε στο Βουνό', true);
      const ring = async q => { await onto('mountain', { state: q }); await p.act(); await p.wait(.6); };
      if (wrong) for (let n = 0; n < 3; n++) { await ring('cargo'); await shot(`switch-wrong-${n + 1}`); await settle(); heard(L.SWITCH.no[Math.min(n, 1)]); ok('  and it is single again', await get(`!${F('mountain')}.finals.length`)); }
      await ring('people'); await settle(); heard('Αυτά τα τρένα έχουν επιβάτες'); heard('Ποια άλλα τρένα δεν πάνε στο σιλό;'); await wants('Κάνε διπλό και τον άλλον κύκλο όπου τελειώνουν τρένα για το Βουνό'); await ring('engine'); await shot('switch-both'); await p.act(); await p.wait(.3); await p.act(); await until(`${P}.busy`, 8); await p.wait(1.4); await shot('switch-light'); await until(`${P}.talking`, 12); await p.wait(.5); await shot('switch-done'); await showing('με περιμένει ο Τάσος να φορτώσει σιτάρι', 'switch-goes'); await seen(); await quiet(); heard('Μια μηχανή μόνη της'); heard('το λένε συμπλήρωμα'); heard('ένα βέλος για κάθε γράμμα'); ok('the light', (await mem()).lamp); await wants('Πήγαινε στη στάση, λίγο πιο κάτω στις γραμμές'); await p.wait(1.5); await shot('rolls-on');
      await go({ x: -62, z: 8.6 }, 2); await quiet(); heard('πάλι κανονική γλώσσα θα βγει'); await shot('beside-the-train');
    },
    silo: async () => {
      if (await get(`!${P}.S.silo.talk`)) { await until(`${P}.station === 'leave'`, 30); return; }
      const C = `${P}.things.counter`, at = o => get(`${C}.where(${JSON.stringify(o)})`), to = async (w, near = .5) => { await far(w); p.still = true; await p.go(w.x, w.z, { near }).catch(() => {}); p.still = false; }, disc = async i => { await to(await at({ state: `${i}` })); await p.wait(.4); };
      const walk = async w => { for (const l of w) { const q = await get(`${C}.reading.at`), n = await get(`${C}.word.length`); await to(await at({ plate: [q, l] })); await until(`${C}.word.length > ${n}`, 6); await p.wait(.15); } }, ends = async name => { await p.key('KeyT'); await until(`${P}.S.silo.probe.telling`, 3); await until(`${P}.talking`, 20); await p.wait(.8); await seen(); await shot(name); };
      const word = async (w, name, line) => { await disc(0); await walk(w); await shot(`${name}-word`); await ends(name); await settle(); heard(line); };
      await until(`${P}.room.train.at === 'stop' && !${P}.room.train.moving`, 40); await wants('στη στάση', true); await until(`${P}.S.silo.probe.works === 'done'`, 40); const T = await get(`${P}.P.tasos.ramp`); await go({ x: T.x + 2, z: T.z + .6 }, .7); await hears('Ε, περιμένετε!'); await p.wait(1.1); await seen(); await shot('tasos'); await showing('μου έχει μείνει ένα στη ράμπα', 'the-sack'); await showing('με τα χέρια', 'by-hand'); await quiet(); heard('Έρχονται όμως κι άλλα');
      await wants('Πήγαινε στο σχέδιο, μπροστά στη στάση', true); await disc(2); await hears('Εδώ τα γράμματα δεν είναι για τα βαγόνια'); await p.wait(1); await seen(); await shot('silo-floor'); await quiet(); heard('μια λέξη όπου η μηχανή απαντάει λάθος, να δούμε τι την μπερδεύει'); await wants('Βρες μια λέξη όπου η μηχανή απαντάει λάθος');
      if (wrong) { await disc(0); await to(await at({ plate: ['0', 'b'] }), .4); await until(`${P}.talking`, 8); await quiet(); heard('Τι να φορτώσω; Άδεια είναι η ράμπα.'); await word('aab', 'silo-aab', 'Καλά λέει ΟΧΙ'); await word('ab', 'silo-ab', 'μπήκαν όλα και λέει ΝΑΙ'); heard('Μέχρι εδώ τα καταφέρνει.'); await word('aabb', 'silo-aabb', 'μπήκαν όλα και λέει ΝΑΙ'); heard('κατέβασε τρία σακιά, και μετά φόρτωσε μόνο τα δύο'); }
      await word('aaabb', 'silo-fooled', 'Μα τι ΝΑΙ μου λέει;'); heard('πάλι στον «2» ήταν'); heard('Κι αν της βάζαμε έναν κύκλο ακόμα;'); await wants('Βάλε τον κύκλο «3»', true); await disc(3); await p.act(); await p.wait(1); await shot('silo-three'); await settle(); heard('τώρα μετράει ως το τρία'); await wants('Βρες πάλι μια λέξη όπου απαντάει λάθος');
      if (wrong) { await disc(4); await p.act(); await settle(); heard('τώρα μετράει ως το τέσσερα'); for (const w of ['ab', 'aabb']) await word(w, `silo-again-${w}`, 'μπήκαν όλα και λέει ΝΑΙ'); heard('κατέβασε πέντε σακιά'); }
      await word(wrong ? 'aaaaabbbb' : 'aaaabbb', 'silo-never', 'Μα τι ΝΑΙ μου λέει;'); heard('η γλώσσα δεν είναι κανονική'); heard('τότε θα τα μετράω μόνος μου'); await wants('Μίλα στον Τάσο, στη ράμπα με τα σακιά', true);
    },
    letter: async () => {
      await use('tasos'); await p.wait(1.2); await seen(); await shot('letter-asks'); await wants('Γράψε το γράμμα του Τάσου για το Βουνό'); await quiet();
      const may = b => get(`!!document.querySelector('.round ${b}:not(:disabled)')`), sends = async (b, key) => { for (let i = 0; i < 60 && !await may(b); i++) { await read(); await p.wait(.3); } if (p.phone) await p.click(`.round ${b}`); else await p.key(key); await p.wait(.4); };   /* the round, before the letter */
      await until(`!!document.querySelector('.round')`, 20); await wants('Στείλε το φανάρι να κάνει όσους γύρους'); await sends('.main', 'KeyE'); heard('Στείλε το φανάρι να κάνει έναν γύρο από εκεί'); ok('one round is not enough', !await may('.press:not(.main)')); await sends('.main', 'KeyE'); await sends('.main', 'KeyE'); await p.wait(1.6); await shot('round-three'); await sends('.press:not(.main)', 'KeyT');
      await until(`${P}.speaker === 'tasos' && !!game.ui.saying`, 25); await p.wait(1); await seen(); await shot('round-yes'); await quiet(); heard('έχουν μείνει τρία σακιά στη ράμπα'); heard('το λένε Θεώρημα Άντλησης'); await fill('tasos', PAPERS.LETTER, '!!game.mem.letter'); heard('Έτσι όπως το εξηγείς');
      const B = await get(`${P}.P.pebbles`); await go(B, .6); for (const [way, goal, line] of [['put', 'Βάλε στο κουτί ένα πετραδάκι', 'Έχουμε άλλα πέντε σακιά να φορτώσουμε.'], ['take', 'Βγάλε από το κουτί ένα πετραδάκι', 'Ωραία, τώρα θα τα φορτώσω.']]) { await hears(line); await p.wait(1.2); await seen(); await shot(`pebbles-${way}-says`); await quiet(); await wants(`${goal} για κάθε σακί`, true); for (let i = 1; i <= 5; i++) { await until(`(f => f.way === '${way}' && f.goes && f.done === ${i - 1} && f.there > ${i - 1})(${P}.S.silo.probe.five)`, 20); if (i === 3) await shot(`pebbles-${way}`); await p.use('pebble'); await p.wait(.3); } }
      await until('game.mem.loaded || game.place.probe.talking', 12); await quiet(); heard('Άδειασε το κουτί, άρα μπήκαν όλα'); heard('πάω να ανοίξω τους μύλους'); ok('loaded', (await mem()).loaded); await p.wait(1.4); await shot('mills-1'); await p.wait(2); await shot('mills-2'); await until(`!${P}.busy`, 20); await wants('Μπες στο τρένο για το Βουνό', true);
      if (way !== 'strays') { await use('box'); await fill('box', PAPERS.SEP19_1B, '!!game.mem.sheets?.tasos'); heard('Μπράβο, το έλυσες!'); ok('the box is empty', !await get(`game.place.spots.find(s => s.id === 'box').when()`)); }
    },
    leave: async () => {
      await go({ x: -70, z: 8 }, 2); await hears('Φορτώσαμε, είμαστε έτοιμοι!'); await p.wait(1); await seen(); await shot('ready'); await quiet(); heard('Φορτώσαμε, είμαστε έτοιμοι!');
      /* From the box the door can be right under the thumb. Look up at the coach before asking where its arrow is. */
      const door = await get(`${P}.room.train.door()`); await p.aim(door.x, door.z, 3.2);
      await wants('Μπες στο τρένο για το Βουνό', true); await rides('leave'); await p.wait(2); await wants('Ξεκουράσου ώσπου να σταματήσει το τρένο'); await shot('leaves'); await until(`${P}.talking`, 12); await p.wait(.8); await seen(); await shot('sleeps'); await quiet(); heard('Έχουμε πολύ δρόμο ακόμα ως το Βουνό.');
      await until(`game.name === 'k25' && game.mode === 'play'`, 25); await p.wait(2.4); await shot('awake'); ok('the class has a goal', !!await goal(), await goal());
      await p.travel('k25/plain'); await p.wait(1.5); await shot('again-at-the-stop'); await wants('Η ιστορία φτάνει ως εδώ για την ώρα, και μπορείς να τριγυρίσεις όσο θες'); ok('and the train is there', await get(`${P}.room.train.at === 'stop'`)); ok('but nobody is told to get on', !await get(`game.place.spots.find(s => s.id === 'train').when()`)); await use('driver'); await p.wait(1); await seen(); await shot('waits'); await quiet(); heard(L.LEAVING.waits);
    }
  };

  /* ================ Nobody listens ================ */
  /* He runs ahead, gets on where nothing goes yet, gets off, leaves everything in the middle and closes the page. There is a goal all the way, whoever can be seen answers, and nobody is ever stuck. */
  const goals = async what => { const g = await goal(), w = await get(`${P}.asks`); ok(`there is a goal ${what}`, !!g && !!w.want && !!w.why, g); }, says = async (id, part) => { await use(id); await p.wait(.7); if (part) { const l = [...await read()]; ok(`${id} says «${part}»`, [...l, p.heard.at(-1)?.text ?? ''].some(t => t.includes(part)), l.join(' | ')); } await quiet(); };
  const lays = async (q, l, r) => { await grab('entry', await id(q), l); await drop('entry', r === 'fresh' ? await get(`${F('entry')}.down[0]`) : await id(r)); await settle(); };
  /* A tap on bare ground sends him there. Press as often as there is a button, or E at will on a keyboard. */
  const againAndAgain = async () => { if (!p.phone || await get('!!(game.ui.saying || game.spot)')) await p.act(); };
  const stray = {
    road: async () => {
      await p.go(40, 20, { near: 1 }); await goals('for whoever ran past her'); await p.go(23, 9, { near: 1 }); await p.wait(.6); ok('he has seen it before anybody spoke of it', (await mem()).seen || await get(`${P}.talking`)); await quiet(); await wants(L.GOALS.road.ask.text); await says('window', L.ROAD.early.window[0]); await shot('stray-window'); await use('window'); await p.wait(1.4); await shot('stray-scarecrow'); await quiet(); heard(L.ROAD.early.window[1]); await says('driver', 'Από χθες έχω κόκκινο'); await shot('stray-driver'); await wants(L.GOALS.road.red.text); await says('train', 'Μην ανέβεις ακόμα'); await says('signal', 'έχει κολλήσει στο κόκκινο'); await goals('beside the train');
      await go({ x: 17, z: -6 }, 1); await go({ x: 8, z: -12.4 }, 1); await says('plan', 'ένα σχέδιο με έναν κύκλο μόνο'); await goals('at the drawing, before anybody asked him'); await shot('stray-plan'); for (const [who, part] of [['later-toMountain', 'Το τρένο δεν έχει φτάσει ακόμα ως εδώ.'], ['scarecrow', 'καπέλο σταθμάρχη'], ['reaper', 'δεν λέει να νυχτώσει'], ['clock', 'εφτά και δώδεκα'], ['carter', 'Έχω φέρει ψάρια από χθες'], ['sacks', 'Αυτά τα σακιά έχουν σιτάρι.'], ['tank', 'φωλιά πελαργού'], ['handcar', 'Πάω στον πύργο'], ['mill', 'το κλειδί το έχει ο Τάσος']]) { await says(who, part); if (['reaper', 'carter', 'handcar', 'mill'].includes(who)) await shot(`stray-${who}`); } await goals('after all that');
      await go({ x: 23, z: 7.6 }, 1.5); await go({ x: 29, z: 8 }, 1); await says('lena'); await until('game.mem.lena === 1', 20);
    },
    entry: async () => {
      await go({ x: 17, z: -9 }, 1.2); await quiet(); await wants(L.GOALS.entry.lever.text, true); await onto('entry', { state: 'p0' }); await goals('for whoever goes to the circle first'); const S = `${P}.S.entry.probe.small`; await go(await get(`${P}.P.lever`), .4); for (let i = 0; i < 400 && (await mem()).judged !== 5; i++) { if (await get(`!!${S}?.asking`)) { const { w } = await get(`(s => ({ w: s.w }))(${S})`); await p.wait(.5); if (p.phone) await p.click(lets(w) ? L.ENTRY.judge.yes : L.ENTRY.judge.no); else await p.key(lets(w) ? 'KeyE' : 'KeyQ'); await p.wait(.5); } else { await againAndAgain(); await p.wait(.2); } } ok('five small trains, however often he presses', (await mem()).judged === 5); await quiet(); await onto('entry', { state: 'p0' }); await quiet(); await onto('entry', { state: 'p0' }); await until(`${P}.S.entry.goal({}).text.startsWith('Πιάσε')`, 30); await quiet(); await grab('entry', 'p0', 'b'); await p.go(16.4, -17.4, { near: 1 }); ok('the arrow does not leave its machine', await get(`!${F('entry')}.held`)); await goals('for whoever goes away');
      await lays('clear', 'b', 'clear'); await lays('clear', 'a', 'fresh'); await go({ x: 21, z: 7 }, 1.4); await says('train', 'Μην ανέβεις ακόμα'); await goals('in the middle of it'); await again(); ok('it lies there as he left it', await get(`${F('entry')}.machine.moves.length === 2`)); await goals('after a reload');
      await onto('entry', { state: await id('cargo') }); await quiet(); await lays('cargo', 'a', 'cargo'); await lays('cargo', 'b', 'fresh'); for (const q of ['cargo', 'clear']) { await onto('entry', { state: await id(q) }); await p.act(); await settle(); } for (let i = 0; i < 60 && !(await mem()).entered; i++) { await againAndAgain(); await p.wait(.4); } ok('it is in, however often he presses', (await mem()).entered); await settle(); await goals('when it is in');
    },
    wire: async () => {
      await go({ x: 23.4, z: -11 }, 1); const rail = (i, o) => get(`${P}.things['line-${i}'].where(${JSON.stringify(o)})`), at = async (i, o, near = .3) => { const w = await rail(i, o); await far(w); p.still = true; await p.go(w.x, w.z, { near }); p.still = false; }; await at(2, { start: true }); await p.wait(.4); await at(2, { disc: '' }); await p.wait(.2); await p.act(); await p.wait(.4); await until(`!${P}.things['line-2'].led`, 9); await p.wait(.3); await at(2, { end: true }, .7); await p.wait(1); await quiet(); ok('a line counts only once somebody has asked', !(await mem()).signs?.length); await goals('on the lines');
      const T = await get(`${P}.P.telegraph`); await go({ x: 24, z: -16 }, 1.5); await go({ x: T.x + 1, z: T.z + 1.4 }, 1); for (let i = 0; i < 30 && !asked; i++) { await read(); await p.wait(.4); } await p.choose(2); asked = null; await quiet(); await p.wait(1); if (!await get(`${P}.S.wire.probe.writing`)) { await use('telegraph'); await p.wait(1.2); } for (const k of ['KeyA', 'KeyX', 'KeyB', 'Digit8', 'KeyA', 'Digit8']) { await p.key(k); await p.wait(.15); } if (p.phone) await p.click('.telegraph .main'); else await p.key('KeyE'); await until('game.mem.sent', 25); await settle(); await goals('when it is green');
      await go({ x: 23.4, z: -8 }, 1.5); await go({ x: 23.6, z: 7.6 }, 1); await go({ x: 31, z: 8.4 }, 1); await says('train', L.PEOPLE.driver[1]); await until('!!game.mem.unloaded', 90); await shot('stray-no-paper');
    },
    exit: async () => {
      await go({ x: 36, z: 8.6 }, 1); await settle(); await use('train'); await p.wait(1.4); await p.walk(0, 1, .5); await p.wait(1); ok('he may get off before he has blown the whistle', await get(`!${P}.bench.on`)); await goals('for whoever got off'); await quiet(); await use('train'); await p.wait(1.4); await quiet(); await p.act(); for (let i = 0; i < 30 && !(await mem()).red; i++) { await againAndAgain(); await p.wait(.5); } ok('red', (await mem()).red); await quiet(); await p.wait(.6); if (await get(`!!${P}.bench.on`)) await p.act(); await p.wait(1.2); await says('train', 'το σήμα είναι κόκκινο'); await goals('at the red light');
      await go({ x: 23, z: 9 }, 1); await go({ x: 23, z: 1 }, 1.5); await go({ x: 16, z: -12.6 }, 1.5); await goals('at the wrong drawing'); await go({ x: 23.4, z: 8 }, 1.5); await go({ x: 15, z: 13 }, 1); await p.wait(1); await quiet(); await use('copy').catch(() => p.act()); await until('game.mem.copied', 25); await settle(); await onto('exit', { plate: ['clear', 'a', 'cargo'] }, .3); await p.act(); await p.wait(.6); await again(); ok('the arrow that was turned stays turned', await get(`${F('exit')}.turned.length === 1`)); await goals('after a reload');
      await onto('exit', { plate: ['cargo', 'b', 'mess'] }, .3); await p.act(); await settle(); await onto('exit', { state: 'mess' }); await p.act(); await settle(); await again(); ok('what he has taken out stays out', await get(`${F('exit')}.gone.length === 1 && ${F('exit')}.start === 'clear'`)); await goals('with an empty place'); await onto('exit', { state: 'fresh' }); await p.act(); await settle(); await onto('exit', { socket: ['fresh', 'ε'] }, .3); await p.act(); await p.wait(.3); await quiet(); await p.go(24, 23, { near: 1 }); ok('nor does this arrow leave its machine', await get(`!${F('exit')}.held`)); await goals('for whoever went away'); await again(); ok('the new circle is there', await get(`${F('exit')}.start === 'fresh'`));
      for (const [n, to] of [['ε2', 'cargo'], ['ε', 'clear']]) { await onto('exit', { socket: ['fresh', n] }, .3); await p.act(); await p.wait(.3); await quiet(); await onto('exit', { state: to }, .5); await p.act(); await settle(); } await onto('exit', { state: 'cargo' }); await p.act(); for (let i = 0; i < 80 && !(await mem()).out; i++) { await againAndAgain(); await p.wait(.4); } ok('green, however often he presses', (await mem()).out); await settle(); await goals('when it is green');
    },
    switch: async () => {
      await go({ x: 23, z: 9 }, 1); await use('train'); await p.wait(1.3); ok('nobody holds the train for a paper', await get(`!game.mem.sheets?.marina && !!${P}.bench.on`)); await quiet(); await p.act(); await p.wait(2); await p.act(); for (let i = 0; i < 120 && !(await mem()).atSwitch; i++) { await againAndAgain(); await p.wait(.5); } ok('he is there, however often he presses', (await mem()).atSwitch); await quiet(); await p.walk(0, 1, .4); await p.wait(1.2);
      await go({ x: 24, z: 8.6 }, 2); await goals('back at the station'); ok('grandma came along', await get(`Math.hypot(${P}.WHO.granny.x - game.hero.x, ${P}.WHO.granny.z - game.hero.z) < 9`)); await use('marina'); await quiet(); await until(`!!${P}.paper`, 20); await p.wait(.8); await shot('stray-marina-paper'); for (let i = 0; i < 12 && !await get(`!!document.querySelector('.exam-sheet [data-do=later]')`); i++) { if (p.phone) await p.click('.exam-sheet [data-do=next], .exam-sheet [data-do=read]'); else await p.key('KeyE'); await p.wait(.6); } if (p.phone) await p.click('.exam-sheet [data-do=later]'); else await p.key('KeyQ'); await p.wait(1.2); await quiet(); heard(L.LATER); await goals('with the paper put away');
      await go({ x: 31, z: 8.2 }, 1); await use('lena'); await quiet(); await until(`!!${P}.paper`, 20); await p.wait(1.6); await shot('stray-lena-paper'); if (p.phone) await p.click('.exam-sheet .back'); else await p.key('KeyQ'); await p.wait(1.4); await quiet(); ok('the paper of Lena can be put away as well', await get(`!document.querySelector('.exam-sheet')`));
      await go({ x: -52, z: 12.5 }, 1); await p.wait(1); await quiet(); for (const q of ['engine', 'people']) { await onto('mountain', { state: q }); await p.act(); await settle(); } await until('game.mem.lamp', 20); await quiet(); await goals('with the light on'); await p.go(-70, 13, { near: 1.5 }); await until(`${P}.room.train.at === 'stop' && !${P}.room.train.moving`, 40);
    },
    leave: async () => {
      await go({ x: -73, z: 8 }, 2); await quiet(); await use('train'); await p.wait(1.4); await p.walk(1, 0, .5); await p.wait(1.2); ok('he may still get off', await get(`!${P}.bench.on`)); await goals('for whoever got off'); await parts.leave();
    }
  };

  stray.paper = stray.marina = async () => {};   /* he takes none */
  /** The way of this script: a long station is two runs. START: what is remembered at the beginning of a second half. */
  const WAY = STATIONS.flatMap(s => [s, ...{ wire: ['paper'], exit: ['marina'], silo: ['letter'] }[s] ?? []]), START = { paper: () => ({ ...before('hour'), sheets: {} }), marina: () => ({ ...before('switch'), sheets: { lena: true } }), letter: () => ({ ...before('silo'), atStop: true, tasos: 1, fooled: 2, upto: 3 }) };

  /** --breaks: he goes out by the menu, closes the page, and starts the machine again. What he did stays, and there is always a goal. */
  const breaks = async name => {
    const kept = await mem(), g = await goal(), same = async what => { const m = await mem(), lost = Object.keys(kept).filter(k => k !== 'at' && JSON.stringify(m[k]) !== JSON.stringify(kept[k])); ok(`${name}: ${what} keeps everything`, !lost.length, lost.join(' ')); };
    const menu = async what => { if (p.phone) await p.click('.halt'); else await p.key('Escape'); await p.wait(.6); await p.click(what); await p.wait(2.5); };
    const now = async what => { if (await get(`${P}.talking`)) { await quiet(); await p.wait(.6); } const t = await goal(); ok(`${name}: a goal after ${what}`, !!t, t); console.log(`  ${what}: ${g} → ${t}`); await shot(`x-${name}-${what}`); };
    await menu('[data-room=leave]'); await until(`game.name === 'k25' && game.mode === 'play'`, 20); await p.wait(1.2); await p.travel('k25/plain'); await p.wait(2); await same('leaving'); await now('leave');
    await p.reload(); await p.travel('k25/plain'); await p.wait(2); await same('a reload'); await now('reload'); if (await get('!!game.place.begun?.()')) { await menu('[data-room=again]'); await now('again'); } await quiet();
  };
  /** Every goal line but those of a paper: how many there were, and whether each could be read. One that only counts on is the same line. */
  const count = () => {
    const plain = g => g?.text?.replace(/ \(\d από \d\)$/, ''), line = p.goals.slice(first).filter((g, i, l) => plain(g) !== plain(l[i - 1])), all = line.map((g, i) => { const s = (line[i + 1]?.at ?? Infinity) - g.at; return { ...g, stood: s < 0 ? Infinity : s }; }).filter(g => g.text && g.want), short = 'breaks' in p.options ? [] : all.filter(g => g.stood < 1.9);   /* below nothing: the page was closed in between. With --breaks it is he who closes it, whatever stands there */
    console.log(`\n--- ${all.length} goal lines. The shortest: ${[...all].sort((a, b) => a.stood - b.stood).slice(0, 4).map(g => `${g.stood.toFixed(1)} s «${g.text}»`).join(', ')}`); ok('no goal line is gone before it can be read', !short.length, short.map(g => `${g.stood.toFixed(1)} s «${g.text}»`).join(' | '));
  };

  await p.begin(); await get(`import('/src/content/bag.js').then(m => m.takeBag(game))`);
  const known = (START[from] ?? (() => before(from)))(); if (way === 'strays' && known.sheets?.lena) { known.unloaded = true; known.sheets = {}; }   /* who takes no paper */
  if (from !== 'road') await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/plain'] ??= {}, ${JSON.stringify(known)}); save.keep(); })()`);
  await p.travel('k25/plain'); const first = p.goals.length; await p.wait(1);   /* first: what the yard wanted before does not count */
  for (const name of WAY.slice(WAY.indexOf(from), to ? WAY.indexOf(to) : undefined)) { if ('breaks' in p.options) await breaks(name); pictures = name === 'hour' || !('hour-pictures' in p.options); console.log(`\n--- ${name}`); await (way === 'strays' && stray[name] || parts[name])(); }
  count(); console.log(JSON.stringify(await mem()));
};
