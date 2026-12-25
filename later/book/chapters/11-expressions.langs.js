// Γλώσσες του κεφαλαίου 11 που δεν γράφονται με τα έτοιμα.
const plain = w => (w === 'ε' ? '' : w);

export default {
  // Λέξεις που τις βγάζει η (ab)* ∪ a* και δεν τις βγάζει η ab*.
  notabstar: {
    alphabet: ['a', 'b'],
    has: w => /^((ab)*|a*)$/.test(plain(w)) && !/^ab*$/.test(plain(w))
  },
  // Όσα a είναι κολλητά μαζί έχουν άρτιο πλήθος.
  evenruns: {
    alphabet: ['a', 'b'],
    has: w => plain(w).split('b').every(run => run.length % 2 === 0)
  }
};
