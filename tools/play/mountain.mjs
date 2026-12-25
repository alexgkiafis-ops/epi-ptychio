/* Plays the Βουνό (docs/places/mountain.md) from the platform to the cabin. Three ways:
     tools/turn.sh node tools/play.mjs tools/play/mountain.mjs /tmp/mountain [--way=intended|mistakes|strays] [--from=arrive|pile|ground|crane|crossing|rope|rule|both|leave] [--to=…] [--breaks] [--phone] [--size=390x844] [--limit=900]
   intended   as the design has it: every step, every line read
   mistakes   every wrong rule of the tables, wrong expressions, a wrong piece in every hole of a paper, a paper put away in the middle
   strays     nobody listens: he runs past everybody, pushes against whatever is shut, goes back the whole way, lets every machine lie in the middle and closes the page. He takes no paper
   --from     begins with what is remembered by then (before() of play.js), or in the middle of a station: --from=crane.1 is after the first piece of its STEPS      --to: stops before that station
   --breaks   leaves by the menu, reloads, and starts the machine again before every station: what he did stays, and there is always a goal
   What has to happen is checked in game.mem, what has to be said in the lines that were heard, and that whoever says something can be seen. The pictures are for the eye.
   At the end it says how many goal lines there were, and that none of them was gone before it could be read.

   A STATION IS PLAYED in mountain/station.mjs, arch.mjs or cable.mjs: export default kit => ({ pile: async () => { … } }). As long as nobody has built it, or nobody plays it, it is passed piece by piece (passes()).
   KIT
     p ok way wrong           the hands of tools/play.mjs · way: intended, mistakes or strays · wrong: is it mistakes?         L STEPS   lines.js, and what a station consists of
     get(code)  mem()  goal()  until(code, secs)          code of the page · what is remembered now · the text of the goal line
     quiet()  settle(secs)    reads until nobody talks · until nothing is said, shown or ridden any more, and he has something to do again        asked()   who asks something now, with the answers
     heard(part)  hears(part) this has been said · waits until somebody says it          showing(part, name)   line by line until this one is there and the camera has come to it, and a picture of it
     wants(part, arrow)       this is the goal, it has a want and a why, and its arrow is there: 'seen' 'edge' or true
     shot(name)  seen()       a picture · whoever has the word is in the picture
     go({ x, z }, near)  use(id)  onto(machine, where, near)  where(machine, where)       he walks there · to this spot, and E · onto a part of a drawing that was laid (its where())
     says(who, part)          talks to him, and this is what he says        shuts(name, { x, z }, yaw)   from there he pushes against it (yaw: 0 south, 90 east, 180 north, 270 west), and hears BARRIERS[name]
     up()                     both stairs up to the cable car                 fill(id, sheet, done)    a paper from its first E to the last            again()   the page is closed and opened again */
import { existsSync } from 'node:fs';
import * as L from '../../src/courses/k25/mountain/lines.js';
import { STATIONS, STEPS, before } from '../../src/courses/k25/mountain/play.js';

