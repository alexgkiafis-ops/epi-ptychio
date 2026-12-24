/* How the two machines with their desk look, and everything pair.js promises. Each tape is a strip.js. Which machine moves and what opens is turns.js. */
import { loft } from '../../../engine/shapes.js';
import { tape as paperTape } from '../../../ui/pieces.js';
import { createLever } from './lever.js';
import { createStrip } from './striplook.js';
import { named } from './striphands.js';
import { C, INK, THREE, away, bar, ease, fitted, moving, pulse, sheet, stand, thing } from './tools.js';
import { pack, should, together, unpack, wrongWord } from './turns.js';

const SETS = [
  { id: 'order', head: 'Σειρά', title: 'Μοχλός «Σειρά»', ways: [['row', 'η μία\nμετά την\nάλλη'], ['turns', 'εναλλάξ,\nένα βήμα\nη καθεμία']] },
  { id: 'stop', head: 'Ανοίγω όταν σταματήσει', title: 'Μοχλός «Ανοίγω όταν σταματήσει»', ways: [['one', 'η μία'], ['both', 'και οι δύο']] }];
const SIGN = { or: 'Ανοίγω σε όποιον έχει σφραγίδα\nαπό το Αρχείο ή από το Φυλάκιο', and: 'Ανοίγω σε όποιον έχει\nκαι τις δύο σφραγίδες' }, MARKS = 'a: σφραγίδα του Αρχείου · bb: σφραγίδα του Φυλακίου';

