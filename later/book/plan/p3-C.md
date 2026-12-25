
---

# Μέρος Γ. Θέμα 2: γλώσσες χωρίς συμφραζόμενα

The first page of the part: 2α μια συγκεκριμένη γλώσσα ή μια έτοιμη γραμματική, 15 μονάδες. Σε 14 από τα 23 έγραφες γραμματική, σε 9 διάβαζες μία (από το 2018 μόνο 6/2018 και 9/2023). 2β, 10 μονάδες: άλλη μία γραμματική, ή «είναι πάντα χωρίς συμφραζόμενα;».

## 20-grammars · Γραμματικές

**After.** Με έτοιμους κανόνες φτιάχνεις μια λέξη, και δείχνεις τα βήματα και το δέντρο της. Γράφεις μια γραμματική όπως το θέλει η εξέταση: G = (V, Σ, R, S). Λες τι σημαίνει «χωρίς συμφραζόμενα».
**Exam.** Η γραφή όλου του θέματος 2. 19 από τις 24.
**Before.** 04 (εκθέτες), 16 (κανένα αυτόματο για την {aⁿbⁿ}).
**First sentence.** «Κανένα αυτόματο δεν δέχεται την {aⁿbⁿ | n ≥ 0}, γιατί πρέπει να θυμάται πόσα a διάβασε. Υπάρχει όμως τρόπος να τη φτιάξεις χωρίς να μετρήσεις ποτέ: βάζεις κάθε a μαζί με το b του.»

**Steps**
1. **Ένας κανόνας.** In the place of S write aSb. S, aSb, aaSbb: as many a as b at every moment. A second rule, S → ε, takes the S away. Live: choose a rule, see the word grow (`deriver`).
2. **Τερματικά και μη τερματικά.** S still changes, a and b stay. − aaSbb is not a word yet.
3. **Παραγωγή.** S ⇒ aSb ⇒ aaSbb ⇒ aabb. ⇒ one step, ⇒* as many as needed. The sentence about (⇒) of section 2.
4. **Ή.** S → aSb | ε are two rules in one line.
5. **Η τετράδα.** V = {S, a, b}, Σ = {a, b}, R, S. In V are all signs, the letters too. − ε is no sign of Σ.
6. **L(G).** Only words without a nonterminal. + aabb. − aab: each rule puts one a and one b.
7. **Δύο ίδια μη τερματικά δεν είναι ίδιο κομμάτι.** S → TT, T → aT | b: + aabb = aab · b. Every T goes its own way.
8. **Χωρίς συμφραζόμενα.** Left of the arrow one nonterminal alone. + S → aSb. − aS → ab: here the S could only change behind an a. The neighbours are the «συμφραζόμενα».
9. **Συντακτικό δέντρο.** Root S, below each sign what came in its place, the word at the leaves from left to right. For S → AB, A → aA | ε, B → bB | b and the word aabb. Two orders of steps, one tree. − two trees: S → SS | a with aaa.
10. **Γλώσσα χωρίς συμφραζόμενα.** When one such grammar exists. «Δεν βρήκα» proves nothing.

**Try.** After 3: make aaabbb out of S → aSb | ε step by step (`derive`). After 6: which of ε, ab, ba, aabb come out of S → aSb | ab? `sort`. After 7: a word of length 5 of S → TT, T → aT | b `word`. After 8: which rules are allowed? `sort`.
**Solved.** {a^nb^m | m ≥ n}: thinking: pairs first, then more b in the middle: S → aSb | T, T → bT | ε. The derivation and the tree of abbb. Why S → Sb would do it too, and why S → bS would not.
**Mistakes.** «Το aSb είναι λέξη.» «Μετά το S → ε γράφω aεb και μετράω τρία.» «Στο SS αλλάζω και τα δύο μαζί.» «Ο S → aSb φτάνει μόνος του.» «Στο V γράφω μόνο τα κεφαλαία.»
**Paper.** G = (V, Σ, R, S) written out once whole, and the short form that is also accepted: only the rules, with «αρχικό σύμβολο S».
**Problems.**
1. (1) The steps for aabb with S → aSb | ε. New: to write a derivation.
2. (1) All words with at most three letters of S → aS | b. New: a tail. → b, ab, aab
3. (1) V, Σ, R, S of a given grammar with S, A and the letters 0, 1. New: the four pieces.
4. (2) Tree for abb, with S → aSb | T, T → bT | ε. New: two kinds of nodes.
5. (2) Is abb a word of S → aSb | aS | ε? New: to say why no road leads there. → όχι
6. (2) S → aSa | b: say the language. New: a middle that stays. → {a^nba^n | n ≥ 0}
7. (2) S → SS | a: two trees for aaa. New: one word, two trees.
8. (3) Which make no word: S → aS | bS · S → AB, A → a, B → Bb · S → aS | ε. New: a nonterminal that never ends. → first and second
9. (3) S → TT, T → aT | b: all words with exactly four letters. New: independent pieces. → aabb, abab, baab
10. (3) Same language or not: S → aSb | ε · S → aSb | ab | ε · S → aSb | ab. New: a rule too many, a rule too few. → the first two same, the third without ε
**From.** Skills: derive-word, context-free-witness, parse-tree. Volume `grammars` p. 1, 2, 4, 5. Game: Βουνό, το χώμα της Δέσπως και ο γερανός (S → aSb, S → ε). Bank 2α. **Length.** 2.600.

## 21-five-plans · Πώς γράφω μια γραμματική: τα πέντε σχέδια

