const T = '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/theory/';
const G = await import(T + 'grammar.js'), W = await import(T + 'words.js'), P = await import(T + 'pushdown.js');
const h = ['0', '1', '#'], rev = W.reverse, gr = G.parse('S → 0S0 | 1S1 | 0E1 | 1E0 | #N | N#\nE → DE | ED | #\nN → DN | D\nD → 0 | 1', h), s = new Set(G.words(gr, 8, { limit: 5e5, alphabet: h }));
let ok = true; for (const w of W.upTo(h, 8, 1e6)) { const x = w.split('#'); if (s.has(w) !== (x.length === 2 && x[1] !== rev(x[0]))) { ok = false; console.log('WRONG', w, s.has(w)); break; } } console.log('23.11', ok);
const pda = { alphabet: ['a', 'b'], stack: ['a'], states: ['s0', 's1', 'f0', 'f1'], start: 's0', finals: ['s0', 'f0'], moves: [['s0', 'a', '', 's1', 'a'], ['s1', 'a', '', 's0', 'a'], ['s0', 'b', 'a', 'f0', ''], ['s1', 'b', 'a', 'f1', ''], ['f0', 'b', 'a', 'f0', ''], ['f1', 'b', 'a', 'f1', '']] };
ok = true; for (const w of W.upTo(['a', 'b'], 11)) { const x = /^(a*)(b*)$/.exec(w); if (P.accepts(pda, w) !== (!!x && x[1].length === x[2].length && x[1].length % 2 === 0)) ok = false; } console.log('25.11', ok);