export function createPair(game, machines, { id = 'pair', at, face = Math.PI * 1.5, strips: ats, boards, want = 'or', names = ['M_1', 'M_2'], small = false, cells = 7, length = 14, size = small ? .5 : 1.5, signs = SIGN, marks = MARKS, signAt, trial: tries = true, on = {} } = {}) {
  /* The desk looks back at the reader: local x is to his right, local z towards him. */
  const S = stand(at, face + Math.PI), { group } = S, k = small ? .62 : 1, y0 = at.y ?? 0, f = face + Math.PI / 2, side = small ? 1.15 : 5, back = small ? .4 : 3.4;
  group.name = `desk ${id}`; group.scale.setScalar(k);
  const noise = (name, o) => game.sound?.(name, { x: at.x, z: at.z, ...o });
  const lines = [-1, 1].map((s, i) => {
    const p = ats?.[i] ?? S.world(s * side, 0, back), own = boards === null ? null : boards?.[i] ?? { ...stand({ x: p.x, y: y0, z: p.z }, S.face).world(s * (size / 2 + (small ? 1.7 : 3.2)), 0, 0), face: S.face };
    return createStrip(game, machines[i], { id: `${id}-${i + 1}`, at: { x: p.x, y: p.y ?? y0, z: p.z }, face: f, look: face, size, cells, length, lantern: true, post: { ...S.world(s * (side + (small ? .7 : 1.9)), 0, small ? -.5 : -2.6), y: p.y ?? y0, face: S.face }, board: own && { columns: 1, head: `Μηχανή ${names[i]}`, scale: small ? .5 : 1, ...own }, on: { halt() { on.halt?.({ i }); }, far() { on.far?.({ i }); }, changed() { papers?.fresh(); } } });
  });
  const set = { order: null, stop: null };
  let may = false, hint = null, blamed = null, papers = null, playing = 0, rolling = null, speed = 3;

  /* ---------- The desk ---------- */
  const HALF = 2.05, W = HALF * 2 + .2;
  group.add(thing([
    [bar(-W / 2, W / 2, 0, .1, -.5, .32, 'y'), C.dark], [bar(-W / 2 + .1, W / 2 - .1, .1, .84, -.42, .24, 'yY'), C.steel], [bar(-W / 2 - .06, W / 2 + .06, .84, .94, -.54, .38), C.brass], [bar(-W / 2, W / 2, .94, 2.1, -.5, -.4), C.slate], [bar(-W / 2 - .06, W / 2 + .06, 2.1, 2.18, -.54, -.34), C.brass],
    [bar(-.03, .03, .94, 2.1, -.4, -.36), C.brass]]));
  const arms = SETS.map((q, j) => {
    const x = (j - .5) * HALF, g = moving([[bar(-.04, .04, 0, .34, -.04, .04), INK, { line: false }], [loft([[.28, .06], [.32, .12], [.45, .12], [.5, .06]], 8), '#e2452b']]);
    g.position.set(x, .94, .2); group.add(g); group.add(thing([[bar(x - .3, x + .3, .93, .99, 0, .36), C.iron]]));
    sheet(game, group, { at: { x, y: 1.95, z: -.4 }, w: HALF - .2, h: .28, ground: C.slate, draw: p => p.text(q.head, (HALF - .2) / 2, .14, { size: .26, ink: C.cream, wide: HALF - .25 }) });
    const plates = q.ways.map(([v, words], i) => { const w = HALF / 2 - .12, h = .74; return { v, tint: '', sign: sheet(game, group, { at: { x: x + (i - .5) * (HALF / 2 - .02), y: 1.41, z: -.4 }, w, h, fine: 170, ground: '#ffffff', draw: p => { p.box(.02, .02, w - .04, h - .04, { line: .02 }); fitted(p, words, w / 2, h / 2, { wide: w - .1, high: h - .06, most: .27 }); } }) }; });
    return { ...q, x, g, plates, lean: 0 };
  });
  const sw = 5, sh = 1.1, over = signAt ? null : new THREE.Group();
  if (over) { over.position.set(0, small ? 2.3 : 2.36, -.45); group.add(over); group.add(thing([[bar(-sw / 2 - .08, sw / 2 + .08, (small ? 2.3 : 2.36) - .08, (small ? 2.3 : 2.36) + sh + .08, -.52, -.45), C.wood], ...[-1, 1].map(s => [bar(s * (W / 2 - .1) - .06, s * (W / 2 - .1) + .06, 2, (small ? 2.3 : 2.36), -.52, -.44, 'yY'), C.wood])])); }
  const sign = signAt ? game.writing({ at: signAt, face: signAt.face ?? S.face, w: signAt.w ?? sw, h: signAt.h ?? sh, ground: C.cream, ink: INK, draw: () => {} }) : sheet(game, over, { at: { x: 0, y: sh / 2, z: 0 }, w: sw, h: sh, ground: C.cream, draw: () => {} });
  const written = () => { const w = signAt?.w ?? sw, h = signAt?.h ?? sh; sign.draw(p => { fitted(p, signs[want], w / 2, h * .37, { wide: w - .2, high: h * .66, most: h * .3 }); p.box(0, h * .74, w, h * .26, { line: 0, fill: '#ecd49a' }); p.text(marks, w / 2, h * .87, { size: h * .2, wide: w - .2 }); }); };
  written();
  const lever = tries && createLever(game, { id: `${id}-try`, at: S.world((W / 2 + .75) * k, 0, .1 * k), face: S.face, words: 'ΔΟΚΙΜΗ', title: 'Μοχλός της δοκιμής', when: () => !!may && !playing, refuse: () => !set.order || !set.stop, do: () => { on.try?.(); }, on: { refuse: () => on.try?.({ missing: arms.filter(a => !set[a.id]).map(a => a.id) }) } });
  const put = (q, v, tell = true) => { if (set[q] === v) return; set[q] = v; if (blamed === q) blamed = null; if (tell) { noise('switch'); on[q]?.(v); } };
  const spots = arms.map(a => { const p = S.world(a.x * k, 0, .75 * k); return { id: `${id}-${a.id}`, x: p.x, z: p.z, y: y0, w: .4, d: .4, reach: 1.15 * Math.max(.75, k), verb: 'Γύρνα', title: a.title, when: () => (may === true || may === a.id) && !playing, do: () => { put(a.id, set[a.id] === a.ways[0][0] ? a.ways[1][0] : a.ways[0][0]); } }; });
  if (lever) spots.push(...lever.spots);

  /* ---------- Trying it out ---------- */
  const waits = [], rest = secs => new Promise(ok => waits.push({ secs, ok })), past = s => s.now.head >= cells + 1;
  async function play(word, { speed: v = 3, fast = () => false } = {}) {
    const me = ++playing, live = () => me === playing, r = together(machines, word, { ...set });
    rolling = null; speed = v;
    for (const s of lines) { s.lantern(true); s.set(word); s.speed(v); }
    papers?.fresh();
    if (!fast()) await rest(.7);
    let n = 0;
    for (let at = 0; at < r.moves.length && live();) {
      const now = set.order === 'turns' ? r.moves.slice(at, at + 2) : r.moves.slice(at, at + 1), both = set.order === 'turns' ? [...new Set(now)] : now;
      for (const i of both) { const e = lines[i].step(); if (e) on.step?.({ i, steps: e.steps }); }
      at += both.length; if (set.order === 'turns') on.round?.({ n: ++n });
      papers?.fresh();
      if (!fast()) await rest(1 / v);
      if (!r.opens && lines.every((s, i) => s.now.halted || !r.runs[i].started || past(s) || !s.due)) break;
    }
    if (!live()) return null;
    if (!r.opens) rolling = { wait: 0, who: lines.filter((s, i) => r.runs[i].started && !s.now.halted) };
    playing = 0;
    return { word, opens: r.opens, want, right: r.opens === should(machines, word, want), round: r.round, runs: r.runs };
  }
  async function trial(words, { each, ...o } = {}) {
    let r = null;
    for (const w of words) { r = await play(w, o); if (!r) return null; await each?.(r); if (!r.right) return r; if (!o.fast?.()) await rest(.9); }
    return r;
  }
  function stopAll() { playing = 0; rolling = null; for (const w of waits.splice(0)) w.ok(); for (const s of lines) s.set(''); return me; }
  function panel() {
    if (papers) return papers;
    const box = document.createElement('div'), t = names.map(n => paperTape('', { name: n }));
    box.style.cssText = 'display:flex;flex-direction:column;align-items:stretch;gap:.35rem;max-width:100%'; box.append(...t);
    box.fresh = () => t.forEach((p, i) => { const n = lines[i].now; p.set(n.tape, n.head, named(machines[i].names, n.state)); p.look(n.halted ? 'good' : ''); });
    papers = box; box.fresh(); return box;
  }

  const all = new THREE.Group(); all.name = `pair ${id}`; all.add(group, ...lines.map(s => s.group), ...lever ? [lever.group] : []);
  const me = {
    group: all, spots, strips: lines, lever: lever || null, solids: [S.solid(0, -.08 * k, (W + .1) * k, .92 * k, 2 * k), ...lines.flatMap(s => s.solids), ...lever ? lever.solids : []],
    get order() { return set.order; }, get stop() { return set.stop; }, set(o) { for (const q of ['order', 'stop']) if (o[q] !== undefined) put(q, o[q], false); return me; },
    text: () => pack(set), load(t) { const o = unpack(t); set.order = o.order; set.stop = o.stop; blamed = null; return me; }, may(q) { may = q; return me; },
    play, trial, get playing() { return !!playing; }, wrong: (w = want) => set.order && set.stop ? wrongWord(machines, set, w) : null, stopAll,
    blame(q) { if (q && q !== blamed) noise('blame'); blamed = q ?? null; return me; }, get blamed() { return blamed; }, hint(q) { hint = q ?? null; lever && lever.hint(q === 'try'); return me; },
    get want() { return want; }, set want(w) { if (w !== want) { want = w; written(); } }, get paper() { return panel(); },
    where(q = 'desk') { const a = arms.find(a => a.id === q); return a ? S.world(a.x * k, 1.3 * k, .35 * k) : q === 'try' && lever ? lever.where : q === 0 || q === 1 ? lines[q].where('head') : S.world(0, 2.4 * k, 0); },
    get frame() { const c = S.world(0, 0, small ? -.6 : -2); return { yaw: face, pitch: small ? .5 : .44, up: small ? 1.6 : 2.2, reach: small ? 4.6 : 9.6, across: small ? 5 : 13.5, about: { x: c.x, z: c.z, k: .45 } }; },
    update(dt, time, who = game.hero) {
      for (const w of [...waits]) if ((w.secs -= dt) <= 0) { waits.splice(waits.indexOf(w), 1); w.ok(); }
      if (rolling && (rolling.wait += dt) > 1 / speed) { rolling.wait = 0; for (const s of rolling.who) if (s.now.head < length + 3) s.step(); else noise('disc', { gain: .2 }); }
      const near = away(who, at) < 24, blink = pulse(time);
      for (const a of arms) {
        const v = set[a.id], to = v === null ? 0 : v === a.ways[0][0] ? .62 : -.62, h = hint === a.id;
        a.lean = ease(a.lean, to, dt, 13); a.g.rotation.z = a.lean; a.g.scale.setScalar(h ? 1 + .14 * blink : 1);
        for (const p of a.plates) { const on = p.v === v, tint = on ? blamed === a.id ? '#ff8a70' : C.hot : h && blink > .5 ? '#ffe9a0' : '#b9b7cc'; if (p.tint !== tint) p.sign.tint(p.tint = tint); p.sign.show(near); }
      }
      lever && lever.update(dt, time);
      for (const s of lines) s.update(dt, time, who);
    }
  };
  return me;
}
