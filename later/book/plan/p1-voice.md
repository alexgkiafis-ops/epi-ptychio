# The plan of the book of K25

25/12/2026. One mind for all chapters. Whoever writes a chapter reads: `brief.md`, sections 1 and 2 of this file completely, his own chapter in section 3, and the two lines «Before» and «First sentence» of the chapter after his. Nothing else has to be agreed with anybody.

**What is binding, in this order:** the signs and terms of section 2 (nobody uses one before its chapter), the voice of section 1, the examples of section 3 (each belongs to one chapter), the answers written in this file. Every expression, automaton, grammar, stack machine and word equation in it was compared with its language by code (`plan-notes/checks/*.mjs`, up to 7 to 11 letters). Whoever changes one checks it again.

**What is free:** the sentences. This plan gives the steps, not the text. Where a sentence is in Greek and in quotes it may be used as it is.

**Where to look:**

| What | Where |
|---|---|
| The skill: formal wording, traps, symbols (checked, our words) | `src/courses/k25/skills/*.js`, by id. Short form: `plan-notes/dump/<part>.txt` |
| The mistakes that were really made, question by question | `plan-notes/dump/mistakes-late.txt` (2020 to 2026), `mistakes-early.txt` (2012 to 2019) |
| A whole solution of every past question | `material/exams/solutions/*.md` (ours, but it stays out of git: say it again in other words) |
| The small volume with the page that already works | `src/courses/k25/books/*.js` |
| Problems with solutions | `bank/`, by question of the exam |
| What is wrong in the slides | `docs/material.md`, «Λάθη» |

---

# 1. The voice

A friend who is good at it, sits beside you, and has time. He speaks to one person. He does not teach a class, he does not write a textbook, he does not cheer.

## Ten rules

**1. Μιλάς σε έναν, στον ενικό, και του λες τι να κάνει τώρα.**
- Ναι: «Γράψε την abb και κοίτα σε ποια κατάσταση είσαι όταν τελειώσουν τα γράμματα.»
- Όχι: «Εξετάζεται η κατάσταση στην οποία καταλήγει ο υπολογισμός για την είσοδο abb.»

**2. Μία πρόταση λέει ένα πράγμα.** Ως είκοσι λέξεις. Αν έχει δύο «που», γίνεται δύο προτάσεις.
- Ναι: «Το αυτόματο έχει τρεις καταστάσεις. Η τρίτη είναι παγίδα.»
- Όχι: «Το αυτόματο, που έχει τρεις καταστάσεις, από τις οποίες η τρίτη, που είναι παγίδα, δεν είναι τελική, δέχεται την L.»

**3. Πρώτα το παράδειγμα, μετά ο κανόνας, και δίπλα ένα που δεν ισχύει.**
- Ναι: «Η abba διαβάζεται ίδια από το τέλος. Η abab όχι. Όσες διαβάζονται ίδιες λέγονται παλίνδρομα.»
- Όχι: «Παλίνδρομο λέγεται κάθε w με w = wᴿ. Παράδειγμα: η abba.»

**4. Κάθε σημάδι διαβάζεται με λόγια την πρώτη φορά, και με λόγια ξαναγράφεται μόλις η πρόταση έχει πάνω από τρία σημάδια.**
- Ναι: «Το q ∈ F το διαβάζεις: η q είναι μία από τις τελικές.»
- Όχι: «Αν (s, w) ⊢* (q, ε) με q ∈ F, τότε w ∈ L(M).» (μόνο του, χωρίς λόγια δίπλα)

**5. Δεν λες ποτέ ότι κάτι είναι εύκολο, και δεν κρύβεις τον λόγο πίσω από μια λέξη.** Δεν γράφονται πουθενά: «προφανώς», «απλώς», «εύκολα βλέπουμε», «τετριμμένο», «είναι γνωστό», «όπως ξέρουμε όλοι», «αρκεί να παρατηρήσουμε».
- Ναι: «Το y έχει μόνο a, γιατί τα πρώτα n γράμματα είναι όλα a.»
- Όχι: «Προφανώς το y έχει μόνο a.»

**6. Κάθε «άρα» έχει το «γιατί» του κολλητά του.**
- Ναι: «Η R έχει κανονική έκφραση, άρα είναι κανονική.»
- Όχι: «Η R είναι κανονική, άρα τελειώσαμε.»

