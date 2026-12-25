
---

# Μέρος Β. Θέμα 1: κανονικές γλώσσες

The first page of the part says in five lines what question 1 is: 1α μια συγκεκριμένη γλώσσα, 15 μονάδες, «ναι» σε 22 από τα 23. 1β μια γλώσσα ή μια πράξη πάνω σε οποιαδήποτε κανονική, 10 μονάδες, «όχι» σε 4 από τα 23.

## 08-automata · Πεπερασμένα αυτόματα

**After.** Τρέχεις μια λέξη σε ένα αυτόματο, στο σχέδιο και στον πίνακα. Γράφεις το αυτόματο όπως το θέλει η εξέταση: M = (K, Σ, δ, s, F). Κοιτάς ένα έτοιμο αυτόματο και λες ποια γλώσσα δέχεται.
**Exam.** Η γραφή όλου του θέματος 1. 17 από τις 24 εξετάσεις.
**Before.** 03 λέξεις, 04 γλώσσα, 02 υποσύνολο.
**First sentence.** «Μια γλώσσα χωρίζει τις λέξεις σε “μέσα” και “έξω”. Το πεπερασμένο αυτόματο είναι η πιο απλή μηχανή που κάνει αυτή τη δουλειά: διαβάζει τη λέξη γράμμα γράμμα, και στο τέλος λέει ΝΑΙ ή ΟΧΙ.»

**Steps**
1. **Το σχέδιο, σημάδι σημάδι.** The gate: A, B, a goes to A, b goes to B, start A, final B. Each sign named on the picture: κύκλος, >, διπλός κύκλος, βέλος με γράμμα, βέλος που γυρίζει στον ίδιο.
2. **Πώς τρέχει μια λέξη.** + abb ends in B, ΝΑΙ. − ba passed through B and ended in A, ΟΧΙ. Only the end counts. ε: no step, you stay at the start.
3. **Τι θυμάται.** Only where it is. After bba and after a it is in the same place, so from there it does the same with both. (One sentence; 09 and 16 live from it.)
4. **Ένα βέλος για κάθε γράμμα, από κάθε κατάσταση.** − a machine with a missing arrow: «με την ab δεν ξέρεις πού πας». Two letters may share one arrow: «a, b».
5. **Ο πίνακας.** Rows states, columns letters. The same machine as drawing and as table, side by side, the running word lights up in both.
6. **Ζεύγη και συναρτήσεις.** (A, a) is a pair, K × Σ all of them, four here. A function gives exactly one answer to each. + two pairs may give the same. − a pair with two answers, a pair with none. So δ : K × Σ → K is the table.
7. **Η πεντάδα.** M = (K, Σ, δ, s, F) for the gate, each piece said. s is a state, F is a set: {B} with braces.
8. **Τα βήματα γραμμένα.** (A, abb) ⊢ (A, bb) ⊢ (B, b) ⊢ (B, ε). ⊢* says «όσα βήματα χρειαστούν, και κανένα». M δέχεται τη w όταν (s, w) ⊢* (q, ε) με q ∈ F.
9. **Η γλώσσα του.** L(M): run small words, sort them by where they end, say it in words, look for a word that breaks what you said. Second machine, «αρχίζει με a»: A, with a to B (stays), with b to X (stays). For the gate: τελειώνουν σε b.
10. **Κανονική.** A language that some finite automaton accepts. Said: «Το μάθημα το ορίζει με κανονικές εκφράσεις, κεφάλαιο 11. Στο 13 βλέπεις ότι είναι το ίδιο.» + {w | τελειώνει σε b}, because of the gate.

**Figures.** The gate with labels (`LABELS` of `books/automaton.js`), table beside it, trail of abb and of ba, second machine.
**Try.** After 2: be the machine: click the circles for bab (`walk`). After 5: from a table, where does abba end? `choice`. After 7: which are the finals so that a given two circle machine accepts exactly the words of even length? `finals`. After 9: a word on which two similar machines differ `word`.
**Solved.** One machine from everything: a table with states A, B, X (the second machine). Draw it, write the five pieces, run three words, say the language and why no word is wrong.
**Mistakes.** «Πέρασε από τελική, άρα ΝΑΙ.» «Σταματάω μόλις φτάσω σε τελική.» «Η ε δεν γίνεται ποτέ δεκτή.» «F = B.» «Ένα βέλος που λείπει σημαίνει μένω εκεί.» «Σε κάθε γράμμα αλλάζω κατάσταση.»
**Paper.** What the corrector must see on a drawing: one >, double circles, a letter on every arrow, an arrow for every letter from every state, a name in every circle. Or the table with > and * at the names. Either is enough.
**Problems.**
1. (1) Run a, ab, bba, ε on a given machine of three states. New: a trap that does not have a name yet.
2. (1) From the table to the drawing. New: the other way round.
3. (1) Which of three machines accept ε? New: one look is enough.
4. (2) Write K, Σ, s, F and four values of δ from a drawing. New: braces and commas.
5. (2) L(M) for: A start, a stays, b goes to B, B stays, final B. New: a machine that never forgets. → τουλάχιστον ένα b
6. (2) The missing arrow, so that it accepts «τελειώνει σε a». New: think what the state means. `arrow`
7. (2) The gate with finals {A} instead of {B}. What does it accept now? New: other finals, same arrows (seed of 14). → δεν τελειώνουν σε b, και η ε
8. (3) Machines for ∅, for Σ* and for {ε} over {a, b}. New: the three smallest. → 1, 1, 2 states
9. (3) A machine where every letter goes A → B → X → X, finals A and B. New: letters that do not matter. → λέξεις με το πολύ ένα γράμμα
10. (3) The steps with ⊢ for a word of length 4, and one line with ⊢*. New: to leave steps out.
11. (3) Two machines, one arrow different. The shortest word that shows it. New: to look for a difference.
**From.** Skills: function, dfa-run, dfa-state-meaning. Volume `automaton` p. 1 to 5. Game: Χωριό, το πορτάκι του μόλου (η ίδια μηχανή), ο φάρος. Bank 1α. **Length.** 2.600.

## 09-states · Πώς βρίσκω τις καταστάσεις

**After.** Από μια πρόταση όπως «δεν περιέχει abb» φτιάχνεις μόνος σου το αυτόματο. Δίπλα σε κάθε κατάσταση γράφεις τι σημαίνει. Το ελέγχεις με τις μικρές λέξεις.
**Exam.** 1α, 15 μονάδες: 18 από τα 23 ήταν τέτοια («περιέχει», «δεν περιέχει», «κάθε a …», «το πολύ», «ακριβώς μία φορά»). 23 από τις 24 εξετάσεις.
**Before.** 08 όλο, και ιδίως το βήμα 3: θυμάται μόνο πού είναι.
**First sentence.** «Το αυτόματο θυμάται μόνο σε ποια κατάσταση είναι. Άρα όταν φτιάχνεις ένα, η μόνη ερώτηση είναι: τι χρειάζεται να ξέρω για όσα διάβασα ως εδώ;»

**Steps**
1. **Το πολύ ένα a.** Κανένα ως εδώ, ένα ως εδώ, δύο ή περισσότερα. Three things, three states. − with two states the second a has nowhere to go.
2. **Παγίδα.** The third state: the word cannot be saved. All its arrows come back, it is not final, and it is not left out.
3. **Συνταγή.** 1. Τι πρέπει να θυμάμαι; Κάθε περίπτωση, μία κατάσταση, με μια σημείωση δίπλα. 2. Ποια σημείωση ισχύει για την ε; Εκεί ξεκινάω. 3. Για κάθε κατάσταση και κάθε γράμμα: ποια σημείωση ισχύει μετά; 4. Τελικές: όπου η λέξη ως εδώ ανήκει στην L. 5. Όλες οι λέξεις ως μήκος 3, μέσα και έξω. Followed by «έχει τουλάχιστον δύο b» done with these five lines.
4. **Περιέχει abb.** Notes: τίποτα, a, ab, βρέθηκε. The step that goes wrong: in «ab» comes a. + back to «a», because this a may begin a new abb. − back to «τίποτα»: ababb gets ΟΧΙ. Figure: both machines, the same word on both.
5. **Δεν περιέχει abb.** Same arrows, the other finals. (6/2021, 15:00, 1α)
6. **Τελειώνει σε, δεν τελειώνει σε.** aa at the end: no trap, because the end may still change. 2/2015, 1α as solved example.
7. **Κάθε a … αμέσως b.** «Αμέσως μετά από κάθε a υπάρχει b» (6/2018): a debt. State «χρωστάει b» is not final. Beside it the twin «αμέσως πριν από κάθε a υπάρχει b» (6/2026): no debt but a condition, the state after b. The two stand in a table with the word that tells them apart: ab and ba.
8. **Ακριβώς μία φορά το ab.** Letters come in groups: aabba is aa, bb, a. Every ab is a change of group. So one remembers which group one is in. States: b… · a… · b… after ab · a… after ab · X. 6/2018, 1β.
9. **Δύο απαιτήσεις μαζί, μια πρώτη ματιά.** «Περιέχει aa ή bb, όχι και τα δύο»: last letter, and which of the two was seen. Only the notes are listed here, the machine is problem 13. The method for it is 10.

