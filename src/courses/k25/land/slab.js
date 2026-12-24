/* The slab with the rules of a grammar and the bench on which words are made out of them (docs/places/mountain.md, 2, 4 and 6). On the slab one rule in every line,
   written as in the exam: S → aSb. An empty line is a socket with a wire and a «?». On the bench one stone for every symbol: uncut and violet for a μη τερματικό,
   cut and white for a τερματικό. What the hands do is rules.js. Whether the rules are right the place says. Try it: ?place=k25/land-mountain

     const slab = createSlab(game, grammar, { id: 'yard', x, z, y, face, lines: 6, letters: ['a', 'b'], spare, yours, bench, heap, want, on });
     scene.add(slab.group), world.solids.push(...slab.solids), spots: […slab.spots], slab.update(dt, time, who)
       grammar   as src/theory/grammar.js: { start: 'S', rules: [['S', ['a', 'S', 'b']], ['S', []]] }: the lines that are there, and that nobody can change
       face      where the slab looks. The slab is 2.4 × 3 m     lines   how many there are, at least as many as rules. The rest are empty, and the player's
       spare     rules that lie in a heap at heap: { x, z }: he takes one and lays it into an empty line        letters   for writing (a list, or an object with them as its keys), and vars: ['S', 'X', 'Y']
       yours     true: he writes the empty lines himself, with buttons in the panel
       bench     { x, z, long: 10, along: 'x' | 'z', face } or null: its middle. It looks as the slab does if face is not told, and one stands before it
       If slab and bench stand in one line, their middles are at least long / 2 + 1.6 m apart, else they stand in each other: for room.slabs.lift
                 (slab at x −44) that is bench: { …, x: -37.9, long: 9 }. Behind its bench, as in the yard, the slab is read over the stones
       While he is at the bench: game.frame(slab.frame), or the pigeon hides the stone he stands at
       room.slabs.yard of mountain/room.js can be spread into this as it is
       on        open({ at, sign, rules })   he stands at a stone and pressed E     letter({ at, sign })   the same at a τερματικό: it has no rules
                 rule({ at, line, rule, form, was })   a rule was used               word(w)   no μη τερματικό is left ('' is ε)
                 over({ at, rule })   it would have more letters than the word he wants (see want): not used     full({ at, rule })  more than 14 stones: not used
                 undo(form)   again()                                               take({ rule, from: line | null })  lay({ rule, line })  drop({ rule })
                 write({ line, rule, was })   erase({ line, was })   clear()         panel()   what slab.panel() shows is another now: game.panel(slab.panel(…)) again

   The bench    slab.form   the symbols that lie there     slab.trail   [{ form, at, rule, line }…] every step     slab.word   the word when it is ready, else null
                slab.derivation()   'S ⇒ aSb ⇒ aaSbb ⇒ aabb', as it is cut into the edge of the bench
                slab.open(at | null)   slab.use(line)   slab.back()  one step      slab.clear()  again from the S
                slab.want('aaabbb' | null)     he is to make this word: a rule that would give too many letters is not used
                slab.may({ bench, lines })     whether E does something there now. In the beginning both are true     slab.lock(yes)   nothing at all, while it is tried out
                await slab.derive('abab', { secs, fast, bad })   the bench makes this word by itself, step by step, and says true, or false: these rules do not make it.
                                               fast: () => s.skipped. bad: true: its stones are red in the end
                slab.ghost('bc' | null)        a word that the rules do not make lies there in grey, until something else is done
   The slab     slab.grammar   { start, rules } as it is now, for src/theory/grammar.js     slab.lines   [{ rule | null, mine }]     slab.missing   how many lines are empty
                slab.blame(line | 'X' | 'all' | null)   red. 'X': the lines of X      slab.shine(line)   one light      slab.hint('slab' | 'heap' | 'bench' | { stone: at } | { line } | null)
                slab.take(j)  slab.lay(line)  slab.lift(line)  slab.drop()  slab.held   → rule | null. Spots of the place itself want when: () => !slab.held && !slab.busy
                slab.put(line, rule | null)    at once, for the place      slab.write(line | null)   he writes this one now    slab.busy   he is writing or choosing
                slab.wipe()   «Σβήσε όλους τους κανόνες μου»
                slab.text()  slab.load(text)   what is the player's, a rule in every line, as parse() of grammar.js reads it. Broken text loads as nothing
   Both         slab.panel(…more) → for game.panel(), or null     slab.where('slab' | 'heap' | 'bench' | { stone: at } | { line })     slab.frame  slab.slabFrame   for game.frame()
                Call slab.drop() in stop() of the place: the pigeon keeps what it carries
   Sounds, unless silent: 'rule' (stone that is drawn), 'a' 'b' 'c' … when a stone is laid, 'lift' 'disc' 'back' 'blame' 'flip' 'unplug' 'word' */
