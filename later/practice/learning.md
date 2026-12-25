# Παραγγελίες: practice in the world, from the side of the learning

One of several proposals for the same mechanic. This one decides everything from the teacher's side: which problem after which, what a mistake says, when help comes, how a hard thing is cut into minutes, how the last one equals the paper. Prose in English, every word the player reads in Greek, as it would go into a script (at most 14 words a line; `limits.py` finds no long line). Names of people are trades here: the hand that writes the story gives them names and better lines.

**Checked with the project's own theory code** (`check/ten.mjs`, `check/duel.mjs`, `check/reset.mjs`, `check/sizes.mjs`, `check/hands.mjs`, run with `timeout 300 tools/cap.sh node …`): every answer of chapter 16 is right for its language on all words up to 8 to 10 letters, and every wrong answer fails first on exactly the word written there. **Not checked:** nothing here was played. All seconds are estimates from the walking speed (4.6 m/s), the distance between circles (4.4 m) and the pictures of the Κάμπος.

## 1. The heart

1. In each region one floor is wiped and used again: three people of the place bring orders, each order is one whole problem of the exam's kind that he builds from nothing with his own hands, and none is ever needed to go on.
2. **Every machine is judged by one word.** When his machine is wrong, the shortest word on which it fails walks over his own machine before everybody. When a machine of the Tower is wrong, he walks that word himself.
3. Each of the three people is one kind of exam question and goes five steps with him, from «βρες τη λέξη» to «άδειο δάπεδο, χωρίς δοκιμή, όπως στο χαρτί». At the counter stands whoever has the kind he missed or the exam asks most, never the same one twice in a row.
4. Help is three things in a fixed order, and it comes by itself: **the word, the place, the piece.** After the third miss a smaller order for the gap behind it comes to the counter, and his half-built machine waits as he left it.
5. Every order leaves one small thing in the place for good, and the last step of each kind is a real past exam question, so the last order of a region is the exam on paper and fills its cell on the page «Πρόοδος».

Sentence 2 is also the story. Every spine in `spine/` has the Director say «γίνεται» and the player answer with the one word on which it fails. The orders are that move forty times in small, and the end of the game (the machine D, fed its own ribbon) is the same move on the machine that answers everything.

What it is not: no list, no card, no number of points over a head, no timer, no order that blocks a road, no question with answers to pick. The old lanterns asked and he chose. Here somebody wants a thing, he builds it, and the world tries it out.

## 2. The floor, the three people, the order

**One floor in each region, all of them already built.**

| Region | The floor | What lies on it | Code |
|---|---|---|---|
| Χωριό | The floor of grandma's workshop on the square, free after the paper of Στάθης | Six sunken circles, a post with ΝΑΙ and ΟΧΙ | `land/discs.js` |
| Κάμπος | The fifth line of the yard with the telegraph, and beside it the drawing of the signal | Rails that grow out of what he writes. Six circles | `land/rails.js`, `discs.js`, `many.js` |
| Βουνό | The ground of Δέσπω with the board of the crane | A board with rules, eight stones in a row | `land/slab.js`, `rules.js` |
| Οροπέδιο | The strip of Παύλος in the yard of the Archive | A tape one walks on, a board with lines and plates | `land/strip.js`, `bench.js` |
| Πύργος | The desk of requests on the last landing | A bench with plates, a board with two columns | `land/bench.js`, `twin.js` |

Six circles are enough: of the fourteen 1(α) since 2018 that we have, eleven need 3 to 6 circles (`check/sizes.mjs`). The other three (6/2024, and the one that was asked twice, 9/2024 and 9/2025) need eight, and are orders for an expression. That is itself something to learn: when the drawing gets big, write the expression.

**Three people, and each is a kind of question.** They are the only ones who ever bring orders there. Each has one thing of his own in the place that changes with every order (five states), and **one fixed meaning for a and b**, painted at the foot of the floor whenever it is his order. (The scout of the Κάμπος counted a and b changing meaning five times on the way. Here a meaning belongs to a person and stays.)

| Region | Who | Kind, as the player comes to know it | In the exam | His thing |
|---|---|---|---|---|
| Χωριό | Η ψαρού. a: κασόνι ψάρια, b: πάγος | **Τι έρχεται μετά από τι:** after every a a b, never aa, ends in ab | 1(α): 7 of the 14 papers since 2018 | Her stall on the pier |
| | Ο βαρκάρης. a: επιβάτης, b: κασόνι | **Μέτρημα:** at most two, even, a multiple of three | 1(α): 1 of 14 since 2018, 5 of the 9 before. 1(β): 9/2023 | The village boat |
| | Η καφετζού. a: καφές, b: γλυκό | **Δύο πράγματα μαζί:** both, one but not the other | 1(α): 6 of 14 | The café |
| Κάμπος | Ο μηχανοδηγός | **Γράψε ποια τρένα περνάνε:** an expression | 1(α): all 14 can be answered so | The board of departures |
| (a: φορτίο, | Η φύλακας των γραμμών | **Άλλαξε ένα σχέδιο που δεν ξέρεις:** the opposite, backwards, both | 1(β): 5 of 14 | The hut at the switch |
| b: επιβάτες) | Ο θεριστής | **Γίνεται με κύκλους;** looks like counting and is not, or is | 1(β): 9 of 14 | His field beside the station: one more strip reaped and stacked |
| Βουνό | Η Δέσπω | **Γράψε τους κανόνες:** pair, pieces, middle, row, or | 2(α): 12 of 14 | Stone benches with a view, one in each region |
| | Ο Μήτσος | **Οι λέξεις της L που …:** name R, write it, three sentences | 2(β): 4, 45 points | The cabins of the cable car |
| | Ένας λατόμος | **Γίνεται με ζευγάρια;** pairs side by side or inside, never across | 2(β), and a Σ/Λ in nearly every paper | The crane's lamp |
| Οροπέδιο | Ο Παύλος | **Γίνε η μηχανή, γράψε τη γραμμή της** | base of 3 | The shelves of the Archive |
| | Η Ξένια | **Απαντάει πάντα, ή μόνο στο ναι;** | 3: the first line of every answer | The lamps of the road |
| | Η αρχειοφύλακας | **Χωράνε σε μια λίστα;** | 4: two a paper | The catalogue |
| Πύργος | Three of the queue at a time | **Φτιάξε τη βοηθητική μηχανή:** a question about a machine, about a grammar, a claim about languages | 3: 9, 5 and 6 papers | They go home, and the queue gets shorter |

**An order is plain data** (`practice/orders.js`, new), and it is the same problem as in the book's bank: one bank, two readers.

```
{ id, region, who, kind, step: 1…5, asked: '2018-06 1α' | null,
  language: 'bAfterA',                      id in src/theory/languages.js (157 there, each with has(), most with regex, machine or grammar), or has: w => …
  asks: 'Έχει κάθε κασόνι τον πάγο του;',    the board over ΝΑΙ and ΟΧΙ          letters: { a: 'κασόνι ψάρια', b: 'πάγος' }
  says: { wish, again, thanks },            one line each                       want, why: the card of the goal
  answer: { as: 'automaton' | 'expression' | 'grammar' | 'word' | 'duel' | 'plates' | 'table' | 'proof', … one that is right },
  pieces: […],                              step 2: what lies ready, with pieces that do not belong
  traps: [{ made, word, gap, sign, says }], the wrong answers that are really given: what was built, the word it fails on, the skill behind it
  tells: word => 'Το πρώτο κασόνι έμεινε χωρίς πάγο.',     why this word is in or out, in the words of the person
  small: { skill, level },                  the small order when a gap shows (chapter 7)
  change: { thing, to }, skills: […] }
```

