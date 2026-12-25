/* Οι γλώσσες του κεφαλαίου 15. Καθεμία είναι γραμμένη από τον ορισμό της πράξης πάνω στις λέξεις της L,
   όχι από το αυτόματο που φτιάχνει το κεφάλαιο. Έτσι ο έλεγχος δοκιμάζει την κατασκευή απέναντι στον ορισμό. */
const AB = ['a', 'b'];
const plain = w => (w === 'ε' ? '' : w);
const reverse = w => [...w].reverse().join('');
const upTo = n => { let all = [''], last = ['']; for (let i = 0; i < n; i++) { last = last.flatMap(w => AB.map(c => w + c)); all = all.concat(last); } return all; };
const SHORT = upTo(4);

/* Τι βγαίνει από μία λέξη x της L με κάθε πράξη: μια λίστα από λέξεις. */
const op = {
  prefixes: x => [...Array(x.length + 1).keys()].map(i => x.slice(0, i)),
  suffixes: x => [...Array(x.length + 1).keys()].map(i => x.slice(i)),
  reversed: x => [reverse(x)],
  withoutA: x => [x.replaceAll('a', '')],
  bAfterEach: x => [[...x].map(c => c + 'b').join('')],
  anyBeforeEach: x => { let out = ['']; for (const c of x) out = out.flatMap(p => AB.map(t => p + t + c)); return out; },
  aBeforeB: x => [x.replaceAll('b', 'ab')],
  oneALess: x => [...x].flatMap((c, i) => (c === 'a' ? [x.slice(0, i) + x.slice(i + 1)] : [])),
  oneLetterLess: x => [...x].map((c, i) => x.slice(0, i) + x.slice(i + 1)),
  withoutLastA: x => (x.endsWith('a') ? [x.slice(0, -1)] : []),
  oddPlaces: x => [[...x].filter((c, i) => i % 2 === 0).join('')]
};
const finite = (words, f) => { const set = new Set(words.flatMap(f)); return { alphabet: AB, has: w => set.has(plain(w)) }; };
const lang = has => ({ alphabet: AB, has: w => has(plain(w)) });
const evenA = w => [...w].filter(c => c === 'a').length % 2 === 0;

export default {
  rwPrefAb: finite(['ab'], op.prefixes),
  /* Το M της δοκιμής έχει πέντε καταστάσεις: αν φτάνεις σε τελική, φτάνεις με το πολύ τέσσερα γράμματα. */
  rwPrefAbstarA: lang(w => SHORT.some(u => /^ab*a$/.test(w + u))),
  rwRevAbAab: finite(['ab', 'aab'], op.reversed),
  rwRevAab: finite(['aab'], op.reversed),
  rwRevAb: finite(['ab'], op.reversed),
  rwRevAbBba: finite(['ab', 'bba'], op.reversed),
  rwNoAAb: finite(['ab'], op.withoutA),
  rwBAfterAb: finite(['ab'], op.bAfterEach),
  rwEvenAb: finite(['ab'], op.anyBeforeEach),
  rwABeforeBAb: finite(['ab'], op.aBeforeB),
  rwOneALessAa: finite(['aa'], op.oneALess),
  rwOneLetterLessAa: finite(['aa'], op.oneLetterLess),
  rwOneLetterLessAb: finite(['ab'], op.oneLetterLess),
  rwRevP1: finite(['ab', 'baa'], op.reversed),
  rwPrefP1: finite(['ab', 'baa'], op.prefixes),
  rwNoAP1: finite(['ab', 'baa'], op.withoutA),
  rwRevHasAb: lang(w => reverse(w).includes('ab')),
  rwBeforeA: finite(['a', 'ba', 'abb'], op.withoutLastA),
  rwDoubleAstarB: lang(w => w.length % 2 === 0 && [...w].every((c, i) => c === w[i ^ 1]) && /^a*b$/.test([...w].filter((c, i) => i % 2 === 0).join(''))),
  rwDropFirst: lang(w => AB.some(c => /^(ab*|ba*)$/.test(c + w))),
  rwSufAb: finite(['ab'], op.suffixes),
  rwOneAtoB: lang(w => [...w].some((c, i) => c === 'b' && evenA(w.slice(0, i) + 'a' + w.slice(i + 1)))),
  rwOddAb: finite(['ab'], op.oddPlaces),
  rwOddAba: finite(['aba'], op.oddPlaces),
  rwOddA: finite(['a'], op.oddPlaces)
};