**7. Το πράγμα λέγεται με το όνομά του. Καμία μεταφορά που πρέπει να τη μεταφράσεις.** Μια σύγκριση με κάτι καθημερινό επιτρέπεται όταν είναι κυριολεκτικά ίδια δουλειά (στοίβα με πιάτα, δεκατρείς άνθρωποι και δώδεκα μήνες), και μετά ξαναλέγεται με το όνομα.
- Ναι: «Η παγίδα δεν είναι τελική, και κάθε βέλος της γυρίζει στην ίδια.»
- Όχι: «Η παγίδα είναι μια μαύρη τρύπα που καταπίνει τις λέξεις.»

**8. Το λάθος το δείχνει μια λέξη, όχι ένας χαρακτηρισμός.** Δεν γράφονται: «κλασικό λάθος», «λάθος αρχαρίων», «πολλοί μπερδεύονται», «προσοχή!».
- Ναι: «Η a*b* βγάζει και την aab, που έχει δύο a και ένα b. Άρα δεν κάνει για την {aⁿbⁿ | n ≥ 0}.»
- Όχι: «Κλασικό λάθος είναι να γράψεις a*b*.»

**9. Ένα πράγμα έχει ένα όνομα σε όλο το βιβλίο** (κεφάλαιο 2). Δεν το αλλάζουμε για να μη γίνεται επανάληψη.
- Ναι: «Το βέλος με a πάει στη B. Το βέλος με b γυρίζει στην A.»
- Όχι: «Η μετάβαση με a πάει στη B, ενώ η ακμή με b επιστρέφει στην A.»

**10. Λες τι δεν αποδεικνύεις, και τι γράφεις γι’ αυτό στην εξέταση.**
- Ναι: «Αυτό το παίρνουμε από το μάθημα χωρίς απόδειξη. Στο γραπτό γράφεις: “κάθε μη ντετερμινιστικό έχει ισοδύναμο ντετερμινιστικό”.»
- Όχι: «Αποδεικνύεται ότι κάθε μη ντετερμινιστικό έχει ισοδύναμο ντετερμινιστικό.»

**Και πέντε μικρά.** Κανένα θαυμαστικό και κανένα emoji. Καμία μεγάλη παύλα: δύο προτάσεις ή κόμμα. Οι αριθμοί ως το δώδεκα με γράμματα όταν μετράνε πράγματα («τρεις καταστάσεις»), με ψηφία μέσα σε πράξεις. Η εξέταση γράφεται «Ιούνιος 2026, 1α». Το αστείο επιτρέπεται μόνο για το φύλλο, το σύμπαν ή τον συγγραφέα, ποτέ για όποιον διαβάζει, και το πολύ ένα στο κεφάλαιο.

## How a definition is given (`def`)

Three layers, always in this order:

1. **Με λόγια**, πάνω στο παράδειγμα που μόλις είδε: μία ή δύο προτάσεις.
2. **Όπως το γράφει η εξέταση**, μία γραμμή με τα σημάδια.
3. **Κάθε σημάδι** αυτής της γραμμής σε δική του γραμμή: το σημάδι, πώς διαβάζεται, τι είναι στο παράδειγμα.

Model (chapter 08):
> Τελική λέγεται μια κατάσταση όπου, αν τελειώσει η λέξη, η απάντηση είναι ΝΑΙ. Το πορτάκι έχει μία, την B.
> *Η εξέταση το γράφει:* F ⊆ K, εδώ F = {B}.
> **F**: το σύνολο των τελικών. **⊆ K**: είναι μερικές από τις καταστάσεις, μπορεί όλες, μπορεί καμία. **{B}**: με άγκιστρα, γιατί το F είναι σύνολο, ακόμα κι όταν έχει μία.

A definition never holds a word that has not been explained. After it come one that is and one that is not, side by side (`example` / `counter`).

## How a proof is given

First as thinking, then as paper. Never only the second.