**Try.** After 1: finals of the machine «το πολύ ένα a» `finals`. After 4: the missing arrow in «περιέχει aab»: in aa comes a `arrow` (stay). After 5: build «δεν περιέχει ab» `automaton`. After 7: build «αμέσως μετά από κάθε b υπάρχει a» `automaton`, the code names the word that fails.
**Solved.** (A) 2/2015, 1α, «δεν τελειώνει σε aa», volume `automaton` p. 6. (B) «ακριβώς μία φορά το ab», with the wrong road: counting ab with a number, until one sees that groups are enough.
**Mistakes.** «Μία κατάσταση για το a και μία για το b.» «Το γράμμα απαγορεύεται, άρα δεν βάζω βέλος.» «Από την παγίδα γυρίζω με ένα b.» «Τελική είναι η τελευταία που ζωγράφισα.» «Όταν χαλάσει, γυρίζω στην αρχή.» «Στο περιέχει, φεύγω από την τελική.» Take also those of 7/2020 1α and 9/2019 1α from the lists.
**Paper.** The drawing (or table), and under it one line for each state: «B: η λέξη ως εδώ τελειώνει σε a και δεν έχει aa.» Then: «Τελικές είναι οι A και B, όπου δεν έχει φανεί aa. Άρα L(M) = L, και η L είναι κανονική.» Points: απάντηση, αυτόματο, σημασία των καταστάσεων, συμπέρασμα.
**Problems.** All are built on the drawing and checked by code (`automaton`). In → the fewest states.
1. (1) αρχίζει με b. New: only the first letter counts. → 3
2. (1) έχει τουλάχιστον ένα a. New: nothing to forget. → 2
3. (2) το πολύ δύο a (as 2/2012). New: a longer row. → 4
4. (2) δεν περιέχει ba. New: once b, always b. → 3
5. (2) τελειώνει σε ab. New: two letters at the end. → 3
6. (2) αμέσως μετά από κάθε b υπάρχει a. New: the debt with the other letter. → 3
7. (3) περιέχει aba. New: after aba failed at abb, nothing is left; after aa an a is. → 4
8. (3) δεν τελειώνει σε ba. New: ε, a and b belong to it. → 3
9. (3) δεν είναι η ε, και αρχίζει και τελειώνει με το ίδιο γράμμα. New: to remember the first letter for ever. → 5
10. (3) περιέχει ακριβώς μία φορά το aa. New: aaa has it twice. → 5
11. (3) κάθε a έχει αμέσως πριν και αμέσως μετά του b. New: a condition and a debt together. → 4
12. (3) «Βρες το λάθος»: a machine for «περιέχει aaa ή bbb» whose arrows go back to the start. New: to mend, two arrows more than one thinks. (from the homework of 2014)
13. (4) περιέχει aa ή bb, όχι και τα δύο (6/2024). New: two things seen and the last letter. → 8
14. (4) περιέχει τουλάχιστον δύο φορές το ab. New: to count up to two, with groups. → 5
**From.** Skills: dfa-design, dfa-pattern (its note dfa-method is the recipe). Volume `memory` p. 1 to 5. Game: Χωριό, τα διόδια, η βάρκα, το φύλλο του Στάθη (9/2019, 1α). Bank 1α. **Length.** 3.200.

## 10-counting · Πλήθη και υπόλοιπα

**After.** Φτιάχνεις αυτόματο για «πλήθος πολλαπλάσιο του 3», για δύο τέτοια πράγματα μαζί, και για γινόμενο. Γράφεις γιατί το αυτόματό σου είναι σωστό, με επαγωγή.
**Exam.** 1β, 10 μονάδες: 6 από τα 23 (9/2023, 9/2017, 6/2017, 9/2016, 2/2015, 3/2014). 1α με εκθέτες: 4 από τα 23. Στο θέμα 4, αριθμοί που διαιρούνται: 9/2024, 6/2025, 6/2024. 22 από τις 24.
**Before.** 09: η σημείωση δίπλα σε κάθε κατάσταση. 02: άρτιος. 06: επαγωγή.
**First sentence.** «Ένα αυτόματο δεν μπορεί να θυμάται πόσα a διάβασε, γιατί μπορεί να είναι όσα θέλεις. Μπορεί όμως να θυμάται πόσα περισσεύουν όταν τα μοιράζεις σε τριάδες, γιατί αυτά είναι κανένα, ένα ή δύο.»

**Steps**
1. **Υπόλοιπο.** 7 coins in threes: 1 left over, 7 = 3 · 2 + 1. The row 0, 1, 2, 0, 1, 2. 0 is a multiple of 3. After 2 comes 0, not 3.
2. **Πλήθος a πολλαπλάσιο του 3.** A circle of three states, b stays. + abaa, aaa need not stand together. ε is accepted. Another number: other length of the circle. Another remainder: other final.
3. **Δύο πράγματα μαζί.** άρτια a **και** περιττά b. A table 2 × 2, each box a state (p, q): a changes only p, b only q. Final one box. − first one machine, then the other: the word is read once.
4. **«Ή» αντί για «και».** Same arrows, three finals. In a frame: the arrows remember, the finals decide.
5. **Όταν το ίδιο γράμμα αλλάζει και τα δύο.** μήκος πολλαπλάσιο του 3 και άρτια a (9/2017, 1β): a moves both. 6 boxes.
6. **Γινόμενο.** #a · #b περιττό: both odd (2/2015, solved). #a · #b πολλαπλάσιο του 3: at least one of the two, because 3 is prime. 9 boxes, 5 finals. − with 4: 2 · 2 = 4. Here: πρώτος αριθμός.
7. **Εκθέτες.** {a^{2n}b^{3m} | n, m ≥ 0}: order and remainders. First circle for a, with b one leaves it only from the even one, second circle for b, an a there goes to X.
8. **Αριθμοί, ψηφίο ψηφίο.** Binary 101 = 5. A digit d at the end: 2x + d. Only the remainder r matters: 2r + d. Three states for the 3, seven for the 7. In base ten 10r + d. − counting ones: 111 is 7.
9. **Γιατί είναι σωστό.** Induction on |w| for the machine of step 2: βάση η ε, υπόθεση για κάθε λέξη με n γράμματα, βήμα w = xσ, one line for each arrow. − «το δοκίμασα ως μήκος 3».

**Figure.** The 2 × 2 table with two dots that move, one for the rows and one for the columns. A grid 3 × 3.
**Try.** After 2: how many states for «πλήθος b με υπόλοιπο 2 όταν μοιράζεται σε πεντάδες» and which final `choice`. After 4: finals of «άρτια a ή άρτια b» `finals`. After 6: six words into accepted or not for the product with 3 `sort`. After 8: from remainder 2 with digit 1, where? `arrow`. After 9: fill the step `gap`.
**Solved.** (A) 2/2015, 1β, volume `memory` p. 6. (B) {a^nb^m | n + m άρτιος} (9/2016, 1α): thinking begins with the trap «θυμάμαι το n», then order and parity: 4 states and X. (C) binary, divisible by 3, with the reason 2x + d = 3 · 2k + (2r + d).
**Mistakes.** «Για το 3 θέλω καταστάσεις 0, 1, 2, 3.» «Μετράει, άρα δεν είναι κανονική.» «Στο ή κάνω τελικό μόνο το κουτάκι όπου ισχύουν και τα δύο.» «Το 0 δεν είναι πολλαπλάσιο.» «Για το 4 κάνω ό,τι και για το 3.» «Στον δυαδικό αριθμό μετράω τα 1.» «Με το 0 μένω στην ίδια κατάσταση.»
**Paper.** For two things: the boxes with what p and q mean, one line «με a αλλάζει το p, με b το q», the finals with the reason, and the induction in three lines: «Στην αρχή ισχύει, γιατί η ε έχει 0 a και 0 b. Αν ισχύει πριν από ένα γράμμα, ισχύει και μετά, γιατί τα βέλη κάνουν ακριβώς αυτή την αλλαγή.» For 10 points this is enough and must not be missing.
**Problems.**
1. (1) Remainders with 3 for the a of ε, abab, aabaa, bbb. New: count and divide. → 0, 2, 1, 0
2. (1) άρτιο μήκος. New: letters that count the same. → 2
3. (2) υπόλοιπο 2 των b με το 3. New: the final is not the start. → 3
4. (2) άρτια a και άρτια b. New: a grid on one’s own. → 4
5. (2) {a^nb^m | n άρτιος, m περιττός}. New: order added. → 5 with X
6. (2) #a − #b διαιρείται με το 3 (και αρνητικό, όπως −3). New: one remainder is enough for two letters. → 3
7. (3) #a + #b πολλαπλάσιο του 3 και άρτια a (9/2017). New: write also why. → 6
8. (3) #a · #b πολλαπλάσιο του 3 (6/2017, 9/2023). New: whole answer. → 9
9. (3) Δυαδικοί που διαιρούνται με το 4. New: only the last two digits. → 3 (0, 1, 2 as remainder, 3 joins 1)
10. (3) Αριθμοί με βάση το 3 που διαιρούνται με το 3 (6/2024). New: 3r + d. → 2
11. (3) Σ ή Λ: «υπάρχει αυτόματο για τους δεκαδικούς που διαιρούνται με το 7» (9/2024). New: an idea instead of a drawing. → Σ
12. (4) πλήθος a ούτε πρώτος ούτε περιττός (3/2014). New: first say which numbers these are. → 0, 4, 6, 8, …: 5
13. (4) #a · #b πολλαπλάσιο του 4. New: not prime, box (2, 2). → 16 boxes, which may be drawn as a table
14. (4) The whole induction for problem 4. New: two things in one hypothesis.
**From.** Skills: remainder, prime, binary, append-digit, dfa-remainder, dfa-two-things, dfa-count-product, dfa-digits, word-induction. Volume `memory` p. 3, 5, 6. Game: Χωριό, ο τηλέγραφος. Bank 1α, 1β. **Length.** 3.000.

