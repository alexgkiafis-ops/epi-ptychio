// Γλώσσες του πρώτου διαγωνίσματος που δεν γράφονται με τύπο.

// Θέμα 1β: από τις λέξεις της L που αρχίζουν και τελειώνουν με το ίδιο γράμμα
// σβήνουμε το πρώτο και το τελευταίο. Η w μένει όταν awa ∈ L ή bwb ∈ L.
const strip = (words) => (w) => words.includes('a' + w + 'a') || words.includes('b' + w + 'b')

// Θέμα 2β: ακριβώς ένα c, και χωρίς αυτό η λέξη ανήκει στην L.
const withC = (inL) => (w) => {
  const at = w.indexOf('c')
  return at >= 0 && at === w.lastIndexOf('c') && inL(w.slice(0, at) + w.slice(at + 1))
}

const anbn = (w) => {
  const n = w.length / 2
  return Number.isInteger(n) && w === 'a'.repeat(n) + 'b'.repeat(n)
}

export default {
  // η L′ του παραδείγματος στο 1β, από την L = {abba, bab, ab}
  mock1strip: { alphabet: ['a', 'b'], has: strip(['abba', 'bab', 'ab']) },
  // η L′ από την L = {ab}: δεν έχει καμία λέξη, ούτε την ε
  mock1stripab: { alphabet: ['a', 'b'], has: strip(['ab']) },
  // η L′ του παραδείγματος στο 2β, από την L = {ab}
  mock1cab: { alphabet: ['a', 'b', 'c'], has: withC((w) => w === 'ab') },
  // η L′ από την L = {a^n b^n | n ≥ 0}
  mock1canbn: { alphabet: ['a', 'b', 'c'], has: withC(anbn) },
}