import { shape } from '../../../engine/shapes.js';
import { derivation } from '../../../theory/grammar.js';
import { button, row, word } from '../../../ui/pieces.js';
import { MOST, createRules, spell } from './rules.js';
import { C, INK, THREE, bar, ease, moving, pulse, sheet, stand, thing } from './tools.js';

export const STONE = { cut: '#fbf3e0', raw: '#a678d8', word: '#6a2fa8', grey: '#9a97a8', bad: '#ff9078' };
const W = 2.4, H = 3, PITCH = .9, TOP = .5, LEAN = .67;   /* the slab, a stone and its neighbour, how high the bench is, how far the faces with the letters lean back */
const wide = t => [...t].reduce((n, c) => n + (/[A-ZΑ-Ω→]/.test(c) ? .66 : c === ' ' ? .28 : .5), 0);

/** The outline [[z, y]…] drawn out along x, as thick at every x as told: [[x, how much]…]. */
const loaf = (outline, along) => shape(tri => {
  const at = ([x, k], [z, y]) => [x, y * k, z * k, 0, 0], n = outline.length;
  for (let j = 1; j < along.length; j++) for (let i = 0; i < n; i++) { const a = at(along[j - 1], outline[i]), b = at(along[j], outline[i]), c = at(along[j], outline[(i + 1) % n]), d = at(along[j - 1], outline[(i + 1) % n]); tri(a, b, c); tri(a, c, d); }
  for (let i = 1; i < n - 1; i++) { const o = along[0], e = along.at(-1); tri(at(o, outline[0]), at(o, outline[i]), at(o, outline[i + 1])); tri(at(e, outline[0]), at(e, outline[i + 1]), at(e, outline[i])); }
}, { flat: true });
const FACE = [[.37, 0], [.37, .2], [-.1, .8], [-.36, .8], [-.36, 0]];

/** A rule in two colours, from the left: what is a μη τερματικό is violet, here and on the stones. */
function line(p, rule, isVar, x, y, { size, room }) {
  const k = Math.min(size, room / wide(spell(rule)) * .98), put = (t, ink) => { x += p.text(t, x, y, { size: k, ink, align: 'left' }).w; };
  put(rule[0], STONE.word); x += k * .2; put('→', INK); x += k * .2;
  for (const s of rule[1].length ? rule[1] : ['ε']) put(s, isVar(s) ? STONE.word : INK);
}