## 11-expressions · Κανονικές εκφράσεις

**After.** Διαβάζεις μια κανονική έκφραση και λες τι βγάζει. Γράφεις έκφραση για μια περιγραφή. Βρίσκεις τη λέξη που λείπει ή περισσεύει, και γράφεις γιατί δεν υπάρχει άλλη.
**Exam.** 1α, 15 μονάδες: φτάνει ή έκφραση ή αυτόματο, και συχνά η έκφραση είναι μία γραμμή. 23 από τις 24.
**Before.** 04: παράθεση, ένωση, αστέρι. 09 βήμα 8: ομάδες.
**First sentence.** «Στο 04 έφτιαχνες γλώσσες με τρεις πράξεις: κολλητά, ή, αστέρι. Αν γράψεις μόνο τις πράξεις και τα γράμματα, χωρίς άγκιστρα, έχεις μια κανονική έκφραση.»

**Steps**
1. **Τρεις πράξεις.** ab, a ∪ b, a*. A typed word lights up the sign that gives each letter (`expression` of `tries.js`).
2. **Τι πιάνει το αστέρι.** + (ab)* gives abab. − ab* gives a, ab, abb. The order: αστέρι, κολλητά, ∪.
3. **L(ρ), ∅, ε.** a∅ gives nothing. ∅* gives ε. We write ε, the slides ∅*.
4. **Έλα όπως θέλεις.** (a ∪ b)* is every word. Περιέχει aa: free before and after. − aa(a ∪ b)* loses baa.
5. **Τουλάχιστον, το πολύ, ακριβώς.** aa*. b*(a ∪ ε)b*. a*ba*ba*. a(aaa)* for 1, 4, 7.
6. **Το ∪ μέσα ή έξω από το αστέρι.** a* ∪ b* chooses once. (a ∪ b)* chooses every time: ab.
7. **Κομμάτια.** Αμέσως μετά από κάθε a υπάρχει b: every a takes its b with it: pieces ab and b, (b ∪ ab)*. − b*(ab)* loses abb. Beside it the twin (b ∪ ba)*.
8. **Ομάδες.** Ακριβώς ένα ab: b*aa*bb*a*. ab και ba από μία φορά: aa*bb*aa* ∪ bb*aa*bb*. aa* and not a*, so that the group is there.
9. **Έλεγχος.** Table: all words up to length 3, in or out, by the rule and by the expression. One that is missing, one too many. − «ταιριάζουν ως μήκος 3, άρα είναι ίδιες»: b* against ε ∪ b ∪ bb ∪ bbb.
10. **Γιατί είναι ίσες.** Two directions (06), written for (b ∪ ab)*.

**Try.** After 2: a word of (ab)* ∪ a* that ab* does not give `word`. After 5: expression for «τουλάχιστον δύο a» `regex`. After 7: expression for «κάθε ομάδα από a έχει άρτιο πλήθος» `regex` → (b ∪ aa)*. After 8: «ακριβώς ένα ba» `regex` → a*bb*aa*b*.
**Solved.** (A) 6/2019, 1α, «μετά από κάθε a τουλάχιστον δύο b», (b ∪ abb)*, volume `expressions` p. 6, both directions. (B) «δεν περιέχει aa»: first try (b ∪ ab)* loses a and ba, what is missing is one a at the end: (b ∪ ab)*(a ∪ ε). The wrong road is the lesson.
**Mistakes.** «Για τουλάχιστον ένα a γράφω a*.» «Για μόνο a ή μόνο b γράφω (a ∪ b)*.» «b*(ab)*.» «a*b*a* για μία φορά το ab και μία το ba.» «Οι λέξεις της έκφρασής μου είναι όλες σωστές, άρα τελείωσα.» «Δεν βρήκα έκφραση, άρα δεν είναι κανονική.»
**Paper.** «Ναι. Η L είναι η γλώσσα της έκφρασης (b ∪ ab)*, άρα είναι κανονική.» Then two sentences that begin «Κάθε λέξη της έκφρασης …» and «Κάθε λέξη της L …». Points: the expression, that nothing is too much, that nothing is missing.
**Problems.** Checked by code (`regex`), the word that fails is named.
1. (1) All words with at most three letters of a*(b ∪ ba). New: to list. → b, ab, ba, aab, aba
2. (1) Which of four expressions give bba? New: three at once.
3. (1) αρχίζει με a. New: free after it. → a(a ∪ b)*
4. (2) άρτιο μήκος. New: a piece of two free letters. → ((a ∪ b)(a ∪ b))*
5. (2) αμέσως πριν από κάθε b υπάρχει a. New: the piece the other way. → (a ∪ ab)*
6. (2) τουλάχιστον ένα a και τουλάχιστον ένα b (7/2014). New: which comes first. → (a ∪ b)*ab(a ∪ b)* ∪ (a ∪ b)*ba(a ∪ b)*
7. (3) το πολύ ένα ba. New: groups that may be missing. → a*b*a*b*
8. (3) ούτε aa ούτε bb (9/2019). New: may begin and end with either. → (b ∪ ε)(ab)*(a ∪ ε)
9. (3) λέξεις του {a, b, c} που δεν έχουν και a και b (9/2023). New: three letters. → (a ∪ c)* ∪ (b ∪ c)*
10. (3) {a^nb^m | n + m ≥ 2} (6/2017). New: a sum. → aaa*b* ∪ aa*bb* ∪ a*bbb*
11. (3) ab ή ba, όχι και τα δύο (6/2021, 13:00). New: exactly one change. → aa*bb* ∪ bb*aa*
12. (4) ακριβώς ένα ab, with both directions written (6/2018). New: the whole answer. → b*aa*bb*a*
13. (4) ακριβώς μία φορά το aa. New: what may stand before and after. → (b ∪ ab)*aa(b ∪ ba)*
14. (4) ακριβώς δύο b και τουλάχιστον δύο a (9/2016). New: six cases, or two conditions and 14. → a*ba*ba* with two a in one or in two of the places
**From.** Skills: regex-match, regex-write, regex-tiles, letter-groups, regex-check. Volume `expressions` all. Game: Κάμπος, ο τηλέγραφος: b*a* (7/2020, 1α). Bank 1α. **Length.** 2.800.

## 12-guessing · Μη ντετερμινιστικά αυτόματα

**After.** Τρέχεις μια λέξη με όλους τους δρόμους μαζί. Φτιάχνεις ένα που μαντεύει, για «τρίτο από το τέλος» ή «περιέχει». Το κάνεις ντετερμινιστικό με τα σύνολα καταστάσεων.
**Exam.** Δεκτό στο 1α. Απαραίτητο στο 1β (κεφάλαιο 15). Στο θέμα 4: 6/2021 4δ. 19 από τις 24.
**Before.** 08, 09. 02: υποσύνολο.
**First sentence.** «Ως τώρα από κάθε κατάσταση έφευγε ακριβώς ένα βέλος για κάθε γράμμα, και δεν είχες ποτέ να διαλέξεις. Τώρα επιτρέπουμε δύο βέλη με το ίδιο γράμμα, ή κανένα.»

