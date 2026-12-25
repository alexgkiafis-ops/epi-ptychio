// Οι γλώσσες του τρίτου διαγωνίσματος που δεν γράφονται με εκθέτες.

const count = (w, letter) => [...w].filter(x => x === letter).length
const reverse = w => [...w].reverse().join('')

// c^r a^s b^t c^t: το κομμάτι της L του 2β μετά το a^p b^p.
const tail = w => {
  const m = /^c*a*(b*)(c*)$/.exec(w)
  return !!m && m[1].length === m[2].length
}

// Η L του 2β: {a^p b^p c^r a^s b^t c^t | p, r, s, t ≥ 0}.
const six = w => {
  if (tail(w)) return true
  const p = /^a*/.exec(w)[0].length
  return p > 0 && w.startsWith('a'.repeat(p) + 'b'.repeat(p)) && tail(w.slice(2 * p))
}

// Λύνει η x την xabb = bba x^R;
const solves = x => x + 'abb' === 'bba' + reverse(x)

const anbn = (w, first, second) => {
  const m = new RegExp(`^(${first}*)(${second}*)$`).exec(w)
  return !!m && m[1].length === m[2].length
}

export default {
  // 1β, το παράδειγμα: οι w με ww στην {abab, aba, bb}.
  mthreehalfsmall: {
    alphabet: ['a', 'b'],
    has: w => ['abab', 'aba', 'bb'].includes(w + w),
  },
  // 2α: {xcy | η x έχει τόσα a όσα b έχει η y}.
  mthreesides: {
    alphabet: ['a', 'b', 'c'],
    has: w => {
      const parts = w.split('c')
      return parts.length === 2 && count(parts[0], 'a') === count(parts[1], 'b')
    },
  },
  // 2β: η L του αντιπαραδείγματος.
  mthreesix: {
    alphabet: ['a', 'b', 'c'],
    has: six,
  },
  // 2β: η L′, οι w με ww στην L.
  mthreehalf: {
    alphabet: ['a', 'b', 'c'],
    has: w => six(w + w),
  },
  // 2β: η τομή της L′ με την aa*bb*cc*.
  mthreehalfabc: {
    alphabet: ['a', 'b', 'c'],
    has: w => /^a+b+c+$/.test(w) && six(w + w),
  },
  // 4α: οι λύσεις της xabb = bba x^R.
  mthreepal: {
    alphabet: ['a', 'b'],
    has: solves,
  },
  // 4α: οι λύσεις που αρχίζουν με b. Πρέπει να είναι όλες.
  mthreepalb: {
    alphabet: ['a', 'b'],
    has: x => solves(x) && x.startsWith('b'),
  },
  // 4ε: {xy | η x έχει τόσα a όσα b έχει η y}, χωρίς το c.
  mthreenocut: {
    alphabet: ['a', 'b'],
    has: w => {
      for (let i = 0; i <= w.length; i++) {
        if (count(w.slice(0, i), 'a') === count(w.slice(i), 'b')) return true
      }
      return false
    },
  },
  // 4η: δυαδικοί αριθμοί μεγαλύτεροι από 2026.
  mthreebig: {
    alphabet: ['0', '1'],
    has: w => w.length > 0 && BigInt('0b' + w) > 2026n,
  },
  // 4ι: η τομή της {a^n b^n} με την {b^n a^n}.
  mthreetwo: {
    alphabet: ['a', 'b'],
    has: w => anbn(w, 'a', 'b') && anbn(w, 'b', 'a'),
  },
}