export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', [from, piece = 0] = (p.options.from || 'arrive').split('.'), to = p.options.to ?? null, P = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null, until = (code, secs = 25) => p.until(code, secs);

  /* ---------- What is said ---------- */
  let asked = null;   /* who asks something now, with the answers */
  const read = async () => { const all = await p.read(); asked = all.ask ?? null; return all.map(o => o.text); };
  const heard = part => ok(`«${part}»`, p.heard.some(o => o.text?.includes(part)), p.heard.slice(-4).map(o => o.text).join(' | '));
  const quiet = async () => { for (let i = 0; i < 12; i++) { await read(); if (asked) return; await p.wait(.35); if (!await get(`${P}.talking`)) return; } };
  const settle = async (secs = 60) => { await p.wait(.3); for (let t = 0; t < secs && await get(`${P}.talking || ${P}.thinks || ${P}.busy && !${P}.paper && !${P}.bench.on`); t += .3) { await read(); if (asked) return; await p.wait(.3); } await p.wait(.3); };
  const showing = async (part, name) => { for (let i = 0; i < 9 && !p.heard.at(-1)?.text?.includes(part); i++) { await p.act(); await p.wait(.3); } await p.wait(1.3); await shot(name); };
  /** The goal: the line may come a moment later, whatever stood there before stands for two seconds. */
  const wants = async (part, arrow) => {
    let g = await goal(); for (let i = 0; i < 40 && !g?.includes(part); i++) { if (await get(`${P}.talking`)) await read(); await p.wait(.2); g = await goal(); }
    ok(`goal: ${part}`, g?.includes(part), g); const w = await get(`${P}.asks`); ok('  and it says what is wanted and why', !!w.want && !!w.why, JSON.stringify(w));
    if (arrow !== undefined && !(w.at && await get(`Math.hypot(${w.at.x} - game.hero.x, ${w.at.z} - game.hero.z) < 5`))) ok('  and its arrow is there', !!(await p.state()).goal?.mark === !!arrow);   /* not over what he stands at */
  };
  const hears = async part => { for (let i = 0; i < 60 && !p.heard.some(o => o.text?.includes(part)); i++) { if (await get(`${P}.talking`)) { await p.wait(.2); if (await get('!!game.ui?.saying')) break; } await p.wait(.2); } };
  let shots = 0; const shot = name => p.shot(`${String(++shots).padStart(2, '0')}-${name}`);
  const seen = async () => { if (await get(`!!${P}.shown`)) return; const s = await get(`(w => { const a = ${P}.WHO[${P}.speaker]; if (!a) return { who: null }; const c = game.view.camera, v = new c.position.constructor(a.x, a.y + 1.2, a.z).project(c); return { who: ${P}.speaker, x: v.x, y: v.y, z: v.z, d: Math.hypot(a.x - game.hero.x, a.z - game.hero.z) }; })()`); if (s.who) ok(`${s.who} is seen while speaking`, s.z < 1 && Math.abs(s.x) < 1 && Math.abs(s.y) < 1.1, JSON.stringify(s)); };

  /* ---------- What the hands do ---------- */
  const F = id => `${P}.things['${id}']`, where = (id, o) => get(`${F(id)}.where(${JSON.stringify(o) ?? ''})`), over = id => get(`!!${F(id)}?.inside?.(game.hero.x, game.hero.z, .4)`);
  const far = async w => { for (let i = 0; i < 14; i++) { const h = await get('({ x: game.hero.x, z: game.hero.z })'), d = Math.hypot(w.x - h.x, w.z - h.z); if (d < 26) return; for (const [dx, dz] of [[0, 0], [0, 6], [0, -6]]) if (await p.go(h.x + (w.x - h.x) * 18 / d + dx, h.z + (w.z - h.z) * 18 / d + dz, { near: 3 }).then(() => true, () => false)) break; } };
  const go = async (w, near = .5) => { await far(w); await p.go(w.x, w.z, { near }); }, onto = async (id, o, near = .45) => { const w = await where(id, o); p.still = await over(id); await go(w, near); p.still = false; await p.wait(.15); };
  const use = async id => { const s = await get(`(s => s && { x: s.who?.x ?? s.x, z: s.who?.z ?? s.z })(game.place.spots.find(s => s.id === '${id}'))`); if (s) await far(s); await p.wait(1.1); await p.use(id); };   /* whoever has just spoken answers again after a moment */
  const says = async (who, part) => { await use(who); await p.wait(.4); await quiet(); heard(part); };
  const shuts = async (name, at, yaw) => { await go(at, .6); await p.wait(1.1); await p.look(yaw, 10); await p.walk(0, 1, 1.8); await p.wait(.4); await quiet(); heard([L.BARRIERS[name]].flat()[0]); };
  /** Up both stairs to the cable car, from wherever he is on the other side of the bridge: in one piece it is too long a way for go(). */
  const up = async () => { for (const k of ['stairsFoot', 'stairsTop', 'stairs2Foot', 'stairs2Top']) { const at = await get(`${P}.P['${k}']`); if (await get('game.hero.y') < at.y + (k.endsWith('Top') ? -.5 : 1)) await go(at, .8); } await p.wait(.6); await quiet(); };
  const again = async () => { await p.reload(); await p.begin(); await p.travel('k25/mountain'); await p.wait(1.5); await quiet(); };

  /** A paper from its first E to the last. With mistakes: a wrong piece first in every hole, and once it is put away and taken again. */
  const fill = async (id, sheet, done) => {
    const bad = new Set(), gaps = sheet.parts.flatMap(x => Object.values(x.gaps ?? {})), plain = t => t.replace(/[^Ͱ-Ͽἀ-῿]/g, ''); let left = !wrong, n = 0, pics = 0;
    await until(`!!${P}.paper`, 25); await p.wait(.8); await shot(`${id}-paper`);
    for (; n < 140 && !await get(done); n++) {
      const [ask, q, ids, late] = await get(`(e => e ? [e.dataset.ask ?? null, e.innerText, [...e.querySelectorAll('[data-do^="piece:"]:not([disabled])')].map(b => b.dataset.do.slice(6)), !!e.querySelector('[data-do=later]')] : [null, '', [], false])(document.querySelector('.exam-sheet'))`);
      if (!q) { if (await get(done)) break; if (n > 3 && !await get(`${P}.busy || ${P}.talking`)) await use(id); await quiet(); await p.wait(.4); continue; }
      if (ask === 'gap' && ids.length) {
        const g = gaps.find(x => plain(q).includes(plain(x.ask)) && x.choices.length >= ids.length), no = g?.choices.findIndex(c => !c.ok), yes = g?.choices.findIndex(c => c.ok), key = g?.ask, first = wrong && !bad.has(key) && no >= 0;
        if (late && !left && bad.size > 0) { left = true; await p.wait(.6); if (p.phone) await p.click('.exam-sheet [data-do=later]'); else await p.key('KeyQ'); await p.wait(1.4); await quiet(); ok(`${id}: he has put it away, and nothing is lost`, await get(`!document.querySelector('.exam-sheet') && !!game.mem.drafts`)); heard(L.LATER); await use(id); await quiet(); continue; }
        if (pics < 2) { pics++; await shot(`${id}-gap-${pics}`); }
        const pick = ids[first ? no : yes] ?? ids[0]; if (first) bad.add(key); await p.click(`.exam-sheet [data-do="piece:${pick}"]`);
      } else { const tap = p.phone && await get(`['.lines li.bad[data-do]', '[data-do=read]', '[data-do=next]'].find(q => document.querySelector('.exam-sheet ' + q)) ?? null`); if (tap) await p.click(`.exam-sheet ${tap}`); else await p.key('KeyE'); }
      await p.wait(.55);
    }
    ok(`${id}: the paper is written`, await get(done), `${n} rounds`); await shot(`${id}-written`); await quiet();
  };

  /* ================ The stations ================ */
  /** Nobody has built it, or nobody plays it: piece by piece, and every goal on the way has its want and its why. */
  const passes = async name => { for (let i = 0; i < 12 && await get(`${P}.station === '${name}'`); i++) { await p.wait(.5); const w = await get(`${P}.asks`); ok(`${name}, ${i}: «${await goal()}» has a want and a why`, !!w.want && !!w.why); if (await get(`!${P}.S['${name}'].skipped`)) return ok(`${name} is built, and nobody plays it yet`, false); await get(`${P}.pass()`); await p.wait(2.2); } };
  const parts = {
    arrive: async () => {
      await p.wait(1.2); await wants(L.GOALS.pile.out.text, true); await seen(); await shot('arrive'); await showing('Το τελεφερίκ είναι', 'cable'); await quiet(); for (const [, line] of L.ARRIVE) heard(line); ok('he knows where they are', (await mem()).met);
    },
    leave: async () => {
      await wants(L.GOALS.leave.board.text, true); await up(); await shot('cabin'); await use('cabin'); await p.wait(1.4); await wants(L.GOALS.leave.ring.text); await until(`Math.hypot(${P}.WHO.granny.x - game.hero.x, ${P}.WHO.granny.z - game.hero.z) < 1.6`, 6); await p.wait(.6); await shot('sits'); ok('grandma sits beside him', await get(`Math.hypot(${P}.WHO.granny.x - game.hero.x, ${P}.WHO.granny.z - game.hero.z) < 1.6`));
      await p.act(); await p.wait(3); await shot('leaves'); for (let i = 0; i < 40 && await get(`game.name === 'k25/mountain'`); i++) { await quiet(); await p.wait(.5); if (i === 1) await shot('on-the-way'); } for (const line of [...L.LEAVING.ride, L.LEAVING.sleep].flat()) heard(line); ok('he wakes up in class', await get(`game.name === 'k25'`)); await p.wait(2); await shot('class');
      await p.travel('k25/mountain'); await p.wait(1.5); await wants(L.SOFAR.goal); await shot('back'); await says('granny', L.IDLE.leave);
    }
  };
  const kit = { p, ok, way, wrong, L, STEPS, get, mem, goal, until, quiet, settle, asked: () => asked, heard, hears, showing, wants, shot, seen, go, use, onto, where, says, shuts, up, fill, again }, stray = {};
  /** For whoever strays: before a station he tries whatever is shut there. */
  const walls = {
    pile: async () => { await shuts('gate', { x: 42.8, z: 0 }, 270); await shuts('wall', { x: 52, z: 18.2 }, 0); }, ground: async () => { await shuts('gap.water', await get(`${P}.P.edge`), 270); await says('stavros-up', L.PEOPLE.stavros[0]); for (const id of ['hammer', 'barrow', 'donkey', 'cauldron']) await says(id, L.PEOPLE[id][0]); },
    rope: async () => { await shuts('lift', { x: -.6, z: 1.9 }, 270); await says('rope', L.PEOPLE.rope[1]); }, rule: async () => { await up(); const c = await get(`${P}.P.crank`); await shuts('crank', { x: c.x - 1.9, z: c.z - .6 }, 90); heard(L.BARRIERS.crank[1][1]); await shuts('cabin.shut', await get(`${P}.P.ladder`), 180); }
  };
  /** What nobody listens to: strayed parts are named strays.<station>. */
  for (const file of ['station', 'arch', 'cable']) if (existsSync(new URL(`./mountain/${file}.mjs`, import.meta.url))) { const { strays = {}, ...more } = (await import(`./mountain/${file}.mjs`)).default(kit); Object.assign(parts, more); Object.assign(stray, strays); }

  /** --breaks: he goes out by the menu, closes the page, and starts the machine again. What he did stays, and there is always a goal. */
  const breaks = async name => {
    const kept = await mem(), g = await goal(), same = async what => { const m = await mem(), lost = Object.keys(kept).filter(k => k !== 'at' && JSON.stringify(m[k]) !== JSON.stringify(kept[k])); ok(`${name}: ${what} keeps everything`, !lost.length, lost.join(' ')); };
    const menu = async what => { if (p.phone) await p.click('.halt'); else await p.key('Escape'); await p.wait(.6); await p.click(what); await p.wait(2.5); };
    const now = async what => { const t = await goal(); ok(`${name}: a goal after ${what}`, !!t, t); console.log(`  ${what}: ${g} → ${t}`); await shot(`x-${name}-${what}`); };
    await menu('[data-room=leave]'); await until(`game.name === 'k25' && game.mode === 'play'`, 20); await p.travel('k25/mountain'); await p.wait(1.5); await same('leaving'); await now('leave');
    await p.reload(); await p.travel('k25/mountain'); await p.wait(1.5); await same('a reload'); await now('reload'); if (await get('!!game.place.begun?.()')) { await menu('[data-room=again]'); await now('again'); } await quiet();
  };
  /** Every goal line but those of a paper: how many there were, and whether each could be read. */
  const count = () => {
    const line = p.goals.filter((g, i) => g.text !== p.goals[i - 1]?.text), all = line.map((g, i) => { const s = (line[i + 1]?.at ?? Infinity) - g.at; return { ...g, stood: s < 0 ? Infinity : s }; }).filter(g => g.text && g.want), short = all.filter(g => g.stood < 1.9);   /* below nothing: the page was closed in between */
    console.log(`\n--- ${all.length} goal lines. The shortest: ${[...all].sort((a, b) => a.stood - b.stood).slice(0, 4).map(g => `${g.stood.toFixed(1)} s «${g.text}»`).join(', ')}`); ok('no goal line is gone before it can be read', !short.length, short.map(g => `${g.stood.toFixed(1)} s «${g.text}»`).join(' | '));
  };

  await p.begin(); await get(`import('/src/content/bag.js').then(m => m.takeBag(game))`);
  const known = before(from, +piece); if (way === 'strays') { known.over = known.sheets; known.sheets = {}; }   /* who takes no paper */
  if (Object.keys(known).length) await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/mountain'] ??= {}, ${JSON.stringify(known)}); save.keep(); })()`);
  await p.travel('k25/mountain'); await p.wait(1);
  for (const name of STATIONS.slice(STATIONS.indexOf(from), to ? STATIONS.indexOf(to) : undefined)) { if ('breaks' in p.options) await breaks(name); console.log(`\n--- ${name}`); if (way === 'strays') await walls[name]?.(); await (way === 'strays' && stray[name] || parts[name] || (() => passes(name)))(); }
  count(); console.log(JSON.stringify(await mem()));
};
