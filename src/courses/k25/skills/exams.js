// What each question of each written exam (2006 to 2026) needs, as ids of the skill map.
//
// needs: only the skills that somebody would really use on that question, not what those skills stand on. Where two
// roads lead to full marks, the road that our own solution takes.
// points: as printed. Where the paper does not say: 15 for α and 10 for β, 25 for a whole question 3, 2.5 for each true
// or false. 2006-02 has α, β, γ and no points, so 10, 10, 5 as in the exam after it. 2012-02 was marked out of 40.
// 2014-07 1β prints 25, which cannot be, since the whole question 1 is worth 25.
//
// Questions nobody saved are not here, so the points of an exam do not always add up to 100: all of question 4 of
// 2015-06, 2017-09 and 2020-09, most of it in 2006-02, 2014-07, 2020-07, 2021-09 and 2022-06, question 3 of 2021-06-1500,
// questions 1 and 2 of 2025-06.
//
// 2021-06-1300 4ζ (is L_perm context-free whenever L is?) has no alphabet in the text that was saved. Over {a, b}, which is
// what the paper of 15:00 that day says, it is true and needs Parikh. Over three letters it is false, by (abc)*. The needs
// cover both. Never show that question without its alphabet.
//
// The keys are the ones of the exam texts. A name in brackets is a question whose place on the paper is not known:
// 4(1) to 4(6) of 2021-09, 4(;) of 2020-07, and the three of 2022-06, here 4(;)α, 4(;)β, 4(;)γ.