- In `solved` the thinking has these four small headings, in this order, and only those that are needed: **Κοιτάω πρώτα** · **Δοκιμάζω** · **Εδώ κολλάει** · **Γράφω**. The third is not left out of a hard one: the reader sees a wrong road and how one notices.
- In `paper` stands the text that brings all points: whole sentences, no thinking, no «εμείς». Every sentence has its reason. The last sentence repeats what was asked.
- A proof about «κάθε L» begins with «Έστω» and never names a concrete language. A «όχι πάντα» begins with one concrete language and proves three things: it has what was given, this comes out, that has not what was asked.
- Where a step is taken from the course without proof, one says so with rule 10.

## How a mistake is told (`mistake`)

1. Τίτλος: η λάθος πρόταση, σε εισαγωγικά, όπως θα την έλεγε ο ίδιος: «Η ε δεν γίνεται ποτέ δεκτή.»
2. Η λέξη, το αυτόματο ή ο αριθμός που τη διαψεύδει.
3. Τι ισχύει, σε μία πρόταση.
4. Αν έχει λόγο, γιατί μοιάζει σωστή: μία πρόταση. («Στην {aⁿbⁿ} πράγματι χρειάζεται μέτρημα. Εδώ όχι.»)

## The order inside a chapter

`head` → πρώτη παράγραφος από κάτι που μόλις κατάλαβε → βήματα (`text`, `def`, `example`/`counter`, `draw`, ένα `try` κάθε δύο ή τρία βήματα) → `recipe`, αν έχει, με το παράδειγμά της → `solved` → `mistake` (όλα μαζί, τέσσερα ως έξι) → `paper` → `game` → `problem`.

- One new thing in each step. A step is 80 to 250 words. If it needs more, it is two steps.
- Every h2 can stand as a link: «Πώς τρέχει μια λέξη», not «Λειτουργία».
- A `try` never asks for something that comes later. It is done in one minute.
- A `recipe` has at most six lines, each begins with a verb.
- Levels of problems: **1** zέσταμα, μόνο ό,τι μόλις διάβασε. **2** ένα βήμα δικό του. **3** δύο ιδέες μαζί, κομμάτι θέματος. **4** ολόκληρο ερώτημα εξέτασης ή πιο δύσκολο.
- Every problem has: εκφώνηση, δύο ή τρεις υποδείξεις (η πρώτη λέει πού να κοιτάξει, όχι τι να γράψει), ολόκληρη λύση, και «Τι θέλει να δει ο διορθωτής» (points that one can tick).

## Conventions that make thirty hands look like one

| Θέμα | Έτσι |
|---|---|
| Αλφάβητο | {a, b}. Το {0, 1} μόνο για αριθμούς, για το # και όπου το έχει το μάθημα. Τρίτο γράμμα το c, τέταρτο το d |
| Καταστάσεις | Στα σχέδια A, B, C, … και δίπλα σε καθεμία μια μικρή σημείωση με ό,τι θυμάται. Στη θεωρία και στα θεωρήματα q_0, q_1, … Μια νέα αρχική λέγεται s′. Η παγίδα λέγεται X |
| Απάντηση μηχανής | ΝΑΙ και ΟΧΙ με κεφαλαία |
| Μη τερματικά | S αρχικό. A, B, C: πολλά ίδια γράμματα (A → aA \| ε). X, Y, Z: ένα κομμάτι της λέξης, συνήθως ζευγάρια. T: η μέση. D: ένα οποιοδήποτε γράμμα. U: οποιαδήποτε λέξη |
| Εκθέτες | Στο Θεώρημα Άντλησης το n είναι του θεωρήματος, άρα η γλώσσα γράφεται με m ή k: {a^mb^m \| m ≥ 0} |
| Μηχανές | M: αυτή που δίνεται. M′: αυτή που φτιάχνουμε. M_w: η βοηθητική των αναγωγών |
| Έκφραση | Το ε επιτρέπεται, και μία φορά λέμε ότι οι διαφάνειες γράφουν ∅* |
| Βγάζει / παράγει / δέχεται | Μια έκφραση **βγάζει** λέξεις. Μια γραμματική **παράγει** λέξεις. Μια μηχανή **δέχεται** λέξεις |
| Σχέδιο | Το σχέδιο και ο πίνακας των βελών είναι πάντα και τα δύο εκεί: ο πίνακας κάτω από το σχέδιο, κλειστός στο κινητό |