**Five steps with each person.** What the code calls `step`:

| | Step | What he does | Δοκιμή | Time | `hard` |
|---|---|---|---|---|---|
| 1 | **Βρες τη λέξη** | They bought a machine of the Tower. He walks over it, every arrow he takes writes its letter, and he finds a word on which it answers wrong (as at the silo of the Κάμπος, `floor.walk(null)`) | the lamp answers each word he walks | 0:40 | 1 |
| 2 | **Με έτοιμα κομμάτια** | He builds the right one from pieces that say what they are (circles with a sentence, whole rules, parts of an expression). Some do not belong | names the word | 1:15 | 1 |
| 3 | **Από άδειο δάπεδο** | Everything himself: circles q_0 q_1 …, arrows, double circles. The first circle he puts takes the >, and he may move it | names the word | 2:00 | 1 |
| 4 | **Άλλη μία από άδειο** | Another language of the kind, chosen so that the mistake he made at 3 would show again | names the word | 2:00 | 1 |
| 5 | **Χαρτί με σφραγίδα** | A past exam question on stamped paper. No Δοκιμή. He may try words of his own, hands it in once, and it is right or not | none | 3:30 | 2 |

The order is that of every good lesson on a method: judge somebody else's work, complete, do, do again, do as in the exam. Step 1 comes first for a reason of its own: finding where a machine fails is easier than building one, and it makes him read the language before he draws. Each machine of the Tower **is** the wrong answer students give most to that question (chapter 16, order 1), so he has seen the trap fall on somebody else before he can walk into it.

## 3. One minute of play, three times

Keyboard, from the moment he presses E beside the person. With a finger every «E at …» is one touch on the thing itself.

### An automaton: order 3, η ψαρού, step 3

| s | He | The world |
|---|---|---|
| 0 | E at η ψαρού | «Μετά από κάθε κασόνι ψάρια θέλω αμέσως πάγο.» Under it: «Το παίρνω» · «Έχεις κάτι πιο δύσκολο;» · «Άλλη φορά» |
| 2 | E: «Το παίρνω» | Sand runs over the floor (`d.flip()`), six sunken places. The post writes «Έχει κάθε κασόνι τον πάγο του;», under the lamps `L = {w ∈ {a,b}* \| αμέσως μετά από κάθε a υπάρχει b}`, at the foot «a: κασόνι ψάρια · b: πάγος». The camera goes up (`game.frame(d.frame)`). Goal: «Βάλε τον πρώτο κύκλο» |
| 4 | E on a place | q_0 comes up and takes the > by itself. Goal: «Βάλε τα βέλη: 0 από 2, ή βάλε κι άλλον κύκλο» |
| 6 | E at the socket a of q_0 | Strip: «Ήρθε κασόνι. Αλλάζει κάτι για τα επόμενα;» |
| 9 | E on an empty place | «Βάλε το σε καινούργιο κύκλο»: q_1 comes up, the arrow lies |
| 13 | b of q_0 onto q_0 | A loop |
| 18 | b of q_1 onto q_0 | |
| 24 | a of q_1 onto q_1 | The mistake most people make: «κι άλλο κασόνι, ακόμα περιμένει» |
| 28 | E in the middle of q_0 | Second ring. Goal: «Τράβα τη Δοκιμή» |
| 30 | R | The lantern stands on q_0 and reads **aab**, letter by letter, each arrow lights and sounds. It ends on q_0, ΝΑΙ lights. Η ψαρού and grandma look at it. The word hangs beside the lamps |
| 35 | | Η ψαρού: «Στο aab είπε ΝΑΙ. Το πρώτο κασόνι έμεινε χωρίς πάγο.» |
| 37 | E | Goal: «Διόρθωσε τη μηχανή: η aab θέλει ΟΧΙ». Everything he built lies there |
| 40 | E on the plate of the loop, E on an empty place | q_2 comes up |
| 46 | a and b of q_2 onto q_2 | |
| 53 | R | The lantern reads aab first, the word that caught it: ΟΧΙ. Then abab: ΝΑΙ. A brass sound |
| 57 | | «Έτσι μπράβο. Ανοίγω τον πάγκο μου στον μόλο.» On the pier the awning of her stall goes up |
| 60 | E | Ο βαρκάρης is already walking to the counter |

### An expression: order 5, ο μηχανοδηγός, step 3

| s | He | The world |
|---|---|---|
| 0 | E at ο μηχανοδηγός | «Μετά από κάθε φορτίο θέλω αμέσως δύο βαγόνια επιβάτες, ή και παραπάνω.» |
| 2 | «Το παίρνω» | The board over the fifth line is wiped, the old rails sink. The ribbon of the telegraph: `L = {w \| αμέσως μετά από κάθε a υπάρχουν τουλάχιστον δύο b}`. Panel: `a b ∪ * ( ) ε ⌫` and «Στείλε». Goal: «Γράψε ποια τρένα περνάνε» |
| 4 to 22 | `( a b b ) * b *`, eight keys | **The rails grow while he writes** (`rails.set(tree)` whenever what stands there can be read): a straight with the plates a, b, b, the curve that goes back over it, then one b with its own curve |
| 24 | R: «Στείλε» | A train b a b b rolls to the > (passengers, freight, passengers, passengers). It takes the first b, wants an a, and there is no way: it stops on the rails, ΟΧΙ lights. The place where it stands is lit on the ground and on the board |
| 30 | | «Το babb είναι σωστό τρένο. Στη γραμμή σου κόλλησε στο δεύτερο βαγόνι.» |
| 32 | X eight times, then `( b ∪ a b b ) *` | The rails change under the train: one round with two branches |
| 50 | R | babb runs through, ΝΑΙ. Then abbb: ΝΑΙ. |
| 55 | | «Πέρασε. Το γράφω στον πίνακα των αναχωρήσεων.» A new line on the board of the station, with his expression |

If his expression made a train that is wrong, that train would run through to the end, ΝΑΙ would light, and the person would say why it should not: «Πέρασε το ab. Μετά το φορτίο έχει μόνο ένα βαγόνι επιβάτες.»

### A grammar: order 8, η Δέσπω, step 3

| s | He | The world |
|---|---|---|
| 0 | E at η Δέσπω | «Από εδώ μπαίνει ab, από εκεί ac, μαζί. Στη μέση όσα bc θέλεις.» |
| 2 | «Το παίρνω» | The board of the crane is wiped: six empty lines. On the ground the sign S alone. Carved under the board `L = {(ab)ⁿ(bc)ᵐ(ac)ⁿ \| n, m ≥ 0}`. Panel: `S T a b c ε → ⌫`, «Νέα γραμμή», «Χτίσε» |
| 4 to 13 | `S → a b S a c` | When the line is whole the ground shows it once: a b come from the left, a c from the right, the sign S between them |
| 14 to 20 | `S → b c S` | The mistake most people make: the middle goes back to S |
| 21 to 24 | `S → ε` | |
| 26 | R: «Χτίσε» | The crane lays the shortest word that is wrong, step by step as the rules say: b c, then a b … a c. **bcabac** lies there, the stones b c red |
| 33 | | «Έβγαλε το bcabac. Το bc βγήκε έξω από το ab, όχι στη μέση.» |
| 35 | E on the red line, then `S → T`, `T → b c T`, `T → ε` | |
| 52 | R | The crane lays abbcbcac: a b, the sign, a c, then the middle fills. It stands |
| 57 | | «Στέκει. Το πεζούλι πάει στην πρώτη αναβαθμίδα, να βλέπει τον κόλπο.» A stone bench stands there from now on, and one can sit on it and open the book |

