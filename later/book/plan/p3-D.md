
---

# Μέρος Δ. Θέμα 3: τι μπορεί να απαντήσει μια μηχανή

The first page of the part: ένα ερώτημα, 25 μονάδες, και 5 για όποιον γράψει μόνο «ΔΕΝ ΓΝΩΡΙΖΩ». Five families since 2012 (23 papers): ιδιότητα μιας μηχανής 9, γραμματικές 5, πρόταση που ισχύει ή όχι 6, δύο αναδρομικές γλώσσες 1, διαγωνιοποίηση 2. The part has one goal: the reader writes six sentences of a reduction, and knows when he must not.

## 28-turing · Μηχανές Turing

**After.** Κάνεις εσύ ό,τι θα έκανε η μηχανή, βήμα βήμα, πάνω στην ταινία. Λες αν σταματάει, με ΝΑΙ ή με ΟΧΙ, ή αν τρέχει για πάντα. Περιγράφεις με αριθμημένα λόγια μια μηχανή για την {aⁿbⁿcⁿ | n ≥ 0}.
**Exam.** Κάθε θέμα 3 μιλάει για τέτοιες. Τα βήματα μόνα τους: 9/2019 3, 6/2025 4ι, 6/2026 4θ. 11 από τις 24.
**Before.** 08 (κατάσταση, δ, ⊢), 26 (η {aⁿbⁿcⁿ} δεν έχει γραμματική).
**First sentence.** «Μία στοίβα δεν φτάνει για την {aⁿbⁿcⁿ}, γιατί ό,τι βγάζεις χάνεται. Με μολύβι, γόμα και μια λωρίδα χαρτί το κάνεις κι εσύ: σβήνεις ένα a, ένα b, ένα c, και ξανά από την αρχή.»

**Steps**
1. **Ταινία και κεφαλή.** Squares in a row, one sign in each. Left an end ▷, right it never ends, empty squares ⊔. The line under a sign shows the head: ▷⊔a̲b. It sees only this square.
2. **Ένα βήμα.** Either write, or go one square. + «σε a γράψε b»: ▷⊔a̲a becomes ▷⊔b̲a. − not at once ▷⊔ba̲: that is two steps. On ▷ always →, nobody writes ▷.
3. **Ο πίνακας.** δ(q, a) = (p, b): in q, seeing a, go to p, and do b. The machine that swaps a and b and comes back (volume `turing`), word ab, live. The start is always (s, ▷⊔̲w): on the blank before the word. − the search for a line δ(s, a).
4. **Η πεντάδα.** M = (K, Σ, δ, s, H). Here Σ holds ⊔ and ▷ too. It stops only in a state of H. − «σταματάει όταν τελειώσει η λέξη».
5. **Συνολική κατάσταση και ⊢.** (q, ▷⊔a̲b). Three things together: state, tape, place.
6. **Τρία τέλη.** H = {y, n}: δέχεται, απορρίπτει, τρέχει για πάντα. Machine «έχει b»: δ(s, ⊔) = (q, →), δ(q, a) = (q, →), δ(q, b) = (y, b), δ(q, ⊔) = (n, ⊔). Then the last line becomes (q, →): with aa it never stops. The same pair opens 29.
7. **Πότε είμαι σίγουρος ότι δεν σταματάει.** The same συνολική κατάσταση twice. − the same state twice says nothing. − «έτρεξε πολλά βήματα» says nothing. − and it may run for ever without any repeating: δ(s, ⊔) = (s, →).
8. **Μια μηχανή με λόγια.** {a^nb^nc^n}: (1) check the order once. (2) nothing left: ΝΑΙ. (3) cross out one a, one b, one c; one missing: ΟΧΙ. (4) back to (2). Why it always ends: three letters fewer each round. Why it is right. − without (1) it accepts abcabc (the slip in the notes of 2026).
9. **Πρώτα η μία μηχανή, μετά η άλλη.** The second begins where the first stopped. That is all that is needed for the machines we shall build. (Small box for the slides: R, L, R_⊔.)

