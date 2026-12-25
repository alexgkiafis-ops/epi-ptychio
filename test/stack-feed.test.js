/* The stack machine that is moved from outside (src/courses/k25/land/stacker.js, stackhands.js, pile.js), the whole of it in Node, against src/theory/pushdown.js and against a second reading of
   the course's definition. Two uses (docs/script-mountain.md): at the rope of the cable car it is fed letter by letter, and at the station the real pigeon walks it, while the pile is true sacks
   of somebody else. No picture: what an eye would see is read off the things that would be drawn (seen). How single plates are walked without a lead: test/land-mountain.test.js. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D, PerspectiveCamera, Scene, Vector3 } from 'three';
import { enter } from './kit/place.js';
import { accepts } from '../src/theory/pushdown.js';
const { createStacker } = await import('../src/courses/k25/land/stacker.js'), { createPile } = await import('../src/courses/k25/land/pile.js'), { after } = await import('../src/courses/k25/land/stackhands.js');

/* ---------- The machines ---------- */
const q = (...x) => x.map((x, i) => ({ id: `q_${i}`, x, y: 0, loop: 0 })), down = (...x) => q(...x).map(s => ({ ...s, loop: 180 })), AB = ['a', 'b'];
/** The station: a brings a sack down, b loads the one on top. The rope: b is a weight, a a cabin. Both as docs/script-mountain.md has them, with their loops towards the reader. */
const STATION = { id: 'station', alphabet: AB, stack: ['a'], start: 'q_0', finals: ['q_0', 'q_1'], states: down(0, 6.5), moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', 'b', 'a', 'q_1', ''], ['q_1', 'b', 'a', 'q_1', '']] };
const ROPE = { id: 'rope', alphabet: AB, stack: ['b'], start: 'q_0', finals: ['q_0', 'q_1'], states: down(0, 6.5), moves: [['q_0', 'b', '', 'q_0', 'b'], ['q_0', 'a', 'b', 'q_1', ''], ['q_1', 'a', 'b', 'q_1', '']] };
/** Two that have a choice: the same word backwards (S → aSa | bSb | ε), and j = i + k with arrows of ε. */
const MIRROR = { id: 'mirror', alphabet: AB, stack: AB, start: 'q_0', finals: ['q_1'], states: q(0, 6.5), moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', 'b', '', 'q_0', 'b'], ['q_0', '', '', 'q_1', ''], ['q_1', 'a', 'a', 'q_1', ''], ['q_1', 'b', 'b', 'q_1', '']] };
const SUM = { id: 'sum', alphabet: ['a', 'b', 'c'], stack: AB, start: 'q_0', finals: ['q_3'], states: q(0, 6.5, 13, 19.5), moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', '', '', 'q_1', ''], ['q_1', 'b', 'a', 'q_1', ''], ['q_1', '', '', 'q_2', ''], ['q_2', 'b', '', 'q_2', 'b'], ['q_2', '', '', 'q_3', ''], ['q_3', 'c', 'b', 'q_3', '']] };
const lean = m => ({ ...m, states: m.states.map(s => s.id) });

/** The same chance in every run (mulberry32). */
const dice = seed => { const next = () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { next, chance: p => next() < p, one: list => list[Math.floor(next() * list.length)] }; };
const all = (letters, n) => { const out = ['']; for (let i = 0; out.at(-1).length < n || out.length < letters.length ** n; i++) { if (out[i].length === n) break; for (const l of letters) out.push(out[i] + l); } return out; };

/** The definition once more, by hand: every state and stack in which the machine can be after so many letters. → how many letters can be read, where it can be then, and is the word in L(M) */
function eye(M, word) {
  let now = new Map([[`${M.start}|`, [M.start, '']]]), read = 0;
  const close = m => { for (const [, [p, st]] of m) for (const [from, u, off, to, on] of M.moves) if (from === p && u === '' && st.endsWith(off)) { const s = st.slice(0, st.length - off.length) + on, k = `${to}|${s}`; if (s.length <= word.length + 2 && !m.has(k)) m.set(k, [to, s]); } return m; };
  close(now);
  for (const l of word) {
    const next = new Map(); for (const [, [p, st]] of now) for (const [from, u, off, to, on] of M.moves) if (from === p && u === l && st.endsWith(off)) { const s = st.slice(0, st.length - off.length) + on; next.set(`${to}|${s}`, [to, s]); }
    if (!next.size) return { read, at: now, yes: false };
    now = close(next); read++;
  }
  return { read, at: now, yes: M.finals.some(f => now.has(`${f}|`)) };
}

/* ---------- Somebody who stands beside it ---------- */
const writing = o => { const mesh = new Object3D(), w = { mesh, show(yes = true) { mesh.visible = !!yes; return w; }, tint(t) { mesh.userData.tint = t; return w; }, draw() { return w; }, remove() { mesh.removeFromParent(); } }; o?.on?.add(mesh); return w; };
const LISTEN = ['ready', 'press', 'back', 'step', 'end', 'shut', 'wrong', 'stuck', 'push', 'pop', 'panel'];
/** A machine at which nobody walks. go(secs): time goes by, thirty frames a second, as on a weak computer. */
function beside(machine, o = {}) {
  const log = [], on = Object.fromEntries(LISTEN.map(k => [k, (...e) => { log.push([k, ...e]); o.hears?.[k]?.(...e); }])), who = { x: 0, y: 0, z: 9 }, f = { log, who, time: 0 };
  f.m = createStacker({ writing, sound() {}, view: null }, machine, { pile: { x: 11, z: 0, most: 14 }, ...o, on });
  f.go = (secs, each) => { for (let t = secs; t > 1e-9; t -= 1 / 30) { f.m.update(1 / 30, f.time += 1 / 30, who); each?.(); } return f; };
  f.told = (...names) => log.filter(e => names.includes(e[0]));
  return f;
}
/** Is it all as the theory says it is after this word? The answer, the lantern, the lamp on the post, the pile. */
function right(f, M, word, a, most = Infinity) {
  const { m } = f, t = eye(M, word), k = `${t.read < word.length ? 'stuck at ' : ''}${word || 'ε'}`;
  assert.equal(a.word, word); assert.equal(a.yes, accepts(lean(M), word), k); assert.equal(a.yes, t.yes, k); assert.equal(a.stuck, t.read < word.length, k); assert.equal(a.left, word.slice(t.read), k);
  assert.ok(t.at.has(`${a.at}|${a.stack.join('')}`), k); assert.equal(a.final, M.finals.includes(a.at)); assert.equal(a.empty, !a.stack.length);
  assert.deepEqual(m.fed, a); assert.equal(m.burns, !a.stuck, k); assert.equal(m.lit, a.at, k); assert.equal(m.says, a.yes ? 'yes' : 'no', k); assert.deepEqual(m.pile.items, a.stack.slice(0, most), k);
}
/** Everything of it that would be drawn, as text: what is there, where, how large, in which colours. */
function seen(m) {
  const out = [], n = v => Math.round(v * 1e3) / 1e3, lamp = m.where({ lantern: true });
  const value = v => typeof v === 'number' ? n(v) : v?.isColor ? v.getHexString() : v?.isTexture ? [...v.image?.data?.slice?.(0, 4096) ?? []].map(n).join(' ') : v?.toArray ? v.toArray().map(n).join(' ') : Array.isArray(v) ? v.map(value).join(' ') : '';
  (function look(o, path) {
    if (!o.visible) return void out.push(`${path} is hidden`);
    const { position: p, rotation: r, scale: s, material, userData, geometry } = o, turns = lamp && Math.hypot(p.x - lamp.x, p.z - lamp.z) < .01;   /* which way round the lantern stands after it has rolled is all the same */
    out.push([path, ...p.toArray().map(n), n(r.x), turns ? '' : n(r.y), n(r.z), ...s.toArray().map(n), userData.tint ?? '', material?.color?.getHexString?.() ?? '', ...Object.entries(material?.uniforms ?? {}).map(([k, u]) => `${k}: ${value(k === 'G' ? u.value.map(g => g.w ? g : 0) : u.value)}`), ...o.isInstancedMesh ? [o.count, [...o.instanceMatrix.array.slice(0, 16 * o.count)].map(n).join(' '), ...['cell', 'coat'].map(k => [...geometry.attributes[k]?.array.slice(0, 4 * o.count) ?? []].map(n).join(' '))] : []].join(' '));
    o.children.forEach((c, i) => look(c, `${path}/${i}`));
  })(m.group, '');
  return out;
}
const still = f => { f.time = 1000; f.go(3); return seen(f.m); };
const same = (now, then, text) => { assert.equal(now.length, then.length, text); now.forEach((l, i) => assert.equal(l, then[i], text)); };

/* ---------- The theory ---------- */
test('the machine after a word: as the definition says, for every word, and for machines nobody would draw', () => {
  for (const [M, n] of [[STATION, 9], [ROPE, 9], [MIRROR, 7], [SUM, 6]]) for (const w of all(M.alphabet, n)) {
    const a = after(lean(M), w), t = eye(M, w);
    assert.deepEqual([a.yes, a.stuck, a.left], [t.yes, t.read < w.length, w.slice(t.read)], `${M.id} ${w}`); assert.ok(t.at.has(`${a.at}|${a.stack.join('')}`), `${M.id} ${w}`);
    /* and the way it tells leads there */
    let p = M.start, st = '', left = w; for (const i of a.way) { const [from, u, off, to, on] = M.moves[i]; assert.ok(from === p && left.startsWith(u) && st.endsWith(off), `${M.id} ${w} ${a.way}`); p = to; left = left.slice(u.length); st = st.slice(0, st.length - off.length) + on; }
    assert.deepEqual([p, st, left], [a.at, a.stack.join(''), a.left]);
  }
  const d = dice(11), S = ['s', 'p', 'q'];
  for (let i = 0; i < 150; i++) {
    const M = { alphabet: AB, stack: AB, states: S, start: 's', finals: S.filter(() => d.chance(.5)), moves: Array.from({ length: 5 }, () => [d.one(S), d.one(['a', 'b', 'a', 'b', '']), d.one(['', '', 'a', 'b']), d.one(S), d.one(['', 'a', 'b'])]).filter(m => m[1] || !m[4]) };
    for (const w of all(AB, 5)) { const a = after(M, w), t = eye(M, w); assert.deepEqual([a.yes, a.left], [t.yes, w.slice(t.read)], JSON.stringify([M.moves, M.finals, w])); assert.ok(t.at.has(`${a.at}|${a.stack.join('')}`)); }
  }
});

/* ---------- Fed: the rope of the cable car ---------- */
test('the rows of the script: what balances, what is too much, and what comes in the wrong order', async () => {
  const f = beside(ROPE), { m } = f, hang = async l => { const p = l ? m.feed(l) : m.unfeed(); f.go(.5); return p; };
  right(f, ROPE, '', m.put('')); assert.equal(m.says, 'yes', 'an empty rope balances'); assert.equal(m.lit, 'q_0');
  for (const l of 'bbb') assert.equal((await hang(l)).yes, false); assert.deepEqual(m.pile.items, ['b', 'b', 'b']);
  for (const l of 'aa') await hang(l); assert.deepEqual([m.fed.word, m.says, m.lit, m.burns], ['bbbaa', 'no', 'q_1', true]);
  assert.deepEqual(await hang('a'), { word: 'bbbaaa', left: '', at: 'q_1', stack: [], final: true, empty: true, yes: true, stuck: false }); assert.equal(m.says, 'yes');
  /* One cabin too many: no weight is left for it. It goes out and stays dark, whatever else he hangs, until this one hangs there no more. */
  assert.deepEqual([(await hang('a')).left, m.burns, m.lit, m.says], ['a', false, 'q_1', 'no']);
  for (const l of 'ba') { assert.equal((await hang(l)).stuck, true); assert.equal(m.burns, false); } assert.equal(m.fed.left, 'aba');
  for (const dark of [true, true, false]) { assert.equal((await hang()).stuck, dark); assert.equal(m.burns, !dark); } right(f, ROPE, 'bbbaaa', m.fed);
  for (const [w, left, at] of [['aab', 'aab', 'q_0'], ['bab', 'b', 'q_1'], ['bbab', 'b', 'q_1'], ['bbaaa', 'a', 'q_1'], ['aaa', 'aaa', 'q_0']]) { const a = m.put(w); assert.deepEqual([a.left, a.at, m.burns, m.says], [left, at, false, 'no'], w); right(f, ROPE, w, a); }
});

test('thousands of letters, come and gone in any order and at any speed: the lamp says what the theory says', async () => {
  for (const [M, turns] of [[ROPE, 1500], [STATION, 700], [MIRROR, 700], [SUM, 400]]) {
    const f = beside(M), { m } = f, d = dice(M.id.length); f.who.z = 400;   /* from there nothing of it need be drawn, and that is most of the work */
    let word = '', open = [], was = null, ways = 0, since = 0;
    /* It never jumps: from picture to picture it goes no further than all the arrows between where it was and where it has to go allow, in .45 s. */
    const long = Math.max(...M.moves.map(([p, , , to]) => m.plan.path(p, to).reduce((n, b, i, l) => i ? n + Math.hypot(b[0] - l[i - 1][0], b[1] - l[i - 1][1]) : 0, 0)));
    const goes = () => { const p = m.where({ lantern: true }), k = Math.hypot(p.x - was.x, p.z - was.z); assert.ok(k < 1e-6 + ways * long / .45 / 30 * 1.01, `${M.id} ${word}: it jumped ${k.toFixed(2)} m`); was = p; if (!m.lit) since += 1 / 30; };
    m.put(''); was = m.where({ lantern: true });
    for (let i = 0; i < turns; i++) {
      const back = word && d.chance(word.length > 9 ? .8 : .42), l = back ? '' : d.one(M === ROPE ? word.includes('a') ? 'aaab' : 'bbba' : M === STATION ? word.includes('b') ? 'bbba' : 'aaab' : M.alphabet);
      const before = after(lean(M), word).way; word = back ? word.slice(0, -1) : word + l; const way = after(lean(M), word).way; let one = 0; while (one < way.length && way[one] === before[one]) one++; ways += way.length + before.length - 2 * one; since = 0; open.push(back ? m.unfeed() : m.feed(l));
      const { stack, stuck } = after(lean(M), word); assert.deepEqual([m.fed.word, m.pile.items], [word, stack], 'word and pile are there at once, only the lantern is on its way'); assert.ok(stuck || m.burns, 'and it burns while it goes');
      f.go(d.one([0, 0, .05, .2, .4, .5]), goes); if (!d.chance(.45)) continue;
      f.go(.47, goes); assert.ok(m.lit && since < .5, `${word}: it stands after ${since.toFixed(2)} s`); right(f, M, word, (await Promise.all(open)).at(-1)); open = []; ways = 0;
      if (d.chance(.08)) { word = Array.from({ length: Math.floor(d.next() * 7) }, () => d.one(M.alphabet)).join(''); right(f, M, word, m.put(word)); was = m.where({ lantern: true }); }
    }
  }
});

test('several at once get one answer, and it is that of the last', async () => {
  const f = beside(ROPE), { m } = f, got = [], ask = p => p.then(a => got.push(a.word));
  ask(m.feed('b')); f.go(.2); ask(m.feed('b')); f.go(.2); ask(m.feed('a')); ask(m.unfeed()); f.go(.3); await null; assert.deepEqual(got, []); f.go(.2); await null; assert.deepEqual(got, ['bb', 'bb', 'bb', 'bb']);
  /* Nothing hangs there: it is asked all the same, and the answer comes when the lantern stands. */
  got.length = 0; ask(m.unfeed()); f.go(.5); ask(m.unfeed()); f.go(.1); ask(m.unfeed()); await null; assert.deepEqual(got, ['b']); f.go(.5); await null; assert.deepEqual(got, ['b', '', '']); assert.equal((await m.unfeed()).word, '');
  ask(m.feed('b')); f.go(.1); right(f, ROPE, 'ba', m.put('ba')); await null; assert.equal(got.at(-1), 'ba', 'whoever still waits hears what is true now');
  ask(m.feed('a')); f.go(.1); m.hurry(); await null; assert.equal(got.at(-1), 'baa'); assert.equal(m.lit, 'q_1');
  ask(m.unfeed()); f.go(.1); m.rest(); await null; assert.equal(got.at(-1), 'ba', 'and nobody waits for ever'); assert.deepEqual([m.fed, m.lit, m.pile.items, await m.unfeed()], [null, null, [], null]);
});

test('unfeed and put bring everything back as it was, whatever came in between, also in the middle of a movement', async () => {
  const words = { rope: ['', 'b', 'bbb', 'bba', 'bbaa', 'bbaaa', 'aab', 'bbab'], mirror: ['', 'ab', 'abba', 'abab'] }, d = dice(5);
  for (const M of [ROPE, MIRROR]) for (const w of words[M.id]) {
    const fresh = beside(M); fresh.m.put(w); const then = still(fresh);
    for (const last of ['put', 'unfeed', 'feed']) {
      const f = beside(M), { m } = f;
      /* What the place, the player and the story may do with it in the meantime. */
      const other = [() => m.feed(d.one(AB)), () => m.unfeed(), () => m.put('bbaa'), () => m.run('bba'), () => m.run('ab', { fast: () => true }), () => m.lamp('q_1'), () => m.lamp(null), () => m.light('yes'), () => m.hurry(), () => m.walk('bb'), () => m.walk(null, { begun: 'b' }), () => m.rest(), () => m.end(), () => m.pile.blink(true), () => m.pile.push('b'), () => m.pile.pop()];
      for (let i = 0; i < 12; i++) { d.one(other)(); f.go(d.one([0, .02, .1, .3, .6])); }
      if (last === 'put') m.put(w); else if (last === 'unfeed') { m.put(w); m.feed('a'); f.go(.1); m.run('b'); f.go(.6); m.feed('b'); f.go(.15); m.unfeed(); f.go(.02); m.pile.set(['b']); m.lamp('q_1'); m.unfeed(); } else { m.put(w.slice(0, -2)); for (const l of w.slice(-2)) m.feed(l); }
      f.go(d.one([0, .2])); same(still(f), then, `${M.id} ${w || 'ε'}, ${last}`); right(f, M, w, m.fed);
    }
  }
});

test('a machine that has a choice goes back for the way that accepts', async () => {
  const f = beside(MIRROR), { m } = f, hang = async l => { const p = l ? m.feed(l) : m.unfeed(); f.go(.5); return p; };
  for (const l of 'abb') await hang(l); assert.equal(m.fed.yes, false); const a = await hang('a'); assert.deepEqual([a.yes, a.at, a.stack, m.says], [true, 'q_1', [], 'yes']); await hang('a'); assert.equal(m.fed.yes, false); assert.equal((await hang()).yes, true);
});

test('what is written beside it is what is true: the word with the letter that no arrow reads, and the stack', async () => {
  const f = beside(ROPE), { m } = f, d = dice(3); m.put(''); const labels = () => m.panel().children.map(e => e.getAttribute('aria-label'));
  assert.deepEqual(labels(), ['Λέξη: ε, η κενή λέξη', 'Στοίβα: άδεια']); const box = m.panel().children;
  for (let i = 0, w = ''; i < 120; i++) {
    const back = w && d.chance(.45), l = d.one('aab'); w = back ? w.slice(0, -1) : w + l; back ? m.unfeed() : m.feed(l); f.go(d.one([0, .1, .5]));
    const t = after(lean(ROPE), w), n = w.length - t.left.length, say = [`Λέξη: ${w ? `${w}${n === w.length ? '. Διαβάστηκε όλη.' : `. Γράμμα ${n + 1}: ${w[n]}`}` : 'ε, η κενή λέξη'}`, `Στοίβα: ${t.stack.length ? `από πάνω προς τα κάτω ${[...t.stack].reverse().join(' ')}` : 'άδεια'}`];
    assert.deepEqual(box.map(e => e.getAttribute('aria-label')), say, `the panel that hangs there after ${w}`);
  }
  m.rest(); assert.equal(m.panel(), null);
});

/* ---------- A pile of true things ---------- */
/** The sacks of the station, as their hand may build them: only the calls that pile.js promises. Whoever reaches for anything else has broken the contract. */
function sacks({ most = Infinity } = {}) {
  const lying = [], calls = [], may = ['push', 'pop', 'set', 'items', 'blink', 'shake', 'hint', 'hurry', 'where'];
  const own = {
    where: { x: 11, y: 3, z: 0 }, get items() { return [...lying]; }, push(s, o) { calls.push(['push', s, !!o?.back]); if (lying.length >= most) return false; lying.push(s); }, pop(o) { calls.push(['pop', lying.at(-1) ?? null, !!o?.back]); return lying.pop() ?? null; },
    set(l) { calls.push(['set', l.join('')]); lying.splice(0, Infinity, ...l); }, blink(y) { calls.push(['blink', y]); }, shake() { calls.push(['shake']); }, hint(y) { calls.push(['hint', y]); }, hurry() { calls.push(['hurry']); }
  };
  const pile = new Proxy(own, { get(o, k) { assert.ok(may.includes(k), `the machine reached for pile.${String(k)}`); return o[k]; }, set(_, k) { assert.fail(`the machine wrote pile.${String(k)}`); } });
  return { pile, calls, lying, moved: () => calls.filter(c => c[0] === 'push' || c[0] === 'pop') };
}

test('true things on the pile: it moves them by its calls alone, one by one, and tells every one of them', async () => {
  const s = sacks(), f = beside(STATION, { pile: s.pile }), { m } = f, d = dice(21), sum = []; let word = ''; f.who.z = 400;
  assert.equal(m.group.children.length, 1, 'the place draws them'); assert.equal(m.pile, s.pile); assert.deepEqual(m.where({ pile: true }), { x: 11, y: 3, z: 0 }); assert.equal(m.solids.some(o => o.r > .45 && Math.hypot(o.x - 11, o.z) < 1), false, 'and their solid is its own');
  m.put(''); s.calls.length = 0; f.log.length = 0;
  for (let i = 0; i < 2500; i++) {
    const back = word && d.chance(word.length > 8 ? .8 : .44), l = d.one(word.includes('b') ? 'bbba' : 'aaab'); word = back ? word.slice(0, -1) : word + l;
    const n = s.calls.length, before = [...s.lying], p = back ? m.unfeed() : m.feed(l); assert.deepEqual(s.lying, after(lean(STATION), word).stack);
    for (const c of s.calls.slice(n)) assert.ok(c[0] === 'blink' || (c[0] === 'push' || c[0] === 'pop') && c[2] === !!back, `${word}: ${c}`); assert.ok(Math.abs(s.lying.length - before.length) <= 1, 'one letter, one sack');
    f.go(d.one([0, 0, .1, .47])); if (d.chance(.2)) { f.go(.47); right(f, STATION, word, await p); }
  }
  assert.deepEqual(f.told('push', 'pop').map(([what, sign, back]) => [what, sign, back]), s.moved(), 'on.push and on.pop tell what happened to the pile, no more and no less');
  for (const [what, sign] of f.told('push', 'pop')) what === 'push' ? sum.push(sign) : assert.equal(sum.pop(), sign); assert.deepEqual(sum, s.lying);
  /* Somebody has put the sacks elsewhere meanwhile. That is put right first, and then this letter moves this one sack. */
  m.put('aab'); s.pile.set(['a', 'a', 'a']); f.log.length = 0; m.feed('b'); assert.deepEqual([s.lying, f.told('push', 'pop')], [[], [['pop', 'a', false]]]); s.pile.set(['a']); f.log.length = 0; m.unfeed(); assert.deepEqual([s.lying, f.told('push', 'pop')], [['a'], [['push', 'a', true]]]);
});

test('an arrow that takes one off and puts one on is seen as both, and taken back as both', async () => {
  const s = sacks(), f = beside({ ...STATION, id: 'swap', stack: AB, moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', 'b', 'a', 'q_1', 'b'], ['q_1', 'b', 'b', 'q_1', '']] }, { pile: s.pile }), { m } = f; m.put('aa'); f.log.length = 0; s.calls.length = 0;
  m.feed('b'); assert.deepEqual([s.lying, f.told('push', 'pop')], [['a', 'b'], [['pop', 'a', false], ['push', 'b', false]]]); f.log.length = 0; m.unfeed(); assert.deepEqual([s.lying, f.told('push', 'pop')], [['a', 'a'], [['pop', 'b', true], ['push', 'a', true]]]); assert.ok(!s.calls.some(c => c[0] === 'set'));
});

test('the panel is asked for again whenever it is another one: a word comes, a word goes, a cell is written', () => {
  const f = beside({ ...STATION, moves: [STATION.moves[0], ['q_0', 'b', null, 'q_1', ''], STATION.moves[2]] }), { m } = f, asks = act => { f.log.length = 0; act(); return f.told('panel').length; };
  assert.equal(asks(() => m.walk('ab')), 1); assert.ok(m.panel()); assert.equal(asks(() => m.walk(null)), 0, 'the pieces that hang there show the new word themselves'); assert.equal(asks(() => m.feed('a')), 0); assert.equal(asks(() => m.rest()), 1); assert.equal(m.panel(), null); assert.equal(asks(() => m.rest()), 0);
  assert.equal(asks(() => m.put('a')), 1); assert.equal(asks(() => m.run('ab')), 0); assert.equal(asks(() => m.rest()), 1); assert.equal(asks(() => void m.run('a')), 1);
  assert.equal(asks(() => m.write(1)), 1); assert.equal(m.panel().children.length, 4, 'what it is about, a, ε, and «Άσε το»'); assert.equal(asks(() => m.choose('a')), 1); assert.equal(m.panel()?.children.length ?? 0, 2, 'and the word again that the lantern reads'); m.rest(); assert.equal(asks(() => m.walk(null)), 1); assert.equal(asks(() => m.clear()), 1); assert.equal(m.panel(), null);
});

test('a pile that is full holds what it can, and is right again as soon as there is room', async () => {
  for (const own of [false, true]) {
    const s = sacks({ most: 3 }), f = beside(STATION, { pile: own ? { x: 11, z: 0, most: 3 } : s.pile }), { m } = f; m.put('');
    for (const w of ['a', 'aa', 'aaa', 'aaaa', 'aaaaa']) { const p = m.feed('a'); f.go(.5); right(f, STATION, w, await p, 3); } assert.equal(m.fed.stack.length, 5);
    for (const [l, n] of [['b', 3], ['b', 3], ['b', 2], ['', 3], ['b', 2], ['b', 1], ['b', 0]]) { l ? m.feed(l) : m.unfeed(); f.go(.5); assert.equal(m.pile.items.length, n); } assert.equal(m.says, 'yes');
    m.put('aaaa'); assert.equal(m.pile.items.length, 3); m.put('ab'); assert.deepEqual(m.pile.items, []);
  }
});

test('the pile that is built here: weights fall in, go out at the top, and end where they belong', () => {
  const heard = [], p = createPile({ writing, sound: name => { heard.push(name); } }, { most: 3 }), go = secs => { for (let t = secs, i = 0; t > 0; t -= 1 / 60) p.update(1 / 60, i += 1 / 60); }, heights = () => p.group.children.filter(c => c.isGroup && c.children.length > 4).map(g => +g.position.y.toFixed(2));
  assert.ok(p.push('a')); go(.05); p.push('b'); assert.deepEqual([p.items, p.top, p.full, heard], [['a', 'b'], 'b', false, []]); go(1.5); assert.deepEqual([heights(), heard], [[.32, .77], ['push', 'push']], 'each is heard when it lands');
  assert.equal(p.pop(), 'b'); p.push('b'); assert.deepEqual(p.items, ['a', 'b'], 'it comes back while it is still in the air'); go(1.5); assert.deepEqual(heights(), [.32, .77]);
  p.push('a'); assert.equal(p.push('a'), false); assert.equal(p.items.length, 3); p.pop(); p.pop(); p.pop(); assert.equal(p.pop(), null); assert.deepEqual([p.items, p.top], [[], null]); go(2); assert.deepEqual(heights(), [], 'nothing stays in the air');
  p.set(['b', 'a']); assert.deepEqual([p.items, heights()], [['b', 'a'], [.32, .77]], 'at once'); p.push('b'); p.hurry(); assert.deepEqual(heights(), [.32, .77, 1.22]); p.pop(); go(.05); p.hurry(); assert.deepEqual(heights(), [.32, .77], 'nor does it hang there when there is no time');
  /* Asked to look at it one sees all of it swell, with what lies on it, and it is as large as before when nobody asks any more. What should not be there any more is red now and then. */
  const large = secs => { let most = 0; for (let i = 0; i < secs * 60; i++) { p.update(1 / 60, i / 60); most = Math.max(most, p.group.scale.y); } return most; }, colours = () => { const out = new Set(); for (let i = 0; i < 120; i++) { p.update(1 / 60, i / 60); p.group.traverse(o => { if (o.userData.tint) out.add(o.userData.tint); }); } return out; };
  p.hint(); assert.ok(large(2) > 1.04); p.hint(false); assert.equal(large(1), 1); const plain = colours(); p.blink(); assert.equal([...colours()].filter(c => !plain.has(c)).length, 1); p.blink(false); go(.1); assert.deepEqual(colours(), plain);
});

/* ---------- Walked: the station ---------- */
/** The yard of the station with the real pigeon in it. spawn: where he is at first. */
async function yard({ spawn, ...o } = {}) {
  const s = sacks(), log = []; let m = null; const make = o.machine ?? STATION;
  const g = await enter({ async createPlace(game) {
    const scene = new Scene();
    m = createStacker(game, make, { pile: s.pile, legend: true, ...o, on: Object.fromEntries(LISTEN.map(k => [k, (...e) => { log.push([k, ...e]); o.hears?.[k]?.(...e); }])) }); scene.add(m.group);
    return { scene, spots: m.spots, spawn: { x: 3, z: 7, yaw: Math.PI, ...spawn }, world: { solids: m.solids, surface: () => 'stone' }, update(dt, time, who) { m.update(dt, time, who); } };
  } }, { name: 'k25/yard' });
  const f = { g, s, m, log, hero: g.hero, told: (...n) => log.filter(e => n.includes(e[0])), last: k => log.findLast(e => e[0] === k)?.[1],
    /** Off his disc in this direction, until an arrow has him. off: and until he is somewhere again. */
    async leave([x, z]) { for (let i = 0; i < 24 && !m.reading.led; i++) await g.push(x, z, .034); assert.ok(m.reading.led, 'an arrow has him'); }, async off(way) { await f.leave(way); await g.until(() => !m.reading?.led, 3); await g.run(.35); }, async on(id, near = .5) { const p = m.where({ state: id }); assert.ok(await g.go(p.x, p.z + .25, { near })); await g.run(.2); } };
  return f;
}
const LOOP = [0, 1], EAST = [1, 0];

test('the station as in the script: three down, two loaded, ΟΧΙ, the last one, ΝΑΙ', async () => {
  const f = await yard(), { m, s, log } = f, stand = () => [m.reading.word, m.reading.at, s.lying.join('')];
  m.walk(null).may({ shut: [['q_0', 'b']] }); assert.equal(m.reading.ready, false); await f.on('q_0'); assert.deepEqual(f.told('ready'), [['ready', 'q_0']]);
  /* The arrow b is shut: it stays up, nothing is read, he is back on his disc, and it says so every time he tries. */
  for (const n of [1, 2]) { await f.off(EAST); assert.equal(f.told('shut').length, n); assert.deepEqual(f.last('shut').arrow, { i: 1, from: 'q_0', to: 'q_1', read: 'b', out: 'a', in: '' }); assert.deepEqual(stand(), ['', 'q_0', '']); assert.ok(Math.hypot(f.hero.x, f.hero.z) < 1.7, 'back on his disc'); }
  assert.equal(f.told('press', 'wrong', 'back').length, 0); assert.deepEqual(m.reading.open.map(a => a.i), [0]);
  for (const w of ['a', 'aa', 'aaa']) { await f.off(LOOP); assert.deepEqual(stand(), [w, 'q_0', w]); } assert.deepEqual(log.slice(-3).map(e => e[0]), ['push', 'press', 'step']);
  /* From now on only b. */
  m.may({ shut: [['q_0', 'a']] }); f.log.length = 0; await f.off(LOOP); assert.equal(f.last('shut').arrow.i, 0); assert.equal(s.lying.length, 3);
  await f.off(EAST); assert.deepEqual(stand(), ['aaab', 'q_1', 'aa']); await f.off(LOOP); assert.deepEqual(stand(), ['aaabb', 'q_1', 'a']); assert.deepEqual(s.moved().slice(-2), [['pop', 'a', false], ['pop', 'a', false]]);
  assert.deepEqual(m.end(), { word: 'aaabb', left: '', at: 'q_1', stack: ['a'], final: true, empty: false, yes: false }); assert.equal(m.says, 'no'); assert.deepEqual(s.calls.at(-1), ['blink', true], 'what is left lies there and blinks'); assert.equal(m.end(), null, 'pressed twice, it is over once');
  await f.off(LOOP); assert.deepEqual(stand(), ['aaabbb', 'q_1', '']); assert.equal(m.says, null, 'he went on, so nothing is said yet'); assert.equal(m.end().yes, true); assert.equal(m.says, 'yes');
  /* One more: the pile has none. And the arrow a does not begin here. */
  f.log.length = 0; await f.off(LOOP); assert.deepEqual([f.last('wrong').kind, f.last('wrong').top, f.last('wrong').arrow.i, m.reading.word], ['stack', null, 2, 'aaabbb']); assert.ok(s.calls.some(c => c[0] === 'shake'));
  const a = m.where({ arrow: 0 }); f.log.length = 0; await f.g.go(a.x, a.z, { near: .3 }); await f.g.run(1); assert.equal(f.told('wrong').findLast(e => e[1].arrow)?.[1].kind, 'away'); assert.equal(m.reading.word, 'aaabbb');
  m.rest(); assert.equal(m.reading, null);
});

test('whoever goes straight to an arrow has begun with it, wherever he comes from: the arrow of the goal stands over a plate, and so does a finger', async () => {
  const names = f => f.log.map(e => e[0]).filter(k => k !== 'panel');
  for (const [x, z] of [[6, 7], [0, 7], [-6, 3], [9, -4], [-3, -4]]) {
    const f = await yard({ spawn: { x, z } }), { m, g } = f, to = async i => { const p = m.where({ arrow: i }), ground = m.spots.find(o => o.ground).ground.pointed(p.x, p.z); assert.deepEqual([ground.x, ground.z], [p.x, p.z]); await g.go(ground.x, ground.z, { near: .3, secs: 6 }); assert.ok(await g.until(() => !m.reading.led && !m.reading.pressed, 3)); await g.run(.2); };
    m.walk(null).may({ shut: [['q_0', 'b']] }); assert.deepEqual(m.reading.open.map(a => a.i), [0], 'what he may take is known before he stands there'); await to(0); assert.deepEqual(names(f).slice(0, 4), ['ready', 'push', 'press', 'step'], `from ${x} ${z}`); assert.equal(f.told('wrong', 'shut').length, 0);
    /* And so on to the end, always straight to the plate that comes next: he need not know that there are circles. */
    for (let i = 0; i < 9 && m.reading.word !== 'aaabbb'; i++) { m.may({ shut: m.reading.word.length < 3 ? [['q_0', 'b']] : [['q_0', 'a']] }); await to(m.reading.open[0].i); } assert.equal(m.reading.word, 'aaabbb', `from ${x} ${z}`); assert.equal(m.end().yes, true);
  }
  /* Somebody who comes back: his word goes on from the plate as well as from the disc. */
  const f = await yard({ spawn: { x: 6.5, z: 7 } }), { m, g, s } = f; m.walk(null, { begun: 'aaabb' }).may({ shut: [['q_0', 'a']] }); await g.push(0, -1, 1.4); await g.run(1.2); assert.deepEqual([m.reading.word, m.reading.at, s.lying], ['aaabbb', 'q_1', []]);
});

test('a plate that does not go down answers from outside too: not to somebody who only crosses it, but to everybody who stays', async () => {
  const cross = async (f, i, dx, dz) => { const p = f.m.where({ arrow: i }); f.g.stand(p.x - dx * 1.6, p.z - dz * 1.6); await f.g.run(.1); f.log.length = 0; await f.g.push(dx, dz, .9); assert.ok(Math.hypot(f.hero.x - p.x, f.hero.z - p.z) > 1.2, 'he is past it'); await f.g.run(.1); }, stay = async (f, i) => { const p = f.m.where({ arrow: i }); f.g.stand(p.x, p.z + 1.5); await f.g.run(.1); f.log.length = 0; assert.ok(await f.g.go(p.x, p.z, { near: .25 })); await f.g.run(1.6); return f.log.map(e => e[0]).filter(k => k !== 'panel'); };
  const f = await yard(), { m } = f, shut = [['q_0', 'b']], anew = o => m.walk(null, o).may({ shut });
  anew(); await cross(f, 1, 0, 1); await cross(f, 2, 1, 0); assert.deepEqual([f.told('shut', 'wrong', 'ready').length, m.reading.ready], [0, false]);
  /* The open one has him from its plate on. Beside the plate he has only crossed it, unless he stays there too. */
  f.g.stand(-3.5, 2.3); f.log.length = 0; await f.g.push(1, 0, 1.6); assert.ok(f.hero.x > 1.8); assert.deepEqual([f.told('ready').length, m.reading.ready], [0, false]); const [x, y] = m.plan.way('q_0', 'q_0').pts.reduce((a, b) => b[0] > a[0] ? b : a), side = m.plan.world(x, y); f.g.stand(side.x, side.z); await f.g.run(.5); assert.equal(f.told('ready').length, 0); await f.g.run(1.8); assert.deepEqual(f.told('ready', 'press', 'step').map(e => e[0]), ['ready', 'press', 'step']);
  anew(); assert.deepEqual(await stay(f, 1), ['ready', 'shut']); assert.deepEqual([m.over, f.last('shut').arrow.i], ['q_0', 1], 'and he stands where it begins');
  anew(); assert.deepEqual(await stay(f, 2), ['wrong']); assert.deepEqual([f.last('wrong').kind, f.last('wrong').arrow.i, m.reading.ready], ['away', 2, false], 'this one does not leave his circle');
  anew({ begun: 'aaabbb' }); assert.deepEqual(await stay(f, 2), ['ready', 'wrong', ]); assert.deepEqual([f.last('wrong').kind, f.last('wrong').top], ['stack', null]);
  /* And every time he comes again, but only once as long as he stands there. */
  anew(); for (const n of [1, 2]) assert.deepEqual(await stay(f, 2), ['wrong'], `time ${n}`); f.log.length = 0; await f.g.run(3); assert.deepEqual(f.log, []);
  /* On the other circle he is told nothing before he has begun: his own blinks. */
  anew(); await f.on('q_1'); assert.deepEqual([f.told('wrong').length, m.reading.ready], [0, false]);
});

test('a plate on which the walk finds him takes him when he stays there, not at once', async () => {
  const f = await yard(), { m, g } = f, p = m.where({ arrow: 0 }); assert.ok(await g.go(p.x, p.z, { near: .2 })); m.walk(null); await g.run(.5); assert.deepEqual(f.told('ready', 'press'), []); await g.run(1.5); assert.deepEqual(f.told('ready', 'press', 'step').map(e => e[0]), ['ready', 'press', 'step']);
  /* If he steps down and up again it has him there and then. */
  m.rest(); g.stand(p.x, p.z); await g.run(.1); m.walk(null); f.log.length = 0; await g.run(.1); await g.push(0, 1, .4); assert.equal(f.told('ready').length, 0); await g.push(0, -1, .5); assert.equal(f.told('ready').length, 1);
});

test('a clumsy one, who walks and stands anywhere: nothing he steps onto leaves him without an answer, and pile and word are always what the theory says', async () => {
  const told = ['ready', 'press', 'step', 'back', 'shut', 'wrong']; let steps = 0, ends = 0, stood = 0;
  for (let seed = 1; seed <= 3; seed++) {
    const d = dice(seed), f = await yard({ spawn: { x: 12 * d.next() - 3, z: 10 * d.next() - 3 } }), { m, g, s, log, hero } = f, answer = () => log.findLast(e => told.includes(e[0])) ?? null; m.walk(null); let on = null, since = 0, mark = null, led = 0;
    g.watch = () => {
      const R = m.reading; m.may({ shut: R.word.length < 3 ? [['q_0', 'b']] : [['q_0', 'a']] }); assert.deepEqual(s.lying, R.stack); if (!R.pressed) { const t = after(lean(STATION), R.word); assert.deepEqual([t.left, t.at, t.stack], ['', R.at, R.stack]); }
      led = R.led ? led + 1 / 30 : 0; assert.ok(led < 2, 'nobody is left in the air');
      const p = R.led ? null : [0, 1, 2].map(i => ({ i, ...m.where({ arrow: i }) })).find(p => Math.abs(hero.x - p.x) < .9 && Math.abs(hero.z - p.z) < .3);
      if ((p?.i ?? null) !== on) { on = p?.i ?? null; since = 0; mark = answer(); } else if (p) { since += 1 / 30; if (Math.abs(since - 1.1) < .017) { stood++; assert.ok(answer() !== mark || mark?.[1]?.arrow?.i === on, `he stands on plate ${on}, his word is at ${R.at}: ${JSON.stringify(mark)}`); } }
    };
    for (let i = 0; i < 40; i++) {
      const k = d.next(), p = m.where(k < .7 ? { arrow: d.one([0, 1, 2]) } : { state: d.one(['q_0', 'q_1']) }), begun = m.reading.word;
      if (k < .35) await g.push(d.next() - .5, d.next() - .5, .1 + d.next() * .7); else if (k < .8) { await g.go(p.x + d.next() - .5, p.z + (d.next() - .5) * .4, { near: .3, secs: 3 }); await g.run(d.chance(.6) ? 1.3 : .2); } else if (k < .9) m.end(); else { m.rest(); m.walk(null, { begun }); }
    }
    steps += f.told('step').length; ends += f.told('end').length;
  }
  assert.ok(steps > 9 && ends > 2 && stood > 5, `${steps} ${ends} ${stood}`);
});

test('after the first one he walks the same arrow again, as he did before: it does not go down, and says so although he does not stop', async () => {
  const f = await yard(), { m, g } = f; m.walk(null, { begun: 'aaa' }).may({ shut: [['q_0', 'a']] }); await f.on('q_0'); await f.off(EAST); assert.equal(m.reading.word, 'aaab');
  g.stand(6.5, 0); await g.run(.1); f.log.length = 0; await g.push(-1, 0, 1.7); assert.equal(m.over, 'q_0'); assert.deepEqual(f.told('wrong').map(e => e[1].kind), ['disc'], 'on his way back he only crosses it');
  g.stand(0, 0); await g.run(.1); f.log.length = 0; await g.push(1, 0, 1.7); assert.deepEqual(f.told('wrong').map(e => [e[1].kind, e[1].arrow?.i]), [['away', 1]]); assert.deepEqual([m.over, m.reading.word, f.s.lying.length], ['q_1', 'aaab', 2]);
  /* Nor does it say so again and again when he stops halfway, beside it. */
  g.stand(0, 0); await g.run(.1); f.log.length = 0; assert.ok(await g.go(2.25, -.1, { near: .12, secs: 2 })); await g.run(1.5); assert.deepEqual([m.over, f.told('wrong').length], [null, 1]);
  /* So does the arrow a, and from here none leaves. */
  g.stand(0, 0); await g.run(.1); f.log.length = 0; await g.push(0, 1, .75); assert.deepEqual(f.told('wrong').map(e => [e[1].kind, e[1].arrow?.read]), [['away', 'a']]);
});

test('whoever goes straight from one circle to the other is taken along the arrow that is open', async () => {
  const f = await yard(), { m } = f; m.walk(null, { begun: 'aa' }).may({ shut: [['q_0', 'a']] }); assert.deepEqual([m.reading.word, m.reading.stack], ['aa', ['a', 'a']]);
  for (const z of [-.5, 0, .5]) { await f.g.stand(0, z); await f.g.run(.2); await f.off(EAST); assert.deepEqual([m.reading.at, m.reading.word], ['q_1', 'aab'], `from ${z}`); m.walk(null, { begun: 'aa' }); }
  /* And whoever only wants to go away can: past the loop, though it is open, and past an arrow that is shut. */
  m.walk(null).may({ shut: [['q_0', 'b']] }); f.log.length = 0; for (const way of [[-1, 0], [-.85, .53], [0, -1], [.6, -.8]]) { await f.g.stand(0, 0); await f.g.run(.2); await f.g.push(...way, .9); assert.ok(Math.hypot(f.hero.x, f.hero.z) > 2.9, `${way}`); } assert.deepEqual(f.told('press', 'shut', 'wrong'), []);
});

test('back in the middle of it: as far as he had come, and the sacks lie as they lay', async () => {
  const f = await yard(), { m, s } = f; for (const [begun, at, lies] of [['', 'q_0', ''], ['aa', 'q_0', 'aa'], ['aaa', 'q_0', 'aaa'], ['aaabb', 'q_1', 'a'], ['aab', 'q_1', 'a']]) { m.walk(null, { begun }); assert.deepEqual([m.reading.at, m.reading.word, s.lying.join('')], [at, begun, lies]); }
  m.walk(null, { begun: 'aaa' }); s.calls.length = 0; m.rest(); assert.equal(s.lying.length, 3, 'he goes away, and true sacks do not go with him'); m.walk(null, { begun: 'aaa' }); assert.ok(!s.calls.some(c => c[0] === 'set'), 'what lies there already is not laid again');
  m.walk(null, { begun: 'aabbb' }); assert.deepEqual([m.reading.word, m.reading.stack], ['aabb', []], 'as far as it can be read');
  m.walk(null); assert.equal(m.end(), null, 'nothing has begun yet'); m.walk(null, { begun: 'aaabb' }); assert.equal(m.end().yes, false, 'the word is over before he stands on his disc again'); assert.equal(m.says, 'no'); await f.on('q_1'); assert.equal(m.says, 'no'); await f.off(LOOP); assert.equal(m.says, null, 'until he goes on'); assert.equal(m.end().yes, true);
  m.walk(null, { begun: 'aaab' }); await f.on('q_1'); await f.off(LOOP); assert.deepEqual([m.reading.word, s.lying], ['aaabb', ['a']]);
});

test('«Τέλος λέξης» in the middle of an arrow counts when he is at its end, and a word he was given is over with its last letter', async () => {
  const f = await yard(), { m, s } = f; m.walk(null); await f.on('q_0'); await f.leave(LOOP); assert.ok(await f.g.until(() => m.reading.pressed, 2)); assert.equal(m.end(), null); assert.equal(f.told('end').length, 0); await f.g.run(1);
  assert.deepEqual(f.last('end'), { word: 'a', left: '', at: 'q_0', stack: ['a'], final: true, empty: false, yes: false }); assert.deepEqual(f.told('step', 'end').map(e => e[0]), ['step', 'end']);
  m.walk('aab'); assert.deepEqual(s.lying, []); f.log.length = 0; await f.g.run(.1); await f.off(LOOP); await f.off(LOOP); assert.equal(f.told('end').length, 0); await f.off(EAST); assert.deepEqual([f.last('end').word, f.last('end').yes, f.last('end').stack], ['aab', false, ['a']]);
});

test('whoever moves the machine last is the only one who does, also while he is on his way along an arrow', async () => {
  const cut = { rest: m => m.rest(), walk: m => m.walk(null), feed: m => void m.feed('a'), put: m => m.put('aab'), run: m => void m.run('ab') };
  for (const [what, act] of Object.entries(cut)) for (const later of [false, true]) {
    const f = await yard(), { m, s } = f; m.walk(null, { begun: 'a' }); await f.on('q_0'); f.log.length = 0; await f.leave(LOOP); if (later) assert.ok(await f.g.until(() => m.reading.pressed, 2), what);
    const n = f.told('press').length; act(m); await f.g.run(.6); assert.equal(f.told('press').length, n, `${what}: nobody reads this arrow any more`); assert.equal(f.told('step').length, 0, what); assert.equal(m.reading?.word ?? '', ''); if (what === 'walk') assert.deepEqual(s.lying, []);
    /* The new walk finds him on that plate. There it leaves him alone for a moment: when he stays, it is his choice, and this walk begins like any other. */
    f.log.length = 0; await f.g.run(2); assert.deepEqual(f.told('ready', 'press', 'step', 'back', 'wrong').map(e => e[0]), what === 'walk' ? ['ready', 'press', 'step'] : [], what);
    if (what === 'feed') assert.deepEqual([m.fed.word, s.lying], ['a', ['a']]); if (what === 'put') assert.deepEqual([m.fed.word, s.lying, m.lit], ['aab', ['a'], 'q_1']);
    assert.equal(f.hero.doing === 'fly', false); await f.on('q_1'); m.walk(null, { begun: 'aab' }); await f.g.run(.2); assert.equal(m.reading.ready, true, `${what}: and the next walk begins like any other`);
  }
  /* Somebody takes him away before he has arrived: the letter is not read, and the sack goes back to where it came from. */
  const f = await yard(), { m, s } = f; m.walk(null); await f.on('q_0'); await f.leave(LOOP); assert.ok(await f.g.until(() => m.reading.pressed, 2)); f.g.stand(3, 7); await f.g.run(.5); assert.deepEqual(s.moved(), [['push', 'a', false], ['pop', 'a', true]]); assert.deepEqual(f.told('press', 'step', 'back').map(e => e[0]), ['press', 'back']); assert.deepEqual([m.reading.word, m.reading.at], ['', 'q_0']);
});

test('whoever is told something may do anything with it there and then, and what was begun last is what is true', () => {
  const d = dice(77), t = after(lean(STATION), ''); let deep = 0, m = null, mover = null, seenFed = 0, seenWalk = 0; assert.equal(t.at, 'q_0');
  const moves = { feed: () => m.feed(d.one(AB)), unfeed: () => m.unfeed(), put: () => m.put(d.one(['aab', '', 'abb', 'aabb'])), word: () => m.walk('aabb'), walk: () => m.walk(null, { begun: d.one(['', 'aa', 'aab']) }), rest: () => m.rest(), run: () => m.run('ab'), lamp: () => m.lamp('q_1') };
  const others = [() => m.end(), () => m.may({ shut: d.chance(.5) ? [['q_0', 'b']] : [] }), () => m.hurry()], act = () => { if (d.chance(.3)) return void d.one(others)(); const k = d.one(Object.keys(moves)); if (k !== 'unfeed' || m.fed) mover = k; moves[k](); };
  const hears = Object.fromEntries(LISTEN.map(k => [k, () => { if (deep < 3 && d.chance(.35)) { deep++; try { act(); } finally { deep--; } } }])), s = sacks(), f = beside(STATION, { pile: s.pile, hears }); m = f.m;
  const fresh = beside(STATION, { pile: sacks().pile }); fresh.m.put('aab'); const then = still(fresh), feet = [[0, 0], [0, 2.7], [2.6, .6], [6.5, 0], [6.5, 2.7], [3.2, -2]];
  for (let i = 0; i < 3000; i++) {
    if (d.chance(.3)) act(); const [x, z] = d.one(feet); Object.assign(f.who, { x, z, y: .07 }); f.go(d.one([.03, .1, .5]));
    if (['feed', 'unfeed', 'put'].includes(mover)) { assert.equal(m.reading, null); if (m.lit) { const t = after(lean(STATION), m.fed.word); seenFed++; assert.deepEqual([s.lying, m.lit, m.burns, m.says], [t.stack, t.at, !t.stuck, t.yes ? 'yes' : 'no'], `${i}: ${m.fed.word}`); } }
    else if (mover === 'walk' || mover === 'word') { const R = m.reading; seenWalk++; assert.deepEqual([s.lying, m.lit, m.fed, m.says], [R.stack, null, null, R.over ? R.yes ? 'yes' : 'no' : null], `${i}: ${R.word}`); }
    else if (mover === 'rest') assert.deepEqual([m.reading, m.fed, m.lit, m.says], [null, null, null, null]);
    if (i % 100 === 0) { deep = 9; m.put('aab'); assert.deepEqual(s.lying, ['a']); Object.assign(f.who, fresh.who, { y: 0 }); same(still(f), then, `after ${i}`); deep = 0; mover = 'rest'; m.rest(); }
  }
  assert.ok(seenFed > 200 && seenWalk > 200, `${seenFed} ${seenWalk}`);
});

test('and nothing that was meant for the walk or the run before comes after it', async () => {
  let m = null, once = true; const first = act => () => { if (once) { once = false; act(); } }, names = f => f.log.map(e => e[0]).filter(k => k !== 'panel');
  for (const [k, then] of [['push', ['ready', 'push', 'ready', 'stuck']], ['step', ['ready', 'push', 'press', 'step', 'ready', 'stuck']]]) {
    const f = beside(STATION, { hears: { [k]: first(() => m.walk('x')) } }); m = f.m; once = true; m.walk('aa'); for (const z of [0, 2.9, 0, 0]) { Object.assign(f.who, { x: m.where({ arrow: 0 }).x * (z ? 1 : 0), z: z ? m.where({ arrow: 0 }).z : 0, y: .07 }); f.go(.1); } assert.deepEqual(names(f), then, k);
  }
  /* He has gone straight to the arrow, and whoever hears that he has begun wants to say something first: this arrow is shut now, and does not take him. */
  { const f = await yard({ hears: { ready: () => m.may({ shut: [['q_0', 'a'], ['q_0', 'b']] }) } }); m = f.m; m.walk(null); const p = m.where({ arrow: 0 }); assert.ok(await f.g.go(p.x, p.z, { near: .2 })); await f.g.run(1); assert.deepEqual([f.log.map(e => e[0]).filter(k => k !== 'panel'), m.reading.word, m.over], [['ready', 'shut'], '', 'q_0']); }
  { const f = await yard({ hears: { ready: () => m.rest() } }); m = f.m; m.walk(null); const p = m.where({ arrow: 0 }); await f.g.go(p.x, p.z, { near: .2 }); await f.g.run(1); assert.deepEqual([f.told('press', 'shut', 'step').length, m.reading], [0, null]); }
  const f = beside(STATION, { hears: { push: first(() => m.put('aab')) } }); m = f.m; once = true; const said = m.run('aabb'); for (let i = 0; i < 90; i++) { f.go(1 / 30); await null; await null; } assert.equal((await said).yes, true); assert.deepEqual([m.lit, m.says, m.pile.items, m.fed.word], ['q_1', 'no', ['a'], 'aab']);
});

test('a lantern that runs alone: every step on its way, and only its answer when somebody has overtaken it', async () => {
  const f = beside(STATION), { m } = f, steps = [], wait = async p => { let r = null; p.then(a => { r = a; }); for (let i = 0; i < 900 && !r; i++) { f.go(1 / 30); await null; await null; await null; } return r; };
  assert.deepEqual(await wait(m.run('aabb', { each: (a, n, st) => { steps.push([a.i, n, st.join('')]); } })), { word: 'aabb', left: '', at: 'q_1', stack: [], final: true, empty: true, yes: true, stuck: false, path: ['q_0', 'q_0', 'q_0', 'q_1', 'q_1'] });
  assert.deepEqual(steps, [[0, 1, 'a'], [0, 2, 'aa'], [1, 3, 'a'], [2, 4, '']]); assert.deepEqual([m.lit, m.says, m.burns], ['q_1', 'yes', true]);
  const no = await wait(m.run('abb')); assert.deepEqual([no.yes, no.left, m.burns, m.says], [false, 'b', false, 'no']);
  const cut = m.run('aabb'); f.go(1); m.put('ab'); assert.equal((await wait(cut)).yes, true); f.go(2); assert.deepEqual([m.fed.word, m.lit, m.pile.items, m.says], ['ab', 'q_1', [], 'yes']);
  const quick = m.run('aabb', { fast: () => true }); for (let i = 0; i < 40; i++) await null; assert.equal((await quick).yes, true); assert.equal(m.lit, 'q_1', 'whoever skips it finds it done');
});

/* ---------- Where the plates lie ---------- */
test('the three cells are as large as the room between two discs allows, and hide neither a disc nor the point of their arrow', () => {
  for (const [apart, wide] of [[6, 1.6], [6.5, 2.05], [7, 2.1]]) {
    const { m } = beside({ ...STATION, states: down(0, apart) }), { plan } = m, step = [0, 1, 2].map(i => { const w = m.where({ arrow: i }); return m.solids.find(o => o.tag === 'plate' && Math.hypot((o.x0 + o.x1) / 2 - w.x, (o.z0 + o.z1) / 2 - w.z) < .05); });
    for (const o of step) assert.ok(o && o.x1 - o.x0 >= wide - 1e-6 && o.z1 - o.z0 > .8, `${apart}: ${JSON.stringify(o)}`);
    const mid = step[1], way = plan.way('q_0', 'q_1'); assert.ok(mid.x0 > 1.6, 'not on the disc it comes from'); assert.ok(way.pts.at(-1)[0] - mid.x1 > .7, `${apart}: the point still shows`);
  }
  const { m } = beside(MIRROR), at = [0, 1].map(i => m.where({ arrow: i })); assert.ok(Math.abs(at[0].z - at[1].z) > .86, 'two on one arrow lie one over the other');
});

test('the pile is in the picture as much as the machine, on every screen, and what is read together with it too', () => {
  const lens = new PerspectiveCamera(), at = new Vector3(), other = beside({ ...ROPE, states: down(0, 6.5).map(s => ({ ...s, y: -8 })) });
  for (const o of [{}, { pile: sacks().pile, legend: true }, { also: [other.m] }, { see: [{ x: -6, z: 2 }] }]) for (const [w, h] of [[1280, 720], [844, 390], [390, 844]]) {
    const { m } = beside(STATION, o), tall = Math.tan(27.5 * Math.PI / 180), side = Math.min(1, tall * w / h), half = w > h ? tall : side * h / w; m.plan.fit(w / h, half); const { about, yaw, pitch, reach, up } = m.frame;
    lens.fov = Math.atan(half) * 360 / Math.PI; lens.aspect = w / h; lens.updateProjectionMatrix(); lens.position.set(about.x - Math.sin(yaw) * Math.cos(pitch) * reach, up + Math.sin(pitch) * reach, about.z - Math.cos(yaw) * Math.cos(pitch) * reach); lens.lookAt(about.x, up, about.z); lens.updateMatrixWorld();
    const inside = (x, y, z, text) => { at.set(x, y, z).project(lens); assert.ok(Math.max(Math.abs(at.x), Math.abs(at.y)) < 1, `${text} at ${w} × ${h}: ${at.x.toFixed(2)} ${at.y.toFixed(2)}`); };
    for (const i of [0, 1, 2]) { const p = m.where({ arrow: i }); inside(p.x, 0, p.z, `arrow ${i}`); } for (const s of STATION.states) inside(s.x, 0, s.y, s.id);
    for (const x of [10.3, 11.7]) for (const y of [0, 2]) inside(x, y, 0, 'the pile'); if (o.see && w > h) inside(-6, 0, 2, 'what the place asked for'); if (o.legend) { const b = m.plan.box; at.set(b.x, 0, b.y + b.h / 2 + 1.1).project(lens); assert.ok(at.y > (w > h ? -.62 : -1), `the words in front of it are not where somebody speaks: ${at.y.toFixed(2)}`); } if (o.also && w > h) for (const s of [0, 6.5]) inside(s, 0, -8, 'the other machine');
  }
  /* However much the place wants to show besides: the letters on the plates are read, also on a phone that is held upright, and also after it has been turned. In pixels of the screen. */
  const { m } = beside(STATION, { pile: sacks().pile, legend: true, see: [{ x: -5.1, z: -6.4, up: 1.5 }, { x: 13.9, z: -5.9, up: 2.9 }] }), about = m.frame.about, high = [];
  for (const [w, h] of [[390, 844], [1280, 720], [844, 390], [390, 844]]) {
    const tall = Math.tan(27.5 * Math.PI / 180), side = Math.min(1, tall * w / h), half = w > h ? tall : side * h / w, f = m.plan.fit(w / h, half); high.push(.86 * .94 * Math.sin(f.pitch) / (f.reach + 1) / half * h / 2); assert.equal(m.frame.about, about, 'the camera keeps the point that it was given');
    const at = m.where({ arrow: 1 }); assert.ok(Math.abs(f.about.x - at.x) < 6 && Number.isFinite(f.about.z));
  }
  assert.ok(Math.min(...high) > 11, high.map(v => v.toFixed(1)).join(' ')); assert.equal(high[0], high[3]);
});