**After.** Βλέπεις μια γλώσσα με εκθέτες, λες ποια πλήθη είναι δεμένα μεταξύ τους, και διαλέγεις ένα από πέντε σχέδια. Γράφεις τη γραμματική και γιατί δίνει ακριβώς τη γλώσσα.
**Exam.** 2α, 15 μονάδες, και η μισή δουλειά του 2β: 21 από τις 24.
**Before.** 20 όλο.
**First sentence.** «Στο 20 είδες το ένα μυστικό όλου του θέματος 2: δύο πλήθη που πρέπει να είναι ίσα μπαίνουν μαζί, με τον ίδιο κανόνα. Τα πέντε σχέδια είναι πέντε τρόποι να το κάνεις.»

**Steps**
1. **Πρώτα οι γραμμές.** Over the exponents draw an arc between counts that are tied: a^nb^mc^md^n. Free counts have none. Arcs side by side or one inside the other: a grammar. Crossing, or three tied together: 26.
2. **Σχέδιο 1, στη σειρά.** Pieces that do not depend on each other: S → AB. A → aA | ε, A → aA | a (at least one), A → aaA | ε (even). {a^nb^m | n ≥ 1, m ≥ 0}. − S → aS | bS | ε gives ba.
3. **Σχέδιο 2, ζευγάρι.** S → aSb. Ratios: {a^{3n}b^{2n}}: S → aaaSbb | ε. − S → aaaS | Sbb. A middle: S → aSb | c. Palindromes: S → aSa | bSb | a | b | ε. − without a | b the odd ones are lost.
4. **Σχέδιο 3, φωλιά.** One pair inside another, or free letters in the middle: {a^nb^mc^n}: S → aSc | T, T → bT | ε. Once T, never S again. − S → aSc | bS gives bac.
5. **Το άθροισμα.** j = i + k: split the b: a^ib^i · b^kc^k, plan 1 with two plan 2 (6/2026, 2α). d = m + n + q: a^mb^nc^qd^qd^nd^m, plan 3 three times (9/2019, 2α). − S → aSb | bSc | ε gives babc.
6. **Σχέδιο 4, ή.** S → X | Y. i ≠ j is i > j or i < j. What the condition does not name is free and has its own nonterminal: S → XC | YC (6/2022, 2α). − S → XY means «και».
7. **Σχέδιο 5, περίσσευμα.** At least one more: X → aXb | aX | a. − X → ε lets equal ones in. At most two a for each b: S → aaSb | aSb | Sb | ε (6/2024, 2α).
8. **Ίδιο μήκος, όποια γράμματα.** D → 0 | 1: x#y with |x| = |y|: S → DSD | #. − S → 0S0 | 1S1 | # ties the letters, not the lengths.
9. **Συνταγή.** 1. Γράψε τις μικρές λέξεις, και την ε. 2. Τράβα γραμμές στα πλήθη που είναι δεμένα. 3. «Ή» πάει πρώτο, έξω έξω. 4. Από έξω προς τα μέσα: ζευγάρι, μετά ό,τι είναι μέσα. 5. Έλεγξε: μία λέξη που πρέπει, μία που δεν πρέπει, και τα μηδέν.