**Steps**
1. **Τελειώνει σε ab, με μια επιλογή.** A stays with a and b, with a also to B, B with b to C, C final. Two roads for aab: one gets lost, one arrives.
2. **Δέχεται, όταν πετυχαίνει ένας δρόμος.** Whole word read, and end in a final. − aba: reaches C with ab, one letter is left. For ΟΧΙ all roads must fail. «Μαντεύει» does not mean luck: for the same word the answer is always the same.
3. **Η γραφή.** Δ, a set of triples. M = (K, Σ, Δ, s, F). The steps with ⊢ for one road.
4. **Όλοι οι δρόμοι μαζί.** Light up every state where it may be (`many` of `tries.js`). {A}, {A, B}, {A, C}.
5. **Βέλος με ε.** Changes the state, reads nothing. + a* and then b* with one ε between two circles.
6. **Βέλος με ολόκληρη λέξη.** (A, ab, B): two letters in one step. − with a alone one does not pass half. To break it: a new state in the middle, not final, only for this arrow.
7. **Τι αξίζει να μαντέψεις.** «Το τρίτο γράμμα από το τέλος είναι a»: guess which a, then two letters more. 4 states.
8. **Τα υποσύνολα.** All subsets of {A, B, C}: eight, each new element doubles them. 2^K.
9. **Σε ντετερμινιστικό.** `recipe`: 1. Σπάσε βέλη με λέξεις. 2. Αρχή: όπου είσαι πριν διαβάσεις, μαζί με ό,τι πιάνεις με ε. 3. Για κάθε σύνολο που βγαίνει και κάθε γράμμα: πού μπορείς να είσαι μετά, πάλι με τα ε. 4. Σταμάτα όταν δεν βγαίνει καινούργιο. 5. Τελικά: όσα έχουν έστω μία τελική. Το ∅ είναι παγίδα. Table for step 1: three sets, not eight.
10. **Δέχονται τις ίδιες γλώσσες.** Taken from the course. What it costs: up to 2^n states. «Το τρίτο από το τέλος» needs 8: whoever forgets one of the last three letters is wrong soon. So n^2 is not always enough.

**Try.** After 2: which of four words are accepted `sort`. After 5: where may it be before the first letter? `finals` (mark circles). After 7: build «το δεύτερο από το τέλος είναι b» `automaton`. After 9: one box of the table `choice`.
**Solved.** (A) 6/2022, 1α, «και ab και ba», volume `guessing` p. 6. (B) A whole construction with an ε arrow, on the machine of step 5: A keeps a, (A, ε, B), B keeps b, final B. Start {A, B}. With a: {A, B}. With b: {B}. From {B} with a: ∅. Finals {A, B} and {B}. → a*b* with 3 states, one of them the trap.
**Mistakes.** «Ένας δρόμος χάθηκε, άρα ΟΧΙ.» «Με το ε διαβάζω ένα γράμμα.» «Δύο βέλη από την ίδια κατάσταση, άρα μη ντετερμινιστικό»: only with the same letter. «Τελικό είναι μόνο το σύνολο που όλες του είναι τελικές.» «Γράφω από την αρχή και τα οκτώ υποσύνολα.» «Για το ∅ δεν βάζω γραμμή.»
**Paper.** A nondeterministic one is a full answer to 1α. One writes what it guesses: «Μένει στην A ώσπου να μαντέψει ότι το επόμενο a είναι το τρίτο από το τέλος.» And the sentence for 1β: «Κάθε μη ντετερμινιστικό έχει ισοδύναμο ντετερμινιστικό, άρα η γλώσσα είναι κανονική.»
**Problems.**
1. (1) Write two roads for aabb on a given machine and say the answer. New: roads on paper.
2. (1) Which of three drawings are deterministic? New: missing arrow, ε, double letter.
3. (2) περιέχει abba, with 5 states. New: no falling back to think about.
4. (2) One state and two arrows for {ab, aab}*. Then break them. New: words on arrows. → 1, then 4 states
5. (2) αρχίζει με a και τελειώνει σε b, guessing the last b. New: a guess in the middle.
6. (3) Make deterministic: «τελειώνει σε ba». New: whole table on one’s own. → 3 sets
7. (3) Make deterministic a machine with two ε arrows. New: the start set.
8. (3) περιέχει aab ή τελειώνει σε ba. New: to guess which of two.
9. (3) Why has the deterministic one for «το τρίτο από το τέλος είναι a» at least 8 states? New: two words of length 3 that end in one state, and the letters that part them.
10. (3) Σ ή Λ: «με n καταστάσεις, το ντετερμινιστικό θέλει το πολύ n^2» (6/2021, 4δ). New: small n lie. → Λ, 6th from the end: 7 against 64
11. (4) υπάρχουν δύο a με άρτιο πλήθος γραμμάτων ανάμεσά τους (και κανένα). New: guess twice, count between. → 4 or 5 states, checked against (a ∪ b)*a((a ∪ b)(a ∪ b))*a(a ∪ b)*
**From.** Skills: set-of-sets, nfa-accepts, word-arrow, subset-construction. Volume `guessing` all. Game: Κάμπος, το σήμα εξόδου. Βουνό, η σκάλα (τρίτο από το τέλος). Bank 1α, 1β. **Length.** 3.000.

## 13-same · Έκφραση και αυτόματο είναι το ίδιο

**After.** Ξέρεις ότι για το «ναι» φτάνει το ένα από τα δύο, και διαλέγεις το πιο σύντομο. Από μια έκφραση φτιάχνεις αυτόματο με βέλη ε.
**Exam.** Πίσω από κάθε «κανονική»: 24 από τις 24. Μόνο του: 7/2014, 1β.
**Before.** 11, 12.
**First sentence.** «Στο 11 έγραψες το “δεν περιέχει aa” με μία γραμμή, και στο 09 θα το έκανες με τρεις κύκλους. Δεν είναι σύμπτωση: ό,τι γράφεται με έκφραση γίνεται και με αυτόματο, και το ανάποδο.»

**Steps**
1. **Το θεώρημα, και τι σου δίνει.** Μια γλώσσα έχει κανονική έκφραση αν και μόνο αν τη δέχεται πεπερασμένο αυτόματο. Two uses: to show «κανονική» one of them is enough. When you are told «η L είναι κανονική», you may say «έστω M» or «έστω ρ».
2. **Ένα γράμμα, το ∅ και το ε.** The three smallest machines.
3. **Ένωση.** A new start with two ε. Machines for {a} and {bb}. − one common start: a* and b* then accept ab.
4. **Παράθεση.** ε from each final of the first to the start of the second. The finals of the first stop being final. − left final: a alone is accepted.
5. **Αστέρι.** A new start that is final, ε to the old start, ε from the finals back. − only making the old start final: on a*b the word a is accepted.
6. **Ένα ολόκληρο.** (ab ∪ a)*, piece by piece, figure in four frames.
7. **Πεπερασμένες γλώσσες.** {ab, ba, bbb}: write the words with ∪. + {a^n | n ≤ 2026}. − «άπειρη, άρα όχι κανονική»: a*.
8. **Η άλλη κατεύθυνση.** From automaton to expression: taken from the course without proof, and never asked. One small example read by eye (two states). Said so.
9. **Πολλές εκφράσεις για μία γλώσσα.** aa ∪ bb, aa ∪ bb ∪ ∅, … infinitely many (7/2014).

**Try.** After 4: which word shows that the finals were left? `word`. After 6: the missing ε `arrow` (from to). After 7: is {w | |w| ≤ 3} regular, and why? `choice`.
**Solved.** 7/2014, 1β in our words. And (ab ∪ a)* run with aba: the road with its ε steps.
**Mistakes.** The four «−» above as sentences, and «έδωσα έκφραση, πρέπει να δώσω και αυτόματο».
**Paper.** «Η L έχει κανονική έκφραση, άρα είναι κανονική.» «Η L είναι πεπερασμένη, άρα είναι κανονική.» «Αφού η L είναι κανονική, υπάρχει ντετερμινιστικό πεπερασμένο αυτόματο M με L(M) = L.»
**Problems.**
1. (1) Which of five facts show «κανονική»? New: one is enough, «δοκίμασα» is not one.
2. (2) Join machines for ab ∪ ba with ε. New: by hand.
3. (2) The same for (a ∪ bb)*. New: a star over a union.
4. (2) Why is the language of all words with at most three letters regular, and how many words has it? New: no machine needed. → 15
5. (3) A star made wrong: find the word. New: to test a construction.
6. (3) Read an expression from a machine: A start, a stays, b to B, B a back to A, final A. New: all ways round. → (a ∪ ba)*
7. (3) Five expressions for a*, and the rule for infinitely many. New: ∅, ε, a ∪.
8. (4) Which language is (a(ba)*b)*? New: a star inside a star that shrinks. → (ab)*
**From.** Skills: automaton-join, regular-one-witness. Volumes `expressions` p. 1, `closure` p. 4. Game: Κάμπος, η αυλή με τις τέσσερις γραμμές. Bank 1α. **Length.** 1.600.

