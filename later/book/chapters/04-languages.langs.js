/* Languages of chapter 04 that the notation of the book cannot write: each one does by code exactly what the text says by hand. */
const ab = ['a', 'b'];
/** The language that comes out when `f` is done to every word of a small language. */
const image = (list, f) => { const set = new Set(list.map(f)); return w => set.has(w); };
const double = w => [...w].map(c => c + c).join('');
/** The word whose letters, each written twice, give w. null when there is none. */
const halved = w => { if (w.length % 2) return null; let u = ''; for (let i = 0; i < w.length; i += 2) { if (w[i] !== w[i + 1]) return null; u += w[i]; } return u; };

export default {
  /* {w ∈ {a, b}* | δίπλα σε κάθε a υπάρχει b}: left or right of it */
  besideB: { alphabet: ab, has: w => [...w].every((c, i) => c !== 'a' || w[i - 1] === 'b' || w[i + 1] === 'b') },
  /* «σβήσε το πρώτο γράμμα» on {ab, b} */
  dropFirst: { alphabet: ab, has: image(['ab', 'b'], w => w.slice(1)) },
  /* the same as the sheet would write it: {u | au ∈ L or bu ∈ L}, L = {ab, b} */
  dropFirstFormal: { alphabet: ab, has: u => ['ab', 'b'].includes('a' + u) || ['ab', 'b'].includes('b' + u) },
  /* «σβήσε το τελευταίο γράμμα» on {aab, ab, b} */
  dropLast: { alphabet: ab, has: image(['aab', 'ab', 'b'], w => w.slice(0, -1)) },
  /* «γράψε κάθε γράμμα δύο φορές» on {ab, ε} and on {a^n b | n ≥ 0} */
  doubledSmall: { alphabet: ab, has: image(['ab', ''], double) },
  doubledAnb: { alphabet: ab, has: w => { const u = halved(w); return u !== null && /^a*b$/.test(u); } }
};