export function createSlab(game, grammar, { id = 'slab', x = 0, y = 0, z = 0, face = 0, lines = 0, letters = null, vars = null, spare = [], yours = false, bench = null, heap = null, want = null, silent = false, on = {} } = {}) {
  const S = stand({ x, y, z }, face), group = new THREE.Group(), noise = (name, at = { x, z }, o) => { if (!silent) game.sound?.(name, { x: at.x, z: at.z, ...o }); };
  let menu = null, hint = null, blamed = null, glint = null, hero = null, red = false, drawn = '', shown = '', still = true, wait = null;
  const tell = (name, e) => on[name]?.(e);
  const hands = createRules({ grammar, lines, letters, vars, spare, yours }, { on: {
    changed() { drawn = ''; },
    open(e) { noise('flip', B?.at); tell('open', e); }, letter(e) { noise('stuck', B?.at); tell('letter', e); },
    rule(e) { red = false; noise('rule', B?.at); e.rule[1].filter(s => !hands.isVar(s)).slice(0, 3).forEach((s, i) => noise(s, B?.at, { delay: .2 + i * .14 })); tell('rule', e); },
    word(w) { noise('word', B?.at, { delay: .5 }); tell('word', w); }, over(e) { noise('stuck', B?.at); tell('over', e); }, full(e) { noise('stuck', B?.at); tell('full', e); },
    undo(e) { red = false; noise('back', B?.at); tell('undo', e); }, again() { red = false; noise('back', B?.at); tell('again'); },
    take(e) { menu = null; blamed = null; head(); noise(e.from === null ? 'unplug' : 'lift', e.from === null ? K?.at : undefined); tell('take', e); }, lay(e) { blamed = null; head(); noise('disc'); tell('lay', e); }, drop(e) { head(); noise('back', K?.at); tell('drop', e); },
    write(e) { blamed = null; noise('disc'); tell('write', e); }, erase(e) { blamed = null; noise('back'); tell('erase', e); }, clear() { blamed = null; menu = null; head(); noise('back'); tell('clear'); }
  } });
  hands.want = want;
  const { isVar } = hands, n = hands.lines.length;
  group.name = `slab ${id}`; group.add(S.group);

  /* ---------- The slab, a line for every rule ---------- */
  S.group.add(thing([[bar(-W / 2 - .16, W / 2 + .16, 0, .16, -.34, .3, 'y'), '#8f7fa8'], [bar(-W / 2, W / 2, .16, H, -.2, .1, 'y'), '#d9cbe6'], [bar(-W / 2 - .05, W / 2 + .05, H, H + .1, -.24, .14), '#b8a4cf']]));
  const high = Math.min(.46, (H - .3) / Math.max(1, n)), yOf = i => H - .1 - high * (i + .5), LW = W - .26;
  const rows = hands.lines.map((r, i) => {
    const o = { i, mine: r.mine, was: undefined, tint: '', wire: null, k: 0 };
    o.sign = sheet(game, S.group, { at: { x: 0, y: yOf(i), z: .1 }, w: LW, h: high - .05, ground: C.cream, draw: () => {} });
    if (r.mine) {
      /* The wire to the tower: out of the socket, over the edge and up. It is cut when a rule stands there. */
      const g = new THREE.Group(), a = yOf(i), e = W / 2 + .07 + (i % 3) * .05;
      g.add(thing([[bar(LW / 2 - .16, LW / 2 - .02, a - .06, a + .06, .1, .19), C.dark], [bar(LW / 2 - .06, e, a - .018, a + .018, .13, .165), '#43324a', { line: false }], [bar(e - .02, e + .018, a - .018, H + .45, .13, .165), '#43324a', { line: false }], [bar(e - .02, e + .018, H + .41, H + .45, -.5, .165), '#43324a', { line: false }]], .014));
      S.group.add(g); o.wire = g;
    }
    return o;
  });
  function carve(o, rule) {
    const h = high - .05;
    o.sign.draw(p => {
      if (rule) { p.box(0, 0, LW, h, { line: 0, fill: o.mine ? '#fff6d8' : '#efe6f4' }); return line(p, rule, isVar, .14, h / 2, { size: Math.min(.36, h * .92), room: LW - .28 }); }
      p.box(0, 0, LW, h, { line: 0, fill: '#6b5a80' });
      p.line([[.06, .05], [LW - .06, .05], [LW - .06, h - .05], [.06, h - .05]], { line: .025, ink: C.hot, dash: [.1, .09], close: true }); p.text('?', LW / 2, h / 2, { size: Math.min(.36, h * .9), ink: C.hot });
    });
  }

  /* ---------- The heap: strips that somebody pulled out ---------- */
  const K = heap && hands.heap.length ? stand({ x: heap.x, y: heap.y ?? y, z: heap.z }, heap.face ?? face) : null;
  if (K) {
    K.at = { x: heap.x, z: heap.z }; group.add(K.group);
    K.group.add(thing([[bar(-1.05, 1.05, 0, .1, -.3, .5, 'y'), C.wood], [bar(-1.05, 1.05, .1, .16, .42, .5), C.plank]]));
    /* They lean on each other on a pallet, as they were thrown down: each is seen over the one before it. */
    K.strips = hands.heap.map((h, i) => {
      const g = strip(h.rule, 1.7); g.position.set([.08, -.12, .1, -.04, .06, -.08][i % 6], .1 + i * .22, .3 - i * .17); g.rotation.set(-.62, [.05, -.07, .04, -.05][i % 4], 0); K.group.add(g);
      return g;
    });
  }
  function strip(rule, w) {
    const g = new THREE.Group(), h = .36;
    g.add(thing([[bar(-w / 2, w / 2, 0, h, -.09, 0), '#d9cbe6']], .018));
    g.sign = sheet(game, g, { at: { x: 0, y: h / 2, z: 0 }, w: w - .04, h: h - .04, ground: '#fff6d8', draw: p => line(p, rule, isVar, .1, (h - .04) / 2, { size: .3, room: w - .24 }) });
    return g;
  }
  let load = null;
  function head() {
    if (load) { if (game.hero?.carrying === load) game.hero.carry(null); load.sign.remove(); load = null; }
    if (!hands.held) return;
    const g = new THREE.Group(), o = strip(hands.held, 1.3);
    o.rotation.x = -.9; o.position.set(0, .02, .1); g.add(o); g.sign = o.sign; load = g; game.hero?.carry(g, { weight: .3 });
  }

  /* ---------- The bench ---------- */
  const near = (a, b) => Math.cos(a - b), turned = !bench ? 0 : bench.face ?? (bench.along ? (bench.along === 'z' ? [Math.PI / 2, -Math.PI / 2] : [0, Math.PI]).sort((a, b) => near(b, face) - near(a, face))[0] : face);
  const B = bench ? stand({ x: bench.x, y: bench.y ?? y, z: bench.z }, turned) : null, long = bench?.long ?? 10, stones = [], leaving = [];
  let nothing = null, edge = null;
  if (B) {
    B.at = { x: bench.x, z: bench.z }; group.add(B.group);
    B.group.add(thing([[loaf([[.86, 0], [.86, .06], [.5, TOP], [-.5, TOP], [-.55, 0]], [[-long / 2, 1], [long / 2, 1]]), '#cdbbe0']], .03));
    const tilt = Math.atan2(.36, TOP - .06), l = Math.hypot(.36, TOP - .06);
    edge = sheet(game, B.group, { at: { x: 0, y: (TOP + .06) / 2, z: .68 }, tilt, w: long - .3, h: l - .04, fine: 100, ink: '#3a2352', draw: () => {} });
    edge.high = l - .04;
    nothing = sheet(game, B.group, { at: { x: 0, y: TOP, z: .02 }, face: 'up', look: Math.PI, w: .9, h: .8, ink: '#3a2352', draw: p => p.text('ε', .45, .4, { size: .8 }) });
    nothing.show(false);
  }
  function stone(sign) {
    const g = new THREE.Group(), raw = isVar(sign), w = raw ? .84 : .8;
    g.add(thing([[loaf(FACE, raw ? [[-.43, .8], [-.33, 1.02], [.02, .97], [.31, 1.05], [.43, .84]] : [[-.4, 1], [.4, 1]]), raw ? STONE.raw : STONE.cut]], raw ? .035 : .028));
    const s = game.writing({ on: g, face: 0, tilt: Math.atan2(.47, .6), at: { x: 0, y: .5, z: .135 }, lift: raw ? .045 : .012, w: w - .16, h: .7, fine: 110, ink: INK, text: sign });
    B.group.add(g);
    return { sign, g, s, raw, x: 0, y: 0, k: 1, sx: 1, late: 0, tint: '', body: g.children[0] };
  }
  const xOf = (i, m) => (i - (m - 1) / 2) * Math.min(PITCH, (long - .5) / Math.max(1, m));
  /** What lies on the bench from now on. What was there on both sides of the change stays and moves aside. */
  function lay(list) {
    const old = stones.map(o => o.sign);
    let a = 0, b = 0;
    while (a < old.length && a < list.length && old[a] === list[a]) a++;
    while (b < old.length - a && b < list.length - a && old[old.length - 1 - b] === list[list.length - 1 - b]) b++;
    if (a === old.length && a === list.length) return;
    const fresh = list.slice(a, list.length - b).map((s, j) => { const o = stone(s); o.y = still ? 0 : 1.5; o.k = still ? 1 : 0; o.late = still ? 0 : .12 + j * .09; o.x = xOf(a + j, list.length); return o; });
    leaving.push(...stones.splice(a, old.length - a - b, ...fresh));
    stones.forEach((o, i) => { if (still) { o.x = xOf(i, stones.length); } });
  }
  const gone = o => { o.s.remove(); o.g.removeFromParent(); };

  /** Everything that follows from what the hands did. */
  function dress() {
    const now = JSON.stringify([hands.lines, hands.pen, hands.form, hands.ghost, hands.heap.map(h => h.there)]);
    if (now === drawn) return;
    drawn = now;
    const pen = hands.pen;
    hands.lines.forEach((r, i) => {
      const o = rows[i], rule = pen?.line === i ? pen.left ? [pen.left, pen.body ?? []] : null : r.rule, t = rule ? pen?.line === i && !pen.body ? `${rule[0]} →` : spell(rule) : null;
      if (t !== o.was) { o.was = t; if (t?.endsWith('→')) o.sign.draw(p => { p.box(0, 0, LW, high - .05, { line: 0, fill: '#fff6d8' }); p.text(t, .14, (high - .05) / 2, { size: Math.min(.36, high * .8), align: 'left', ink: STONE.word }); }); else carve(o, rule); }
    });
    K?.strips.forEach((g, i) => { g.visible = hands.heap[i].there; g.sign.show(g.visible); });
    if (!B) return;
    const list = hands.ghost !== null ? [...hands.ghost] : hands.form;
    lay(list); nothing.show(!list.length); nothing.tint(hands.ghost !== null ? '#8a80a0' : '#ffffff');
    const text = hands.ghost !== null || hands.trail.length < 2 ? '' : hands.derivation();
    if (text !== edge.now) { edge.now = text; edge.draw(p => { if (text) steps(p, text); }); }
  }
  /** The steps on the edge of the bench. If there are too many, the first and the last ones. */
  function steps(p, text) {
    const parts = text.split(' ⇒ '), room = long - .5;
    let t = text;
    for (let cut = 1; wide(t) * .36 > room && cut < parts.length - 1; cut++) t = [parts[0], '…', ...parts.slice(cut + 1)].join(' ⇒ ');
    p.text(t, room / 2 + .1, edge.high / 2, { size: .4, wide: room });
  }

  /* ---------- What E does ---------- */
  const live = what => hands.allowed[what] && !hands.locked && !hands.pen && !menu, spots = [], filled = () => hands.lines.flatMap((r, i) => r.mine && r.rule ? [i] : []);
  const front = S.world(0, 0, .45);
  spots.push({ id: `${id}-slab`, x: front.x, z: front.z, y, w: .8, d: .8, reach: 1.7,
    verb: () => hands.held ? 'Βάλε εδώ' : yours ? 'Γράψε' : 'Σήκωσε', title: () => hands.held ? `Κανόνας ${spell(hands.held)}` : yours ? 'Κανόνα στην πλάκα' : `Κανόνας ${spell(hands.lines[filled()[0]].rule)}`,
    when: () => live('lines') && hands.open === null && !!(hands.held ? hands.lines.some(r => r.mine) : yours || filled().length && hands.heap.length),
    do() { if (hands.held) hands.lay(hands.free() < 0 ? filled()[0] : hands.free()); else if (!yours) hands.lift(filled()[0]); else if (filled().length) { menu = 'lines'; noise('flip'); } else { hands.write(); noise('flip'); } } });
  if (K) spots.push({ id: `${id}-heap`, x: heap.x, z: heap.z, y: heap.y ?? y, w: 1.4, d: .8, reach: 1.5, verb: 'Πάρε', title: 'Κανόνα από τον σωρό', when: () => live('lines') && !hands.held && hands.open === null && hands.heap.some(h => h.there), do() { menu = 'heap'; noise('flip', K.at); } });
  const seats = B ? Array.from({ length: MOST }, (_, i) => ({ id: `${id}-stone-${i}`, x: 0, z: 0, y: bench.y ?? y, w: .2, d: .2, reach: 1.15,
    verb: () => isVar(stones[i]?.sign) ? 'Διάλεξε κανόνα' : 'Κοίτα', title: () => isVar(stones[i]?.sign) ? `για το ${stones[i].sign}` : `Λίθος ${stones[i]?.sign}`,
    when: () => live('bench') && !hands.held && hands.ghost === null && hands.open === null && i < stones.length, do() { hands.opened(i); } })) : [];
  spots.push(...seats);
  const away = (p, m) => !hero || Math.hypot(hero.x - p.x, hero.z - p.z) > m;
  const byBench = () => { if (!B || !hero) return false; const dx = hero.x - bench.x, dz = hero.z - bench.z, c = Math.cos(turned), s = Math.sin(turned), a = dx * c - dz * s, b = dx * s + dz * c; return Math.abs(a) < long / 2 + 1 && Math.abs(b) < 2.8; };

  /* ---------- The panel ---------- */
  const digits = (list, name, act) => list.map((o, i) => button(name(o), () => act(o), { key: `Digit${i + 1}` })), close = () => { menu = null; hands.opened(null); hands.cancel(); };
  function parts() {
    const pen = hands.pen, leave = button('Άσε το', close, { key: 'KeyQ' });
    if (hands.locked) return [];
    if (pen) {
      const old = hands.lines[pen.line].rule;
      return [word([pen.left ?? '?', '→', ...pen.body ? pen.body.length ? pen.body : ['ε'] : ['?']], { name: pen.left === null ? 'Ποιο κεφαλαίο αλλάζει;' : 'Κανόνας' }), ...digits(hands.choices(), s => s, s => hands.sign(s)),
        ...pen.left !== null ? [button('Σβήσε', () => hands.unsign(), { key: 'KeyZ' })] : [], ...hands.sealed ? [button('Έτοιμο', () => hands.finish(), { key: 'KeyF' })] : [], ...old ? [button('Βγάλε τον κανόνα', () => hands.erase(pen.line), { key: 'KeyX' })] : [], leave];
    }
    if (menu === 'heap') return [...digits(hands.heap.map((h, j) => ({ ...h, j })).filter(h => h.there), h => spell(h.rule), h => hands.take(h.j)), leave];
    if (menu === 'lines') return [...digits([...hands.free() >= 0 ? [null] : [], ...filled()], i => i === null ? 'Καινούργιος κανόνας' : spell(hands.lines[i].rule), i => { menu = null; hands.write(i ?? undefined); }), button('Σβήσε όλους τους κανόνες μου', () => hands.wipe(), { key: 'KeyX' }), leave];
    if (hands.open !== null) return [word(hands.form, { at: hands.open, name: 'Λέξη' }), ...digits(hands.options(hands.open), o => spell(o.rule), o => hands.use(o.line)), leave];
    if (hands.held) return [button('Άφησέ το', () => hands.drop(), { key: 'KeyQ' })];
    if (!byBench() || !hands.allowed.bench) return [];
    if (hands.ghost !== null) return [button('Ξανά από το S', () => hands.clear(), { key: 'KeyR' })];
    return [word(hands.form, { name: 'Λέξη' }), ...hands.trail.length > 1 ? [button('Πάρε πίσω ένα βήμα', () => hands.back(), { key: 'KeyZ' }), button('Ξανά από το S', () => hands.clear(), { key: 'KeyR' })] : []];
  }
  const state = () => JSON.stringify([hands.locked, hands.pen, menu, hands.open, hands.held, hands.form, hands.ghost, hands.lines, hands.allowed, byBench()]);

  const rest = secs => new Promise(done => { wait?.done(); wait = { secs, done }; });
  const slab = {
    group, spots, solids: [S.solid(0, -.05, W + .3, .6, H), ...B ? [B.solid(0, .15, long, 1.42, TOP + .4)] : [], ...K ? [K.solid(0, .1, 2.1, .8, .5)] : []],
    get form() { return hands.form; }, get trail() { return hands.trail; }, get word() { return hands.word; }, derivation: hands.derivation,
    open: at => hands.opened(at), use: l => hands.use(l), back: () => hands.back(), clear: () => hands.clear(), want(w) { hands.want = w; return slab; }, may(o) { hands.may(o); return slab; }, lock(yes = true) { menu = null; hands.lock(yes); return slab; },
    async derive(w, { secs = .75, fast, bad = false } = {}) {
      const way = derivation(hands.grammar, w), at = hands.lines.flatMap((r, i) => r.rule ? [i] : []), was = hands.locked, quick = () => !!fast?.();
      if (!way) return false;
      slab.lock(true); red = false; hands.fresh();
      if (!quick()) await rest(secs * .6);
      for (const s of way) if (s.rule !== null) { hands.force(at[s.rule], s.at); noise('rule', B?.at); if (!quick()) await rest(secs); }
      red = bad; hands.lock(was);
      return true;
    },
    ghost(w) { red = false; hands.haunt(w); return slab; },
    get grammar() { return hands.grammar; }, get lines() { return hands.lines; }, get missing() { return hands.missing; }, get held() { return hands.held; }, get busy() { return hands.busy || !!menu; }, get locked() { return hands.locked; },
    blame(what) { if (what !== null && what !== undefined && what !== blamed) noise('blame'); blamed = what ?? null; return slab; }, get blamed() { return blamed; },
    shine(i) { glint = { i, t: 0 }; return slab; }, hint(what) { hint = what ?? null; return slab; },
    take: j => hands.take(j), lay: l => hands.lay(l), lift: l => hands.lift(l), drop: () => hands.drop(), put: (l, r) => hands.put(l, r), write: l => hands.write(l), wipe: () => hands.wipe(),
    /** The pen, for whoever draws his own buttons: choices(), sign(s), unsign(), finish(), cancel(), erase(line). */
    hands,
    text: hands.text, load(t) { blamed = null; menu = null; hands.load(t); head(); still = true; return slab; },
    panel(...more) { const list = parts(); return list.length || more.length ? row(...more, ...list) : null; },
    where(what) {
      if (what === 'heap') return K && K.world(0, 1.5, 0);
      if (what === 'bench') return B && B.world(0, 2, 0);
      if (what?.stone !== undefined) return stones[what.stone] ? B.world(xOf(what.stone, stones.length), 1.9, 0) : null;
      return what?.line !== undefined ? S.world(0, yOf(what.line) + .3, .2) : S.world(0, H + .7, 0);
    },
    get frame() { if (!B) return slab.slabFrame; const c = B.world(0, 0, .4); return { yaw: turned + Math.PI, pitch: .7, reach: 6.4, across: Math.min(long + .6, Math.max(6.5, stones.length * PITCH + 3)), about: { x: c.x, z: c.z, k: .55 } }; },
    get slabFrame() { const c = S.world(0, 0, .6); return { yaw: face + Math.PI, pitch: .2, reach: 4.4, across: 5, about: { x: c.x, z: c.z, k: .5 } }; },
    hurry() { still = true; const w = wait; wait = null; w?.done(); return slab; },
    update(dt, time, who = game.hero) {
      hero = who;
      if (wait && (wait.secs -= dt) <= 0) { const { done } = wait; wait = null; done(); }
      if (hands.pen && away({ x, z }, 4.5) || menu === 'lines' && away({ x, z }, 4) || menu === 'heap' && away(K.at, 3.5) || hands.open !== null && !byBench()) close();
      dress();
      const now = state(); if (now !== shown) { shown = now; tell('panel'); }
      const blink = pulse(time);
      rows.forEach((o, i) => {
        const r = hands.lines[i], bad = blamed === 'all' ? !!r.rule : blamed === i || typeof blamed === 'string' && r.rule?.[0] === blamed, lit = glint?.i === i && glint.t < 1 || hands.pen?.line === i;
        const hot = (hint === 'slab' && r.mine && !r.rule || hint?.line === i || hands.held && r.mine && !r.rule) && blink > .5, tint = bad ? blink > .3 ? '#ff7a5c' : '#ffb09c' : lit || hot ? '#ffe680' : '#ffffff';
        if (tint !== o.tint) { o.tint = tint; o.sign.tint(tint); }
        if (o.wire) { o.k = still ? +!r.rule : ease(o.k, r.rule || hands.pen?.line === i ? 0 : 1, dt, 7); o.wire.visible = o.k > .03; o.wire.scale.y = Math.max(.01, o.k); }
      });
      if (glint && (glint.t += dt / .9) >= 1) glint = null;
      K?.strips.forEach(g => { const tint = hint === 'heap' && blink > .5 ? '#ffe680' : '#ffffff'; if (g.tint !== tint) { g.tint = tint; g.sign.tint(tint); } });
      if (!B) { still = false; return; }
      const step = Math.min(PITCH, (long - .5) / Math.max(1, stones.length)), grey = hands.ghost !== null;
      stones.forEach((o, i) => {
        o.late = Math.max(0, o.late - dt);
        const open = hands.open === i, to = xOf(i, stones.length), nudge = hint?.stone === i || hint === 'bench' && o.raw;
        o.x = still ? to : ease(o.x, to, dt, 9); o.sx = still ? step / PITCH : ease(o.sx, step / PITCH, dt, 9);
        if (!o.late) { o.y = ease(o.y, open ? .14 : nudge ? .1 * blink : 0, dt, 9); o.k = ease(o.k, 1, dt, 14); }
        o.g.visible = o.k > .03; o.g.position.set(o.x, TOP + o.y, 0); o.g.scale.set(Math.max(.02, o.k * o.sx), Math.max(.02, o.k), Math.max(.02, o.k));
        const tint = grey ? STONE.grey : red ? STONE.bad : open || nudge && blink > .5 ? C.hot : o.raw ? STONE.raw : STONE.cut;
        if (tint !== o.tint) { o.tint = tint; for (const m of o.body.children) if (m.material.color && m.material.vertexColors) { tint === C.hot ? m.material.color.setRGB(o.raw ? 2.5 : 1, o.raw ? 3 : .7, o.raw ? .22 : .12) : m.material.color.set(tint === STONE.raw || tint === STONE.cut ? '#ffffff' : tint); } }
        const p = B.world(o.x, 0, .55); seats[i].x = p.x; seats[i].z = p.z;
      });
      for (const o of [...leaving]) { o.y += dt * 2.6; o.k = still ? 0 : ease(o.k, 0, dt, 9); o.g.position.set(o.x, TOP + o.y, 0); o.g.scale.setScalar(Math.max(.02, o.k)); if (o.k < .05) { gone(o); leaving.splice(leaving.indexOf(o), 1); } }
      still = false;
    }
  };
  if (bench) dress();
  return slab;
}