**Figure.** Under each plan its arcs: side by side, one arc, nested, two roads, arc with a loose end. Five small pictures that come back in 27 and in the volume of the night before.
**Try.** After 2: {a^{2n}b^m | n, m ≥ 0} `grammar`. After 3: {a^nb^{3n}} `grammar`. After 5: {a^nc^{n+m}b^m} `grammar`. After 7: which of three grammars gives exactly {a^nb^m | n > m}? `choice`, each wrong one with its word.
**Solved.** (A) 9/2020, 2α, volume `grammars` p. 6 (plans 1 and 2). (B) 9/2019, 2α (plan 3). (C) 6/2022, 2α (plans 4 and 5). (D) 6/2024, 2α (plan 5, with the proof that all come out: even and odd m).
**Mistakes.** «Τρία γράμματα με εκθέτες, άρα δεν γίνεται.» «Όλα σε ένα μη τερματικό.» «Στο ή γράφω XY.» «Τελειώνω το περισσότερα a με X → ε.» «Ξέχασα τα μηδέν: S → aTd αντί για S → T.» «Τα ζευγάρια δίπλα δίπλα, ενώ είναι το ένα μέσα στο άλλο.»
**Paper.** The grammar whole. Then for every nonterminal one sentence «Από το A παράγονται ακριβώς οι …, γιατί …». Then one for S. Then «Άρα L(G) = L.» That is what «αιτιολογήστε» means here: that nothing else comes out and that nothing is missing.
**Problems.** Checked by code (`grammar`, all words up to a length).
1. (1) {a^nb^mc^k | n ≥ 1, m, k ≥ 0}. New: three in a row.
2. (1) {a^nbbb | n ≥ 0}. New: a fixed end. → S → aS | bbb
3. (2) {a^ncb^n | n ≥ 0}. New: a middle instead of ε.
4. (2) {a^nb^na^mb^m | n, m ≥ 0}. New: plan 2 twice with one nonterminal. → S → XX, X → aXb | ε
5. (2) {a^ib^jc^id^k | i, j, k ≥ 0} (3/2014, 2β). New: free in the middle and at the end. → S → TD, T → aTc | B
6. (3) {(ab)^n(bc)^m(ac)^n | m, n ≥ 0} (9/2025, 2α). New: pieces of two letters. → S → abSac | T, T → bcT | ε
7. (3) n_2 = n_1 + n_3 + n_4 (7/2020, 2α). New: a sum of three. → S → XY, X → aXb | ε, Y → bYd | Z, Z → bZc | ε
8. (3) {a^nb^m | m = 2n ή n = 2m} (9/2012, 2β). New: «ή» of two pairs. → S → X | Y
9. (3) {x#y | x, y ∈ {0, 1}*, |y| = |x| + 2}. New: a fixed difference. 
10. (3) {a^nb^m | n ≤ m ≤ 2n}. New: between two limits. → S → aSb | aSbb | ε
11. (3) Παλίνδρομα του {a, b} με τουλάχιστον δύο a (9/2024, 2α). New: a pair that must appear. → S → bSb | aPa, P → aPa | bPb | a | b | ε
12. (4) {a^nb^mc^rd^k | n > m ή r > k} (9/2021, 2α). New: plans 1, 4, 5 together, with four free letters.
13. (4) {a^ib^jc^k | i ≠ j ή j = k} (9/2012, 2α). New: three roads, one of them equal.
14. (4) {a^ib^jc^kd^l | i + k = j + l}. New: first ask who can stand beside whom. → S → aSd | XYZ, X → aXb | ε, Y → bYc | ε, Z → cZd | ε
**From.** Skills: grammar-side-by-side, grammar-outside-in, grammar-split-sum, grammar-either-or, grammar-at-most, grammar-equal-lengths. Volume `grammars` p. 3, 6. Game: Βουνό, το γεφύρι με τις δύο καμάρες (6/2026, 2α). Bank 2α, 2β. **Length.** 3.600.

## 22-which-language · Ποια γλώσσα παράγει μια γραμματική

**After.** Παίρνεις μια έτοιμη γραμματική και λες με μία φράση τι παράγει, με απόδειξη και για τις δύο μεριές. Ξεχωρίζεις το «η γραμματική δεν είναι κανονική» από το «η γλώσσα δεν είναι κανονική».
**Exam.** 2α: 9 από τα 23, τελευταία φορά 9/2023 (η ίδια με το 6/2017). 11 από τις 24.
**Before.** 20, 21. 13 (κανονική).
**First sentence.** «Στο 21 είχες τη γλώσσα και έγραφες κανόνες. Εδώ έχεις τους κανόνες, και η δουλειά είναι η ίδια από την ανάποδη: ποιο σχέδιο βλέπεις;»

**Steps**
1. **Τι δεν τελειώνει ποτέ.** B → bB | aB alone: no word comes out of it. Cross out every rule that has it. Do it first (3/2014, 2/2012, 2/2015, 6/2015). − then S → aS alone gives ∅, not {ε}, not a*.
2. **Κάθε μη τερματικό μόνο του.** T → 0T | 1T | ε is every word. A → aA | a is a, aa, … Write beside each what it gives, S last.
3. **Διαβάζω τον κανόνα του S.** S → T1T1T1T: at least three 1, and anything between (6/2017, 9/2023). − «ακριβώς τρία»: 1111. − «στη σειρά»: 10101.
4. **Ένα S που ξαναμένει στο τέλος: αστέρι.** S → abS | ε is {ab}*. S → TbS | ε with T → cTc | c: each piece its own odd number of c.
5. **Πόσο μεγαλώνει.** S → SaaS | a: the number of signs is 1, then +3 or +0: 1, 4, 7. With induction on the steps. And that each such length comes out. 
6. **Κανονική γραμματική.** A → u or A → uB: one nonterminal at most, at the very end. From an automaton: δ(A, a) = B becomes A → aB, final A gives A → ε. So every regular language is context-free. The theorem as in the course.
7. **Άλλο η γραμματική, άλλο η γλώσσα.** S → aSa | ε is not a regular grammar, its language (aa)* is. S → A B C with A → aA | ε, B → aBb | ε, C → Cb | ε: a*b* (7/2014). − S → aSb | ε: here neither.
8. **Η απάντηση έχει δύο κομμάτια.** Which language, and whether it is regular: expression for «ναι», proof for «όχι».

**Recipe.** Σβήσε όσα δεν τελειώνουν. Γράψε τι δίνει κάθε μη τερματικό. Βγάλε πέντε μικρές λέξεις από το S. Πες τη γλώσσα. Δείξε και τις δύο μεριές. Απάντησε αν είναι κανονική.
**Try.** After 1: which nonterminals never end? `sort`. After 3: does 0110 come out of S → T1T1T? `choice`. After 5: lengths of S → aaSaS | ε `set` → 0, 3, 6. After 6: rules from a drawn automaton `grammar`.
**Solved.** (A) 9/2023, 2α. (B) S → aSbA | ε, A → aB, B → bA (2/2012, 2α): thinking: A and B feed each other for ever, S → aSbA falls, left {ε}. (C) S → TbS | ε, T → cTc | c → ({c^n b | n περιττός})*, (c(cc)*b)*.
**Mistakes.** The lists of 9/2023 2α, 6/2018 2α, 6/2015 2α, 7/2014 2α. «Έχει τον S → aSb, άρα δεν είναι κανονική»: S → aSb | aS | Sb | ε is a*b*. «Έγραψα ποια είναι και ξέχασα το αν είναι κανονική.»
**Paper.** (A) in eight lines.
**Problems.** Language checked by code against the grammar.
1. (1) S → aS | bS | b. New: a last letter. → τελειώνουν σε b
2. (2) S → aaS | b. New: steps of two. → (aa)*b
3. (2) S → T1T, T → 0T | 1T | ε, κανονική; New: two questions. → τουλάχιστον ένα 1
4. (2) S → SabS | ab (9/2012, 1β). New: an odd number of blocks. → ab(abab)*
5. (3) S → aAb, A → bA | ε | aB, B → bB | aB (3/2014, 2α). New: one road is dead. → ab*b
6. (3) S → XAOS and what follows (6/2015, 2α). New: the S itself never leaves. → ∅
7. (3) S → XaMoS | ε, X → XaXa | a | ε, M → MaMa | ε (6/2018, 2α). New: lengths and star together. → (aa*o)*
8. (3) From a machine of three states to a regular grammar and back. New: both ways.
9. (3) S → aSbb | T, T → aT | ε. New: not regular this time, with proof. → {a^nb^{2k} | n ≥ k}
10. (4) S → A | B | AB | BA, A → a | aAa | aAb | bAa | bAb, B the same with b: which words of length 4 are missing? (6/2019, 2β) New: A gives odd length with a in the middle. → aaaa, abab, baba, bbbb
**From.** Skills: language-of-grammar, regular-grammar, grammar-step-count. Volume `grammars` p. 5. Game: none, the book is the only place. Bank 2α. **Length.** 2.200.

## 23-everything-but · Όλες εκτός από μερικές, και ανακατεμένα γράμματα

**After.** Γράφεις γραμματική για «ίσα a και b σε όποια σειρά». Γράφεις γραμματική για ό,τι μένει έξω από μια γλώσσα, αφού πρώτα δεις μήπως είναι κανονική.
**Exam.** 2β: 7/2020, 6/2021 13:00, 9/2021, 9/2016, 6/2017, και μέσα στο 6/2024. Θέμα 4: 9/2019 4ε, 6/2024 4ζ. 7 από τις 24, αλλά κάθε φορά αξίζει 10 μονάδες.
**Before.** 21 (σχέδια 4 και 5), 04 (τα δύο είδη του συμπληρώματος).
**First sentence.** «Στο 04 χώρισες ό,τι είναι έξω από την {aⁿbⁿ} σε δύο σωρούς: λάθος σειρά, και άνισα πλήθη. Κάθε σωρός είναι μία γραμματική, και το “ή” τις ενώνει.»

**Steps**
1. **Οποιαδήποτε λέξη.** U → aU | bU | ε.
2. **Λάθος σειρά.** Somewhere a b stands before an a. Then somewhere ba stands together: walk from the b to the first a. So U ba U. + abbba. − bUa loses abab.
3. **Όλες εκτός από aⁿbⁿ.** S → UbaU | X | Y, with X, Y of 21. The same for {a^nb^nc^m} (7/2020): UbaU, UcaU, UcbU, or unequal a and b with free c.
4. **Όλες εκτός από aⁿbⁿcⁿ.** Wrong order, or i ≠ j, or j ≠ k: one is enough. − asking both at once loses abcc. It comes back in 26 as the language whose complement has no grammar.
5. **Όχι παλίνδρομα.** Equal letters outside, then once two different ones, inside anything: S → aSa | bSb | aUb | bUa. − S → ε gives aa. (6/2021, 2β)
6. **Ίσα a και b, σε όποια σειρά.** S → SS | aSb | bSa | ε. Why SS: abba. The curve: up for a, down for b. Where it touches zero on the way one cuts, otherwise the two ends are different and go together. Figure: the curve of abba and of aabb. (9/2016, 2α; as roads u and r on a grid, 9/2016, 2β)
7. **Τουλάχιστον τόσα a όσα b.** One rule more, S → a (6/2017, 2β).
8. **Η μία λέξη κρύβεται ανάποδα μέσα στην άλλη.** {w#x | η x έχει μέσα της την wᴿ} (9/2021, 2β): x = u wᴿ v. Pairs with # and u in the middle, v at the end: S → MV, M → 0M0 | 1M1 | #U.
9. **Πρώτα δες μήπως είναι κανονική.** Complement of «ίσα ab και ba» (9/2020), of «έχει και a και b και c» (9/2025): regular, so one writes an expression and one sentence. Two minutes that save twenty.

**Try.** After 2: mark the first ba of abba and of babb `cut`. After 5: a word of S → aSa | bSb | aUb | bUa with length 4 whose ends are equal `word`. After 6: where is abbaab cut? `cut`. After 9: four complements, regular or not? `sort`.
**Solved.** (A) 7/2020, 2β. (B) equal a and b with the whole induction (thinking first with the curve). (C) 9/2021, 2β.
**Mistakes.** «Μόνο άνισα πλήθη»: ba. «E → aEb | a | b»: aa is lost. «E → aEb | aE | Eb | a | b»: ab comes in. «S → aSb | bSa | ε»: abba is lost. «Τα παλίνδρομα έχουν γραμματική, άρα και τα υπόλοιπα.» «Το v μέσα στον καθρέφτη.»
**Paper.** (A): «Μια λέξη δεν είναι στην L ακριβώς όταν … ή …» first in words, with the reason that no third case exists. Then the grammar, then what each nonterminal gives.
**Problems.**
1. (1) Derive baab from S → SS | aSb | bSa | ε. New: when SS.
2. (2) The curve of abbaba, and the cut. New: to draw it.
3. (2) Περιττό μήκος με b στη μέση. New: a middle that is told. → S → DSD | b
4. (3) Όλες εκτός από {a^nb^{2n}}. New: a third small pile, one a with one b left. → X → aXbb | aX | a | ab, Y → aYbb | Yb | b
5. (3) w ≠ wᴿ: whole answer with both directions.
6. (3) Περισσότερα a από b. New: at least one too many, anywhere. → S → EaS | EaE, E → EE | aEb | bEa | ε
7. (3) Το συμπλήρωμα του «ίσα ab και ba» (9/2020). New: see that it is regular. → a(a ∪ b)*b ∪ b(a ∪ b)*a
8. (3) Το συμπλήρωμα του «έχει και τα τρία γράμματα» (9/2025, 2β). New: «όχι και τα τρία». → (a ∪ b)* ∪ (a ∪ c)* ∪ (b ∪ c)*
9. (4) Όλες εκτός από {a^nb^mc^n}. New: the free letter stands in the middle.
10. (4) Διπλάσια a από b, σε όποια σειρά. New: three places for the b. → S → SaSaSbS | SaSbSaS | SbSaSaS | ε
11. (4) x#y, x, y ∈ {0, 1}*, η y δεν είναι η xᴿ. New: other length, or one bad pair. → S → 0S0 | 1S1 | 0E1 | 1E0 | #N | N#, E → DE | ED | #, N → DN | D, D → 0 | 1
**From.** Skills: equal-counts, grammar-one-bad-pair, grammar-all-but. Volume `classes` p. 6. Game: none. Bank 2β. **Length.** 2.600.

## 24-stack · Αυτόματα στοίβας

**After.** Τρέχεις μια λέξη και γράφεις τη στοίβα σε κάθε βήμα. Διαβάζεις και γράφεις μια κίνηση ((p, u, β), (q, γ)). Φτιάχνεις ένα για γλώσσες όπου μια γραμματική δεν σου έρχεται.
**Exam.** Δεκτό σε κάθε 2α και 2β αντί για γραμματική. Θέμα 4: ντετερμινιστικά, 9/2024 4ζ, 2/2012, 9/2012. 21 από τις 24.
**Before.** 12 (επιλογές, ε), 20, 21 (γραμμές ανάμεσα στα πλήθη).
**First sentence.** «Στο 16 έλειπε από το αυτόματο ένα πράγμα: να θυμάται πόσα a διάβασε. Δίνουμε στο αυτόματο μια στοίβα: για κάθε a βάζει ένα πράγμα πάνω, και για κάθε b βγάζει ένα.»

**Steps**
1. **Στοίβα.** Plates. Only the top one can be seen or taken. + in: a, b. out: b, a.
2. **Η ιδέα για την {aⁿbⁿ}.** aabb: heights 1, 2, 1, 0. aab: one is left. abb: nothing to take.
3. **Μία κίνηση, σημάδι σημάδι.** ((s, a, ε), (s, a)): I am, I read, I take off, I go, I put on. ε at the third place means «δεν βγάζω», not «η στοίβα είναι άδεια».
4. **Το αυτόματο.** M = (K, Σ, Γ, Δ, s, F), the three moves with s and f. (s, ab, ε) ⊢ (s, b, a) ⊢ (f, ε, ε).
5. **Πότε δέχεται.** Three things together: όλη η λέξη, τελική, άδεια στοίβα. − a: the first two hold, one a is left. 
6. **Εδώ επιτρέπεται να μαντεύει.** wwᴿ: at any moment «εδώ είναι η μέση». w#wᴿ needs no guess. a^ib^jc^k with i = j ή j = k: guesses which of the two.
7. **Γράφω ένα δικό μου.** `recipe`: 1. Μία πρόταση: τι έχει η στοίβα κάθε στιγμή. 2. Μία κατάσταση για κάθε φάση. 3. Οι κινήσεις. 4. Τι επιτρέπεται να περισσέψει, και η κίνηση που το πετάει, στην τελική. 5. Η ε, και μία λέξη που πρέπει να αποτύχει. Example: τουλάχιστον τόσα a όσα b: the stack holds what is left over, either letter.
8. **Ίδια δύναμη με τις γραμματικές.** Theorem, without proof. So for «ναι» one gives the one that comes first. Table: when which (ζευγάρια με εκθέτες → γραμματική, διαφορά πληθών σε ανακατεμένη λέξη → στοίβα).
9. **Φτάνει μία στοίβα;** The arcs of 21 again: nested ones and neighbours yes. − crossing: a^nb^mc^nd^m, the a lie under the b. − three tied: after aabb the stack is empty, nothing is left for the c.
10. **Χωρίς επιλογές.** Deterministic: more than an automaton ({a^nb^n}), less than one that guesses ({wwᴿ}). Two sentences to know, no proof.

**Try.** After 4: the stack after each letter of aabb `gap`. After 5: which of the three conditions fails for aab, abb, ba? `sort`. After 7: moves for {a^ncb^n} `stack`. After 9: six languages, one stack or not `sort`.
**Solved.** (A) 6/2018, 2β, volume `stack` p. 6. (B) τουλάχιστον τόσα a όσα b with the reason (the walk of 6/2017).
**Mistakes.** «Τελική, άρα δεκτή.» «Άδειασε, άρα δεκτή.» «Παίρνω το a που είναι από κάτω.» «Στο τέλος πετάω ό,τι βρω.» «Γράφω μόνο τη λίστα με τις κινήσεις.» «Κάθε μη ντετερμινιστικό αυτόματο στοίβας γίνεται ντετερμινιστικό.»
**Paper.** The six pieces, the moves as a list, and before them the sentence of the recipe. Without it nobody can follow the list.
**Problems.** Checked by code (`stack`).
1. (1) Table (κατάσταση, τι μένει, στοίβα) for aabb and aba. New: to fill it.
2. (1) Read aloud ((p, b, a), (q, ε)) and ((p, ε, ε), (q, b)). New: which is taken, which put.
3. (2) A move is missing in the machine for {a^ncb^n}. New: to find it. 
4. (2) {a^nb^{2n} | n ≥ 0}. New: two put on at once. → ((s, a, ε), (s, aa)) …
5. (2) Three words that a given machine refuses: say why each. New: three reasons.
6. (3) j = i + k (6/2026, 2α) with a machine. New: two phases that must not mix. → 4 states
7. (3) Περισσότερα b από a. New: what may be left, and at least one.
8. (3) {w#wᴿ | η w έχει άρτιο μήκος}. New: the states remember too, not only the stack.
9. (3) Σ ή Λ: «Υπάρχει γλώσσα χωρίς συμφραζόμενα που δεν τη δέχεται κανένα ντετερμινιστικό αυτόματο στοίβας» · «Τα ντετερμινιστικά αυτόματα στοίβας δέχονται μόνο κανονικές» (9/2024, 2/2012). New: both limits. → Σ, Λ
10. (4) {a^ib^jc^k | i = j ή j = k}. New: a guess at the very start, two machines in one. → 6 states
**From.** Skills: run-stack-machine, one-stack-enough, write-stack-machine, deterministic-stack. Volume `stack` all. Game: Βουνό, η στοίβα με τα σακιά. Bank 2α, 2β. **Length.** 2.600.

## 25-cf-closure · Τι μένει χωρίς συμφραζόμενα

**After.** Απαντάς σε δύο λεπτά το πιο συχνό 2β: «L χωρίς συμφραζόμενα, L′ όσες λέξεις της L κάνουν αυτό. Είναι πάντα η L′;» Ενώνεις δύο γραμματικές χωρίς να μπλεχτούν.
**Exam.** 2β, 10 μονάδες: 6/2026, 9/2023, 6/2022, 9/2019, όλα με την ίδια πρόταση. Θέμα 3: 9/2025, 6/2019. Θέμα 4 σχεδόν πάντα. 21 από τις 24.
**Before.** 14 (κλειστή), 21, 22 (κάθε κανονική έχει γραμματική), 24.
**First sentence.** «Στο 14 έμαθες να λες “είναι κανονική” χωρίς να φτιάξεις τίποτα. Το ίδιο γίνεται και εδώ, με λιγότερες πράξεις και με μία που αξίζει δέκα μονάδες.»

**Steps**
1. **Ένωση, παράθεση, αστέρι.** S → S_1 | S_2, S → S_1S_2, S → S_1S | ε. − both with the same S: S → aSb | bSa | ε gives abab.
2. **Κάθε κανονική είναι και χωρίς συμφραζόμενα.** So they may stand in these operations. − not the other way: {a^nb^n}.
3. **Τομή με κανονική.** Machine with a stack and machine without, read together: one stack is enough, the second needs none. States are pairs as in 10. Theorem.
4. **Η συνταγή του 2β.** `recipe`: 1. Γράψε L′ = L ∩ R. 2. Ποια είναι η R, με έκφραση ή αυτόματο. 3. «Η R είναι κανονική, γιατί …» 4. «Η τομή μιας γλώσσας χωρίς συμφραζόμενα με μια κανονική είναι χωρίς συμφραζόμενα.» 5. «Άρα η L′, για κάθε L.» Followed by: L′ = όσες αρχίζουν με a.
5. **Διαφορά με κανονική.** L − R = L ∩ R̅. Taking away finitely many words too.
6. **Τι δεν λέει το θεώρημα.** − two context-free ones: not promised, 26. − «η L′ είναι μέρος της L, άρα …»: every language is a part of Σ*. − palindromes are no R.
7. **Ένα γράμμα.** A context-free language over one letter is regular (taken from the course). Hidden: all b become a, or all b are erased: what is left has one letter and a grammar. (6/2025 4στ, 9/2025 4στ) − «κάθε γλώσσα με ένα γράμμα»: 1, 2, 4, 8. − it says «γλώσσα», not «γραμματική».

**Try.** After 1: why does abab come out? `choice` of derivations. After 4: R for «το δεύτερο γράμμα από το τέλος είναι b» `regex`. After 6: five sentences, which reason is right? `sort`.
**Solved.** (A) 6/2026, 2β: third from the end, R = (a ∪ b)*a(a ∪ b)(a ∪ b), and why (a ∪ b)*a(a ∪ b)* is wrong. (B) 9/2019, 2β: w#wᴿ with even a and odd b in w: the theorem used on a concrete language.
**Mistakes.** «Τομή δύο χωρίς συμφραζόμενα.» «Η L′ είναι υποσύνολο της L.» «Δεν είπα γιατί η R είναι κανονική.» «Δεν έχει και τα τρία γράμματα» read as «κανένα». «Η στοίβα δεν μπορεί και να συγκρίνει και να μετράει άρτια.» «Το δοκίμασα με μία L.»
**Paper.** Five lines, all 10 points. Printed in the frame of the night before the exam.
**Problems.**
1. (1) One grammar for {a^nb^n} ∪ {b^na^n}. New: two names.
2. (2) {a^nb^n | n ≥ 0} ◦ b*: grammar, and say the language. New: a result that one knows. → {a^nb^m | m ≥ n}
3. (2) L′: άρτιο μήκος. New: write R.
4. (2) L′: όλα τα a πριν από όλα τα b (6/2022). New: words into a*b*.
5. (3) L′: δεν έχει και τα τρία γράμματα (9/2023). New: «όχι και τα τρία». 
6. (3) L − K, K πεπερασμένη. Και η L ∪ K; New: finite is regular. → ναι, ναι
7. (3) Κάθε b γίνεται a (6/2025, 4στ). New: one letter, hidden. → Σ
8. (3) R ∩ L̅ είναι το συμπλήρωμα μιας χωρίς συμφραζόμενα (6/2025, 4ζ). New: rules of the complement. → Σ, of R̅ ∪ L
9. (3) L_1 ◦ (L_2 ∩ K) ◦ L_3, όλες κανονικές εκτός από την K: χωρίς συμφραζόμενα; κανονική; (9/2021, 4(3)) New: two questions. → ναι, όχι πάντα
10. (4) L′: το πλήθος των a είναι πολλαπλάσιο του 3, η τρίτη θέση είναι b, και δεν τελειώνει σε aa. New: R out of three, by 14.
11. (4) The product of the machine for {a^nb^n} with «άρτιο πλήθος από a»: write its moves. New: step 3 with the hands. → states (s, 0), (s, 1), (f, 0), (f, 1)
**From.** Skills: cf-closure, cf-meets-regular, one-letter-cf-regular. Volume `classes` p. 3, 5. Game: Βουνό, το τελεφερίκ με τα δύο φώτα (6/2026, 2β). Bank 2β, 4. **Length.** 2.000.

## 26-not-cf · Γλώσσες που καμία γραμματική δεν παράγει

**After.** Λες γιατί η {aⁿbⁿcⁿ} δεν έχει γραμματική, και το αποδεικνύεις. Δίνεις αντιπαράδειγμα όταν το 2β λέει «πάντα». Ξέρεις δύο πράξεις που δεν κρατάνε τις γλώσσες χωρίς συμφραζόμενα.
**Exam.** 2β: 9/2024, 6/2024. Θέμα 4: 12 ερωτήματα από το 2012. 10 από τις 24.
**Before.** 24 βήμα 9 (φτάνει μία στοίβα), 17 (ποιος διαλέγει τι), 20 (δέντρο), 16 (περιστερώνας), 23 (όλες εκτός από aⁿbⁿcⁿ), 25.
**First sentence.** «Μια στοίβα που έβαλε τα a και τα έβγαλε με τα b είναι άδεια όταν αρχίζουν τα c. Μετά το ab και μετά το aabb είναι το ίδιο άδεια, κι όμως πρέπει να έρθει άλλο πλήθος c.»

**Steps**
1. **Ποιες.** List to know: {a^nb^nc^n}, {ww}, {a^nb^mc^nd^m}, equal a, b and c. With arcs. − {a^nb^nc^m}: only two tied.
2. **Μεγάλη λέξη, ψηλό δέντρο.** Every node has few children, so a long word needs a long branch. More nodes on it than there are nonterminals: one, A, comes twice (pigeonhole of 16). Figure: tree with the lower A inside the upper one.
3. **Αντιγράφω το κομμάτι ανάμεσα.** S → aSb | ε, aabb: put the upper S in the place of the lower. Left and right of it v and y grow **together**. v twice and y once is not possible.
4. **Το θεώρημα.** Words, exam form, signs: K, |w| > K, w = uvxyz, v ≠ ε ή y ≠ ε, uvⁱxyⁱz ∈ L(G). It is the same as in 17 with two pieces, and nobody says where they are. (The course does not give a bound for vxy. We do not use one.)
5. **Η απόδειξη για την {a^mb^mc^m}.** w = a^Kb^Kc^K. The other cuts, so I need cases that hold them all: (1) one of v, y has two kinds of letters: with i = 2 the order breaks. (2) each has at most one kind: at most two groups grow, one stays. Figure: `cutter` with two pieces on aabbcc.
6. **Ίδιο γράμμα σε τρεις ομάδες.** {a^mb^ma^m} (2/2015, 4δ): in case (1) more groups appear.
7. **Χωρίς άντληση, με τομή.** Equal a, b, c in any order: with a*b*c* it becomes {a^nb^nc^n} (25).
8. **Τομή και συμπλήρωμα: όχι πάντα.** {a^nb^nc^m} ∩ {a^mb^nc^n}. The complement: with ∪ and complement one would have ∩. A concrete one: «όλες εκτός από aⁿbⁿcⁿ» has a grammar (23), its complement has none (6/2024, 2β). − «άρα το συμπλήρωμα δεν είναι ποτέ»: {a^nb^n}.
9. **Το 2β με «όχι πάντα».** One L with a grammar, what comes out of it, proof. Παλίνδρομα της L (9/2024): L = {0^n10^n10^m}: the grammar ties the first two, the palindrome ties the last. − {a^nb^nc^m}: its palindromes are only c*.
10. **Τι δεν φτάνει το θεώρημα.** {ww}, {a^nb^mc^nd^m}: true, known, not provable with the form of the slides. In the exam one writes «γνωστό από το μάθημα» only if it was said there. (note for the curious, small)

**Try.** After 3: uvⁱxyⁱz for i = 0, 2, 3 with u = a, v = a, x = ε, y = b, z = b `word`. After 5: move v and y on aabbcc, is there a cut that stays? `cut`. After 8: which pair of languages has {a^nb^nc^nd^n} as intersection? `choice`. After 9: which words of {0^n10^n10^m} are palindromes? `sort`.
**Solved.** (A) {a^mb^mc^m}, thinking and paper. (B) 9/2024, 2β. (C) 6/2024, 2β, volume `classes` p. 6.
**Mistakes.** «Έστω v = a και y = b.» «Με το xyz του 17 έδειξα ότι δεν είναι χωρίς συμφραζόμενα.» «Ένα κομμάτι με δύο γράμματα, με i = 0»: ab taken out of aabbcc leaves the order right. «Οι χωρίς συμφραζόμενα δεν είναι κλειστές ως προς την τομή, άρα ούτε αυτή», without an example. «Δίνω L = {aⁿbⁿcⁿ}»: it must be one that is context-free.
**Paper.** (A) in nine lines. (B) with its four parts and points.
**Problems.**
1. (1) Draw the arcs of six languages, mark which have no grammar. New: only looking.
2. (2) Four cuts of aabbcc: into which case? New: the two cases catch all.
3. (2) Fill the gaps of the proof for {a^mb^{2m}c^m}. New: groups of different size. `gap`
4. (3) {a^mb^ma^m} (2/2015), whole. New: groups instead of kinds.
5. (3) {a^mb^mc^k | k ≥ m}. New: for some cuts i = 2, for others i = 0.
6. (3) Ίσα a, b και c σε όποια σειρά, με τομή. New: the short way.
7. (3) L_1, L_1 ∪ L_2, L_1 ∩ L_2 χωρίς συμφραζόμενα. Και η L_2; (6/2024, 4η) New: 18 once more, other answer than for regular ones. → όχι
8. (3) {0^n1^n0^n1^n} (homework 2014). New: four groups, at most two move.
9. (4) L′: όσες λέξεις της L έχουν ίσα b και c. Πάντα χωρίς συμφραζόμενα; New: whole 2β «όχι». → L = {a^nb^nc^m}
10. (4) Κάθε άπειρο υποσύνολο της {a^nb^nc^n}. New: the proof must hold for one that is not told. → κανένα
11. (4) x_1#x_2#x_3 με |x_1| < |x_2| < |x_3| (9/2023, 4στ). New: limits instead of equalities, w = 0^K#0^{K+1}#0^{K+2}. → δεν είναι
12. (4) Μια δεύτερη γλώσσα με το ίδιο κουσούρι: έχει γραμματική, το συμπλήρωμά της όχι. New: to make one’s own. → όλες εκτός από {a^nb^na^n}
**From.** Skills: uvxyz-game, uvxyz-write-proof, uvxyz-same-letter, palindrome-ties-ends, cf-not-closed. Volume `classes` p. 1, 2, 4. Game: Βουνό: γιατί τρία ίσα πράγματα δεν γίνονται, και ο δρόμος συνεχίζει. Bank 2β, 4. **Length.** 3.200.

## 27-question-2 · Το 2α και το 2β ολόκληρα

**After.** Γράφεις ένα 2α σε 15 λεπτά και ένα 2β σε άλλα 15. Από την εκφώνηση καταλαβαίνεις ποιο από τα πέντε είδη του 2β έχεις.
**Exam.** 25 μονάδες.
**Before.** 20 ως 26.
**First sentence.** «Στο θέμα 2 η απάντηση για μια συγκεκριμένη γλώσσα ήταν ως τώρα πάντα “ναι”. Το “όχι” ήρθε μόνο όταν η ερώτηση μιλούσε για κάθε γλώσσα.»

**Steps**
1. **Τρεις ερωτήσεις με τη σειρά.** Είναι πεπερασμένη ή φτάνει πεπερασμένη μνήμη; Then an expression is enough, because every regular one is context-free. Φτάνει μία στοίβα (γραμμές); Then a plan. Αλλιώς 26. Table: twelve languages, three columns.
2. **2α από την αρχή ως το τέλος.** Παλίνδρομα με τουλάχιστον δύο a (9/2024): small words, plan, first try S → aSa | bSb | aa loses aba, the repaired one, and the text.
3. **2β: πέντε είδη.** «όσες λέξεις της L …» → L ∩ R; · «όσες …» where R is not regular → «όχι», 26. · a concrete language → plan of 21 or 23. · «βρες μια γλώσσα που …» → 26. · the result is even regular → say so.
4. **Ένα πράγμα που αλλάζει κάθε λέξη.** Lᴿ: turn every right side round (S → aSbb becomes S → bbSa). Κάθε a γίνεται cc: change it in the rules. Used when L′ is not «όσες» but «ό,τι βγαίνει αν».
5. **Ανακατέματα.** L_{perm} over {a, b} (6/2021, 15:00, 2β): yes, always, with a theorem (Parikh) and a stack that holds the difference. Over three letters no, (abc)*. As a frame for the curious: level 4, once since 2012.
6. **Πώς διορθώνεται.** Sheet of points (ours): 2α απάντηση 2, γραμματική 8, γιατί 5. 2β απάντηση 1, L ∩ R 3, γιατί κανονική 2, θεώρημα 3, συμπέρασμα 1.

**Try.** After 1: twelve languages to three columns `sort`. After 3: six 2β to five kinds `sort`.
**Solved.** Step 2. And one 2β of the kind «ό,τι βγαίνει αν»: «σβήσε κάθε c από τις λέξεις της L ⊆ {a, b, c}*».
**Mistakes.** «Βρήκα έκφραση, άρα δεν είναι χωρίς συμφραζόμενα.» «Απέδειξα ότι δεν είναι κανονική και απάντησα όχι.» «Γραμματική χωρίς ούτε μία πρόταση.» «Για το όχι έγραψα μόνο ότι δεν είναι κλειστές.»
**Paper.** Two whole pages as they would be handed in.
**Problems.** As in the exam, with points to tick.
1. (3) 2α: {a^nb^mc^md^{2n} | n, m ≥ 0}. New: a ratio around a pair. → S → aSdd | T, T → bTc | ε
2. (3) 2α: {a^nb^m | n ≤ m ≤ 2n ή n = 0}. New: a limit with an exception.
3. (3) 2α: S → aSa | bSb | aa | bb: ποια γλώσσα; κανονική; New: 22 with a «όχι». → παλίνδρομα άρτιου μήκους εκτός από την ε
4. (4) 2α: {a^ib^jc^k | i = j ή k = 2j}. New: «ή» of two different ties.
5. (3) 2β: όσες λέξεις της L έχουν b στην τρίτη θέση και άρτιο μήκος. New: R out of two.
6. (3) 2β: Lᴿ. New: rules turned round. → ναι, πάντα
7. (4) 2β: L χωρίς συμφραζόμενα. Είναι πάντα και η {w ∈ L | wᴿ ∈ L}; New: looks like 19 and is not. → όχι: L = {0^n10^n10^m | n, m ≥ 0}, every word that stays has both ends equal to the middle
8. (4) 2β: Βρες δύο γλώσσες χωρίς συμφραζόμενα που η τομή τους δεν είναι, χωρίς να χρησιμοποιήσεις το c. New: groups with a and b only, and what happens at n = 0. → {a^nb^na^m | n ≥ 1, m ≥ 0} and {a^mb^na^n | n ≥ 1, m ≥ 0}. With n = 0 all of a* would come in too
9. (4) A whole question 2 from the bank in 30 minutes.
**From.** Skills: which-class, exam-grammar-answer, exam-closure-answer, shuffled-letters. Volume `classes` p. 1. Game: Βουνό, τα χαρτιά του Σταύρου και της Ελευθερίας. Αμφιθέατρο. Bank 2α, 2β. **Length.** 2.000, and two pages of paper.
