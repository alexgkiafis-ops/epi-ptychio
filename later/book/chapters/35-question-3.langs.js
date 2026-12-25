// Γλώσσες του κεφαλαίου 35. Το κόλλημα των δύο γλωσσών, με μια X που ξέρουμε
// στη θέση της H̅: X = οι λέξεις του {0, 1}* που τελειώνουν σε 1.
const plain = w => (w === 'ε' ? '' : w);
const inX = w => w.endsWith('1');
// A = {0w | w ∈ X} ∪ {1w | w ∈ Σ*}
const inA = w => w[0] === '1' || (w[0] === '0' && inX(w.slice(1)));
// B = {1w | w ∈ X} ∪ {0w | w ∈ Σ*}
const inB = w => w[0] === '0' || (w[0] === '1' && inX(w.slice(1)));

export default {
  gluea: { alphabet: ['0', '1'], has: w => inA(plain(w)) },
  glueb: { alphabet: ['0', '1'], has: w => inB(plain(w)) },
  // A ∪ B: πρέπει να είναι όλες οι λέξεις εκτός από την ε.
  glueunion: { alphabet: ['0', '1'], has: w => inA(plain(w)) || inB(plain(w)) },
  // A − B: για το «δοκίμασε» με τις λέξεις ως μήκος 2.
  glueonlya: { alphabet: ['0', '1'], has: w => inA(plain(w)) && !inB(plain(w)) }
};