## 4. The screen

Nothing is new on the screen: the goal line and its card, the floor seen from above, the panel, the talk box. An order adds no window.

**Computer, 16:9.**

```
┌─────────────────────────────────────────────────────────────────────────────┐
│▶ Βάλε τα βέλη: 3 από 4, ή βάλε κι άλλον κύκλο    [G]                    [L] │ goal. G opens the card: want, why, the three parts
│          ┌ Ήρθε κασόνι. Αλλάζει κάτι για τα επόμενα; ┐        [Q Άφησέ το]  │ strip of the step, only while he holds an arrow
│                       ╔═ Έχει κάθε κασόνι τον πάγο του; ═╗                  │
│                       ║   ΝΑΙ    ΟΧΙ       · aab ·       ║  the post: its   │
│                       ║ L = {w | αμέσως μετά από κάθε a…}║  question, the   │
│                       ╚══════════════════════════════════╝  lamps, the word │
│   ● Γιαγιά        (q_0)══a══▶(q_1)        ( · )              ● Ψαρού        │ that caught it
│                    ↺ b   ◀══b══   ↺ a                                        │
│                   ( · )        ( · )       ( · )                             │
│                        a: κασόνι ψάρια · b: πάγος            painted         │
│                                                                              │
│              [ ΛΕΞΗ aab ]  [R Δοκιμή]  [H Βήμα βήμα]  [Q Άλλη φορά]          │ panel. The talk box takes this place while somebody speaks
└─────────────────────────────────────────────────────────────────────────────┘
```

**Upright phone.**

```
┌────────────────────────┐
│▶ Βάλε τα βέλη: 3 από 4, │ goal, two lines            [≡] [‖]
│  ή βάλε κι άλλον κύκλο  │
│ ┌ Ψαρού ──────────────┐ │ talk box, on top in upright, only while somebody speaks
│ └─────────────────────┘ │
│  ╔ Έχει κάθε κασόνι… ╗  │
│  ║ ΝΑΙ  ΟΧΙ   ·aab·  ║  │ the picture: all six places across the width
│ (q_0)═a═▶(q_1)   ( · )  │ (three in a row, 13 m: a circle is 70 pixels of 390),
│ ( · )     ( · )  ( · ) ●│ the person at its right edge
│  a: κασόνι · b: πάγος   │
│─────────────────────────│
│ Ήρθε κασόνι. Αλλάζει    │ strip of the step
│ κάτι για τα επόμενα;    │
│ [ΛΕΞΗ aab]              │
│ [  Δοκιμή  ][Βήμα βήμα] │ where the thumbs are
│ (◎)   [Άλλη φορά]   (E) │ stick, and what E does
└────────────────────────┘
```

