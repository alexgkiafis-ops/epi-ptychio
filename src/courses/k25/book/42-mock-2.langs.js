// Οι γλώσσες του δεύτερου διαγωνίσματος που δεν γράφονται με τη γραφή του βιβλίου.
// Η καθεμία είναι γραμμένη όπως τη λέει η εκφώνηση, όχι όπως τη λύνει η λύση.
export default {
  // Θέμα 1α: ανάμεσα σε δύο οποιαδήποτε b υπάρχει τουλάχιστον ένα c.
  mock2between: {
    alphabet: ['a', 'b', 'c'],
    has: w => {
      for (let i = 0; i < w.length; i++) {
        if (w[i] !== 'b') continue
        for (let j = i + 1; j < w.length; j++) {
          if (w[j] === 'b' && !w.slice(i + 1, j).includes('c')) return false
        }
      }
      return true
    },
  },
  // Θέμα 2α: διαβάζεται ίδια και από το τέλος, και δεν έχει πουθενά το aa.
  mock2palindromes: {
    alphabet: ['a', 'b'],
    has: w => w === [...w].reverse().join('') && !w.includes('aa'),
  },
}