## 14-closure · Τι μένει κανονικό

**After.** Δείχνεις ότι μια γλώσσα είναι κανονική χωρίς να φτιάξεις αυτόματο: τη γράφεις με πράξεις πάνω σε κανονικές. Ξέρεις πότε επιτρέπεται να αλλάξεις τις τελικές.
**Exam.** 1β: 6/2024, 6/2022, 6/2021 15:00, 2/2012. Στο θέμα 4 σχεδόν πάντα. 18 από τις 24.
**Before.** 04 βήμα 5 (πράξεις), 08 πρόβλημα 7 (άλλες τελικές), 10 (ζευγάρια), 13.
**First sentence.** «Αν προσθέσεις δύο άρτιους, βγαίνει πάντα άρτιος. Για τις κανονικές γλώσσες ισχύει το ίδιο, με πέντε πράξεις.»

**Steps**
1. **Κλειστή ως προς.** + even numbers and addition. − odd numbers: 1 + 3. One pair that stays inside proves nothing.
2. **Ένωση, παράθεση, αστέρι.** From 13, with expressions in one line: ρ_1 ∪ ρ_2, ρ_1ρ_2, ρ_1*.
3. **Συμπλήρωμα.** Swap the finals of «περιέχει ab» (`flip` of `tries.js`). Why: both machines end in the same state, final in exactly one of them.
4. **Μόνο σε ντετερμινιστικό με όλα τα βέλη.** − a nondeterministic: a is accepted before and after. − a missing trap: ab is refused before and after.
5. **Τομή.** Two machines read together, boxes as in 10. Διαφορά: A − B = A ∩ B̅.
6. **Από λόγια σε πράξεις.** «έχει μέσα της λέξη της B»: Σ* ◦ B ◦ Σ*. «λέξεις της A που δεν έχουν μέσα τους λέξη της B»: A ∩ ¯{Σ*BΣ*}. − B̅ is «δεν είναι λέξη της B», another thing.
7. **Λίγες πράξεις, όχι άπειρες.** {ε} ∪ {ab} ∪ {aabb} ∪ …: every language is such a union. So «άπειρη ένωση» says nothing.
8. **Μόνο προς τη μία μεριά.** From the parts to the result. The other way comes in 18.

**Try.** After 3: finals of the complement `finals`. After 4: a word that both accept, before and after `word`. After 6: match four sentences with four formulas `sort`.
**Solved.** (A) The complement of {0^i1^j2^k | i, j, k ≥ 0} (6/2021, 15:00, 1β): machine for 0*1*2* with X, then the finals. (B) 6/2024, 1β from volume `closure` p. 6: L_2 out of L_1, the union, the intersection, with both directions of the equality.
**Mistakes.** «Αλλάζω τις τελικές σε όποιο αυτόματο έχω.» «Ξέχασα την παγίδα.» «Για δεν έχει μέσα της λέξη της B γράφω B̅.» «Η ένωση όλων αυτών είναι κανονική, γιατί κάθε μία είναι.» «Το δοκίμασα σε μία γλώσσα.»
**Paper.** «Η L = A ∩ ¯{Σ*BΣ*}. Οι A και B είναι κανονικές, η Σ* είναι κανονική, και οι κανονικές γλώσσες είναι κλειστές ως προς παράθεση, συμπλήρωμα και τομή. Άρα η L είναι κανονική.» Points: the equality, why it holds, which closures.
**Problems.**
1. (1) Swap the finals of a given machine and say both languages. New: said in words.
2. (1) «Είναι κλειστό;» for {0, 1} and +, words of even length and ◦, finite languages and ∪, finite languages and complement. New: other groups. → no, yes, yes, no
3. (2) δεν περιέχει aba, out of the machine of 09. New: reuse.
4. (2) Words of A of even length. New: a condition as a language. → A ∩ ((a ∪ b)(a ∪ b))*
5. (2) From a regular language all words of even length are taken away (9/2016, 4δ). New: «αφαιρώ» is −. → κανονική
6. (3) λέξεις της A που αρχίζουν με λέξη της B. New: Σ* on one side only. → A ∩ BΣ*
7. (3) όσες είναι στην A ή στη B, όχι και στις δύο. New: two complements. 
8. (3) Complement of a*b* ∪ b*a* (2/2012, 1β). New: an expression for it, from groups. → at least three groups: aa*bb*a(a ∪ b)* ∪ bb*aa*b(a ∪ b)*
9. (3) A nondeterministic machine for «το δεύτερο από το τέλος είναι a»: the complement. New: first 12, then swap. → 4 states
10. (3) «Βρες το λάθος» in a proof that every language is regular. New: infinite union.
11. (3) «Αν το συμπλήρωμα μιας κανονικής δεν είναι κανονική, τότε κάθε γλώσσα είναι πεπερασμένη.» New: 05 and closure together. → Σ
12. (4) A class holds all finite languages and is closed under ∪, ∩, complement. Must it be the regular ones? (6/2024, 4δ) New: another class that does it too. → no: finite or finite complement, a* is not in it
**From.** Skills: dfa-complement, regular-closure. Volume `closure` all. Game: Κάμπος, η διακλάδωση. Bank 1β, 4. **Length.** 2.400.

## 15-rewiring · Αλλάζω ένα αυτόματο που δεν μου έδωσαν

**After.** Παίρνεις «η L είναι κανονική» και μια καινούργια πράξη πάνω στις λέξεις της, και γράφεις καινούργιο αυτόματο για το αποτέλεσμα, χωρίς να ξέρεις ποια είναι η L.
**Exam.** 1β, 10 μονάδες: 6/2026 (άρτιες θέσεις), 9/2025 (ανάποδα). 6/2018 4δ, 9/2021 4(5). Όλες από το 2018.
**Before.** 08 (πεντάδα), 12 (ε, βέλη με λέξεις), 13 («έστω M»), 06 («έστω»).
**First sentence.** «Όταν λες “έστω x ένας αριθμός”, μιλάς για κάθε αριθμό χωρίς να διαλέξεις κανέναν. Εδώ κάνεις το ίδιο με ένα αυτόματο: “έστω M ένα αυτόματο για την L”.»

**Steps**
1. **Έστω M.** The five names are all one has. + «κάνω τελική κάθε κατάσταση από όπου φτάνεις σε τελική». − «κάνω τελική την τρίτη».
2. **Αλλάζω μόνο τις τελικές.** Αρχικά τμήματα: every state from which some final can be reached. Try on L = {ab}. − all states: with L = {a} the word b is accepted.
3. **Γυρίζω τα βέλη: Lᴿ.** L = {aab}, machine, all arrows turned, new start s′ with ε to the old finals, only final the old start. Why several starts are not allowed. A road walked backwards reads the word backwards.
4. **Αλλάζω τι διαβάζει κάθε βέλος.** Three rules in a table: σβήνεται κάθε a: το βέλος με a γίνεται ε. Μπαίνει b μετά από κάθε γράμμα: σ γίνεται σb. Μετράει μόνο κάθε δεύτερο γράμμα (6/2026): σ γίνεται aσ και bσ.
5. **Δύο αντίγραφα.** «Ακριβώς μία φορά»: σβήνω ακριβώς ένα a. (q, 1) «δεν έγινε», (q, 2) «έγινε», from the first to the second only at that moment. Start in 1, finals only in 2. − one copy: L = {aa} accepts ε too.
6. **Πώς διαλέγω.** `recipe`: 1. Κάνε την πράξη σε μια μικρή L. 2. Ρώτα τι αλλάζει: το τέλος, η φορά, αυτό που διαβάζεται, ή κάτι που γίνεται μία φορά. 3. Γράψε το M′ με τα ονόματα του M. 4. Τρέξε το στη μικρή L. 5. Γράψε τη σχέση των δύο δρόμων. 
7. **Η πρόταση που δεν πρέπει να λείπει.** «Κάθε δρόμος του M που διαβάζει τη x είναι δρόμος του M′ που διαβάζει …, και αντίστροφα.» Both directions: that nothing is missing and nothing is too much.