- **A finger builds without the stick:** a touch on a socket takes the arrow, a touch on a circle or an empty place lays it (`floor.js` already sends the pigeon there and does what E would). Eight arrows are sixteen touches.
- **Writing** (expression, rules, a word): the tiles are two rows of four at thumb height, «Στείλε» wide under them, and the stick is hidden meanwhile, as `game.keys` does already.
- **Keys:** E takes and lays, Q «Άφησέ το» or «Άλλη φορά», R «Δοκιμή» («Στείλε», «Χτίσε», «Δώσ' το»), X the last tile back, 1 to 9 the tiles, H «Βήμα βήμα». G, L, N, M, P, Esc stay the game's.
- **Where the question stands:** in the person's words on the board of the post and in the card of the goal (`want`), in the exam's writing under the lamps, the meaning of the letters painted at the foot of the floor. All three are surfaces that exist. Nothing floats.
- **Where the mistake stands:** the word hangs beside the lamps (`floor.hang`, the last three), the circle where it ended keeps a chalk mark, the piece that is wrong is red from the second miss on (`blame`). The goal names the word: «Διόρθωσε τη μηχανή: η aab θέλει ΟΧΙ».

## 5. The loop

| | What | At most | Words said |
|---|---|---|---|
| 1 | He comes near. The person at the counter has a slip in the wing. Goal: «Μίλα στην ψαρού: έχει παραγγελία» | | 0 |
| 2 | E: **one line**, the wish. Three answers | 2 s | up to 14 |
| 3 | «Το παίρνω»: the floor is wiped, the question is written on it, the camera goes up. **He builds from second 5** | 3 s | 0 |
| 4 | He builds. Whoever speaks to the person again hears the wish in other words (`again`): that is the first help, and it is free | | |
| 5 | R. Right: the lantern reads two words fast, the first of them the one that caught him last time (chapter 9). Wrong: chapter 7 | 4 s | 0 |
| 6 | **One line**, the thanks, and it names what changes | 2 s | up to 14 |
| 7 | The thing changes where it stands, while he is free to walk. The next person is already on the way to him | 3 s | 0 |
| 8 | E at the next: back to 2. **From ΝΑΙ to building again: ten seconds** | | |

- Two lines an order, and nothing to press through. What the letters mean and how the exam writes it is painted, not said.
- «Άλλη φορά» costs nothing and is always the last answer. The person stays where he is, with the slip.
- Whoever walks away in the middle loses nothing (chapter 12).
- A person who has given all five still says a line (`docs/rules.md`: «όποιος φαίνεται, απαντάει») and has new ones for good, made by the dice of `practice/` at steps 3 and 5. They change nothing more in the place, and he says so: «Η βάρκα έχει ό,τι θέλει. Αν σου αρέσει, έχω κι άλλο.»

## 6. Which problem after which

`practice/pick.js`, new, pure, tested without a picture. Its whole memory is `game.shared.orders` (grows only) and what `learn` knows.

**Every person has one order ready at any time.** Which of the three stands at the counter:

1. **Somebody he owes:** an order left in the middle, or the one that waited while he did a small order.
2. Otherwise the highest of `exam × (1 − done) + 2 × gap`:
   - `exam`: the share of this kind in the points of the papers since 2018, 0 to 1, from `skills/exams.js`, the same numbers that make the grade.
   - `done`: how far he is with this person, 0 to 1.
   - `gap`: 1 if his last miss, here or at a machine of the story (`game.stuck`), named a skill of this kind.
3. **Never the person of the order he has just finished,** as long as another has something. Three kinds in turn are remembered better than one kind three times, and nobody feels a row of the same.

The other two sit on the wall of the workshop with their slips and answer too. So he can always take another one, but he never has to choose: the goal names one.

**Which step:** after an order that was clean (at most one miss, no help beyond the word) the next step. With the place or the piece shown: the same step again, another language. After «Δείξε μου»: one step back, and that problem returns after two others in other clothes (a and b changed, `relabel()` of `automata.js`). It counts then.

**Which language within a step:**

- **From easy to hard inside a kind, by what has to be said, not by how often it fell.** For expressions: first this then that (`b*a*`), pieces in a round (`(b ∪ abb)*`), at least one (`aa*`), cases joined with ∪ (`aa*bb* ∪ bb*aa*`), perhaps one at the edge (`(b ∪ ε)(ab)*(a ∪ ε)`). For rules: pair, pieces, middle, row, or. For circles: one thing to remember, then a trap that is needed, then two things at once.
- **At step 5 by how often it fell:** cases with ∪ first (7 of 14 papers), then a round (5). Pair with a middle first (10 and 6 of 14), then pieces (7).
- **The trap comes back.** If he fell into a trap, the language of step 4 is one whose first `trap` has the same `sign`. He meets his own mistake again within three orders, in another shape, and this time he knows it.
- **Twins, never back to back, both in the same evening:** «όσα a και b» (no) and «όσα ab και ba» (yes). `aⁿwbⁿ` (yes, it is every word) comes as an order after the paper of Τάσος, which is `aⁿbwaⁿ` (no). «Το πολύ δύο a» and «ακριβώς δύο b και τουλάχιστον δύο a». `docs/material.md` calls them the twins that confuse.
- **The answer «δεν γίνεται» is a real answer.** From step 3 on the third person of the Κάμπος and of the Βουνό brings orders that sometimes cannot be done, about as often as the exam (4 of 14 in 1(β)). The offer then has «Τη φτιάχνω» and «Δεν γίνεται με κύκλους». Whoever says the second has to show it (order 7).

## 7. A mistake

**It is always one word, and what it did.** The sentence comes from `tells(word)` of the order, in the person's own things. It never has «λάθος», «ξέχασες», «πάλι» or «πρόσεξε» in it, and its subject is the machine, the word or the crate, never the player. No sound of failure: the lamp ΟΧΙ or ΝΑΙ lights as it always does. Nothing counts misses on the screen.

| Miss | What comes, by itself | What he still does himself |
|---|---|---|
| 1 | **The word.** It walks over his machine (the train runs, the crane builds). One line says what happened and why it should not | Finds the piece and repairs it |
| 2 | **The place.** The piece that is wrong turns red, the goal names it, and two lines say what stands there. For a drawing: the two words that stand on one circle and want different answers. For an expression or rules: the frame of the answer appears, `( ? ∪ ? )*`, or the kind beside each empty line: «ζευγάρι», «μέση», «σειρά» | Repairs exactly that piece |
| 3 | **The piece,** or the gap. If `game.stuck` names a skill below this one: «Άσ' το λίγο εδώ. Κοίτα πρώτα κάτι μικρό.» The floor keeps his machine as text, shows a small order on exactly that skill (a minute, with the hands, from the makers of `practice/` that have a `hand`), and gives his machine back: «Το δικό σου είναι όπως το άφησες.» If nothing below is missing, «Δείξε μου» appears: the one piece lays itself | Finishes it. It counts as done with help, and its twin comes back later |

- «Βήμα βήμα» (H) asks for the place before the second miss. It costs nothing but the step: the order then counts like step 2.
- A text that cannot be read (a bracket that never closes) is not a miss. `parse()` says where, and R waits.
- A machine with more circles than it needs is right: «Σωστό, με πέντε κύκλους. Γίνεται και με τέσσερις.» That is the harder thing at the edge for whoever knows.
- At step 5 nothing comes before he hands it in. After that the word walks as always, and the person brings another paper of the kind next time. The one he missed returns after two others, and the page keeps the better try.

**What the mistake tells.** `practice/judge.js`, new, one judge for every kind of answer: `{ ok, word, says, kind, at, gap, sign }`. It wraps what exists (`judge()` of `coast/village-play.js`, `differ()`, `off()` of `practice/asks.js`, `check()` of `mountain/play.js`, `opponent()` of `pumping.js`), and from what it finds it names the gap for `game.lost(…, { spot, sign })`.

| What the code sees | The gap behind it | The second help says | The small order |
|---|---|---|---|
| The word is ε | He does not count the empty word (`empty-word`) | «Η άδεια λέξη τελειώνει εκεί που αρχίζει, στον κύκλο με το >.» | Three finished machines: does each say ΝΑΙ to ε? He marks the > circle double or not |
| `kind: 'final'`, and every double circle is the opposite | He read «δεν έχει» as «έχει» (`dfa-complement`) | «Η μηχανή απαντάει στο ανάποδο. Κοίτα το "δεν" στην ερώτηση.» | The same machine, he changes only the rings |
| `kind: 'two'`, the second arrow is a loop where a new circle belongs | No circle for «δεν σώζεται πια» (`dfa-design`, the trap) | «Η aa και η aaa στέκονται στον ίδιο κύκλο.» «Η μία θέλει ΝΑΙ, η άλλη ΟΧΙ.» | One arrow is missing, and it leads to the trap |
| `kind: 'two'`, the arrow goes back to the > | Starts from nothing when a letter does not fit (`dfa-pattern`) | «Η ε και η aa στέκονται στον q_0.» «Η aa τελειώνει όμως σε a. Αυτό πρέπει να το θυμάται.» | He walks three words and says where each ends |
| As many circles as letters, each letter leads to «its» circle | A circle for him is a letter, not what has to be remembered (`dfa-state-meaning`) | «Ένας κύκλος δεν είναι ένα γράμμα. Είναι ό,τι πρέπει να θυμάσαι.» | Step 2 of the same language: circles with sentences |
| Expression: a word is missing, and his is pieces in a row where a round is right | He lays the pieces in an order (`regex-write`) | «Τα κομμάτια μπαίνουν με όποια σειρά, όσες φορές θέλεις: ένας γύρος.» | The pieces as whole tiles: `b`, `abb`, `∪`, `( )*` |
| Expression: ε is one word too many, or one too few | `*` is «όσα θέλεις, και κανένα» (`star`) | «Το a* δίνει και κανένα a. Για ένα τουλάχιστον: aa*.» | Two words that `a*b*` makes and `aa*bb*` does not |
| Expression: a whole case is missing | He saw one case of two (`regex-write`) | «Λείπουν τα τρένα που αρχίζουν με επιβάτες. Θέλει ∪ και δεύτερη περίπτωση.» | He sorts six trains into «πρώτη», «δεύτερη», «καμία» |
| Rules: `kind: 'dead'` | No rule that ends (`derive-word`) | «Το S δεν φεύγει ποτέ. Θέλει έναν κανόνα χωρίς S.» | He makes ab out of S, rule after rule |
| Rules: a word too many, a pair came apart | a and b do not go in together (`grammar-outside-in`) | «Κάθε a μπαίνει μαζί με το b του, στον ίδιο κανόνα.» | A rule is missing among three whole ones |
| Rules: the middle goes back to S | Two parts with one capital (`grammar-side-by-side`) | «Όταν αρχίσει η μέση, δεν ξαναμπαίνει ζευγάρι. Θέλει δικό της κεφαλαίο.» | The kinds are written beside the lines |
| Duel: his word stays inside whatever is repeated | Any word will do, he thinks (`pumping-choose-word`) | «Γράψε τρένο που αρχίζει με τέσσερα φορτία στη σειρά, όσοι και οι κύκλοι.» | Three words, and he says for each where the round falls |
| Duel: he wants to say himself where the round is | Who chooses what (`for-all-exists`) | «Τον γύρο τον βρίσκει η μηχανή. Εσύ διαλέγεις το τρένο και πόσες φορές.» | The same duel, and he only watches where the lantern stands twice |
| Plates: both columns give the same answer | M′ runs M on its own input (`helper-machine`) | «Η M′ τρέχει τη M με τη x. Εμάς μας νοιάζει η w.» | One plate is missing, as with the fisherman |

## 8. A hard thing in steps of a minute

One recipe for each kind, four steps, the same in the game and in the book's «Συνταγή», so that whoever reads finds what he did and the other way round. The steps are the `parts` of the goal's card, with a tick each. «Βήμα βήμα» and the second help ask the question of the step he is at, about the piece that is red.

| Kind | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Circles | The first circle: what do I know when nothing was read? | For each circle and each letter: «Ήρθε a. Αλλάζει κάτι για τα επόμενα;» The same circle, one that exists, or a new one | Where does a word stand that we want? The rings. And ε? | The short words in order: ε, a, b, aa, ab, ba, bb |
| Expression | Three trains that pass, one that does not | The shape: in a row, a round, cases | Each piece | ε and the shortest words |
| Rules | The three shortest words | What goes in pairs: the pair rule | What stands in the middle, or beside | Where it ends. Make the shortest word |
| «Δεν γίνεται» | The machine has N circles | A word of the language that begins with N equal letters | The machine shows its round, inside those | How often, so that the count breaks |
| «Οι λέξεις της L που …» | Name the condition R | An expression for R | Three sentences, in order | |
| Helper machine | What we know has no answer: H | From M and w: the plates of M′ | Two columns: M stops on w, M does not | The sentence that ends it |

The support goes away step by step, and that is how he gets to the paper: at step 2 the pieces carry their meaning, at 3 and 4 the test still names the word, at 5 there is no test and step 4 of the recipe is his only check. Trying the short words in order is taught at step 1 on the machines of the Tower, so that he has it when he needs it.

## 9. How he sees that he is getting better

1. **The place.** Fifteen small things a region, each on something that was there before: the stall gets its awning, ice, fish, a lamp, a queue of two. Whoever comes back to the village after the Βουνό sees the pier he made.
2. **The word that caught him is the first one the lantern tries next time,** in the next order of that kind, in its shape there, and it passes. Once for each trap the person says it: «Αυτή τη φορά το aaa πήρε ΟΧΙ με την πρώτη.»
3. **Less and less is given to him,** and at the first empty floor of each kind grandma says one sentence: «Αυτό το έφτιαξες από άδειο δάπεδο. Έτσι το ζητάνε στην εξέταση.»
4. **The page «Πρόοδος».** Every order calls `game.won(skills, { spot, hard })`, so «Αν έγραφες σήμερα» moves with each one. Every step 5 that is right fills the cell of its question in the list of past papers: «Ιούν 2018 · 1α: γραμμένο, χωρίς δοκιμή». Above the list one honest number: «Θέματα 1 και 2 από το 2018: έχεις γράψει 7 από τα 56 ερωτήματα.» No points that we would have to invent: a paper is right or it is not yet.

## 10. The last order of a region is the exam on paper

At step 5 of each person:

- The slip is a sheet with a stamp, `ΙΟΥΝ 2021`, written as the exam writes (in our own words, `docs/rules.md`), and it does not say whether the thing can be done. For a language: «Είναι η L κανονική; Αν ναι, δώσε αυτόματο ή έκφραση. Αν όχι, απόδειξη.»
- The floor is empty, also of the >.
- There is no Δοκιμή. In its place: «Δοκίμασε δική σου λέξη». He writes a word, the lantern reads it, the lamp lights, and **he** has to know whether that is right. Nobody tells him.
- «Δώσ' το» once. Then it is read as a corrector reads it: by the judge, against every word.
- What the exam wants under the drawing is one part of a sheet of `src/ui/answer.js` beside the floor (`beside: true`): the sentence that brings the points. Under a grammar: «Κάθε a μπαίνει μαζί με ένα b.» Under «οι λέξεις της L που …»: the three sentences. Under «δεν γίνεται»: the lines of the proof in order.
- Three of them a region, one for each kind. Whoever has done the three has written, with no help and no test, every kind of question that region stands for. That is the check of `docs/rules.md` («να λύσει το αντίστοιχο ερώτημα σε σκέτο χαρτί»), done inside the game before anybody asks him on real paper.

## 11. Weak and strong on the same floor

| | With gaps | Knows it |
|---|---|---|
| Takes | What the counter offers | «Έχεις κάτι πιο δύσκολο;» once: that person's stamped paper, at once |
| A region | 10 to 15 orders, most of them a minute or two | Three papers, or one |
| A paper that is right at the first try | | `hard: 2`, so `learn` fills everything below it. The person's thing gets all its states at once: «Με αυτό ξεμπέρδεψα. Τα υπόλοιπα τα φτιάχνω μόνη μου.» He leaves the same place behind as somebody who did all five |
| Help | By itself after two misses, never earlier unless he asks | He never sees any |
| Still harder | | The fewest circles. The expression with the fewest signs (`size()`). The Director's larger machines, `hard: 3` |
| Loses when wrong | Nothing | Nothing. The paper comes back in another shape |

Nobody is asked what he is. The same three people, the same floor, and the only choice is one line in the offer.

## 12. When he leaves, and when he comes back

- Whatever lies on the floor is one text in `game.shared.orders` after every piece (`d.text()`, `rails.text()`, `slab.text()`, `bench.text()`, as `{ n, text }`). Q, the menu, a closed page: the person sits down on the wall with the slip.
- He comes back within the evening: «Το δικό μου είναι όπως το άφησες.» The floor loads it (`load(text)`) and he goes on, with as many misses as he had.
- Another order was taken in between: the floor is wiped for it and his text stays. One open order for each person, three at most.
- He comes back another day, or from two regions further on: the first order at the counter is a **warm-up**, one step below where he stood, of the kind he has not touched longest. A minute, and almost surely right. Then the counter is as before. Nothing has gone down anywhere: `learn` changes only by what he does.
- **On the train, in the cable car and in the boat** somebody opposite draws on a napkin: one small thing from the region **before** the one he is leaving, of the skill that is weakest there, done with the hands (`byHand()` of `practice/hands.js` on paper: the missing arrow, the rings, a word it accepts, a cut). Twenty seconds. The ride does not wait for it, and a napkin that is not finished goes into the bag and can be finished on any bench.
- **A bench** is where the other way of learning is: he sits, grandma sits down beside him and knits, the book opens at the «Συνταγή» of the kind he last had help with. The problems of the book are the same bank and the same judge, and count for the grade as their step does. Only orders change the place. A problem done in the book is not brought as an order, and the other way round the book shows it with its ribbon.

## 13. How it grows from region to region

The loop, the five steps, the three helps and the two lines stay. The floor and the hands change.

| Region | He builds | The word that judges it is | «Γίνεται;» there | Step 5, three papers of |
|---|---|---|---|---|
| Χωριό | Circles and arrows | A word the lantern reads | Not yet: all of them can be done | 1(α) with a drawing: 9/2020, 6/2021 (both), 9/2021, 6/2022, 9/2023 |
| Κάμπος | Expressions. A drawing he changes: the rings (the opposite), the arrows turned (backwards), two drawings laid together | A train on his rails. Two words on one circle | Circles: `aⁿwbⁿ` yes, «όσα a και b» no. He shows it with the round | 1(α) with an expression: 9/2024 and 9/2025, 6/2024. 1(β): 6/2026, 6/2022, 9/2023, 6/2018, 9/2024 |
| Βουνό | Rules. An expression for R and three sentences | A row of stones the crane lays, or cannot lay | Pairs: side by side and inside yes, across no | 2(α): 6/2024, 6/2022, 9/2021, 7/2020, 9/2020. 2(β): 9/2023, 6/2022 |
| Οροπέδιο | Lines of a table. Plates: «τρέξε τις δύο μαζί, ένα βήμα η καθεμία» | A tape on which it writes wrong, or a machine that never answers | A list: with a row for every one yes, with the diagonal no | 3: 6/2018, 9/2019, 9/2023 |
| Πύργος | Plates of a helper machine. The lines of a proof in order | **A machine**, not a word: the M for which both columns answer the same | Every question about what a machine does | 3: 7/2020, 9/2020, 6/2022, 6/2017, 9/2016 |

- What is learned earlier is needed later without anybody saying so: R at the Βουνό is an expression of the Κάμπος, and the stones of «οι λέξεις της L που …» are read by a drawing of the village.
- The three people of an earlier region still have their later steps when he rides back, and the napkins bring the earlier kinds along (chapter 12).
- No order is a question that the story itself has as a paper or a machine (6/2026 1α, 2 and 3, 9/2019 1α and 1β, 7/2020 1α, 9/2025 1β, 7/2014 3, 9/2021 3, 9/2024 3), and the question the Βουνό keeps for its players on real paper (9/2019 2α) stays out too.
- The same language may come twice in two shapes: «μετά από κάθε a τουλάχιστον δύο b» as a drawing in the village and as an expression at the station. That is the chapter of the book «Έκφραση και αυτόματο είναι το ίδιο», done.
- Whole papers, two hours, are the amphitheatre's.

**An evening.** Story about 110 minutes in five regions.

| | Orders | Minutes |
|---|---|---|
| With gaps, takes what the counter offers | 9 + 10 + 9 + 6 + 5 = 39, and 5 napkins | about 75 |
| Knows it | 5 papers | about 18 |

## 14. What exists, what is new

| Part | Exists | New |
|---|---|---|
| The floors | `land/discs.js` (places, circles up and down, an arrow onto a new circle, `flip`, `text`, `load`, `blame`, `hint`, `run`, `hang`, `sign`, `write`), `floor.js`, `many.js` (turned arrows, ε, `draw` in chalk), `rails.js` with `track.js` (`set(tree)`, `run(word)`, `lit`, `blame`), `slab.js` with `rules.js` (`yours`, `spare`, `derive`, `ghost`, `put`), `strip.js`, `bench.js`, `twin.js`. The picture for every screen: `plan.js` `fit()` | The rails rebuilt at every tile. A second language on a floor that had one for good |
| Hands on a small thing | `practice/hands.js` `byHand()`, `doing.js`: write, arrow, circles, link, walk, sort, derive, rules, cut, tape. 1,158 of 2,034 drawn exercises are done by hand (`check/hands.mjs`) | A hand for the 16 skills of the Κάμπος and the 16 of the Πύργος that are only ever picked today, most of 1(β) and of question 3: they become kinds of order (change a drawing, the round, plates) |
| Problems | `theory/languages.js`: 157 languages, each with the papers that asked it. `practice/`: makers for 170 skills. `sheets/`. The book's bank of 300, being written | `practice/orders.js`: an order as data, read from the same bank. For each one `traps`, `tells`, `says`, `change` |
| What is right, and the word | `automata.differ`, `minimize`, `loop`, `relabel`. `judge()`, `twins()`, `examples()` in `coast/village-play.js`. `off()`, `written()`, `making()` in `practice/asks.js`. `grammar.differ`. `check()` in `mountain/play.js`. `pumping.opponent`, `beats`, `splits`. `proofs.js`. `marking.js` | `practice/judge.js`: one face for all of them, and the gap from what it finds |
| Which one next | `game/learn.js` (`won`, `lost`, `stuck`, `strength`), `skills/index.js` (`gap`, `readiness`), `skills/exams.js` | `practice/pick.js` |
| The loop | `game.goal` with `parts`, `game.frame`, `game.panel`, scenes, `game.mem` | `land/workshop.js`: offer, wipe, build, try, the word, the three helps, the small order and back, thanks, what is kept. One for all five floors |
| Paper | `ui/exam.js`, `ui/answer.js` (order, gap, grammar, truth), `beside` | The stamped slip: no test, «Δοκίμασε δική σου λέξη», «Δώσ' το» once |
| The people and their things | `game.actor`, the cast, `room.points` | Three people a region, five states of one thing each. Fable draws them |
| Rides, benches | `land/ride.js` with `say`. `ui/book.js` | The napkin as a skin of `byHand`. The bench: sit, and the book at its mark |
| The page | `ui/sheet.js` `progress()`, the cards of past papers | The cells of the questions, and the one number above them |
| Tests | `test/practice.test.js`, `floor.test.js`, `village.test.js` | Every order: its answer is right, each trap fails on its word. Two players without a picture, one with every trap and one who knows, play an evening through `pick` and `judge` |

## 15. Ready when

- [ ] `npm test`: every order of the bank holds what it says, and no two orders in a row are of one person, in ten thousand evenings of dice.
- [ ] A script plays an evening as somebody who falls into every first trap once: 30 orders or more, help exactly at the second and third miss, never the word «Λάθος», never an order that cannot be left.
- [ ] Measured in `tools/play`: from «Το παίρνω» to the first piece 5 s, from ΝΑΙ to building again 10 s, on the computer and on an upright phone of 390 × 844.
- [ ] Three people with gaps, after the workshop of the village: each draws on real paper an automaton for a 1(α) he has not seen («χωρίς abb», 6/2021), and says how he would check it.
- [ ] One who knows it: five papers, and he says he was never made to wait.

## 16. Ten orders

Each with the line of the person, the language, an answer, the wrong answer that is given most, and the word it fails on. The lines are plain on purpose. Whoever writes the script may change every word of them, not what they ask.

### 1. Η καφετζού · Βρες τη λέξη · Χωριό, step 1

> Καφετζού: «Την πήρα από τον Πύργο. Κάπου απαντάει λάθος, και δεν βρίσκω πού.»

- **On the post:** «Έχει ο δίσκος και καφέ και γλυκό;» · a: καφές, b: γλυκό · `L = {w ∈ {a,b}* | η w έχει τουλάχιστον ένα a και τουλάχιστον ένα b}` (7/2014 1α)
- **On the floor,** drawn and not his to change: three circles in a row. «Τίποτα» with b to itself and a to «Έχει καφέ», which has a to itself and b to «Έχει και τα δύο», double, with both letters to itself.
- **He does:** walks over the machine. Every arrow he takes writes its letter (panel: «ΛΕΞΗ b a», «Τέλος λέξης», «Σβήσε τη λέξη», as at the silo), and at the end of the word the lamp answers.
- **Answer:** any word with all its b before all its a, and both. The shortest: **ba**.
- **This machine is the wrong answer given most** to this question: first the one thing, then the other. It is wrong only where the sweet came first.

> Καφετζού, at ba: «Στο ba είπε ΟΧΙ. Ο δίσκος όμως έχει και γλυκό και καφέ.»
> Καφετζού, at a word it gets right: «Στο ab είπε ΝΑΙ, και σωστά. Ψάξε άλλη.»
> The place, at the second such word: «Δοκίμασε τις μικρές λέξεις με τη σειρά: ε, a, b, aa, ab, ba.»
> Καφετζού, the thanks: «Αυτό ήταν! Τη στέλνω πίσω. Βγάζω πάλι το πρώτο τραπέζι.»

- **Changes:** a table with two chairs stands in front of the café.
- **Later, her step 3:** the same language from an empty floor. Four circles: nothing, only a, only b, both.

### 2. Ο βαρκάρης · Με έτοιμα κομμάτια · Χωριό, step 2

> Βαρκάρης: «Η βάρκα μου σηκώνει το πολύ δύο επιβάτες. Κασόνια όσα θέλεις.»

- **On the post:** «Φεύγει η βάρκα;» · a: επιβάτης, b: κασόνι · `L = {w ∈ {a,b}* | η w έχει το πολύ δύο a}` (2/2012 1α)
- **On the floor:** six sunken circles, each with its sentence: «Κανένας επιβάτης» · «Ένας επιβάτης» · «Δύο επιβάτες» · «Πάνω από δύο» · «Ένα κασόνι» · «Τρεις επιβάτες».
- **Answer:** the first four. a leads one further and stays at «Πάνω από δύο», b stays everywhere. > at «Κανένας επιβάτης». Double: the first three. («Τρεις επιβάτες» between «Δύο» and «Πάνω από δύο» is right too, and he hears that it is not needed.)
- **Wrong, most often:** three circles, and a stays at «Δύο επιβάτες». It fails first on **aaa**.

> Βαρκάρης, at aaa: «Στο aaa είπε ΝΑΙ. Στη βάρκα είναι τρεις επιβάτες.»
> The place: «Η aaa στέκεται στον κύκλο "Δύο επιβάτες". Έχει όμως τρεις.»
> Βαρκάρης, the thanks: «Ωραία. Τώρα τη βάφω, να φαίνεται από τον μόλο.»

- **Gap:** no circle for «δεν σώζεται πια». **Changes:** the boat gets a blue stripe.

### 3. Η ψαρού · Από άδειο δάπεδο · Χωριό, step 3

> Ψαρού: «Μετά από κάθε κασόνι ψάρια θέλω αμέσως πάγο.»

- **On the post:** «Έχει κάθε κασόνι τον πάγο του;» · a: κασόνι ψάρια, b: πάγος · `L = {w ∈ {a,b}* | αμέσως μετά από κάθε a υπάρχει b}` (6/2018 1α)
- **Answer:** q_0 with > and double: a to q_1, b to q_0. q_1: b to q_0, a to q_2. q_2: both to itself. As an expression `(b ∪ ab)*`.
- **Wrong, most often:** two circles, and a stays at q_1. It fails first on **aab**. The judge: a and aa stand on q_1, and with one b more only one of them wants ΝΑΙ.
- **Wrong, second:** q_1 double. It fails on **a**.

> Ψαρού, at aab: «Στο aab είπε ΝΑΙ. Το πρώτο κασόνι έμεινε χωρίς πάγο.»
> The place: «Η a και η aa στέκονται στον ίδιο κύκλο, τον q_1.»
> The place: «Με ένα b ακόμα, η ab θέλει ΝΑΙ και η aab ΟΧΙ.»
> Ψαρού, at a: «Στο a είπε ΝΑΙ. Το κασόνι περιμένει ακόμα τον πάγο του.»
> Ψαρού, the thanks: «Έτσι μπράβο. Ανοίγω τον πάγκο μου στον μόλο.»

- **Changes:** the awning of her stall on the pier goes up.

### 4. Η καφετζού · Χαρτί με σφραγίδα · Χωριό, step 5

> Καφετζού: «Το ξέχασε ένας φοιτητής στο τραπέζι. Γράψ' το όπως ζητάει, χωρίς δοκιμή.»

- **On the slip,** stamp ΙΟΥΝ 2021: `L = {w ∈ {a,b}* | μέσα στη w υπάρχει το ab ή το ba, αλλά όχι και τα δύο}`. «Είναι η L κανονική; Αν ναι, δώσε αυτόματο ή έκφραση.» (6/2021 13:00, 1α)
- **Answer:** all six places. s with >: a to A, b to B. A: a to itself, b to AB. AB, double: b to itself, a to T. B: b to itself, a to BA. BA, double: a to itself, b to T. T: both to itself. As an expression `aa*bb* ∪ bb*aa*`.
- **Wrong, most often:** five circles for «υπάρχει το ab ή το ba», with a staying at AB and b at BA. It fails first on **aba**.

> Καφετζού, after he hands it in: «Στο aba είπε ΝΑΙ. Εκεί υπάρχει και το ab και το ba.»
> Καφετζού, when it is right: «Σωστό, και χωρίς δοκιμή. Απόψε το καφενείο ανάβει τα φώτα του.»

- **Changes:** the lamps over the café are lit and two people sit at the tables. On the page: «Ιούν 2021 (13:00) · 1α: γραμμένο, χωρίς δοκιμή».

### 5. Ο μηχανοδηγός · Από άδειο δάπεδο · Κάμπος, step 3

> Μηχανοδηγός: «Μετά από κάθε φορτίο θέλω αμέσως δύο βαγόνια επιβάτες, ή και παραπάνω.»

- **On the post:** «Περνάει το τρένο;» · a: φορτίο, b: επιβάτες · `L = {w ∈ {a,b}* | αμέσως μετά από κάθε a υπάρχουν τουλάχιστον δύο b}` (6/2019 1α)
- **Answer:** `(b ∪ abb)*`. Whatever gives the same trains is right, `(b*abb)*b*` too.
- **Wrong, most often:** `(abb)*b*`, the pieces in a row. It fails first on **babb**, which it does not make.
- **Wrong, second:** `(b ∪ ab)*`. It fails first on **ab**, which it makes.

> Μηχανοδηγός, at babb: «Το babb είναι σωστό τρένο. Στη γραμμή σου κόλλησε στο δεύτερο βαγόνι.»
> Μηχανοδηγός, at ab: «Πέρασε το ab. Μετά το φορτίο έχει μόνο ένα βαγόνι επιβάτες.»
> The place: «Τα κομμάτια μπαίνουν με όποια σειρά, όσες φορές θέλεις: ένας γύρος.»
> Μηχανοδηγός, the thanks: «Πέρασε. Το γράφω στον πίνακα των αναχωρήσεων.»

- **Changes:** a new line on the board of the station, with his expression on it.

### 6. Ο μηχανοδηγός · Χαρτί με σφραγίδα · Κάμπος, step 5

> Μηχανοδηγός: «Το βρήκα σε ένα κάθισμα του τρένου. Γράψ' το όπως ζητάει, χωρίς δοκιμή.»

- **On the slip,** stamp ΣΕΠ 2024: `L = {w ∈ {a,b}* | μέσα στη w το ab υπάρχει ακριβώς μία φορά, και το ba ακριβώς μία}`. (9/2024 1α, and again 9/2025)
- **Answer:** `aa*bb*aa* ∪ bb*aa*bb*`. A drawing would need eight circles: that is why this one is asked here.
- **Wrong, most often:** `a*b*a* ∪ b*a*b*`. It fails first on **ε**.
- **Wrong, second:** only the first case, `aa*bb*aa*`. It fails first on **bab**.

> Μηχανοδηγός, at ε: «Πέρασε και το άδειο τρένο. Αυτό δεν έχει ούτε ab ούτε ba.»
> Μηχανοδηγός, at bab: «Το bab είναι σωστό τρένο. Η γραμμή σου θέλει φορτίο μπροστά.»
> Μηχανοδηγός, when it is right: «Σωστό, και χωρίς δοκιμή. Κρεμάω το χαρτί στην αίθουσα αναμονής.»

- **Changes:** the board of departures is full and lit. On the page two cells at once: Σεπ 2024 · 1α and Σεπ 2025 · 1α.

### 7. Ο θεριστής · Γίνεται με κύκλους; · Κάμπος, step 3

> Θεριστής: «Θέλω όσα βαγόνια φορτίο, τόσα και επιβάτες, με όποια σειρά.»

- **On the post:** «Ίσα φορτία και επιβάτες;» · `L = {w ∈ {a,b}* | η w έχει όσα a και b}` (9/2016 2α, and 9/2006 1α)
- **The offer:** «Τη φτιάχνω» · «Δεν γίνεται με κύκλους» · «Άλλη φορά».
- **Answer:** «Δεν γίνεται με κύκλους». Then he has to show it, on the machine the Tower sold for this, which lies on the floor: four circles, «Ίσα» with > and double, «Ένα φορτίο παραπάνω», «Ένας επιβάτης παραπάνω», «Χαμένο». It is `(ab ∪ ba)*`.
  1. He writes a train of the language with four wagons or more: **aaaabbbb**.
  2. The lantern reads it and stops where it stands on a circle for the second time: after the third a, on «Χαμένο». That piece, one a, is marked on the ground. The machine chose it, not he.
  3. He says how often the round is run: «2 φορές». The lantern reads aaaaabbbb and ends on the same circle.
  4. Two trains, one circle, one answer. One of the two has equal numbers and the other has not.
- **Wrong, most often:** the train **abababab**. The machine's round is ab, and however often it is run the numbers stay equal: nothing is shown. (Against a perfect opponent it is the same cut: x = ε, y = ab.)
- **Wrong, the other way:** «Τη φτιάχνω». Any machine he builds on six places fails on a word of at most eleven letters (two of the trains ε, a, aa … aaaaaa stand on one circle), and after the second such word the person asks: «Μήπως δεν γίνεται με κύκλους;»

> Θεριστής, after «Δεν γίνεται»: «Ο Πύργος μού πούλησε αυτήν, με τέσσερις κύκλους. Δείξε μου πού χαλάει.»
> Θεριστής, at abababab: «Όσες φορές κι αν γίνει ο γύρος ab, μένουν ίσα.»
> The place: «Γράψε τρένο που αρχίζει με τέσσερα φορτία στη σειρά, όσοι και οι κύκλοι.»
> Θεριστής, at the end: «Στα aaaabbbb και aaaaabbbb στέκεται στον ίδιο κύκλο. Το ένα θέλει ΝΑΙ.»
> Θεριστής, the thanks: «Τη στέλνω πίσω. Τα βαγόνια θα τα μετράω με το χέρι.»

- **Changes:** the crate with the machine stands on the platform with a label «ΠΙΣΩ ΣΤΟΝ ΠΥΡΓΟ», and one more strip of his field is reaped and stacked.
- **Its twin,** two orders later, from the same man: «Θέλω το ab να υπάρχει όσες φορές και το ba.» (9/2020 2β, 9/2025 4ε) That one can be done: five circles, or `ε ∪ a ∪ b ∪ a(a ∪ b)*a ∪ b(a ∪ b)*b`. Whoever says «Δεν γίνεται» loses with every train he writes.
- **Its step 5:** the lines of the proof in order, for any N, on a sheet (`ask: 'order'`).

### 8. Η Δέσπω · Από άδειο δάπεδο · Βουνό, step 3

> Δέσπω: «Από εδώ μπαίνει ab, από εκεί ac, μαζί. Στη μέση όσα bc θέλεις.»

- **Under the board:** `L = {(ab)ⁿ(bc)ᵐ(ac)ⁿ | n, m ≥ 0}` (9/2025 2α)
- **Answer:** `S → abSac | T`, `T → bcT | ε`. A pair, a middle, a row.
- **Wrong, most often:** `S → abSac | bcS | ε`, the middle goes back to S. It fails first on **bcabac**, which it makes.
- **Wrong, second:** no middle at all, `S → abSac | ε`. It fails first on **bc**, which it does not make.

> Δέσπω, at bcabac: «Έβγαλε το bcabac. Το bc βγήκε έξω από το ab, όχι στη μέση.»
> Δέσπω, at bc: «Το bc δεν βγαίνει με αυτούς τους κανόνες. Το θέλουμε κι αυτό.»
> The place: «Όταν αρχίσει η μέση, δεν ξαναμπαίνει ζευγάρι. Θέλει δικό της κεφαλαίο.»
> Δέσπω, the thanks: «Στέκει. Το πεζούλι πάει στην πρώτη αναβαθμίδα, να βλέπει τον κόλπο.»

- **Changes:** a stone bench on the first terrace, looking over the bay. One sits there and opens the book.

### 9. Η Δέσπω · Χαρτί με σφραγίδα · Βουνό, step 5

> Δέσπω: «Αυτό το χαρτί ήρθε μέσα σε ένα σακί. Γράψ' το όπως ζητάει.»

- **On the slip,** stamp ΙΟΥΝ 2024: `L = {aᵐbⁿ | m ≤ 2n}`. «Είναι η L χωρίς συμφραζόμενα; Αν ναι, δώσε γραμματική.» (6/2024 2α)
- **Answer:** `S → aaSb | aSb | Sb | ε`. Under it the sentence: «Κάθε b μπαίνει με δύο a, με ένα, ή με κανένα.»
- **Wrong, most often:** `S → aaSb | ε`, which is m = 2n. It fails first on **b**.
- **Wrong, second:** no rule that ends, `S → aaSb | aSb | Sb`. It makes no word at all, and fails first on **ε**.

> Δέσπω, at b: «Το b δεν βγαίνει. Έχει κανένα a και ένα b, και 0 ≤ 2.»
> Δέσπω, when it is right: «Σωστό, και χωρίς δοκιμή. Το τελευταίο πεζούλι πάει στον λόφο σου.»

- **Changes:** a stone bench under the pine on the hill where he woke up. On the page: «Ιούν 2024 · 2α: γραμμένο, χωρίς δοκιμή».

### 10. Ο μυλωνάς, στην ουρά · Από άδειο πάγκο · Πύργος, step 3

> Μυλωνάς: «Θέλω να ξέρω, για κάθε μηχανή, αν δέχεται τουλάχιστον τρεις λέξεις.»

- **Over the bench:** «Μηχανή M′. Είσοδος: μια λέξη x». Four empty places. (Question 3 of 7/2020.)
- **On the shelf:** «Σβήσε τη x» · «Γράψε τη w» · «Κάνε ό,τι κάνει η M με τη w» · «Αν η M σταματήσει, δέξου τη x» · «Κάνε ό,τι κάνει η M με τη x» · «Αν η M σταματήσει, απόρριψε τη x».
- **Answer:** the first four, in this order. The board with two columns: where M stops on w, M′ accepts all six words, «Τουλάχιστον τρεις;» ΝΑΙ. Where M does not stop, none, ΟΧΙ. Every M′ that makes the two columns answer differently is right, as at the fisherman's.
- **Wrong, most often:** «Κάνε ό,τι κάνει η M με τη x», and nothing wiped out. It fails on **the machine that stops only on aa**, the ribbon in the left column: M′ then accepts one word, and both columns say ΟΧΙ.

> The place: «Βγήκε ΟΧΙ και στις δύο στήλες.»
> The place: «Η M′ τρέχει τη M με τη x. Εμάς μας νοιάζει η w.»
> Μυλωνάς, the thanks: «Άρα δεν θα μου απαντήσει κανείς. Γυρίζω στον μύλο μου.»

- **Changes:** the queue is one shorter, and in the Κάμπος the miller stands in the open door of his mill.

## 17. What this asks of the others

- **Story:** names and one thing for each of the fifteen people. Why they come now (the workshop was shut when the cables came, and since 7:12 nobody answers). Where the stamped papers come from. The Director's machines need a look one knows from afar.
- **World:** the five states of each person's thing, each on something that stands there already, and seen from where one builds.
- **Book:** the same `id` for a problem in the bank and as an order, with `traps` and `tells`. The four steps of each «Συνταγή» in the words of chapter 8, or these changed to the book's.
- **Code:** `discs.js` on a floor that had a machine before, the rails rebuilt at every tile, and how long eight arrows really take on a phone.