**Figure.** A tape that one works oneself: write, left, right, change state. Under it the table, the line in use lit up.
**Try.** After 2: the next picture of the tape `choice`. After 3: be the head for three steps `tape`. After 7: four short runs into «σταματάει», «δεν σταματάει ποτέ», «δεν ξέρω ακόμα» `sort`. After 8: after two rounds, what is left of aabbbcc? `word` (X for crossed out).
**Solved.** The run of the swapping machine on ab, whole chain. And the plan of step 8 with the wrong first try.
**Mistakes.** «Γράφει και προχωράει μαζί.» «Ξεκινάει πάνω στο πρώτο γράμμα.» «Τρέχει για πάντα σημαίνει απορρίπτει.» «Ξαναβγήκε η q, άρα κάνει κύκλο.» «Δεν γίνεται, γιατί δεν μπορεί να θυμάται τρία πλήθη.»
**Paper.** One never writes a table in question 3. One writes numbered steps, then «Κάθε βήμα τελειώνει, γιατί …». The model is step 8.
**Problems.**
1. (1) Which line of the table is used now? Four pictures. New: state and sign together.
2. (1) The next two συνολικές καταστάσεις. New: a step that writes, a step that moves.
3. (2) The whole run of the swapping machine on b. New: on one’s own.
4. (2) A machine for {a^nb^n} lacks one line. New: what should happen at the blank. (Οροπέδιο, το ημερολόγιο της πύλης)
5. (2) Write the table: κάθε b γίνεται a, και μετά σταματάει. New: to write δ. → four lines
6. (2) Which of three machines stops with every word? New: to reason about all words.
7. (3) δ(s, ⊔) = (s, →), empty tape: does any συνολική κατάσταση repeat? Does it stop? New: the two are not the same question. → όχι, όχι
8. (3) The table of a machine that accepts the words with an even number of a. New: the states of 10 in here, only →, and y or n at the first blank.
9. (3) How many steps does «πήγαινε στο πρώτο κενό μετά τη λέξη και σταμάτα» take for a word with n letters? New: to count (used in 33 and 40). → n + 2
10. (3) With words: {w#w | w ∈ {0, 1}*}, and why it ends. New: marks that go forth and back.
11. (4) With words: {a^m | m δύναμη του 2}. New: to halve. → empty: ΟΧΙ. One a left: ΝΑΙ. An odd number, more than one: ΟΧΙ. Else cross out every second one, and again
**From.** Skills: tape-head, machine-run, runs-forever, machines-in-a-row, cross-out. Volume `turing` p. 1 to 5. Game: Οροπέδιο, το ημερολόγιο της πύλης και το φυλάκιο. Bank 3. **Length.** 2.800.

## 29-recursive · Αναδρομικές και αναδρομικά απαριθμήσιμες

**After.** Ξεχωρίζεις «απαντά πάντα» από «σταματάει μόνο στο ναι». Γράφεις μηχανή για ένωση, τομή, συμπλήρωμα και λες γιατί σταματάει. Ξέρεις πότε δύο μηχανές πρέπει να τρέχουν εναλλάξ.
**Exam.** Θέμα 3: 7/2014, 3/2014, και οι όροι σε όλα. Θέμα 4: δύο ως τέσσερις προτάσεις σε κάθε φύλλο. 23 από τις 24.
**Before.** 28. 14 (κλειστή). 20 (γραμματική).
**First sentence.** «Στο 28 άλλαξες μία γραμμή, και η ίδια μηχανή από “απαντά πάντα” έγινε “σταματάει μόνο όταν βρει b”. Αυτή η μία γραμμή είναι όλη η διαφορά του κεφαλαίου.»

**Steps**
1. **Δύο μηχανές για την ίδια γλώσσα.** «έχει b», M_1 and M_2 side by side on the same word (volume `recursive` p. 2).
2. **Αποφασίζει. Αναδρομική.** ΝΑΙ for every word of L, ΟΧΙ for every other, stops always.
3. **Ημιαποφασίζει. Αναδρομικά απαριθμήσιμη.** Stops exactly on the words of L. As long as it runs, one does not know. L(M): the words it accepts.
4. **Δέχεται και τερματίζει.** With H = {y, n} not the same: ΟΧΙ is a stop too. From an M with n one makes one without: in n it runs for ever (on ▷ it goes right). So every recursive language is also recursively enumerable, and every L(M) is recursively enumerable.
5. **Η γλώσσα, όχι η μηχανή μου.** − «η μηχανή μου δεν σταματάει, άρα δεν είναι αναδρομική»: another may. L = {a} αν υπάρχει ζωή στον Άρη, αλλιώς ∅: recursive, one of two machines is right (6/2022, 4).
6. **Αλγόριθμος.** Clear steps that end with every input. Θέση των Church-Turing: from here on numbered steps instead of tables. It is a thesis, nobody has proved it (2/2012, 6/2017). `recipe` for «είναι αναδρομική»: 1. Τα βήματα. 2. Γιατί τελειώνουν με κάθε είσοδο. 3. Γιατί το ΝΑΙ και το ΟΧΙ είναι σωστά.
7. **Πράξεις σε αναδρομικές.** First one machine to its end, then the other: ∪, ∩, −. Complement: swap y and n. A few words more or less change nothing.
8. **Κάθε γλώσσα χωρίς συμφραζόμενα είναι αναδρομική.** Table: which nonterminal gives which piece of the word, from the small to the big. It fills up, so it ends. − trying derivations: S → S goes on for ever. − running the stack machine: ε moves for ever. A theorem to be quoted.
9. **Πράξεις σε αναδρομικά απαριθμήσιμες: εναλλάξ.** ∪: − first one, then the other: if the first never stops. + one step each. ∩: wait for both. Complement: − to swap does nothing where it never stops.
10. **Μηχανή για την L και μηχανή για την L̅.** In turns, exactly one stops. Theorem: αναδρομική ⇔ και οι δύο αναδρομικά απαριθμήσιμες.
11. **Τι δεν κληρονομείται.** − a part of a recursive language: every language is a part of Σ*.

**Try.** After 3: four machines by what they do, «αποφασίζει», «ημιαποφασίζει», «τίποτα από τα δύο» `sort`. After 7: order the steps of the machine for L_1 − L_2 `order`. After 9: two machines, when do we stop, for ∪, for ∩? `choice` (levers as at the gate). After 10: a word outside, which stops? `choice`.
**Solved.** (A) 7/2014, 3, volume `recursive` p. 6. (B) 3/2014, 3α: αναδρομική μείον χωρίς συμφραζόμενα: the key is that the complement need not be context-free, recursive is enough.
**Mistakes.** «Τρέχει για πάντα, άρα απορρίπτει, άρα ανήκει στο συμπλήρωμα.» «Αναδρομικά απαριθμήσιμη σημαίνει ότι δεν είναι αναδρομική.» «Κάθε γλώσσα είναι αριθμήσιμη, άρα και αναδρομικά απαριθμήσιμη.» «Τα τρέχω όλα μαζί», without saying how. «Δύο αναδρομικά απαριθμήσιμες, άρα και οι δύο αναδρομικές.»
**Paper.** (A). Above it the sentence «Έστω M_1 μια Μ.Τ. που ημιαποφασίζει την L_1», and a tick at each «γιατί σταματάει».
**Problems.**
1. (1) A machine stops with every word of {a}*, and with no other. Which language does it semidecide? Does it say that the language is not recursive? New: machine against language. → {a}*, όχι
2. (1) Three descriptions: algorithm or not? New: «ώσπου να βρεις».
3. (2) L αναδρομική. Και η L − {ab}; Και η L ∪ {ab, ba}; New: a list checked first. → ναι
4. (2) Σ ή Λ: «Η θέση των Church-Turing αποδείχτηκε από τον Turing.» New: thesis. → Λ
5. (3) L_1 αναδρομική, L_2 αναδρομικά απαριθμήσιμη. Και η L̅_1 ∩ L_2; (9/2025, 4ζ) New: two kinds together. → Σ
6. (3) L_1, L_2 αναδρομικά απαριθμήσιμες, χωρίς κοινή λέξη, μαζί όλο το Σ*. (9/2025, 4ι) New: the complement in disguise. → αναδρομικές
7. (3) Το συμπλήρωμα μιας χωρίς συμφραζόμενα μπορεί να μην είναι αναδρομική; (9/2016, 4ζ) New: two theorems in a row. → Λ
8. (3) Οι παλίνδρομες λέξεις μιας αναδρομικής (9/2016, 4η). New: intersection with something recursive. → Σ
9. (3) L αναδρομική. Και η L*; New: all cuts of one word, they are finitely many. → ναι
10. (3) L_1, L_2 αναδρομικά απαριθμήσιμες. Και η L_1 ◦ L_2; New: cuts and turns together. → ναι
11. (4) Οι γλώσσες που είναι, αυτές και το συμπλήρωμά τους, αναδρομικά απαριθμήσιμες: κλειστές ως προς την τομή; (9/2025, 4θ) New: to see which class this is. → Σ, οι αναδρομικές
12. (4) L = (L_1 ∪ L_2) ∩ L̅_3 με L_1, L_2 αναδρομικά απαριθμήσιμες, L_3 χωρίς συμφραζόμενα: whole answer. New: like (A), other order.
**From.** Skills: recursive-language, recursively-enumerable, church-turing, recursive-closure, run-in-turns, both-sides, cf-recursive. Volume `recursive` all. Game: Οροπέδιο, το φυλάκιο και η πύλη (7/2014, 3). Bank 3. **Length.** 3.000.

## 30-lists · Μηχανές που βγάζουν λέξεις μία μία

**After.** Ψάχνεις σε άπειρες λέξεις με μια μηχανή που μπορεί να μη σταματήσει, χωρίς να κολλήσεις. Εξηγείς γιατί αν οι λέξεις βγαίνουν με τη σειρά η γλώσσα είναι αναδρομική. Δουλεύεις με μια αναδρομική συνάρτηση f.
**Exam.** Θέμα 3: 9/2023, 6/2024, 3/2014, 2/2012. Οι «γύροι» και στο 6/2018. 10 από τις 24.
**Before.** 29 (ημιαποφασίζει, εναλλάξ). 03 (λεξικογραφική σειρά).
**First sentence.** «Δύο μηχανές τις τρέχεις εναλλάξ. Αν όμως θέλεις να δοκιμάσεις μια μηχανή με άπειρες λέξεις, ένα βήμα στην καθεμία δεν τελειώνει ποτέ.»

**Steps**
1. **Μηχανή που γράφει μια απάντηση.** f(w) is what is left on the tape. f(w) = ww. Αναδρομική συνάρτηση: stops with every word. − a machine that sometimes runs on gives no function. When the sheet says «f αναδρομική», one writes «έστω T που την υπολογίζει, και σταματάει πάντα».
2. **Ψάχνω σε κάτι που δεν τελειώνει.** The digits of √2 come one by one, as many as one wants. Is there somewhere 88? One looks until it comes (it does, soon). Then the language: a^n belongs to it when somewhere stand exactly n sevens in a row (6/2024, 4θ). With a^n: look until they come. So recursively enumerable. Nobody says «αναδρομική» here: if they do not come, one looks for ever.
3. **Το πρόβλημα.** M semidecides L. Is there a word of L with a certain property? − word after word: stuck at the first that never stops. − one step for each word: the first round never ends.
4. **Γύροι.** Round i: the first i words, i steps each. Every round ends. A word at place j that stops after t steps is seen in round max(j, t) at the latest. Figure: triangle that grows.
5. **Απαριθμεί.** A machine that gives out words. From M to such a one: rounds, give out what stopped. From it to M: wait until w comes. Theorem. Any order, and repeats, are allowed.
6. **Με τη σειρά.** If they come out in order: bigger than mine has come, so ΟΧΙ. Theorem: αναδρομική ⇔ they can be given out in lexicographic order. − finite L: one waits for ever, but there a list does it. Also when only the lengths grow (2/2012, 3α).
7. **Ξέρω πόσες είναι.** For every n I know how many words of length n there are: collect that many different ones, then ΟΧΙ is sure (3/2014, 3β). − «είναι πεπερασμένες σε κάθε μήκος» is always so and does not help.
8. **Περισσότερες ταινίες, ή επιλογές.** Same languages, not the same time. Two tapes on one with dots. Choices: all roads one step, then all two steps. (theorems without proof, one picture)

**Try.** After 4: 5th word, 8 steps: which round? `word` (digits) → 8. After 4 again: 9th word, 2 steps → 9. After 5: b, ab, b, b, ab came out. Which set so far? `set`. After 6: a, aaa, aaaaa came out in order. Is aa in? `choice`.
**Solved.** (A) 9/2023, 3: f(L) is recursively enumerable. The three wrong ways first: word after word, f backwards, y given to M. (B) 3/2014, 3β. (C) 6/2024, 3, range(f): level 4, idea: f(x) runs the list for |x| steps and gives the last word, or w_0. Why L ≠ ∅.
**Mistakes.** «Τρέχω όλες τις λέξεις παράλληλα.» «Μετά από πολλούς γύρους απαντά όχι.» «Γυρίζω την f ανάποδα.» «Οι λέξεις βγαίνουν ανακατεμένες, είδα μεγαλύτερη, άρα όχι.» «Μετράω τις επαναλήψεις.»
**Paper.** (A) with numbers (1) (2) (3), then: κάθε γύρος τελειώνει, γιατί … · αν y ∈ f(L) … · αν y ∉ f(L) …. These three sentences are half of the points.
**Problems.**
1. (1) A machine turns every a into b. f(ab), f(ε)? Is f αναδρομική? New: read an output.
2. (1) Fill the first four rounds for a given little table of steps. New: rounds by hand.
3. (2) Which pairs (place of the word, step where it stops) are found first in round 6? New: two ways to be late. → place 6 with at most 6 steps, or place at most 6 with exactly 6 steps
4. (2) Sorted list, unsorted list: when may one say «όχι»? New: difference.
5. (3) L αναδρομικά απαριθμήσιμη. Και η {w | ww ∈ L}; New: build the input, no rounds needed. → ναι
6. (3) Και η L_{perm}; (9/2023, 4θ) New: finitely many words to try, in turns. → Σ
7. (3) A list without repeats. New: to keep what came.
8. (3) Σ ή Λ: «Ό,τι κάνει μια Μ.Τ. με δύο ταινίες το κάνει μία με μία ταινία στον ίδιο χρόνο.» (9/2016, 4ι) New: same answers, other time. → Λ
9. (3) Words come out so that each is longer than the one before. Αναδρομική; New: lengths instead of order. → ναι
10. (4) Κάθε άπειρη αναδρομικά απαριθμήσιμη έχει άπειρο υποσύνολο που είναι αναδρομικό. New: throw away what is not longer. 
11. (4) f αναδρομική, και |f(w)| ≥ |w| για κάθε w. Τότε η range(f) είναι αναδρομική. New: a limit for the search.
**From.** Skills: recursive-function, endless-search, enumeration, sorted-output, known-count, always-a-value, many-tapes. Volume `halting` p. 6 (rounds). Game: Οροπέδιο, τα ράφια του Αρχείου. Bank 3. **Length.** 2.800.

## 31-halting · Γιατί καμία μηχανή δεν απαντάει σωστά σε όλα

**After.** Εξηγείς τι είναι το ⟨⟨M⟩⟩ και τι έχει μέσα μια γλώσσα όπως {⟨⟨M⟩⟩ | …}. Αποδεικνύεις ότι το πρόβλημα του τερματισμού δεν λύνεται. Ξέρεις τρία πράγματα για την H και τα χρησιμοποιείς σε ό,τι ακολουθεί.
**Exam.** Το θεμέλιο κάθε θέματος 3. Θέμα 4: γλώσσες από μηχανές σε 7 από τις 11 εξετάσεις από το 2018. 21 από τις 24.
**Before.** 28, 29 (και οι δύο κατευθύνσεις του βήματος 10), 30 (γύροι), 06 (άτοπο).
**First sentence.** «Ένα πρόγραμμα είναι ένα αρχείο με κείμενο, και μπορείς να το δώσεις για είσοδο σε άλλο πρόγραμμα. Με τις μηχανές Turing γίνεται το ίδιο.»

**Steps**
1. **Ο πίνακας γίνεται λέξη.** Names with digits: s = q0, h = q1, ⊔ = a000, → = a011. A line δ(s, ⊔) = (h, →) is (q0, a000, q1, a011). All lines in a row: ⟨⟨M⟩⟩. One can check that a word is such a code, without running anything. − a machine that never stops has a code too.
2. **Η καθολική μηχανή U.** Gets ⟨⟨M⟩⟩⟨⟨w⟩⟩ and does what M would do with w. If M never stops, neither does U.
3. **Από ερώτηση σε γλώσσα.** «Δέχεται η M την ab;» → {⟨⟨M⟩⟩ | ab ∈ L(M)}. Members are machines. + the machine that accepts all. − the word ab. Επιλύσιμο = αυτή η γλώσσα είναι αναδρομική. − «για μία μηχανή ξέρω την απάντηση».
4. **Η γλώσσα H.** {⟨⟨M⟩⟩⟨⟨w⟩⟩ | η M τερματίζει με είσοδο w}. Recursively enumerable, by U.
5. **Το «όχι» δεν έρχεται.** After 900 steps still running. Step 901? No limit that one chooses oneself is right.
6. **Μια μηχανή με είσοδο τον εαυτό της.** Its code is a word like every other. + «σταμάτα στο πρώτο 1»: stops. − «σταμάτα στο πρώτο b»: its code has no b.
7. **Η D.** Suppose Q always answers rightly: «σταματάει η M με είσοδο ⟨⟨M⟩⟩;». D asks Q and does the opposite. Live: choose what Q says about D, see that it was wrong (`opposite` of `bench.js`). − a machine that does what Q says leads to nothing.
8. **Η απόδειξη.** Five sentences. Both answers must be tried.
9. **Η H̅ δεν είναι ούτε αναδρομικά απαριθμήσιμη.** Otherwise U and its machine in turns would decide H. − H̅ holds not only pairs, also all words that are no codes.
10. **Τι δεν λέει.** For many machines we know. «Σταματάει σε 100 βήματα;» is solvable. It is not «δεν βρέθηκε ακόμα».
11. **Δέχεται τουλάχιστον μία λέξη;** Recursively enumerable, with the rounds of 30 (6/2018, 3).

**Try.** After 1: which of three words can be part of a code? `sort`. After 3: four things, in or out of {⟨⟨M⟩⟩ | η M δέχεται την ε}? `sort`. After 7: the two plates of D: at ΝΑΙ …, at ΟΧΙ … `choice`. After 9: three statements about H and H̅ `sort`.
**Solved.** (A) Step 8 whole, thinking first with Q as a friend who claims to know. (B) 6/2018, 3, volume `halting` p. 6.
**Mistakes.** «Βάζω τη λέξη ab μέσα στη γλώσσα των μηχανών.» «Η U απαντά όχι όταν η M δεν σταματάει.» «Η H δεν είναι αναδρομική, άρα ούτε αναδρομικά απαριθμήσιμη.» «Αντιστρέφω την απάντηση της U.» «Δοκίμασα μόνο την περίπτωση που η Q λέει ναι.»
**Paper.** In question 3 one does not prove this again. One writes: «Η H = {…} δεν είναι αναδρομική (πρόβλημα του τερματισμού).» The proof is here to be believed, and once in a while asked in pieces.
**Problems.**
1. (1) Two lines of a table to code, and one code back to a line. New: both ways.
2. (1) Is «(q0, a000, q1)» a line? New: form only. → όχι
3. (2) In or out: six things for {⟨⟨M⟩⟩ | η M τερματίζει με κενή ταινία}. New: words, machines, pairs.
4. (2) What does U do with ⟨⟨M⟩⟩⟨⟨w⟩⟩ when M rejects w? When M runs for ever? New: three endings.
5. (2) Σ ή Λ, five sentences on H. New: all at once.
6. (3) {⟨⟨M⟩⟩ | η M δέχεται τη 101} (6/2018, 4η). New: one word, no rounds. → αναδρομικά απαριθμήσιμη
7. (3) {⟨⟨M⟩⟩ | η M δέχεται τουλάχιστον ένα παλίνδρομο} (6/2026, 4η). New: rounds over some of the words. → αναδρομικά απαριθμήσιμη
8. (3) {⟨⟨M⟩⟩ | η M τερματίζει με τουλάχιστον τρεις λέξεις} (9/2012, 3β). New: not the same word three times.
9. (3) {⟨⟨M_1⟩⟩⟨⟨M_2⟩⟩ | υπάρχει λέξη με την οποία τερματίζουν και οι δύο} (9/2006). New: two machines in one round.
10. (3) H_1 = {⟨⟨M⟩⟩ | η M τερματίζει με είσοδο ⟨⟨M⟩⟩}: which box, and its complement? New: out of the proof. 
11. (4) {⟨⟨M⟩⟩ | η M δεν τερματίζει με είσοδο ⟨⟨M⟩⟩} δεν είναι αναδρομικά απαριθμήσιμη: directly, with the machine that would semidecide it. New: the proof of the slides, turned round.
12. (4) Somebody claims a machine that knows for every M whether it stops with empty tape, but only for M with at most ten states. New: finitely many questions (if the signs are fixed too). → υπάρχει, κι ας μην ξέρουμε ποια
**From.** Skills: machine-code, machines-as-members, own-code, opposite-machine, halting-verdict, dovetailing. Volume `halting` all. Game: Πύργος, το Διατρητήριο, η καθολική μηχανή, η D. Bank 3. **Length.** 3.000.

## 32-reductions · Αναγωγές

**After.** Γράφεις ολόκληρη αναγωγή από το πρόβλημα του τερματισμού, σε έξι προτάσεις, για μια ιδιότητα που δεν έχεις ξαναδεί. Ξέρεις από πού ξεκινάς. Αλλάζεις τη βοηθητική μηχανή όταν η απλή δεν φτάνει.
**Exam.** Θέμα 3, 25 μονάδες: 9/2024, 6/2022, 9/2021, 6/2021, 9/2020, 7/2020. Η πιο συχνή οικογένεια. 16 από τις 24.
**Before.** 31 (H, ⟨⟨M⟩⟩), 28 βήμα 9 (πρώτα η μία, μετά η άλλη), 30 (αναδρομική συνάρτηση), 05 (αν … τότε, ανάποδα).
**First sentence.** «Ξέρουμε ένα πρόβλημα που δεν λύνεται. Για κάθε καινούργιο δεν θα ξαναφτιάξουμε μια D: θα δείξουμε ότι όποιος έλυνε το καινούργιο θα έλυνε και το παλιό.»

**Steps**
1. **Λύνω μια ερώτηση με μια άλλη.** I want «είναι περιττός;», I have a machine for «είναι άρτιος;»: give it n + 1. The change must be right for ναι and for όχι.
2. **Από πού ξεκινάω.** From the hard one that is known to the new one. − from the new one to H: «είναι άρτιος ο n;» can also be turned into a halting question, and is easy. Two arrows, one crossed out, and the sentence «Αν λυνόταν η L, θα λυνόταν η H.»
3. **Ορισμός.** τ : Σ* → Σ* αναδρομική, w ∈ L_1 ⇔ τ(w) ∈ L_2. Theorem and its three lines. − a τ that must first know whether M stops.
4. **Η βοηθητική μηχανή M_w.** With any x: σβήσε τη x, γράψε w, κάνε ό,τι η M, αν σταματήσει δέξου. w is written inside, x comes from outside. Live (volume `reductions` p. 2). − accept only when M says ΝΑΙ. − «αν η M δεν σταματήσει, απόρριψε». Building it does not run it.
5. **Όλα ή τίποτα.** M stops with w: L(M_w) = Σ*. It does not: ∅. So I test the property on Σ* and on ∅. Different answers: it works.
6. **Έξι προτάσεις.** `recipe`: 1. Από την H, που δεν είναι αναδρομική. 2. Η M_w: με είσοδο x … 3. Αν η M τερματίζει με τη w, η M_w δέχεται …, άρα ⟨⟨M_w⟩⟩ ∈ L. 4. Αν δεν τερματίζει, …, άρα ⟨⟨M_w⟩⟩ ∉ L. 5. Η κατασκευή μόνο γράφει, άρα τελειώνει πάντα. Αν η είσοδος δεν είναι της μορφής ⟨⟨M⟩⟩⟨⟨w⟩⟩, δίνω μια σταθερή μηχανή έξω από την L. 6. Άρα … Αν η L ήταν αναδρομική, θα ήταν και η H. Άτοπο.
7. **Όταν η ιδιότητα ισχύει για το ∅.** «L(M) πεπερασμένη»: ναι for ∅, όχι for Σ*. Then ∈ H ⇔ ∉ L, and one turns the answer round.
8. **Όταν τα άκρα δίνουν το ίδιο.** «Δέχεται ακριβώς μία λέξη»: όχι and όχι. The helper looks at x first: x = a waits for M, every other runs for ever. «Συμμετρική» (9/2024): 01 at once, 10 only if M stops. − words that are their own reverse.
9. **Δύο μηχανές.** Put a fixed one in one place: L(M_1) ⊂ L(M_2) with M_1 that accepts nothing (6/2021). − with ⊆ the empty one says always ναι.
10. **Τι δεν γράφεις.** «Από το Θεώρημα του Rice»: out of the material, it brings no points. «Οι λέξεις είναι άπειρες»: shows only that one way fails.

**Try.** After 2: which arrow? `choice` for three problems. After 4: w = ab, M stops only with words that begin with a. What does M_w do with bbb? `choice`. After 5: six properties, fill ναι and όχι for Σ* and ∅ `sort`. After 6: the six sentences in order, with three that do not belong `order`. After 8: what must the helper do with x = 10? `choice`.
**Solved.** (A) 9/2020, 3, volume `reductions` p. 6: δύο λέξεις με διαφορετικό μήκος. (B) 9/2024, 3, συμμετρική. (C) 6/2021, 13:00, 3, two machines.
**Mistakes.** The lists of 9/2021 3, 7/2020 3, 9/2024 3 and 6/2021 3: together they are complete. Above all: ανάποδη φορά · η τ τρέχει την M · μόνο η μία περίπτωση · μπέρδεμα x και w · η M_w απορρίπτει όταν η M δεν σταματάει · δέχεται μόνο όταν δεχτεί η M.
**Paper.** (A) as it stands, with the points beside the six sentences (ours: 3, 6, 4, 4, 3, 5). «Αν ξέρεις μόνο ότι δεν είναι αναδρομική και τίποτα άλλο, το ΔΕΝ ΓΝΩΡΙΖΩ δίνει περισσότερα.»
**Problems.**
1. (1) I have «διαιρείται ο n με το 6;», I want «διαιρείται ο n με το 3;». New: another change. → 2n
2. (1) Three arrows between A, B, H: what follows for A? New: only the right direction speaks.
3. (2) M and w given in words: which language has M_w? Four cases. New: M that stops and says ΟΧΙ.
4. (2) Table of Σ* and ∅ for: δέχεται την ε · δέχεται άπειρες · L(M) = L(M)ᴿ · έχει πέντε καταστάσεις. New: one that needs another helper, one that is no question about L(M).
5. (2) Find the mistake in a given τ. New: it waits for M.
6. (3) |L(M)| ≥ 3 (7/2020, 3), whole. New: alone.
7. (3) Η L(M) είναι πεπερασμένη (7/2020, slot 1). New: turned round.
8. (3) Δέχεται τουλάχιστον ένα παλίνδρομο (9/2021, 3). New: the question of 31, problem 7, with the other half of the answer.
9. (3) Υπάρχει λέξη με μήκος κάτω από 100 με την οποία τερματίζει (6/2022, 3). New: a limit that does not help.
10. (3) Δέχεται ακριβώς μία λέξη. New: step 8 on one’s own.
11. (4) Υπάρχουν x, y με x ∈ L(M) και y ∉ L(M). Και με «ή»; (6/2022, 4) New: one word turns a hard one into one that always holds. → όχι αναδρομική · αναδρομική
12. (4) L(M_1) = L(M_2) ∪ L(M_3) (6/2021, 4η). New: three places, two filled with fixed ones. → όχι αναδρομική
13. (4) Υπάρχουν δύο διαφορετικές λέξεις όπου η M κάνει ίσα βήματα ώσπου να τερματίσει (6/2026, 4θ). New: steps instead of L(M), and yet the plain M_w does it. → όχι αναδρομική, a and b
**From.** Skills: solve-with-another, reduction-arrow, helper-machine, test-on-extremes, picky-helper, write-reduction. Volume `reductions` all. Game: Πύργος, ο ψαράς (9/2021, 3) και η καθρεφτού (9/2024, 3). Bank 3. **Length.** 3.400.

## 33-boxes · Λύνεται ή δεν λύνεται; Ερωτήσεις για μηχανές

**After.** Βλέπεις μια γλώσσα {⟨⟨M⟩⟩ | …} και τη βάζεις σε ένα από τρία κουτιά: αναδρομική, μόνο αναδρομικά απαριθμήσιμη, ούτε αυτό. Βρίσκεις όριο στα βήματα όταν υπάρχει.
**Exam.** Θέμα 3: 9/2019 («ναι, είναι»), 6/2017. Θέμα 4: 6/2026 4ζ, 9/2025 4η, 6/2025 4η, 4θ, 4ι, 6/2024 4ι, 6/2018 4θ, 4ι. 10 από τις 24, και σχεδόν όλα από το 2018.
**Before.** 32, 31, 30.
**First sentence.** «Μια αναγωγή δείχνει ότι κάτι δεν λύνεται. Πριν αρχίσεις να τη γράφεις, θέλεις δύο λεπτά για να δεις μήπως λύνεται.»

**Steps**
1. **Τρία κουτιά.** Figure: three rings with one question in each: «έχει πέντε καταστάσεις», «δέχεται την ab», «δεν δέχεται καμία».
2. **Ισχύει για όλες, ή για καμία;** «Η L(M) είναι αναδρομικά απαριθμήσιμη»: all (29; 9/2025, 4η and 6/2018, 4θ). «Η L(M) δεν είναι αναδρομικά απαριθμήσιμη»: none (6/2025, 4η and 6/2018, 4ι). «Υπάρχει άλλη μηχανή με την ίδια γλώσσα»: all, add a state that is never reached (6/2024, 4ι). Such a language is recursive: all codes, or ∅. (6/2025, 4θ belongs here too, but needs «μη αριθμήσιμο»: it is a problem of 37.)
3. **Φαίνεται στον πίνακα;** States, signs, lines: count them.
4. **Έχει όριο στα βήματα;** «Σταματάει με κάποια λέξη σε 50 βήματα το πολύ»: in 50 steps the head sees no letter after the 50th, so the words with at most 50 letters are enough, and they are finitely many. − «υπάρχει λέξη με μήκος κάτω από 100 με την οποία τερματίζει» (6/2022, 3): there the words are limited, not the steps.
5. **Βρίσκω μόνος μου το όριο.** «Η κεφαλή δεν πάει ποτέ αριστερά» (9/2019, 3): as long as it goes only right, it repeats itself after a number that one can write down: squares × states × signs.
6. **Φτάνει να βρω ένα;** Then the «ναι» comes with waiting or with rounds: αναδρομικά απαριθμήσιμη. That it is not recursive is a second proof (32).
7. **Το «ναι» σημαίνει «ποτέ»;** «L(M) = ∅»: with M_w the answer is ναι exactly when M does not stop. If it were recursively enumerable, H̅ would be. − «ψάχνω και δεν βρίσκω».
8. **Άπειρη L(M).** Looks like 6, is like 7. The helper that says ΝΑΙ as long as M still runs: with x it runs M for |x| steps. All words if M never stops, finitely many if it does.
9. **Όταν δίνονται αναδρομικές γλώσσες.** (6/2017, 3) The helper must always answer: with a^n, n steps of M, then ΝΑΙ or ΟΧΙ. Compare with the machine that always says ΟΧΙ.

**Recipe.** 1. Για όλες ή για καμία; 2. Φαίνεται στον πίνακα; 3. Υπάρχει όριο στα βήματα; Τρία «ναι» δίνουν αναδρομική. 4. Φτάνει να βρεθεί ένα; Αναδρομικά απαριθμήσιμη, και αναγωγή για το «όχι αναδρομική». 5. Αλλιώς δες αν το «ναι» βγαίνει ακριβώς όταν η M δεν σταματάει.
**Try.** After 3: eight conditions to «όλες», «καμία», «μερικές» `sort`. After 4: a limit of 3 steps over {a, b}: how many words have at most 3 letters? `word` (digits) → 15, with ε. After 7: six languages to three boxes `sort`.
**Solved.** (A) 9/2019, 3, volume `turing` p. 6, with the first wrong thought «μοιάζει με τον τερματισμό». (B) {⟨⟨M⟩⟩ | L(M) = ∅} is not recursively enumerable. (C) 6/2017, 3: L_1 ⊂ L_2 for two recursive ones.
**Mistakes.** «Ρωτάει για μηχανές, άρα δεν λύνεται.» «Τρέχω και αν δεν πάει αριστερά δέχομαι», without a limit. «|w| + |K| βήματα φτάνουν.» «Δεν είναι αναδρομική, άρα ούτε αναδρομικά απαριθμήσιμη.» «Κάποτε θα βρω άπειρες.» «Δεν ξέρω ποια μηχανή, άρα δεν υπάρχει.»
**Paper.** For «ναι, είναι αναδρομική»: the numbered steps, the limit with its reason, both answers right. (A) as model.
**Problems.**
1. (1) All, none or some: six conditions. New: only the first question of the recipe.
2. (2) Οι δύο πρώτες γραμμές του πίνακα είναι ίδιες. New: visible. → αναδρομική
3. (2) Με κενή ταινία σταματάει σε 1000 βήματα το πολύ. New: one input, one limit. → αναδρομική
4. (3) Υπάρχει w με την οποία σταματάει σε λιγότερα από |⟨⟨M⟩⟩| βήματα (6/2025, 4ι). New: a limit that depends on the machine. → αναδρομική
5. (3) Η L(M) είναι άπειρη: αναδρομική; (6/2026, 4ζ) αναδρομικά απαριθμήσιμη; New: two questions. → όχι, όχι
6. (3) Μια γλώσσα με μία μόνο λέξη, 1 αν P = NP, αλλιώς 0 (6/2022, 4). New: 29 step 5 once more. → αναδρομική
7. (3) For a fixed M and w: {a^n | η M σταματάει με τη w σε n βήματα το πολύ}. New: M is not the input. → αναδρομική
8. (3) Δέχεται την a και δεν δέχεται τη b. Σε ποιο κουτί; New: half of it is «ποτέ». → ούτε αναδρομικά απαριθμήσιμη
9. (4) Με κενή ταινία η κεφαλή δεν φτάνει ποτέ στο δέκατο τετράγωνο. New: a limit out of finitely many pictures. → αναδρομική
10. (4) {⟨⟨M⟩⟩ | η M σταματάει με κάθε λέξη}: δεν είναι ούτε αναδρομικά απαριθμήσιμη. New: a helper that stops as long as M runs, and runs for ever after that.
11. (4) Δύο μηχανές που απαντούν πάντα: έχουν την ίδια γλώσσα; New: (C) with =. → μη επιλύσιμο
**From.** Skills: step-limit, own-limit, timed-helper, still-running-helper, sort-three-boxes. Volumes `turing` p. 6, `halting` p. 3. Game: Πύργος, η ουρά στη σκάλα και τα φανάρια του εξώστη. Bank 3, 4. **Length.** 3.000.

## 34-grammar-questions · Λύνεται ή δεν λύνεται; Ερωτήσεις για γραμματικές

**After.** Ξέρεις ποιες ερωτήσεις για μια γραμματική απαντιούνται πάντα και ποιες όχι. Γράφεις αλγόριθμο για το L(G) ⊆ L(M). Κάνεις αναγωγή που ξεκινά από το «L(G) = Σ*;».
**Exam.** Θέμα 3, 25 μονάδες: 9/2025, 6/2025, 6/2019, 9/2017, 9/2016. Το φύλλο από το 2019 δίνει δύο έτοιμα: «L(G) = Σ*;» δεν λύνεται, «L(G) = ∅;» λύνεται. 11 από τις 24.
**Before.** 25 (τομή με κανονική), 14 (συμπλήρωμα), 22 (τι δεν τελειώνει ποτέ), 31 (⟨⟨M⟩⟩, επιλύσιμο), 32 (αναγωγή).
**First sentence.** «Στο 22 έσβηνες πρώτα τα μη τερματικά που δεν τελειώνουν ποτέ. Αν σβηστεί και το S, η γραμματική δεν παράγει καμία λέξη: μόλις απάντησες, για κάθε γραμματική, στο “είναι κενή;”.»

**Steps**
1. **Λύνονται.** A grammar is written down as a word like a machine: ⟨⟨G⟩⟩, and ⟨⟨G⟩⟩⟨⟨M⟩⟩ for a grammar and an automaton. Then: w ∈ L(G); (29) · L(G) = ∅; · είναι άπειρη; (9/2024, 4θ: a nonterminal that is used and gives itself again with a letter beside it: + A → aA, − A → A.)
2. **Δεν λύνονται.** L(G) = Σ*; · L(G_1) = L(G_2);. The first is given on the sheet. Why trying words does not help: a grammar that misses only words of length 1000.
3. **Με ένα γράμμα λύνονται όλα,** because the language is regular (25).
4. **L(G) ⊆ L(M);** Nothing of L(G) outside L(M): L(G) ∩ ¯{L(M)} = ∅. `recipe`: M ντετερμινιστικό · συμπλήρωμα · τομή, δηλαδή καινούργια γραμματική G′ · «L(G′) = ∅;». Each step is a construction that ends. (9/2025, 6/2019)
5. **Η άλλη φορά.** L(M) ⊆ L(G): with L(M) = Σ* this is «L(G) = Σ*;» (9/2016). Why the recipe of 4 breaks: the complement of L(G). − «ένας τρόπος δεν δουλεύει, άρα δεν λύνεται»: one must reduce.
6. **Αναγωγή από το «L(G) = Σ*;».** As in 32, but one builds a grammar instead of a machine. L_1 − L_2 = ∅ (9/2017): L_1 = Σ*, L_2 = L(G).
7. **Βάζω δικούς μου κανόνες.** «Κομβικό» μη τερματικό (6/2025): new start S′ → S | A, A → ε | aA | bA. A is needed exactly when L(G) misses a word. The answer is turned round.

**Try.** After 1: empty, finite or infinite? four grammars `sort`. After 5: six questions, solvable or not `sort`. After 7: A for the grammar S → aS | ε over {a, b}: is it needed? for which word? `word` → b.
**Solved.** (A) 9/2025, 3. (B) 9/2016, 3. (C) 6/2025, 3: thinking begins with the definition on a tiny grammar.
**Mistakes.** «Βλέπω στο φύλλο ένα μη επιλύσιμο, άρα και το δικό μου.» «Συμπλήρωμα της L(G) αντί για της L(M).» «Αλλάζω τελικές σε μη ντετερμινιστικό.» «Δοκιμάζω μία μία τις λέξεις.» «Η τομή είναι χωρίς συμφραζόμενα», and not that a grammar for it can be built. «Βάζω R = Σ* στη λάθος μεριά.»
**Paper.** (A) in seven lines and (B) in six. Side by side: the same signs, ⊆, two opposite answers.
**Problems.**
1. (1) Empty or not: two grammars. New: only marking.
2. (2) Infinite or not: three grammars. New: a loop without a letter.
3. (2) Which are solvable: ε ∈ L(G) · L(G) = Σ* · L(G) ⊆ (a ∪ b)*b · (a ∪ b)*b ⊆ L(G). New: sides. → ναι, όχι, ναι, όχι (the last: from G make a grammar for L(G) ◦ {b}). Do not take a*b* for the last one: with a language of that form (a few words, each repeated, in a fixed order) the question can be answered, by a method that is not in the course
4. (3) L(G) ∩ L(M) = ∅; New: one step of the recipe is missing. → ναι
5. (3) Παράγει η G λέξη με πάνω από 100 γράμματα; New: write it as an intersection. → ναι
6. (3) L(G_1) = L(G_2); (2/2012, 4ι) New: whole reduction with a fixed G_1. → όχι
7. (3) L_1 − L_2 = ∅, χωρίς συμφραζόμενα και οι δύο (9/2017, 3). New: read it as ⊆. → όχι
8. (3) Σ ή Λ: «Η w ανήκει στο συμπλήρωμα της L(G);» επιλύσιμο (9/2012, 4στ). New: no grammar for the complement needed. → Σ
9. (4) Παράγει η G όλες τις λέξεις εκτός ίσως από μία; New: make one missing word into two. → όχι: G′ for {ε} ∪ {a}L(G) ∪ {b}L(G)
10. (4) Is every word of G with even length accepted by M? New: two languages in the intersection. → ναι
**From.** Skills: grammar-questions, inclusion-test, new-grammar. Volume: none has it. Game: Πύργος, τα κόκκινα φανάρια στο μουράγιο. Bank 3. **Length.** 2.400.

## 35-question-3 · Το θέμα 3 ολόκληρο

**After.** Σε τρία λεπτά ξέρεις σε ποια από τις πέντε οικογένειες είναι το θέμα 3 που έχεις μπροστά σου, και με ποιο σχέδιο γράφεις. Ξέρεις πότε το «ΔΕΝ ΓΝΩΡΙΖΩ» αξίζει περισσότερο.
**Exam.** 25 μονάδες.
**Before.** 28 ως 34.
**First sentence.** «Από τα 23 θέματα 3 που έχουμε, κανένα δεν ήταν έκτο είδος. Πρώτα βρίσκεις το είδος, μετά γράφεις.»

**Steps**
1. **Πέντε λεπτά και πέντε μονάδες.** When to stop: no family found, or found and no helper after ten minutes. Then the two words, alone.
2. **Πέντε οικογένειες.** Table: πώς την αναγνωρίζεις · πρώτη κίνηση · σχέδιο · κεφάλαιο. (α) ιδιότητα μηχανής: άκρα → 32, ή όριο → 33. (β) γραμματικές: ποια φορά έχει το ⊆ → 34. (γ) «είναι και η …;» με f ή πράξη: μηχανή με γύρους → 30. (δ) «η πρόταση ισχύει;»: πρώτα ένα αντιπαράδειγμα με H, H̅, Σ*, ∅ → step 3. (ε) λίστα με όλες τις μηχανές: διαγώνιος → 37.
3. **Έτοιμα ζευγάρια.** H and Σ*: the union is recursive, H is not. H and ∅ for ∩. H and H̅: neither recursive, union Σ*. − for two that are both not recursively enumerable H does not do.
4. **Δύο γλώσσες που δεν είναι ούτε αναδρομικά απαριθμήσιμες, και η ένωσή τους είναι κανονική** (6/2026, 3). Over {0, 1}: A = the words 0w with w ∈ H̅ and all that begin with 1. B the other way round. Why A is none: 0w ∈ A ⇔ w ∈ H̅. A ∪ B = Σ* − {ε}. Everything codes with 0 and 1.
5. **Αναδρομική ή αναδρομικά απαριθμήσιμη;** Read which one is asked. For «αναδρομικά απαριθμήσιμη» a reduction from H says nothing.
6. **Πώς διορθώνεται.** Sheet of points for a reduction, for a machine, for a counterexample.

**Try.** After 2: ten questions 3 to five families `sort`. After 3: which pair breaks «αν η τομή είναι αναδρομική, είναι και οι δύο»? `choice`.
**Solved.** (A) 6/2026, 3, step 4 whole. (B) 9/2023, 3 was in 30: here only its skeleton beside a reduction and a counterexample, three answers next to each other, to see the three shapes.
**Mistakes.** «Δίνω H και H̅», when both must be not recursively enumerable. «Παίρνω μια L που ούτε αυτή ούτε το συμπλήρωμά της είναι», without showing that there is one. «Η πρόταση είναι για αναδρομικά απαριθμήσιμες και απαντάω για αναδρομικές.» «Γράφω ΔΕΝ ΓΝΩΡΙΖΩ και από κάτω ό,τι θυμάμαι.»
**Paper.** Three pages: a reduction, a machine with rounds, a counterexample.
**Problems.** As in the exam.
1. (3) {⟨⟨M⟩⟩ | η M δέχεται και την a και την aa}: αναδρομική; αναδρομικά απαριθμήσιμη; New: both halves. → όχι, ναι
2. (3) «Αν η L_1 ∩ L_2 είναι αναδρομική, τότε είναι τουλάχιστον μία από τις δύο.» New: neither may be. → ψευδής, H και H̅
3. (3) «Αν η L είναι αναδρομικά απαριθμήσιμη και η R κανονική, η L − R είναι αναδρομικά απαριθμήσιμη.» New: what may be taken away. → αληθής
4. (4) «Αν η f είναι αναδρομική και η L αναδρομική, η {w | f(w) ∈ L} είναι αναδρομική.» Και η f(L); New: the image and what goes into it. → αληθής · όχι υποχρεωτικά, η H είναι range(f) (30, C)
5. (4) «Υπάρχει άπειρη αναδρομικά απαριθμήσιμη που δεν είναι αναδρομική, και όλα τα γνήσια υποσύνολά της είναι αναδρομικές.» (2/2012, 3β) New: take away one word. → ψευδής
6. (4) {⟨⟨M⟩⟩ | η M δέχεται μόνο λέξεις με άρτιο μήκος}: σε ποιο κουτί; New: «μόνο» is a «κάθε». → ούτε αναδρομικά απαριθμήσιμη
7. (4) {⟨⟨G⟩⟩⟨⟨M⟩⟩ | L(G) ∩ L(M) άπειρη}, M αυτόματο. New: 34 with another last question. → αναδρομική
8. (4) A whole question 3 from the bank in 30 minutes, then the choice: would the five points have been better?
**From.** Skills: machine-proof-answer, easy-partner. Game: Οροπέδιο, το πρώτο φύλλο (6/2026, 3). Αμφιθέατρο. Bank 3. **Length.** 2.200.