export const EXAMS = {
  '2006-02': {
    points: {
      '1α': 10, '1β': 10, '1γ': 5,
      '2α': 10, '2β': 10, '2γ': 5,
      '3α': 15, '3β': 10,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5
    },
    needs: {
      '1α': ['language-complement', 'regular-closure', 'exam-regular-answer'],
      '1β': ['reverse-word', 'new-definition', 'unknown-automaton', 'rewire-arrows', 'exam-regular-property'],
      '1γ': ['direct-proof', 'regex-write', 'automaton-join', 'regular-closure'],
      '2α': ['grammar-outside-in', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['language-complement', 'grammar-all-but', 'cf-closure'],
      '2γ': ['cf-not-closed'],
      '3α': ['halting-verdict', 'reduction-arrow', 'helper-machine', 'write-reduction'],
      '3β': ['regular-closure', 'recursive-closure', 'machine-proof-answer'],
      '4α': ['closure-way-back'],
      '4β': ['subset', 'halting-verdict'],
      '4γ': ['church-turing']
    }
  },
  '2006-09': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 10, '2γ': 5,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['pumping-choose-word', 'pumping-choose-i', 'pumping-write-proof'],
      '1β': ['remainder', 'language-complement', 'dfa-remainder', 'dfa-two-things', 'dfa-complement', 'exam-regular-answer'],
      '2α': ['powers', 'one-letter-lengths', 'one-letter-cf-regular'],
      '2β': ['language-of-grammar'],
      '2γ': ['set-recipe', 'grammar-outside-in'],
      '3': ['there-exists', 'helper-machine', 'test-on-extremes', 'picky-helper', 'write-reduction'],
      '4α': ['diagonal-proof', 'countable-or-not'],
      '4β': ['powers', 'one-letter-lengths'],
      '4γ': ['one-letter-cf-regular'],
      '4δ': ['cf-not-closed', 'cf-recursive', 'language-ladder'],
      '4ε': ['subset', 'cf-closure', 'halting-verdict'],
      '4στ': ['recursive-closure', 'language-ladder'],
      '4ζ': ['if-backwards', 'reduction-arrow'],
      '4η': ['p-and-np', 'np-complete'],
      '4θ': ['p-and-np', 'np-complete'],
      '4ι': ['p-and-np']
    }
  },
  '2007-07': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5
    },
    needs: {
      '1α': ['powers', 'pumping-choose-word', 'pumping-choose-i', 'one-letter-lengths'],
      '1β': ['remainder', 'regex-write', 'exam-regular-answer', 'one-letter-lengths'],
      '2α': ['reverse-word', 'grammar-outside-in', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['uvxyz-write-proof', 'machines-in-a-row', 'language-ladder'],
      '3': ['dovetailing', 'helper-machine', 'test-on-extremes', 'write-reduction', 'sort-three-boxes'],
      '4α': ['dfa-two-things', 'regular-closure'],
      '4β': ['regular-closure', 'run-in-turns'],
      '4γ': ['p-and-np'],
      '4δ': ['church-turing'],
      '4ε': ['remainder', 'regex-write', 'one-letter-lengths'],
      '4στ': ['p-and-np', 'np-complete'],
      '4ζ': ['uncountable-inside', 'countable-or-not'],
      '4η': ['one-letter-cf-regular']
    }
  },
  '2007-09': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['remainder', 'set-recipe', 'regex-write', 'dfa-remainder', 'exam-regular-answer'],
      '1β': ['concat-languages', 'automaton-join', 'dfa-complement', 'exam-regular-property'],
      '2α': ['reverse-word', 'grammar-outside-in', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['cf-meets-regular', 'cf-not-closed', 'exam-closure-answer'],
      '3': ['remainder', 'reduction-arrow', 'helper-machine', 'picky-helper', 'write-reduction'],
      '4α': ['uncountable-inside', 'countable-or-not'],
      '4β': ['p-and-np', 'np-complete'],
      '4γ': ['finite-description', 'countable-or-not'],
      '4δ': ['for-all-exists', 'p-and-np', 'np-complete'],
      '4ε': ['cf-not-closed'],
      '4στ': ['regular-closure', 'run-in-turns'],
      '4ζ': ['one-letter-cf-regular'],
      '4η': ['p-and-np', 'np-complete'],
      '4θ': ['remainder', 'regex-write', 'one-letter-lengths'],
      '4ι': ['p-and-np']
    }
  },
  '2008-02': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3α': 10, '3β': 15,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['set-recipe', 'regex-write', 'dfa-remainder', 'exam-regular-answer'],
      '1β': ['language-complement', 'nonregular-by-closure'],
      '2α': ['grammar-outside-in', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '3α': ['powers', 'church-turing', 'sorted-output', 'machine-proof-answer'],
      '3β': ['enumeration', 'machine-proof-answer'],
      '4α': ['equation-answer'],
      '4β': ['star', 'regex-check'],
      '4γ': ['diagonal-proof', 'countable-or-not'],
      '4δ': ['prime', 'nonregular-by-closure', 'one-letter-lengths'],
      '4ε': ['one-stack-enough', 'cf-meets-regular'],
      '4στ': ['recursive-closure', 'language-ladder'],
      '4ζ': ['regular-closure', 'recursive-closure', 'halting-verdict'],
      '4η': ['language-complement', 'regular-closure', 'cf-closure'],
      '4θ': ['if-backwards', 'reduction-arrow'],
      '4ι': ['sorted-output']
    }
  },
  '2008-09': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['remainder', 'regex-write', 'dfa-remainder', 'exam-regular-answer'],
      '1β': ['new-definition', 'unknown-automaton', 'exam-regular-property'],
      '2α': ['reverse-word', 'grammar-outside-in', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['grammar-side-by-side', 'grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['new-definition', 'dovetailing', 'machine-proof-answer'],
      '4α': ['equation-answer'],
      '4β': ['finite-infinite', 'function', 'countable-or-not'],
      '4γ': ['language-complement', 'closure-way-back'],
      '4δ': ['run-in-turns'],
      '4ε': ['cf-not-closed', 'language-ladder'],
      '4στ': ['language-complement', 'regular-closure'],
      '4ζ': ['language-complement', 'halting-verdict', 'easy-partner'],
      '4η': ['enumeration'],
      '4θ': ['if-backwards', 'reduction-arrow'],
      '4ι': ['sorted-output']
    }
  },
  '2012-02': {
    points: {
      '1α': 5, '1β': 5,
      '2α': 5, '2β': 5,
      '3α': 5, '3β': 5,
      '4α': 1, '4β': 1, '4γ': 1, '4δ': 1, '4ε': 1, '4στ': 1, '4ζ': 1, '4η': 1, '4θ': 1, '4ι': 1
    },
    needs: {
      '1α': ['regex-write', 'dfa-design', 'exam-regular-answer'],
      '1β': ['language-complement', 'letter-groups', 'dfa-complement', 'exam-regular-answer'],
      '2α': ['language-of-grammar', 'exam-grammar-answer'],
      '2β': ['grammar-side-by-side', 'grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '3α': ['recursive-closure', 'enumeration', 'sorted-output', 'machine-proof-answer'],
      '3β': ['read-the-question', 'recursive-closure'],
      '4α': ['proof-by-contradiction'],
      '4β': ['uncountable-inside', 'recursively-enumerable'],
      '4γ': ['language-of-grammar'],
      '4δ': ['subset', 'recursively-enumerable', 'church-turing'],
      '4ε': ['grammar-all-but', 'cf-not-closed'],
      '4στ': ['recursive-closure', 'cf-recursive'],
      '4ζ': ['church-turing'],
      '4η': ['finite-memory-enough', 'deterministic-stack'],
      '4θ': ['diagonal-proof', 'countable-or-not'],
      '4ι': ['grammar-questions']
    }
  },
  '2012-09': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3α': 15, '3β': 10,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['pumping-write-proof', 'nonregular-by-closure'],
      '1β': ['remainder', 'regex-write', 'looks-like-counting', 'language-of-grammar', 'exam-grammar-answer'],
      '2α': ['grammar-side-by-side', 'grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['grammar-outside-in', 'grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '3α': ['read-the-question', 'closure-way-back'],
      '3β': ['dovetailing', 'machine-proof-answer'],
      '4α': ['countable-or-not', 'recursive-closure'],
      '4β': ['finite-description', 'countable-or-not'],
      '4γ': ['negation', 'recursive-closure', 'cf-recursive'],
      '4δ': ['finite-memory-enough', 'deterministic-stack'],
      '4ε': ['uncountable-inside', 'recursively-enumerable'],
      '4στ': ['recursive-closure', 'cf-recursive'],
      '4ζ': ['regular-closure', 'run-in-turns'],
      '4η': ['counterexample', 'regular-one-witness', 'cf-meets-regular'],
      '4θ': ['if-backwards', 'reduction-arrow'],
      '4ι': ['recursive-closure']
    }
  },
  '2014-03': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3α': 10, '3β': 15,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['regex-write', 'dfa-design', 'exam-regular-answer'],
      '1β': ['negation', 'prime', 'language-complement', 'dfa-remainder', 'dfa-two-things', 'looks-like-counting', 'exam-regular-answer'],
      '2α': ['regex-write', 'language-of-grammar', 'exam-grammar-answer'],
      '2β': ['grammar-side-by-side', 'grammar-split-sum', 'one-stack-enough', 'exam-grammar-answer'],
      '3α': ['language-as-operations', 'recursive-closure', 'cf-recursive', 'machine-proof-answer'],
      '3β': ['recursive-closure', 'known-count', 'machine-proof-answer'],
      '4α': ['uncountable-inside', 'countable-or-not'],
      '4β': ['finite-infinite', 'set-of-sets', 'implication'],
      '4γ': ['counterexample', 'cf-closure'],
      '4δ': ['uvxyz-game', 'cf-closure'],
      '4ε': ['grammar-questions'],
      '4στ': ['language-of-grammar'],
      '4ζ': ['uvxyz-game'],
      '4η': ['subset', 'recursive-closure', 'halting-verdict'],
      '4θ': ['halting-verdict', 'easy-partner'],
      '4ι': ['uncountable-inside', 'countable-or-not', 'recursively-enumerable']
    }
  },
  '2014-07': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5
    },
    needs: {
      '1α': ['regex-write', 'dfa-design', 'dfa-two-things', 'exam-regular-answer'],
      '1β': ['induction', 'regex-check'],
      '2α': ['regex-write', 'looks-like-counting', 'language-of-grammar', 'exam-grammar-answer'],
      '2β': ['set-operations', 'pumping-choose-word', 'pumping-choose-i', 'pumping-write-proof'],
      '3': ['language-as-operations', 'recursive-closure', 'run-in-turns', 'cf-recursive', 'machine-proof-answer'],
      '4α': ['one-letter-cf-regular'],
      '4β': ['implication', 'regular-closure'],
      '4γ': ['language-complement', 'finite-description', 'countable-or-not', 'recursively-enumerable']
    }
  },
  '2015-02': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['negation', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['remainder', 'dfa-remainder', 'dfa-count-product', 'looks-like-counting', 'exam-regular-answer'],
      '2α': ['language-of-grammar', 'exam-grammar-answer'],
      '2β': ['and-or-not', 'grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['diagonal-proof', 'diagonal-machines', 'enumeration'],
      '4α': ['uncountable-inside', 'countable-or-not'],
      '4β': ['language-complement', 'regular-closure'],
      '4γ': ['subset', 'implication', 'regular-closure', 'one-letter-cf-regular'],
      '4δ': ['one-stack-enough'],
      '4ε': ['finite-description', 'countable-or-not'],
      '4στ': ['cf-recursive'],
      '4ζ': ['grammar-questions'],
      '4η': ['enumeration', 'halting-verdict', 'both-sides'],
      '4θ': ['counterexample', 'halting-verdict', 'easy-partner'],
      '4ι': ['counterexample', 'uncountable-inside', 'recursively-enumerable']
    }
  },
  '2015-06': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25
    },
    needs: {
      '1α': ['remainder', 'set-recipe', 'regex-write', 'dfa-remainder', 'exam-regular-answer'],
      '1β': ['for-all-exists', 'regex-write', 'dfa-design', 'exam-regular-answer'],
      '2α': ['remainder', 'language-of-grammar', 'exam-grammar-answer'],
      '2β': ['grammar-side-by-side', 'grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['diagonal-proof', 'diagonal-machines', 'enumeration']
    }
  },
  '2016-09': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['remainder', 'regex-write', 'dfa-design', 'dfa-remainder', 'exam-regular-answer'],
      '1β': ['regex-write', 'dfa-design', 'dfa-two-things', 'exam-regular-answer'],
      '2α': ['language-of-grammar', 'equal-counts', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['function', 'equal-counts', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['subset', 'reduction-arrow', 'write-reduction', 'grammar-questions'],
      '4α': ['equation-answer'],
      '4β': ['finite-description', 'countable-or-not'],
      '4γ': ['uncountable-inside', 'countable-or-not'],
      '4δ': ['remainder', 'language-as-operations', 'dfa-remainder', 'regular-closure'],
      '4ε': ['remainder', 'dfa-remainder', 'cf-meets-regular'],
      '4στ': ['counterexample', 'language-complement', 'grammar-all-but', 'cf-closure'],
      '4ζ': ['recursive-closure', 'cf-recursive'],
      '4η': ['reverse-word', 'recursive-closure'],
      '4θ': ['easy-partner'],
      '4ι': ['many-tapes', 'fast-and-slow']
    }
  },
  '2017-06': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['proof-by-cases', 'regex-write', 'dfa-design', 'exam-regular-answer'],
      '1β': ['remainder', 'dfa-remainder', 'dfa-count-product', 'looks-like-counting', 'exam-regular-answer'],
      '2α': ['grammar-side-by-side', 'language-of-grammar', 'exam-grammar-answer'],
      '2β': ['function', 'equal-counts', 'write-stack-machine', 'exam-grammar-answer'],
      '3': ['subset', 'timed-helper', 'write-reduction'],
      '4α': ['equation-answer'],
      '4β': ['finite-description', 'countable-or-not'],
      '4γ': ['coprime', 'uncountable-inside', 'countable-or-not'],
      '4δ': ['language-complement', 'closure-way-back'],
      '4ε': ['cf-not-closed'],
      '4στ': ['regular-closure', 'one-letter-cf-regular'],
      '4ζ': ['recursive-closure'],
      '4η': ['church-turing'],
      '4θ': ['subset', 'uncountable-inside', 'recursively-enumerable'],
      '4ι': ['proof-by-contradiction']
    }
  },
  '2017-09': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25
    },
    needs: {
      '1α': ['remainder', 'regex-write', 'dfa-design', 'dfa-remainder', 'exam-regular-answer'],
      '1β': ['remainder', 'dfa-remainder', 'dfa-two-things', 'exam-regular-answer'],
      '2α': ['grammar-outside-in', 'grammar-side-by-side', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['grammar-split-sum', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['language-as-operations', 'reduction-arrow', 'write-reduction', 'grammar-questions']
    }
  },
  '2018-06': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['for-every', 'regex-tiles', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['letter-groups', 'dfa-design', 'dfa-pattern', 'exam-regular-answer'],
      '2α': ['remainder', 'regex-write', 'language-of-grammar', 'exam-grammar-answer'],
      '2β': ['grammar-equal-lengths', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['there-exists', 'dovetailing', 'machine-proof-answer', 'machines-as-members'],
      '4α': ['reverse-word', 'equation-answer'],
      '4β': ['powers', 'uncountable-inside', 'countable-or-not'],
      '4γ': ['uncountable-inside', 'countable-or-not'],
      '4δ': ['cut-word', 'new-definition', 'two-copies'],
      '4ε': ['closure-way-back', 'cf-closure'],
      '4στ': ['counterexample', 'cf-meets-regular'],
      '4ζ': ['reverse-word', 'grammar-outside-in', 'grammar-split-sum', 'one-stack-enough'],
      '4η': ['recursively-enumerable', 'machine-code', 'machines-as-members'],
      '4θ': ['sort-three-boxes'],
      '4ι': ['sort-three-boxes']
    }
  },
  '2019-06': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['for-every', 'regex-tiles', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['there-exists', 'regex-write', 'looks-like-counting', 'exam-regular-answer'],
      '2α': ['and-or-not', 'grammar-outside-in', 'grammar-side-by-side', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['remainder', 'sigma-star', 'language-complement', 'concat-languages', 'grammar-equal-lengths', 'language-of-grammar'],
      '3': ['automaton-join', 'dfa-complement', 'cf-meets-regular', 'machine-proof-answer', 'inclusion-test'],
      '4α': ['for-all-exists', 'equation-answer'],
      '4β': ['finite-description', 'countable-or-not'],
      '4γ': ['finite-memory-enough'],
      '4δ': ['one-stack-enough', 'cf-meets-regular'],
      '4ε': ['uncountable-inside', 'countable-or-not'],
      '4στ': ['finite-infinite', 'automaton-join', 'loop-gives-xyz', 'inclusion-test'],
      '4ζ': ['and-or-not', 'proof-by-contradiction', 'recursive-closure', 'cf-recursive'],
      '4η': ['and-or-not', 'proof-by-contradiction', 'recursive-closure', 'cf-recursive'],
      '4θ': ['and-or-not', 'proof-by-contradiction', 'halting-verdict'],
      '4ι': ['language-as-operations', 'grammar-questions']
    }
  },
  '2019-09': {
    points: {
      '1α': 10, '1β': 15,
      '2α': 10, '2β': 15,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['negation', 'letter-groups', 'regex-tiles', 'dfa-design', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['looks-like-counting', 'pumping-choose-word', 'pumping-choose-i', 'pumping-write-proof'],
      '2α': ['grammar-split-sum', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['remainder', 'reverse-word', 'dfa-two-things', 'grammar-outside-in', 'exam-grammar-answer', 'cf-meets-regular'],
      '3': ['pigeonhole', 'runs-forever', 'recursive-language', 'own-limit', 'machine-proof-answer'],
      '4α': ['for-all-exists', 'equation-answer'],
      '4β': ['finite-description', 'countable-or-not'],
      '4γ': ['looks-like-counting'],
      '4δ': ['for-every', 'language-complement', 'concat-languages'],
      '4ε': ['language-complement', 'grammar-all-but'],
      '4στ': ['language-complement', 'halting-verdict', 'easy-partner'],
      '4ζ': ['star-compare'],
      '4η': ['finite-infinite', 'counterexample', 'recursive-language'],
      '4θ': ['countable-or-not'],
      '4ι': ['cf-meets-regular', 'inclusion-test']
    }
  },
  '2020-07': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4(;)': 2.5
    },
    needs: {
      '1α': ['letter-groups', 'dfa-design', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['read-the-question', 'concat-languages', 'closure-way-back', 'exam-not-always-regular'],
      '2α': ['grammar-split-sum', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['negation', 'language-complement', 'grammar-all-but', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['if-backwards', 'helper-machine', 'test-on-extremes', 'write-reduction'],
      '4(;)': ['set-of-sets', 'uncountable-inside', 'countable-or-not']
    }
  },
  '2020-09': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25
    },
    needs: {
      '1α': ['regex-write', 'dfa-design', 'exam-regular-answer'],
      '1β': ['there-exists', 'regex-write', 'looks-like-counting', 'exam-regular-answer'],
      '2α': ['grammar-outside-in', 'grammar-side-by-side', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['language-complement', 'letter-groups', 'dfa-complement', 'looks-like-counting', 'exam-regular-answer', 'cf-closure', 'which-class'],
      '3': ['if-backwards', 'helper-machine', 'test-on-extremes', 'write-reduction']
    }
  },
  '2021-06-1300': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['and-or-not', 'letter-groups', 'dfa-design', 'exam-regular-answer'],
      '1β': ['read-the-question', 'new-definition', 'nonregular-by-closure', 'exam-not-always-regular'],
      '2α': ['remainder', 'dfa-two-things', 'regular-grammar', 'which-class', 'exam-grammar-answer'],
      '2β': ['negation', 'reverse-word', 'grammar-one-bad-pair', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['subset', 'helper-machine', 'test-on-extremes', 'picky-helper', 'write-reduction'],
      '4α': ['for-all-exists', 'reverse-word', 'equation-answer'],
      '4β': ['finite-description', 'countable-or-not'],
      '4γ': ['function', 'uncountable-inside', 'countable-or-not'],
      '4δ': ['powers', 'counterexample', 'subset-construction'],
      '4ε': ['looks-like-counting'],
      '4στ': ['remainder', 'set-operations', 'nonregular-by-closure'],
      '4ζ': ['new-definition', 'cf-meets-regular', 'shuffled-letters'],
      '4η': ['machines-as-members', 'picky-helper'],
      '4θ': ['counterexample', 'reduction-arrow'],
      '4ι': ['recursive-closure', 'cf-recursive']
    }
  },
  '2021-06-1500': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['regex-tiles', 'dfa-design', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['language-complement', 'dfa-design', 'dfa-complement', 'exam-regular-answer'],
      '2α': ['remainder', 'prime', 'grammar-side-by-side', 'grammar-either-or', 'exam-grammar-answer', 'which-class'],
      '2β': ['new-definition', 'shuffled-letters', 'exam-closure-answer'],
      '4α': ['for-all-exists', 'reverse-word', 'equation-answer'],
      '4β': ['uncountable-inside', 'countable-or-not'],
      '4γ': ['function', 'diagonal-proof', 'countable-or-not'],
      '4δ': ['closure-way-back'],
      '4ε': ['finite-memory-enough'],
      '4στ': ['one-stack-enough'],
      '4ζ': ['function', 'uncountable-inside', 'recursive-function'],
      '4η': ['subset', 'counterexample', 'uvxyz-write-proof'],
      '4θ': ['counterexample', 'reduction-arrow'],
      '4ι': ['language-as-operations', 'recursive-closure', 'cf-recursive']
    }
  },
  '2021-09': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4(1)': 2.5, '4(2)': 2.5, '4(3)': 2.5, '4(4)': 2.5, '4(5)': 2.5, '4(6)': 2.5
    },
    needs: {
      '1α': ['negation', 'letter-groups', 'dfa-pattern', 'looks-like-counting', 'exam-regular-answer'],
      '1β': ['language-as-operations', 'closure-way-back', 'exam-regular-property'],
      '2α': ['grammar-side-by-side', 'grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['reverse-word', 'grammar-outside-in', 'grammar-split-sum', 'one-stack-enough', 'exam-grammar-answer'],
      '3': ['reverse-word', 'helper-machine', 'test-on-extremes', 'write-reduction'],
      '4(1)': ['for-all-exists', 'equation-answer'],
      '4(2)': ['uncountable-inside', 'countable-or-not'],
      '4(3)': ['counterexample', 'concat-languages', 'cf-meets-regular'],
      '4(4)': ['language-complement', 'concat-languages', 'cf-not-closed'],
      '4(5)': ['reverse-word', 'concat-languages', 'automaton-join', 'rewire-arrows'],
      '4(6)': ['cf-not-closed', 'recursive-closure', 'cf-recursive', 'language-ladder']
    }
  },
  '2022-06': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4(;)α': 2.5, '4(;)β': 2.5, '4(;)γ': 2.5, '4α': 2.5
    },
    needs: {
      '1α': ['and-or-not', 'letter-groups', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['negation', 'dfa-complement', 'regular-closure', 'exam-regular-property'],
      '2α': ['grammar-side-by-side', 'grammar-either-or', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['regex-write', 'cf-meets-regular', 'exam-closure-answer'],
      '3': ['there-exists', 'helper-machine', 'test-on-extremes', 'write-reduction', 'step-limit'],
      '4(;)α': ['proof-by-cases', 'regular-one-witness', 'sort-three-boxes'],
      '4(;)β': ['and-or-not', 'machines-as-members', 'picky-helper'],
      '4(;)γ': ['and-or-not', 'machines-as-members', 'sort-three-boxes'],
      '4α': ['for-all-exists', 'reverse-word', 'equation-answer']
    }
  },
  '2023-09': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['implication', 'regex-write', 'dfa-design', 'exam-regular-answer'],
      '1β': ['remainder', 'dfa-remainder', 'dfa-count-product', 'looks-like-counting', 'exam-regular-answer'],
      '2α': ['regex-write', 'grammar-side-by-side', 'language-of-grammar', 'exam-grammar-answer'],
      '2β': ['negation', 'regex-write', 'cf-meets-regular', 'exam-closure-answer'],
      '3': ['set-recipe', 'recursive-function', 'new-definition', 'dovetailing', 'enumeration', 'machine-proof-answer'],
      '4α': ['equation-answer'],
      '4β': ['reverse-word', 'uncountable-inside', 'countable-or-not'],
      '4γ': ['uncountable-inside', 'countable-or-not'],
      '4δ': ['implication', 'regular-closure'],
      '4ε': ['finite-memory-enough'],
      '4στ': ['one-stack-enough'],
      '4ζ': ['recursive-closure', 'cf-recursive'],
      '4η': ['subset', 'uncountable-inside', 'recursively-enumerable'],
      '4θ': ['new-definition', 'dovetailing'],
      '4ι': ['there-exists', 'dovetailing', 'machines-as-members']
    }
  },
  '2024-06': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['and-or-not', 'proof-by-cases', 'dfa-pattern', 'dfa-two-things', 'exam-regular-answer'],
      '1β': ['language-as-operations', 'closure-way-back', 'exam-regular-property'],
      '2α': ['grammar-at-most', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['language-complement', 'grammar-either-or', 'uvxyz-write-proof', 'cf-not-closed', 'exam-closure-answer'],
      '3': ['set-recipe', 'recursive-function', 'if-backwards', 'dovetailing', 'enumeration', 'machine-proof-answer', 'always-a-value'],
      '4α': ['reverse-word', 'equation-answer'],
      '4β': ['coprime', 'uncountable-inside', 'countable-or-not'],
      '4γ': ['uncountable-inside', 'countable-or-not'],
      '4δ': ['set-of-sets', 'counterexample', 'regular-closure'],
      '4ε': ['implication', 'regular-closure'],
      '4στ': ['remainder', 'append-digit', 'dfa-digits'],
      '4ζ': ['reverse-word', 'grammar-one-bad-pair', 'one-stack-enough'],
      '4η': ['language-complement', 'grammar-all-but', 'cf-not-closed'],
      '4θ': ['cut-word', 'endless-search'],
      '4ι': ['there-exists', 'machines-as-members', 'sort-three-boxes']
    }
  },
  '2024-09': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['letter-groups', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['read-the-question', 'concat-languages', 'pumping-choose-i', 'one-letter-lengths', 'hide-in-lengths'],
      '2α': ['reverse-word', 'grammar-outside-in', 'grammar-split-sum', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['palindrome-ties-ends', 'exam-closure-answer'],
      '3': ['reverse-word', 'new-definition', 'helper-machine', 'picky-helper', 'write-reduction'],
      '4α': ['set-operations', 'star', 'regex-check', 'star-compare'],
      '4β': ['new-definition', 'uncountable-inside', 'countable-or-not'],
      '4γ': ['powers', 'new-definition', 'uncountable-inside', 'countable-or-not'],
      '4δ': ['star', 'regex-check'],
      '4ε': ['there-exists', 'remainder', 'append-digit', 'dfa-digits'],
      '4στ': ['grammar-split-sum'],
      '4ζ': ['counterexample', 'deterministic-stack'],
      '4η': ['powers', 'implication', 'halting-verdict'],
      '4θ': ['finite-infinite', 'grammar-questions'],
      '4ι': ['finite-infinite', 'binary', 'decreasing-function', 'if-backwards', 'recursive-function']
    }
  },
  '2025-06': {
    points: {
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '3': ['for-all-exists', 'new-definition', 'grammar-either-or', 'reduction-arrow', 'write-reduction', 'new-grammar'],
      '4α': ['reverse-word', 'equation-answer'],
      '4β': ['new-definition', 'finite-description', 'countable-or-not'],
      '4γ': ['star', 'uncountable-inside', 'countable-or-not', 'star-compare'],
      '4δ': ['finite-infinite', 'implication', 'regular-closure'],
      '4ε': ['remainder', 'append-digit', 'dfa-digits'],
      '4στ': ['new-definition', 'one-letter-cf-regular'],
      '4ζ': ['language-as-operations', 'regular-closure', 'cf-closure'],
      '4η': ['machines-as-members', 'sort-three-boxes'],
      '4θ': ['countable-or-not', 'sort-three-boxes'],
      '4ι': ['there-exists', 'machines-as-members', 'step-limit']
    }
  },
  '2025-09': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['letter-groups', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['reverse-word', 'new-definition', 'unknown-automaton', 'rewire-arrows', 'exam-regular-property'],
      '2α': ['grammar-outside-in', 'grammar-split-sum', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['negation', 'language-complement', 'exam-regular-answer', 'cf-closure', 'which-class'],
      '3': ['subset', 'dfa-complement', 'cf-meets-regular', 'machine-proof-answer', 'inclusion-test'],
      '4α': ['equation-answer'],
      '4β': ['new-definition', 'uncountable-inside', 'countable-or-not'],
      '4γ': ['language-complement', 'finite-description', 'countable-or-not'],
      '4δ': ['implication', 'cf-closure', 'one-letter-cf-regular'],
      '4ε': ['letter-groups', 'looks-like-counting'],
      '4στ': ['new-definition', 'one-letter-cf-regular'],
      '4ζ': ['recursive-closure', 'run-in-turns'],
      '4η': ['sort-three-boxes'],
      '4θ': ['regular-closure', 'recursive-closure', 'both-sides'],
      '4ι': ['language-complement', 'both-sides']
    }
  },
  '2026-06': {
    points: {
      '1α': 15, '1β': 10,
      '2α': 15, '2β': 10,
      '3': 25,
      '4α': 2.5, '4β': 2.5, '4γ': 2.5, '4δ': 2.5, '4ε': 2.5, '4στ': 2.5, '4ζ': 2.5, '4η': 2.5, '4θ': 2.5, '4ι': 2.5
    },
    needs: {
      '1α': ['for-every', 'regex-tiles', 'dfa-pattern', 'exam-regular-answer'],
      '1β': ['remainder', 'new-definition', 'unknown-automaton', 'change-arrows', 'exam-regular-property'],
      '2α': ['grammar-split-sum', 'one-stack-enough', 'exam-grammar-answer'],
      '2β': ['dfa-pattern', 'cf-meets-regular', 'exam-closure-answer'],
      '3': ['set-operations', 'read-the-question', 'halting-verdict', 'easy-partner'],
      '4α': ['reverse-word', 'equation-answer'],
      '4β': ['new-definition', 'uncountable-inside', 'countable-or-not'],
      '4γ': ['function', 'finite-description', 'countable-or-not', 'recursive-function'],
      '4δ': ['implication', 'cf-not-closed'],
      '4ε': ['one-letter-lengths'],
      '4στ': ['counterexample', 'nonregular-by-closure', 'grammar-either-or'],
      '4ζ': ['finite-infinite', 'machines-as-members', 'test-on-extremes'],
      '4η': ['reverse-word', 'dovetailing', 'machines-as-members'],
      '4θ': ['there-exists', 'machines-as-members', 'helper-machine', 'test-on-extremes'],
      '4ι': ['halting-verdict', 'easy-partner']
    }
  }
}
