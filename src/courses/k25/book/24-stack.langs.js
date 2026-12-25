/* Γλώσσες του κεφαλαίου 24 που δεν γράφονται με εκθέτες ή με μέτρημα: ο καθρέφτης με το # στη μέση. */
const reverse = w => [...w].reverse().join('');

/** Η w κόβεται σε x#y με ένα μόνο #. Γυρίζει [x, y] ή null. */
const halves = w => {
  const at = w.indexOf('#');
  if (at < 0 || w.indexOf('#', at + 1) >= 0) return null;
  return [w.slice(0, at), w.slice(at + 1)];
};

export default {
  /** {w#wᴿ | w ∈ {a, b}*} */
  markedMirror: {
    alphabet: ['a', 'b', '#'],
    has: w => { const parts = halves(w); return !!parts && parts[1] === reverse(parts[0]); }
  },
  /** {w#wᴿ | w ∈ {a, b}*, η w έχει άρτιο μήκος} */
  markedMirrorEven: {
    alphabet: ['a', 'b', '#'],
    has: w => { const parts = halves(w); return !!parts && parts[0].length % 2 === 0 && parts[1] === reverse(parts[0]); }
  }
};