**Figure.** The machine of {aab} before and after, and the same with two copies one above the other.
**Try.** After 2: finals for the prefixes of a given machine `finals`. After 3: words of Lᴿ for L = {ab, bba} `set`. After 4: which rule for «γράψε ένα a πριν από κάθε b»? `choice`. After 5: which arrows from copy 1 to copy 2 for «σβήσε ακριβώς ένα γράμμα, όποιο θέλεις»? `choice`.
**Solved.** (A) 9/2025, 1β, Lᴿ, whole. (B) 6/2026, 1β, άρτιες θέσεις: thinking begins with reading the definition on L = {ab} (four words: aaab, aabb, baab, babb), then the double arrows, then the words of odd length.
**Mistakes.** «Αλλάζω αρχική με τελικές και αφήνω τα βέλη.» «Αφήνω δύο αρχικές.» «Σβήνονται τα a, άρα σβήνω τα βέλη με a.» «Διάβασα τον ορισμό σαν οι λέξεις της L με άρτιο μήκος.» «Ζωγράφισα ένα αυτόματο με τρεις καταστάσεις και δούλεψα πάνω του.» «Έγραψα την κατασκευή και μετά άρα είναι κανονική.»
**Paper.** The whole answer (B): Έστω M … · Φτιάχνω το M′ … · Σχέση … · Άρα L(M′) = … · «Κάθε μη ντετερμινιστικό έχει ισοδύναμο ντετερμινιστικό, άρα …». Points beside each: 1, 4, 3, 2 (our estimate).
**Problems.** Constructions checked by code on seven languages.
1. (1) Lᴿ, prefixes, and «σβήσε κάθε a» of L = {ab, baa}. New: only the definition.
2. (2) Lᴿ of a given machine of three states: write all triples. New: two arrows that become a choice.
3. (2) L′ = {w | wa ∈ L}. New: only the finals. → q with δ(q, a) ∈ F
4. (2) «Διπλασίασε κάθε γράμμα.» New: σ becomes σσ.
5. (3) «Σβήσε το πρώτο γράμμα.» New: a new start with ε behind the first arrows.
6. (3) Τελικά τμήματα των λέξεων της L. New: start in the middle, from every state one can reach.
7. (3) Η L_1ᴿ ◦ L_2ᴿ για κανονικές (9/2021). New: construction and closure together. → Σ
8. (3) «Κάνε ακριβώς ένα a b.» New: a copy, and an arrow that changes its letter.
9. (4) «Σβήσε ακριβώς ένα γράμμα, όποιο θέλεις» (6/2018, 4δ). New: whole answer.
10. (4) «Κράτα το πρώτο, το τρίτο, το πέμπτο γράμμα.» New: two copies that take turns, one of them reads nothing. → final in both
**From.** Skills: unknown-automaton, rewire-arrows, change-arrows, two-copies (writing: exam-regular-property, 19). Volume: none has it. Game: Κάμπος, το σήμα εξόδου: το τρένο βγαίνει ανάποδα (9/2025, 1β). Bank 1β. **Length.** 2.600.

## 16-nonregular · Γλώσσες που κανένα αυτόματο δεν δέχεται

**After.** Λες με δικά σου λόγια γιατί κανένα αυτόματο δεν δέχεται την {aⁿbⁿ | n ≥ 0}, και το γράφεις σαν απόδειξη. Κοιτάς μια γλώσσα και μαντεύεις σωστά αν φτάνει πεπερασμένη μνήμη. Δεν ξεγελιέσαι από δύο ίδιους εκθέτες.
**Exam.** 1β: 9/2019, 6/2019, 9/2020. Στο θέμα 4 κάθε χρόνο («η … δεν είναι κανονική»). 19 από τις 24.
**Before.** 08 βήμα 3 (θυμάται μόνο πού είναι), 10 (τι χωράει), 06 (άτοπο).
**First sentence.** «Στο 10 είδες ότι ένα αυτόματο δεν θυμάται πόσα a διάβασε. Εδώ είναι μια γλώσσα που ρωτάει ακριβώς αυτό.»

This chapter answers the user’s sentence of 24/12 («I would not have learned what one language that cannot be described by an automaton is like»). It is the one that has to be read with pleasure. No theorem in it, no lemma.

