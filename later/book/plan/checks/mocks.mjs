// Mock exams and the constructions of chapter 15, checked on all small machines' languages.
const T = '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/theory/';
const G = await import(T + 'grammar.js'), R = await import(T + 'regex.js'), A = await import(T + 'automata.js'), W = await import(T + 'words.js'), S = await import(T + 'sets.js');
let bad = 0; const fail = (...x) => { bad++; console.log('WRONG', ...x); };
const cnt = (w, l) => [...w].filter(c => c === l).length, rev = W.reverse;
const re = (name, regex, has, al = ['a', 'b'], max = al.length > 2 ? 8 : 11) => { const m = R.toNFA(R.parse(regex, al), al); for (const w of W.upTo(al, max, 1e6)) if (A.accepts(m, w) !== !!has(w)) return fail(name, regex, W.show(w), A.accepts(m, w)); console.log('ok', name, '| min DFA', A.minimize(A.complete(A.determinize(m))).states.length); };
const g = (name, text, has, al, max) => { const gr = G.parse(text, al), s = new Set(G.words(gr, max, { limit: 4e5, alphabet: al })); for (const w of W.upTo(al, max, 2e6)) if (s.has(w) !== !!has(w)) return fail(name, W.show(w), s.has(w)); console.log('ok', name, '| useless', G.useless(gr).join(' ') || '-'); };
const abc = ['a', 'b', 'c'];
re('M1 1a no aaa, no bbb', '(ε∪b∪bb)((a∪aa)(b∪bb))*(ε∪a∪aa)', w => !/aaa|bbb/.test(w));
re('M2 1a between two b a c', '(a∪c∪ba*c)*(ε∪ba*)', w => !/b[a]*b/.test(w), abc);
re('M3 1a n odd, n+m>=3', 'aaa(aa)*b* ∪ abbb*', w => { const x = /^(a*)(b*)$/.exec(w); return !!x && x[1].length % 2 === 1 && w.length >= 3; });
g('M3 2a k ≠ i+j', 'S → X | Y\nX → aXc | P\nP → bPc | C\nC → cC | c\nY → aYc | E | N\nE → aE | aB\nN → bNc | bB\nB → bB | ε', w => { const x = /^(a*)(b*)(c*)$/.exec(w); return !!x && x[3].length !== x[1].length + x[2].length; }, abc, 9);
re('M3 4e more ab than ba', 'a(a∪b)*b', w => W.count(w, 'ab') > W.count(w, 'ba'));
for (const [l, r] of [['Xab', 'bXa'], ["X'abb", 'bbaX']]) console.log(l, r, S.solve(l, r, ['a', 'b'], 9, 400).length);
/* chapter 15: constructions against their definition, for a few regular languages */
const LS = ['ab', 'a*b', '(ab)*', '(a∪b)*aa', 'ab*a∪b', 'b*ab*', '(aa∪b)*'];
const def = {
  prefixes: L => { const s = new Set(); for (const w of L) for (let i = 0; i <= w.length; i++) s.add(w.slice(0, i)); return s; },
  suffixes: L => { const s = new Set(); for (const w of L) for (let i = 0; i <= w.length; i++) s.add(w.slice(i)); return s; },
  dropFirst: L => new Set([...L].filter(Boolean).map(w => w.slice(1))),
  insertA: L => { const s = new Set(); for (const w of L) for (let i = 0; i <= w.length; i++) s.add(w.slice(0, i) + 'a' + w.slice(i)); return s; },
  dropOne: L => { const s = new Set(); for (const w of L) for (let i = 0; i < w.length; i++) s.add(w.slice(0, i) + w.slice(i + 1)); return s; },
  oneAtoB: L => { const s = new Set(); for (const w of L) for (let i = 0; i < w.length; i++) if (w[i] === 'a') s.add(w.slice(0, i) + 'b' + w.slice(i + 1)); return s; },
  odd: L => new Set([...L].map(w => [...w].filter((c, i) => i % 2 === 0).join(''))),
  twice: L => new Set([...L].map(w => [...w].map(c => c + c).join(''))),
  even: L => { const s = new Set(); for (const w of L) if (w.length <= 5) for (const u of W.upTo(['a', 'b'], w.length).filter(u => u.length === w.length)) s.add([...w].map((c, i) => u[i] + c).join('')); return s; }
};
const make = {
  prefixes: m => { const live = new Set(m.finals); for (let k = 0; k < m.states.length; k++) for (const [p, , q] of m.moves) if (live.has(q)) live.add(p); return { ...m, finals: [...live] }; },
  suffixes: m => { const reach = new Set([m.start]); for (let k = 0; k < m.states.length; k++) for (const [p, , q] of m.moves) if (reach.has(p)) reach.add(q); return { ...m, states: [...m.states, 'N'], start: 'N', moves: [...m.moves, ...[...reach].map(q => ['N', '', q])] }; },
  dropFirst: m => ({ ...m, states: [...m.states, 'N'], start: 'N', moves: [...m.moves, ...m.moves.filter(x => x[0] === m.start).map(x => ['N', '', x[2]])] }),
  copies: (m, cross) => ({ alphabet: m.alphabet, states: m.states.flatMap(q => [q + '1', q + '2']), start: m.start + '1', finals: m.finals.map(q => q + '2'), moves: [...m.moves.flatMap(([p, s, q]) => [[p + '1', s, q + '1'], [p + '2', s, q + '2']]), ...cross(m)] }),
  insertA: m => make.copies(m, m => m.states.map(q => [q + '1', 'a', q + '2'])),
  dropOne: m => make.copies(m, m => m.moves.map(([p, , q]) => [p + '1', '', q + '2'])),
  oneAtoB: m => make.copies(m, m => m.moves.filter(x => x[1] === 'a').map(([p, , q]) => [p + '1', 'b', q + '2'])),
  odd: m => ({ alphabet: m.alphabet, states: m.states.flatMap(q => [q + '1', q + '2']), start: m.start + '1', finals: m.finals.flatMap(q => [q + '1', q + '2']), moves: m.moves.flatMap(([p, s, q]) => [[p + '1', s, q + '2'], [p + '2', '', q + '1']]) }),
  twice: m => ({ ...m, moves: m.moves.map(([p, s, q]) => [p, s + s, q]) }),
  even: m => ({ ...m, moves: m.moves.flatMap(([p, s, q]) => [[p, 'a' + s, q], [p, 'b' + s, q]]) })
};
for (const name of Object.keys(def)) {
  let ok = true;
  for (const r of LS) {
    const m = A.minimize(A.complete(A.determinize(R.toNFA(R.parse(r, ['a', 'b']), ['a', 'b'])))), big = new Set(W.upTo(['a', 'b'], 11).filter(w => A.accepts(m, w))), want = def[name](big), got = make[name](m);
    for (const w of W.upTo(['a', 'b'], name === 'odd' ? 5 : 6)) if (want.has(w) !== A.accepts(got, w)) { ok = false; fail(name, r, W.show(w), 'by definition', want.has(w)); break; }
  }
  if (ok) console.log('ok construction', name);
}
console.log(bad ? `${bad} WRONG` : 'all right');