**Steps**
1. **Δοκίμασε να το φτιάξεις.** {a^nb^n | n ≥ 0}. A machine that is right for ab and aabb: figure, two rows. Give it aaabbb: ΟΧΙ. One circle more: then aaaabbbb. Live: the reader sets the number of circles, the page gives the word that beats it.
2. **Γιατί κάθε φορά.** Read a, aa, aaa, …: the machine moves from circle to circle, and the circles are counted. Somewhere two different numbers of a end in the same circle.
3. **Η αρχή του περιστερώνα.** 13 people, 12 months. n + 1 things in n places. − 12 people: not sure. One knows that, not where.
4. **Το μπέρδεμα.** Say aa and aaaaa end in the same state. From there it cannot tell them apart. Give both bb: the first word aabb must be ΝΑΙ, the second aaaaabb must be ΟΧΙ, and the machine says the same for both. Figure: two roads that join.
5. **Για κάθε μηχανή.** The proof, written: Έστω M με k καταστάσεις. Οι λέξεις ε, a, a^2, …, a^k είναι k + 1. Δύο από αυτές, a^i και a^j με i < j, τελειώνουν στην ίδια κατάσταση. Μετά το b^i, πάλι στην ίδια. Όμως a^ib^i ∈ L και a^jb^i ∉ L. Άτοπο. A complete proof, worth points in the exam as it is.
6. **Το ίδιο κόλπο αλλού.** Παλίνδρομα: a^i and a^j, then ba^i. Ταιριασμένες παρενθέσεις: (^i and (^j. Table «δύο αρχές, και η συνέχεια που τις χωρίζει».
7. **Τι χωράει και τι όχι.** Χωράει: τελευταία γράμματα, υπόλοιπο, αν φάνηκε κάτι, μέτρημα ως έναν σταθερό αριθμό. Δεν χωράει: πόσα ακριβώς, για να τα συγκρίνεις αργότερα. The question to oneself: «Αφού διαβάσω a^i, πρέπει να ξέρω το i;»
8. **Μοιάζει και δεν είναι.** {a^nwb^n | n ≥ 0, w ∈ {a, b}*}: with n = 0 every word is in (6/2019). − {a^nbwa^n}: the first b shows where the a end (9/2019). Same letters, two answers, side by side.
9. **Ίσα ab και ba.** Looks like counting two numbers, is regular: equal exactly when the first and the last letter are the same (9/2020, 9/2025).
10. **Μεγάλη δεν σημαίνει δύσκολη.** a*b* has every a^nb^n inside and is regular. Being inside, or having inside, says nothing.

**Try.** After 1: beat a machine with 6 circles `word`. After 4: a and aaa end in the same state. Which continuation shows the mistake for «ίσα a και b, σε όποια σειρά»? `word`. After 7: eight languages into «φτάνει» and «δεν φτάνει» `sort`. After 8: does 0110 belong to {0^nw1^n | n ≥ 0}? With which n? `choice`.
**Solved.** (A) {a^nwb^n} (6/2019, 1β): how one falls in the trap and climbs out, both directions of the equality with {a, b}*. (B) Palindromes over {a, b}, whole proof with step 5.
**Mistakes.** «Θέλει άπειρη μνήμη, άρα δεν είναι»: an idea, not a proof, and wrong for (A). «Βλέπω n δύο φορές, άρα δεν είναι.» «Η γλώσσα είναι άπειρη.» «Δοκίμασα και δεν βρήκα.» «Έχει μέσα της την {aⁿbⁿ}.» «Το αυτόματό μου δουλεύει ως το aaabbb.»
**Paper.** The proof of step 5 in seven lines. Beside it: which words, which continuation. «Στην εξέταση το ίδιο γράφεται και με το Θεώρημα Άντλησης, κεφάλαιο 17. Και τα δύο είναι πλήρη.»
**Problems.**
1. (1) 5 words, a machine with 4 states. What is certain? New: only the principle.
2. (1) A given machine of 5 states that claims {a^nb^n}. Find two words on which it errs, one it refuses and one it lets in. New: both ways to be wrong (the writer takes a machine that has both). `word`
3. (2) {a^nb^n | n ≤ 3}. New: a limit. → κανονική, πεπερασμένη
4. (2) {a^nb^m | n, m ≥ 0}, {a^nw | n ≥ 0, w ∈ {a, b}*}. New: exponents that compare nothing. → κανονικές
5. (2) Sort: #a άρτιο · #a = #b · τελειώνει σε aab · #a > 100 · #a > #b · |w| πολλαπλάσιο του 7. New: numbers that frighten. → ναι, όχι, ναι, ναι, όχι, ναι
6. (3) {a^nba^n | n ≥ 0}, whole proof (6/2019, 4γ). New: a letter in the middle.
7. (3) #a = #b in any order. New: the same proof, word for word.
8. (3) {w#w | w ∈ {0, 1}*}. New: not numbers but words are remembered; which beginnings?
9. (3) Ίσα ab και ba: expression, and why (9/2025, 4ε). New: a «ναι» that looks like «όχι». → ε ∪ a ∪ b ∪ a(a ∪ b)*a ∪ b(a ∪ b)*b
10. (3) {a^nb^{n+1}w | n ≥ 0, w ∈ {a, b}*} (9/2019, 4γ). New: free w at the end, does it swallow everything? → δεν είναι: a^i, a^j, then b^{i+1}
11. (3) {wuw | w, u ∈ {a, b}*} (9/2020, 1β). New: who chooses w. → όλες οι λέξεις, w = ε
12. (4) The same with w ≠ ε. New: now it counts. → δεν είναι: with a^nba^mb only m ≥ n stay
**From.** Skills: pigeonhole, finite-memory-enough, looks-like-counting. Volume `pumping` p. 1. Game: Κάμπος, το σιλό: η μηχανή που μετράει τα σακιά και την ξεγελάς (9/2019, 1β). Bank 1β, 4. **Length.** 2.600.

## 17-pumping · Το Θεώρημα Άντλησης

**After.** Λες τι λέει το θεώρημα και ποιος διαλέγει τι. Γράφεις ολόκληρη απόδειξη ότι μια γλώσσα δεν είναι κανονική, με σωστή λέξη και σωστό i. Κρίνεις γλώσσες με ένα γράμμα από τα μήκη τους.
**Exam.** 1β «όχι»: 9/2019, 7/2020, 9/2024. 1α: 9/2012. Θέμα 4: 6/2026 4ε. Σε 7 από τις 24, και όποτε πέφτει αξίζει 10 ως 15 μονάδες.
**Before.** 16 όλο. 05 βήμα 4 (πρώτα κάθε, μετά υπάρχει). 03 (κόβω λέξη).
**First sentence.** «Στο 16 δύο λέξεις κατέληξαν στην ίδια κατάσταση. Εδώ κοιτάμε μία μόνο λέξη, μεγάλη: μέσα της το αυτόματο περνάει δύο φορές από την ίδια κατάσταση, άρα κάνει κύκλο.»

**Steps**
1. **Ο κύκλος.** Machine q_0 —a→ q_1 —b→ q_2 —a→ q_1, word aba. Second time in q_1. Cut there: x = a, y = ba, z = ε. Take the circle not at all, twice, three times: a, ababa, abababa, all end in q_1.
2. **Πάντα υπάρχει κύκλος.** n states, n letters, n + 1 visits. It closes inside the first n letters: |xy| ≤ n. And y ≠ ε.
3. **Το θεώρημα.** With words, then as the exam writes it, then every sign. «Το λένε και λήμμα άντλησης.»
4. **Ποιος διαλέγει τι.** A game for two, table: n ο άλλος · w εγώ · x, y, z ο άλλος · i εγώ. It is the «για κάθε … υπάρχει» of 05.
5. **Διαλέγω λέξη.** With n in it. {a^mb^m}: + a^nb^n. − a^5b^5: n may be 100. − (ab)^n for equal numbers: y = ab stays inside for ever. The rule: the first n letters all the same.
6. **Τι ξέρω για το y.** |xy| ≤ n, so it lies in the first n letters, so y = a^r with 1 ≤ r ≤ n. − «έστω y = a».
7. **Διαλέγω i.** i = 0 takes away r, i = 2 adds r. {a^mb^k | m ≤ k}: with i = 0 it stays in, with 2 it leaves.
8. **Το γραπτό.** Seven lines, for {a^mb^m | m ≥ 0}.
9. **Δεν λέει ποτέ «ναι».** A language that passes and is not regular (homework 2014: one a, then equal b and c; otherwise free). For «ναι» one gives a machine.
10. **Ένα γράμμα: μήκη.** 2, 5, 8, 11: aa(aaa)*. 1, 2, 4, 8, 16: the gaps grow, one circle always adds the same. Proof for {a^m | m = 2^k, k ≥ 0}: 2^n < 2^n + r < 2^{n+1}, because r ≤ n < 2^n.

**Recipe.** Έστω κανονική, n ο αριθμός. Γράψε w με το n, και γιατί ανήκει. Γράψε y = a^r, και γιατί. Διάλεξε i. Γράψε τη νέα λέξη, και γιατί δεν ανήκει. Άτοπο.
**Figure.** The word aaabbb with a knife (`cutter`): y can be moved, i chosen, the counts below. A second one with (ab)^n where nothing helps.
**Try.** After 1: x, y, z for a given run `cut`. After 5: which of four words are good for «#a = #b»? `sort`. After 7: {a^mb^k | m > k}, w = a^{n+1}b^n: which i? `choice` → 0. After 8: fill the seven lines for {a^mb^{2m} | m ≥ 0} `gap`.
**Solved.** (A) {a^mb^m}, thinking and paper. (B) 9/2019, 1β, {a^mbwa^m | m ≥ 0, w ∈ {a, b}*}: w = a^nba^n, the first try i = 0 stays inside, i = 2 leaves. (C) the powers of 2.
**Mistakes.** «Παίρνω n = 3.» «Έστω y = a.» «Με i = 0 μένει μέσα, άρα δεν βγαίνει.» «Κόβω εγώ τη λέξη εκεί που με βολεύει.» «Ισχύει το θεώρημα, άρα είναι κανονική.» «Κάθε γλώσσα με ένα γράμμα είναι κανονική.» «Δεν έγραψα ότι |xy| ≤ n.»
**Paper.** The seven lines, with what each brings: υπόθεση και n, η λέξη και ότι ανήκει, το y με λόγο, το i, γιατί η νέα λέξη δεν ανήκει, συμπέρασμα.
**Problems.**
1. (1) x, y, z on a drawn machine for two words. New: the first circle that closes.
2. (1) xyⁱz for i = 0, 1, 2, 3 with x = a, y = ab, z = b. New: i = 1 changes nothing.
3. (2) Who chooses? Eight statements, right or wrong. New: the roles.
4. (2) {a^mb^{2m}}, whole. New: unequal but tied.
5. (2) Good word, bad word: for «#a = #b», «παλίνδρομα», {a^mb^k | m < k}. New: three languages at once.
6. (3) {a^mb^k | m > k}. New: i = 0.
7. (3) {a^mb^k | m < k}. New: i = 2, and which word stands closest to the edge.
8. (3) Παλίνδρομα with the theorem. New: a word that is a palindrome only because of its two ends. → a^nba^n
9. (3) {a^m | m = k^2}. New: n^2 < n^2 + r < (n + 1)^2.
10. (3) Σ ή Λ: μήκη Fibonacci: δεν είναι κανονική (6/2026, 4ε). New: gaps instead of a proof. → Σ
11. (4) {ww | w ∈ {a, b}*}. New: a word whose half can be seen. → a^nba^nb
12. (4) Κάθε λέξη 1^ky με y ∈ {0, 1}* και |y| = k (6/2021, 13:00, 4ε). New: i = 2 fails when r is even. → w = 1^n0^n, i = 0
13. (4) (a^mb^k)^r with the same m, k in every turn (9/2012, 1α). New: one block shows nothing, take two. → a^nba^nb
14. (4) A wrong proof with three mistakes. Find them. New: to correct like a corrector.
**From.** Skills: loop-gives-xyz, pumping-game, pumping-choose-word, pumping-choose-i, pumping-write-proof, fall-in-gap, one-letter-lengths. Volume `pumping` all but p. 6. Game: Κάμπος, στη βάση του περιστερώνα. Bank 1β. **Length.** 3.400.

## 18-not-always · «Είναι υποχρεωτικά κανονική;»

**After.** Δείχνεις ότι μια γλώσσα δεν είναι κανονική χωρίς άντληση, με μία τομή. Δίνεις αντιπαράδειγμα όταν η πρόταση λέει «πάντα». Ξέρεις πότε η απάντηση γυρίζει σε «ναι».
**Exam.** 1β «όχι»: 9/2024, 6/2021 13:00, 7/2020. «Ναι, γιατί δίνεται κάτι παραπάνω»: 9/2021. Θέμα 3: 9/2012. 11 από τις 24.
**Before.** 14 (κλειστότητα), 16 και 17 (η {aⁿbⁿ} δεν είναι κανονική), 05 (αντιπαράδειγμα).
**First sentence.** «Στο 14 πήγαινες από τα κομμάτια στο αποτέλεσμα. Τώρα έχεις μια γλώσσα που ξέρεις σίγουρα ότι δεν είναι κανονική, την {aⁿbⁿ}, και με αυτήν ελέγχεις και τον δρόμο προς τα πίσω.»

**Steps**
1. **Τομή αντί για άντληση.** E = ίσα a και b. If it were regular, so were E ∩ a*b* = {a^nb^n}. Άτοπο. Three lines. − «έχει μέσα της την {aⁿbⁿ}» is not enough: a*b* has it too.
2. **Άνισα: πρώτα το συμπλήρωμα.** {w | #a ≠ #b}: pumping gets stuck, the complement is E. (volume `pumping` p. 6)
3. **Ο δρόμος προς τα πίσω δεν ισχύει.** L and L ∪ K regular, and K? − Σ* and {a^nb^n}. The same for ∩ with ∅ and for ◦: L_1 ◦ L_2 regular, L_2 regular (7/2020): L_1 = {a^mb^m | m ≥ 0}, L_2 = Σ*, and why ε ∈ L_1 matters.
4. **Πότε γίνεται «ναι».** When also L ∩ K is known, or L is finite: K = ((L ∪ K) − L) ∪ (L ∩ K). − K = (L ∪ K) − L loses what is common.
5. **Πώς βρίσκω αντιπαράδειγμα.** `recipe`: 1. Κάνε την πράξη στις πιο απλές κανονικές: a*, (ab)*, a*b*, Σ*, ∅. 2. Δες αν βγήκε σύγκριση δύο πληθών. 3. Γράψε ακριβώς τι βγαίνει. 4. Δείξε ότι δεν είναι κανονική. Example: L_{perm} and (ab)* → all words with equal a and b.
6. **Όχι κανονικές που δίνουν κανονική.** {a^nb^n} ∪ its complement = Σ*. And with one letter: L ◦ L (9/2024) as a level 4 example: odd lengths and powers of 2.
7. **«Όχι υποχρεωτικά» δεν είναι «ποτέ».** With L = {ab} everything stays regular.

**Try.** After 1: which intersection for «#a = #b» in {a, b, c}*? `choice`. After 3: a pair for ∩ `choice`. After 5: words of L_{perm} for L = {aab} `set`.
**Solved.** (A) 6/2021, 13:00, 1β: L_{perm}, whole. (B) 9/2021, 1β: L finite, L ∪ K regular, and K? (yes) (C) 9/2024, 1β: L ◦ L, level 4, thinking in lengths: sums of two.
**Mistakes.** «Κλειστές ως προς την ένωση, άρα και η K.» «Η τομή βγήκε κανονική, άρα και η αρχική.» «Αντιπαράδειγμα που δεν έχει ό,τι δίνεται.» «Έδωσα την L και σταμάτησα.» «Άρα δεν είναι ποτέ κανονική.» «L ◦ L = {ww | w ∈ L}.»
**Paper.** The four sentences of 05, filled: L, γιατί έχει ό,τι δίνεται, τι βγαίνει ακριβώς (δύο κατευθύνσεις), γιατί δεν είναι κανονική.
**Problems.**
1. (1) Six arrows between «A κανονική», «B κανονική», «A ∪ B κανονική»: which hold? New: directions.
2. (2) #a = #b in {a, b, c}*. New: a letter that is free.
3. (2) Ταιριασμένες παρενθέσεις, with (*)*. New: signs as letters.
4. (2) A ∩ B κανονική, A κανονική. Και η B; New: smallest pair. → όχι, ∅
5. (3) L_1 ◦ L_2 and L_2 regular, L_1? (7/2020, 1β) New: whole answer.
6. (3) #a ≠ 2 · #b. New: complement, then intersection.
7. (3) «Σβήσε κάθε a.» If the result is regular, is L? New: 15 backwards. → όχι, {a^nb^n} gives b*
8. (3) Οι μη κανονικές γλώσσες: κλειστές ως προς ∪; ως προς συμπλήρωμα; (6/2017, 4δ) New: the class outside. → όχι, ναι
9. (3) Η R είναι άπειρη κανονική και η R ∩ L κανονική. Και η L; (9/2012, 3α) New: R must be infinite. → όχι, R = a*, L = {a^nb^n | n ≥ 1}
10. (4) L_1 ⊂ L ⊂ L_2, L_1 and L_2 not regular. Can L be? (homework 2014) New: a regular one between two. → ναι: {a^nb^n}, a*b*, a*b* ∪ {b^na^n}
11. (4) L_1 = μονά μήκη ή δυνάμεις του 2: prove both halves of (C) again without looking. New: to rebuild a proof.
**From.** Skills: nonregular-by-closure, closure-way-back, exam-not-always-regular, hide-in-lengths. Volumes `closure` p. 3, 5, `pumping` p. 6. Game: Κάμπος, το χαρτί του Τάσου. Bank 1β, 4. **Length.** 2.400.

## 19-question-1 · Το 1α και το 1β ολόκληρα

**After.** Γράφεις ένα 1α σε 15 λεπτά και ένα 1β σε άλλα 15, και τα διορθώνεις μόνος σου όπως ο διορθωτής.
**Exam.** 25 μονάδες.
**Before.** 08 ως 18.
**First sentence.** «Ξέρεις τώρα όλα τα εργαλεία του θέματος 1. Αυτό το κεφάλαιο έχει μόνο ένα καινούργιο πράγμα: με ποια σειρά τα πιάνεις όταν έχεις μπροστά σου το φύλλο.»

**Steps**
1. **Τα πρώτα τρία λεπτά.** Διάβασε τον ορισμό φωναχτά. Γράψε όλες τις λέξεις ως μήκος 3 και χώρισέ τες. Δες την ε. Πες τη γλώσσα με μια πιο απλή πρόταση.
2. **Αυτόματο ή έκφραση;** Table: «περιέχει, δεν περιέχει, τελειώνει» → αυτόματο. «κάθε a έχει δίπλα του» → κομμάτια, έκφραση. «ακριβώς μία φορά», εκθέτες → ομάδες, έκφραση. «πλήθος», «και τα δύο» → αυτόματο με ζευγάρια. «όχι» → 16, 17.
3. **1α, από την αρχή ως το τέλος.** «ακριβώς μία φορά το ab και μία το ba» (9/2024 and 9/2025, the same): words to length 3 (aba, bab), groups, three groups, aa*bb*aa* ∪ bb*aa*bb*, both directions. Beside it the machine with 8 states: longer, also right.
4. **1β: τρεις ερωτήσεις.** Είναι συγκεκριμένη γλώσσα ή «για κάθε L»; Αν για κάθε L: γράφεται με πράξεις (14); αλλάζει κάθε λέξη με τον ίδιο τρόπο (15); ή βγαίνει σύγκριση, οπότε αντιπαράδειγμα (18); Three short questions side by side, only the decision: {w ∈ L | |w| πολλαπλάσιο του 3} · «γράψε ένα b στο τέλος κάθε λέξης» · {ww | w ∈ L}.
5. **Πώς διορθώνεται.** Sheet with points (ours): 1α απάντηση 2, αυτόματο ή έκφραση 8, γιατί 5. 1β απάντηση 1, κατασκευή ή αντιπαράδειγμα 5, απόδειξη 4. Λάθος «ναι/όχι»: 0, whatever follows.
6. **Όταν κολλάς.** What still brings points: a right automaton without the reason, a right idea named, a machine with one arrow wrong. And what brings none: «έχει πεπερασμένη μνήμη».

**Try.** After 2: six languages to four tools `sort`. After 4: six 1β to three roads `sort`.
**Solved.** Step 3 whole. And one 1β «ναι» that uses two tools: {w ∈ L | wᴿ ∈ L} = L ∩ Lᴿ.
**Mistakes.** Seven answers of readers with red pencil: right automaton without a word, expression with one direction, 1β with an example instead of a proof, «όχι» without a counterexample.
**Paper.** Two whole pages as they would be handed in.
**Problems.** All as in the exam, with the sheet of points to tick.
1. (3) 1α: δίπλα σε κάθε a υπάρχει b (η γλώσσα του 04). New: the b may serve two a. → (b ∪ ab ∪ ba ∪ aba)*, without aba the word aba is lost
2. (3) 1α: δεν περιέχει ούτε aba ούτε bab. New: two forbidden things. → 6 states
3. (3) 1α: {a^nb^m | n · m άρτιος} (6/2021, 2α). New: a product in the exponents. → (aa)*b* ∪ a*(bb)*
4. (3) 1α: μήκος πολλαπλάσιο του 3 και δεν περιέχει aa. New: two machines of 09 and 10 at once. → 7 with X
5. (4) 1α: το πολύ τρεις ομάδες. New: say it first with groups. → a*b*a* ∪ b*a*b*
6. (3) 1β: {xy | x ∈ L, y ∉ L} (9/2007). New: read, then one line. → L ◦ L̅
7. (4) 1β: {w#w | w ∈ L}. New: which L makes it fail. → όχι, L = a*
8. (4) 1β: οι λέξεις της L όπου αλλάζω το πρώτο a σε b (όσες δεν έχουν a μένουν). New: «πρώτο» needs two copies and a condition.
9. (4) 1β: Η L είναι κανονική και η K πεπερασμένη. Είναι κανονική η L − K; Αν η L − K είναι κανονική και η K πεπερασμένη, είναι και η L; New: forwards and backwards. → ναι, ναι
10. (4) A whole question 1 (1α and 1β) from the bank that he has not seen, in 30 minutes.
**From.** Skills: exam-regular-answer, exam-regular-property. Game: τα διόδια (6/2026, 1α), Κάμπος, Αμφιθέατρο. Bank 1α, 1β. **Length.** 2.200, and two pages of paper.
