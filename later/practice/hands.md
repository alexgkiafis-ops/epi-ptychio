# Practice in the world, from the side of the hands

25/12/2026. One proposal, everything decided. English for us, Greek for every word the player reads. Checked against the code as it is in `/home/alexturing/study_project` (read only). The ten orders at the end are checked by `check-hands.mjs` in this folder against `src/theory`: all right answers are right, and every wrong answer named there fails on exactly the word written. `check-ids.mjs` holds their sentences against `languages.js`, `check-minutes.mjs` the word lists of chapter 3. Run each as `timeout 60 tools/cap.sh node <file>`.

---

## 0. What I decided, in ten lines

1. **One floor plan in every region, three parts, always in the same place:** six places for circles (`οι θέσεις`), a row of ten stones in front of them for a word (`η σειρά`), and the board of the post behind them for a written line (`ο πίνακας`). Automata live on the places, a word always lies in the row, an expression or a rule is always a line on the board. That is how the exam writes too: a drawing, a word, a line.
2. **Five hands cover the exam:** `Στήσε` (circles, arrows, >, double rings), `Γράψε` (a line from tiles), `Πες μια λέξη` (walk or type a word), `Κόψε` (the knife in a word), `Βάλε στη σειρά` (lines or plates in order). Two more belong to all five: `Δοκίμασε` and `Σβήσε`.
3. **Trying costs nothing and is always allowed,** also on a half machine. The game finds the shortest word on which it fails, lays it in the row, and it runs over his own machine. Nothing is taken away. The word stays hanging on the post as his own test, and at the next try it runs first.
4. **Help is the same problem one form easier, on the same floor, with his pieces left where they are:** the word walks → what has to be remembered, and an example under each circle → the names come onto his own circles → the next piece blinks.
5. **No talk box on the floor.** What a person says is written on the slip, in one strip under the goal line, and stays there. Nothing waits for E. The rule that no line leaves before it is read is kept the other way round: a line does not leave at all until he does the next thing, and it is in «Τι ειπώθηκε».
6. **One slip at a time** on the board, one harder one under it. Stepping onto the floor takes it. No list anywhere.
7. **Space (the big yellow button of the right thumb) is `Δοκίμασε`.** X takes the last thing back, as often as he likes. Holding X sweeps the floor, and that can be taken back too.
8. **A finger pulls an arrow by dragging from circle to circle.** Keys do the same with E or with the tile of the letter. One arrow, three ways in, the same snap and the same note at the end.
9. **A letter is a note** (a low, b high, as the Κάμπος has them). A word that is tried is a small tune, and a machine that is right plays its test words and a cadence. There is no sound for «λάθος».
10. **The director's machines are given machines:** they come in a crate, stand on the same places, and the hand is `Πες μια λέξη`: walk the word on which it answers wrong.

---

## 1. The heart

Building a machine on the ground has to feel like drawing it on paper with a pencil that never runs out and an eraser that costs nothing, and then watching a word walk over the drawing. Everything else serves that: the floor is always the same, so the feet know it; every move is one press and is heard; nothing is ever lost; the answer of the world comes in two seconds and is a word, never a verdict.

**The floor** (12,8 × 10,8 m, the size the workshop floor of the village has today), read looking north:

```
        ΠΙΝΑΚΑΣ του στύλου (3,2 × 1,6 m)                 ΣΤΥΛΟΣ: ΝΑΙ · ΟΧΙ · καμπανάκι
        «ΚΑΦΕΣ ΚΑΙ ΝΕΡΟ · a καφές · b νερό»              κορδέλες: ba ✓  (οι λέξεις που έπεσε)
   ─────────────────────────────────────────────────────────────────────────
          ( 1 )            ( 2 )            ( 3 )          οι θέσεις: 3 × 2, r 1,2 m,
                                                           κέντρα ανά 4,4 m, βυθισμένες
          ( 4 )            ( 5 )            ( 6 )          μια παλάμη, θαμπές

        [ ][ ][ ][ ][ ][ ][ ][ ][ ][ ]                     η σειρά: δέκα πλάκες 0,9 m
   ─────────────────────────────────────────────────────────────────────────
   καρφί με τα χαρτάκια · όποιος παρήγγειλε στέκεται εδώ · πάγκος με το βιβλίο πίσω του
```

| Part | What it is for | Who uses it |
|---|---|---|
| Θέσεις | circles and arrows: DFA, NFA, the stack machine (with the pile beside the post) | feet |
| Σειρά | **a word, always:** the word that is tried, the word he walks, the word that is cut, the form that is derived (stones, violet for S), the tape (he is the head) | feet |
| Πίνακας | **a line, always:** the short form of the order; the expression; the rules of a grammar; the lines of δ. What is long (a proof) is a sheet beside the floor | the wing: tiles |

Only what the order needs is awake. The rest stays dull, as the sunk discs are today: an expression order leaves the places under sand (`floor.sand`), an automaton order leaves the board with nothing but the order on it.

**Why three parts and not one machine per kind:** the player learns one place, and the exam's three notations stop being three subjects. The same word `aabb` lies in the same row whether an automaton reads it, a grammar derives it or a knife cuts it.

### The five hands, and the exam

| Exam | What the answer is | Hands |
|---|---|---|
| 1α, 15 | expression or automaton, else a proof | `Γράψε` · `Στήσε` · for «όχι»: `Πες μια λέξη`, `Κόψε`, then the sheet |
| 1β, 10 | a construction on any L, or a counterexample | `Στήσε` on a machine that lies there (turn arrows, lay ε, change double rings) · `Βάλε στη σειρά` |
| 2α, 15 | grammar or stack machine | `Γράψε` rules · `Στήσε` with three cells on each arrow |
| 2β, 10 | closure, complement | `Γράψε` rules (S → S₁ \| S₂) · `Βάλε στη σειρά` |
| 3, 25 | recursive or not, by reduction | `Βάλε στη σειρά` (plates of M′, lines of the proof) · `Πες μια λέξη` on a tape |
| 4, 25 | ten Σωστό/Λάθος | only what can be made: `Πες μια λέξη` (word equations, a counterexample). The verdicts themselves stay on paper in the amphitheatre: on the floor they would be a quiz |

Nothing on the floor is ever chosen among answers. The exercises of `practice/` that are a `choice` are not used here, only those with a `hand`.

---

## 2. Every move: keys, finger, what one sees and hears, how long

In the picture from above, E does what lies under the pigeon, and its words are on the button. Mouse and finger press the thing itself.

| Move | Keys | Finger or mouse | Sees | Hears | Time |
|---|---|---|---|---|---|
| Circle up | E on an empty place: «Σήκωσε κύκλο» | tap the place | springs up 7 cm past its height and settles, a ring of dust, chalk writes q_0 … In a DFA order two «?» click out at its rim | stone «tok», and a small bell one step higher for each circle that is up: the number is heard | 0,35 s |
| The > | the first circle gets it by itself. E at the >: «Πάρε το >», E on another circle: «Βάλε το > εδώ» | drag the > | the two yellow strokes slide in front of the circle | chalk stroke | 0,2 s |
| Arrow | E at a «?» of the rim, **or 1 / 2 anywhere on the circle** (the tiles «a», «b») → walk → E on a circle (on its own: a loop), E on an empty place: «Βάλε το σε καινούργιο κύκλο» | **drag from circle to circle**, the pigeon flies along. If both letters are free, the two tiles stand at the point of the arrow: tap one | a dashed golden line from the tail to the beak. Every place that can take it has a thin ring. On laying, the arrow snaps along its way and its plate drops into the middle | unplug · whip · the note of the letter (a low, b high) | 0,18 s to snap. 1,5 to 2,5 s with the walk |
| Arrow off | E on its plate: «Σήκωσε το βέλος a» | tap the plate | it rolls back to its tail | the note, backwards | 0,15 s |
| Double ring | E in the middle of a circle: «Κάνε τον διπλό» / «Κάνε τον μονό» | tap the circle | the second ring is drawn inside | chalk, one stroke. Off: the same lower | 0,15 s |
| Circle down | E at its handle on the rim: «Βγάλε τον κύκλο q_2 και τα 3 βέλη του» | hold a finger on it 0,6 s | sinks, its arrows roll up, arrows that came to it are «?» again | falling bell | 0,4 s |
| A line | E at the board: «Γράψε». Then the signs themselves (a b, u for ∪, 8 *, 9 (, 0 ), e for ε, Shift for S X Y), or 1 to 9 for the tiles in order. Backspace takes one back, Enter ends a rule, Q leaves the board | the tiles, two rows of four above the thumbs | the line in the strip, large, and the same in chalk on the board. Under it, live: «βγάζει: ε, b, ab, bb, …», the first six words | a click for a sign, the note for a letter | as he types |
| A word | walk it on the machine that lies there: every arrow he takes lays its stone in the row. Or 1 / 2 type it | tap the arrows, or the tiles | stones slide into the row, the one that is read glows | the tune of the word | as he walks |
| The knife | in the row, E between two stones: «Κόψε εδώ» (two knives make x, y, z). W and S on the middle piece: once more, once less | tap between stones, then + and − | the stones of y stand out, and multiply or go | a blade · the notes of y again | 0,2 s |
| In order | E takes a line or a plate, E lays it | drag | the plate on the pigeon's head (`hero.carry`) | lift · lay | as today |
| **Δοκίμασε** | **Space**, or E at the rope of the bell | **the big yellow button**, which says «Δοκίμασε» while he is on the floor | chapter 4 | the bell, once | 0,45 s a letter. A word that has passed before: 0,15 s. E hurries |
| **Σβήσε** | **X**: the last thing back, whatever it was. Again: the one before | «↶» above the stick | the move in reverse | its sound in reverse | 0,15 s |
| **Σκούπισε** | hold X 0,6 s (a ring fills round the key) | hold «↶» | a wave of sand from left to right, the circles go down in its order | sweep, falling bells | 0,8 s. One X brings all of it back |
| Let go | Q: «Άφησέ το» | its button, always in the same place | the arrow goes back to its «?» | back | 0,15 s |

**Why three ways to pull an arrow are one move.** An arrow is a tail, a point and a letter. The «?» of the rim gives tail and letter at once, and it stays because it shows what is still missing: it is how the village teaches «από κάθε κύκλο ένα βέλος για κάθε γράμμα». The tile is the same thing without the walk to the rim, for the twentieth arrow of the evening. The drag is tail, point, then letter, as a pencil does it. Each player is shown one of them, the one of the device he holds, once.

**In an order where two arrows may have one letter** (from the Κάμπος on) the rim has no «?»: there is nothing that «is missing». Tiles are then «a», «b» and «ε», and every press makes a new arrow from the circle he stands on.

**A stack machine** adds one thing: when the arrow has landed, its plate opens and the strip asks its three cells in the words of the legend, «διαβάζει», «βγάζει», «βάζει», three presses. The pile stands beside the post and moves while a word is tried.

**A Turing machine** uses the row as its tape and the board for the lines of δ. A line is written like a rule: state, sign, then the new state and one act (→, ←, or a sign to write). To try it, a carriage runs. When it is right he may be the head himself.

---

## 3. One minute, second by second

### 3.1 An automaton, from an empty floor (village, order 1, with the mistake most people make)

| | He does | The floor |
|---|---|---|
| 0:00 | walks onto the floor | sand runs off the six places, the camera goes up in 0,6 s. Strip: «**Καφετζής** · Η καφετιέρα θέλει και καφέ και νερό, με όποια σειρά.» · «a: μπαίνει καφές · b: μπαίνει νερό · ΝΑΙ: ab, ba · ΟΧΙ: ε, a, bb». Goal: «Σήκωσε έναν κύκλο για την αρχή» |
| 0:03 | E on the place top left | tok. q_0 comes up, the > lays itself before it, «a ?» and «b ?» click out. Goal: «Βάλε τα βέλη: 0 από 2, ή σήκωσε κι άλλον κύκλο» |
| 0:05 | 1 | he holds the a of q_0. Under the strip: «Η ε φτάνει στον q_0. Με ένα a γίνεται a. Σε ποιον κύκλο πάει;» |
| 0:07 | two steps right, E on the empty place | q_1 comes up with the arrow in it: whip, low note. Chalk under it: «π.χ. a» |
| 0:10 | 1, E where he stands | a loop a on q_1 |
| 0:13 | 2, walks right, E on the empty place | q_2 comes up: high note. «π.χ. ab» |
| 0:17 | 1, E. 2, E | one loop on q_2 with the plate «a, b» |
| 0:21 | back to q_0. 2, E where he stands | a loop b on q_0. He thinks: water first changes nothing. Goal: «Κάνε διπλό κάθε κύκλο που παίρνει ΝΑΙ» |
| 0:25 | to q_2, E in its middle | second ring. Goal: «Δοκίμασέ το: Space» |
| 0:28 | **Space** | the bell. Two stones slide into the row: b, a (high, low). The lantern stands at the > |
| 0:29 | | b: the loop of q_0 lights, the lantern stays. a: it rolls to q_1. The lamp ΟΧΙ comes on. The loop b of q_0 is red. Strip: «Η ba έχει και νερό και καφέ. Πρέπει να πάρει ΝΑΙ, και πήρε ΟΧΙ.» A ribbon «ba» hangs on the post |
| 0:32 | E on the plate of the red loop | he holds the b of q_0 again |
| 0:35 | E on the empty place under q_0 | q_3 comes up. «π.χ. b» |
| 0:38 | 2, E where he stands. 1, runs to q_2, E | q_3 has its loop b and its a to q_2. Nothing is missing |
| 0:44 | **Space** | «ba» first, fast: q_3, q_2, ΝΑΙ. The ribbon turns green. Then two words of the coffee man, «ab» ΝΑΙ, «bb» ΟΧΙ. Three notes down to the keynote |
| 0:47 | | Strip: «**Καφετζής** · Δουλεύει! Πέρνα από το καφενείο, κερνάω.» Under his circles, in ink: «q_1: μπήκε μόνο καφές», «q_3: μπήκε μόνο νερό», «q_2: μπήκαν και τα δύο». The slip gets its stamp, and his drawing goes onto the board of the workshop. Steam rises over the roof of the café |
| 0:52 | | the next slip is on the board. Strip, under a thin line: «Επόμενη · **Γειτόνισσα** · Το πλυντήριο θέλει δύο ξεβγάλματα μετά από κάθε πλύση.» |
| 0:55 | E: «Πάρε την» | the sweep, 0,8 s |
| 0:57 | | empty floor, the next order |

One whole machine, one mistake that the world showed, one repair: 47 seconds of hands. The thinking is his.

### 3.2 An expression (Κάμπος, order 3)

| | He does | The floor |
|---|---|---|
| 0:00 | stands at the board, E: «Γράψε» | Strip: «**Μηχανοδηγός** · Δύο βαγόνια σιτάρι κολλητά δεν τα τραβάω. Σπάει ο γάντζος.» · «a: σιτάρι · b: επιβάτες · ΝΑΙ: ε, a, ab, bab · ΟΧΙ: aa, baa». Under it the empty line with its cursor, and the tiles a b ε ∪ * ( ) |
| 0:03 | ( b ∪ a b ) * | each sign clicks, a and b sound. The board writes the same in chalk. While the parenthesis is open: «Η παρένθεση δεν έχει κλείσει.» Then: «βγάζει: ε, b, ab, bb, abb, bab, …» |
| 0:12 | **Space** | the bell. One stone slides into the row: a. On the line the signs light one after the other, looking for something that makes it. Nothing does: the stone stays grey. ΟΧΙ. Strip: «Το τρένο a είναι ένα βαγόνι σιτάρι, μόνο του.» / «Η έκφρασή σου δεν το βγάζει.» Ribbon «a» |
| 0:17 | ( a ∪ ε ) at the end | «(b ∪ ab)*(a ∪ ε)» · «βγάζει: ε, a, b, ab, ba, bb, …» |
| 0:25 | **Space** | «a» fast: the a of the last parenthesis lights with its stone, green. Then «bab»: b, then a and b together with the «ab» of the line. Then «baa», which must not pass: b, a, and for the second a no sign is free. ΟΧΙ, and that is right. Cadence |
| 0:30 | | Strip: «**Μηχανοδηγός** · Αυτά τα τραβάω όλα. Σφύριξε όποτε θες.» On the fifth line of the yard his expression lies as rails (`rails.set`, as today), and on the third a small train b a b a stands coupled from now on |
| 0:35 | | the next slip, with a red corner. Strip: «Επόμενη · **Καροτσέρης** · Φορτώνω πρώτα κασόνια, μετά σακιά. Με μονό φορτίο το κάρο γέρνει.» |
| 0:38 | E: «Πάρε την» | a wet sponge runs over the board, 0,5 s. The empty line, and «ΝΑΙ: ε, aa, ab, bb · ΟΧΙ: a, b, ba» |
| 0:40 | ( a a ) * ( b b ) * | «βγάζει: ε, aa, bb, aaaa, aabb, bbbb, …» |
| 0:50 | **Space** | two stones: a, b. The first star reads the a and wants a second one before it lets go. There is none. ΟΧΙ. «Το ab είναι ένα κασόνι κι ένα σακί: δύο πράγματα.» / «Η έκφρασή σου δεν το βγάζει.» Ribbon «ab» |
| 0:54 | ∪ a ( a a ) * b ( b b ) * | «βγάζει: ε, aa, ab, bb, aaaa, aaab, …» |
| 1:02 | **Space** | «ab» green, and so on |

The lists after «βγάζει:» in these tables are what the code gives (`check-minutes.mjs`).

### 3.3 A grammar (Βουνό, order 7)

| | He does | The floor |
|---|---|---|
| 0:00 | at the board, E: «Γράψε» | Strip: «**Δέσπω** · Θέλω καμάρα που διαβάζεται ίδια κι από τις δύο όχθες.» · «ΝΑΙ: ε, a, aba, abba · ΟΧΙ: ab, abb». The line «S → » with its cursor, tiles a b S \| ε. In the row one violet stone: S |
| 0:03 | a S a | as soon as the piece is whole, the row shows it as stones: a, the violet S, a |
| 0:06 | \| b S b \| ε | «S → aSa \| bSb \| ε» · «βγάζει: ε, aa, bb, aaaa, abba, baab, …» |
| 0:14 | **Space** | the bell. One grey stone lies in the row: a. The S beside it tries its three pieces, each lights on the line, none makes it. ΟΧΙ. Strip: «Η a διαβάζεται ίδια κι από τις δύο μεριές.» / «Οι κανόνες σου δεν τη βγάζουν.» Ribbon «a» |
| 0:19 | \| a \| b | «S → aSa \| bSb \| ε \| a \| b» · «βγάζει: ε, a, b, aa, bb, aaa, …» |
| 0:24 | **Space** | «a» fast, green. Then «abba» is built in the row from both ends, two stones a step: S, aSa, abSba, abba, and the piece that was used lights each time. Then «ab», which must not come out: grey, nothing fits. ΟΧΙ, right. Cadence |
| 0:30 | | Strip: «**Δέσπω** · Η ίδια πέτρα δεξιά κι αριστερά, ως τη μέση. Θα κρατήσει.» On the path to the steps a small arch a b a stands from now on, and one walks under it |
| 0:35 | | the next slip, with a red corner. Strip: «Επόμενη · **Μήτσος** · Πρώτα κρεμάω καμπίνες, μετά βαρίδια. Κάθε βαρίδι σηκώνει ως δύο καμπίνες.» |
| 0:38 | E: «Πάρε την» | the sponge. «S → », and one violet S in the row |
| 0:40 | a a S b \| ε | «βγάζει: ε, aab, aaaabb, …» |
| 0:47 | **Space** | one grey stone: b. «Η b είναι ένα βαρίδι χωρίς καμπίνα.» / «Σηκώνεται, αλλά οι κανόνες σου δεν τη βγάζουν.» Ribbon «b» |
| 0:51 | \| S b | «βγάζει: ε, b, bb, aab, bbb, aabb, …» |
| 0:55 | **Space** | «b» green. Then two grey stones: a, b. One cabin and one weight, and no rule hangs a single cabin. Ribbon «ab» |
| 0:59 | \| a S b | «βγάζει: ε, b, ab, bb, aab, abb, …» |
| 1:03 | **Space** | both ribbons green, the cadence |

### 3.4 The other two hands, in a few lines

**`Πες μια λέξη`, the director's machine (order 5).** Five circles stand there, built, with words on them. He stands on the > and walks: every arrow that takes him lays its stone in the row and sounds. «Τέλος λέξης» is the button that Space is now. Two lamps answer: the machine's, and on the post of the ramp what is true. `aabb`: both ΝΑΙ, «Η aabb έχει δύο και δύο. Είπε ΝΑΙ, και σωστά.» `aaabb`: the machine ΝΑΙ, the truth ΟΧΙ, and the circle where the third a stayed in place is red.

**`Κόψε`, the duel (order 6).** The plate of the machine says p = 4. He types a word of the language with at least four letters: `aaaabbbb` lies in the row. Two knives fall where the director cuts (`opponent()` of `pumping.js`): x = ε, y = a. He presses S on the piece y: it goes, and `aaabbbb` is left, three and four. The lamp of the truth says ΟΧΙ, the machine has to say what it said before. If he had typed `abababab`, the knives fall round `ab`, and whatever he does with W and S the word stays in the language: the director's tape prints «ΕΚΟΨΑ y = ab. ΟΣΕΣ ΦΟΡΕΣ ΚΙ ΑΝ ΤΟ ΒΑΛΕΙΣ, ΜΕΝΟΥΝ ΙΣΑ.»

---

## 4. `Δοκίμασε`: what happens, exactly

1. Space. The bell. Nothing has to be finished first.
2. The words that hang on the post run first, 0,15 s a letter, and each ribbon turns green or stays as it is.
3. The check: `differ` of `automata.js` (and `judge` of `coast/village-play.js` for an automaton), `fails` of `practice/langs.js` for an expression, `differ` of `grammar.js` up to 8 letters for rules, `differ` of `pushdown.js`, `run` of `turing.js` on all words up to 6.
4. **A word fails.** It slides into the row and runs at 0,45 s a letter. What is said is always one of four shapes, a whole sentence about this word, with the order's own words:

| What is wrong | What runs | Strip |
|---|---|---|
| a word gets the wrong lamp (the first time, always this) | the lantern, to the circle where it ends. What `judge` blames is red: the circle that holds two things with the arrow that brought the second one there, or the ring that is wrong | «Η ba έχει και νερό και καφέ. Πρέπει να πάρει ΝΑΙ, και πήρε ΟΧΙ.» |
| the same circle is to blame a second time: it remembers two things as one (`judge`: kind 'two') | two lanterns, one word each, end on the same circle. It is red, and the arrows that brought them there blink. Then both read one letter more | «Η ε και η b φτάνουν και οι δύο στον q_0.» / «Με ένα a ακόμα γίνονται a και ba.» / «Η ba θέλει ΝΑΙ, η a ΟΧΙ.» / «Από τον ίδιο κύκλο παίρνουν την ίδια απάντηση.» |
| the word runs into a «?» | the lantern shakes at the socket (`on.stay`), the «?» blinks | «Η ab φτάνει στον q_1 και έρχεται b.» / «Από τον q_1 δεν φεύγει βέλος b.» |
| a line makes a word it must not, or does not make one it must | the signs or the pieces of the line light with the stones, as far as they get | «Η έκφρασή σου βγάζει το aa: δύο βαγόνια σιτάρι κολλητά.» · «…Οι κανόνες σου δεν τη βγάζουν.» |

5. **Nothing fails.** Two words of the person who ordered, one for ΝΑΙ and one for ΟΧΙ, the cadence, and chapter 5.
6. A right machine with more circles than are needed is right. One line more: «Δουλεύει. Ο q_3 και ο q_4 κάνουν την ίδια δουλειά: φτάνει ο ένας.» With the fewest there can be, the slip gets a small star.
7. In a DFA order of the village, right words with arrows still missing: «Δέχεται τις σωστές λέξεις. Λείπουν 2 βέλη: κάθε κύκλος θέλει ένα για κάθε γράμμα.» and the «?» blink. From the Κάμπος on, where «Μαντεύω» has been taught, a machine without them is right, as it is in the exam.

The word «Λάθος» is never written, and the lamp ΟΧΙ never comes on for the player: it answers the word.

---

## 5. The loop, from the order to what stays

| | What | Seconds |
|---|---|---|
| 1 | **The slip.** One lies on the board, and its sentence is on the strip as soon as he is within 9 m. Under it on the spike a second one with a red corner: «Δύσκολο: όπως στην εξέταση». E at the spike turns the red one up, and back. That is all the choosing there is | 0 |
| 2 | **He takes it** by walking onto the floor. Sand off, camera up, goal there. The person says nothing more: the line is on the strip, with the name. It is also in «Τι ειπώθηκε» (`ui.wrote`) | 1 |
| 3 | **He builds.** The goal line counts what is still open: «Βάλε τα βέλη: 3 από 8, ή σήκωσε κι άλλον κύκλο» | his own |
| 4 | **He tries,** as often as he likes | 2 to 4 each |
| 5 | **It holds.** Cadence. One line of thanks on the strip. What each circle remembers is written under it in ink (for a line: the sentence as the paper wants it, «Ναι, είναι κανονική: την περιγράφει η …»). `game.won(skills, { spot, hard })` | 3 |
| 6 | **Something stays.** The one small change of that order happens in the place, at once and for good (`mem.done[id]`, and whatever shows from far in `game.shared.lit`). The slip, stamped, goes onto the board of the workshop with his own drawing or line on it: one wall that fills, and what is on it he made | 2 |
| 7 | **The next slip** is on the board 5 s after the cadence, its sentence on the strip under a thin line. E: «Πάρε την» sweeps the floor and begins. He may also walk away: nothing asks for him | 5 to 10 |

**What comes next** (the rule the hands need, the rest is the teacher's side): the twin of what he failed twice, one form easier, comes back after one other order. Else the skill worth most points in the exam that is still below KNOWN (`skills/index.js`, `readiness`). Never the same skill twice in a row. Two clean ones in a skill raise its form. The red slip is always the highest form of the kind the exam asks most in this region.

**The forms of one order,** from most help to none. This is also where the clueless farm:

| Form | Automaton | Line (expression, rules) |
|---|---|---|
| 1 `Περπάτα` | the machine lies there. Walk this word. Then: walk one that gets ΝΑΙ | the line stands there. Type a word it makes, then one it does not |
| 2 `Λείπει κάτι` | circles with their words, two or three arrows are «?» | one hole in the line: (b ∪ ab)*(□ ∪ ε) |
| 3 `Γραμμένοι κύκλοι` | six places with a sentence each, three of them are not needed (as the telegraph of the village) | the skeleton with all its holes: (□ ∪ □)*(□ ∪ □) |
| 4 `Άδειο πάτωμα` | six blank places, as in the exam | the empty line |
| red | form 4 with a language of an old exam, and the sentence of the paper at the end. For «όχι»: the word, the cut, and the sheet with its four lines | the same, with the button «Δεν γίνεται με έκφραση» |

**It pays inside the grade.** Every order names its skills and, where it is one, the question of the exam it comes from (`asked`). `game.won` moves «Αν έγραφες σήμερα». The page «Πρόοδος» gets one line for each region: «Παραγγελίες: 23, από αυτές 5 όπως στην εξέταση», and a press on it shows the board of the workshop.

**Rides.** In the train, the boat and the cable car somebody hands over a napkin with a drawing (`ui/drawing.js`), always form 1: «Ποια λέξη το περνάει;», typed with the two tiles. The ride does not wait. A napkin that was not answered goes into the bag and is the top slip at the next workshop.

**The bench.** One bench stands behind the reader's edge of every floor, so whoever sits sees the floor he built and the country behind it. E: «Κάθισε». The book opens on the page of the slip that lies on the board. Its «Δοκίμασε» take the same tiles and the same checks, and a problem solved there counts as an order of form 2. Standing up is one press, and the floor is as he left it.

---

## 6. After a mistake, after three, and when he comes back

The count is of tries on this order. Each step adds to the one before, and nothing he built is touched.

| Tries that failed | What comes by itself | In the code |
|---|---|---|
| 1 | the word walks, one sentence about it, the piece is red, the ribbon hangs | chapter 4 |
| 2 | **what has to be remembered,** one sentence from the person: «Το νερό που μπήκε πρώτο πρέπει να το θυμάται. Θέλει δικό του κύκλο.» Under every circle, in chalk, the shortest word that reaches it: «π.χ. ab». For a line: two rows on the board, «πρέπει: ε, a, b, ab, ba, bb» over «βγάζει: ε, b, ab, bb, abb, bab» | `examples(built)` of `village-play.js` · `words()` of `automata.js` and `grammar.js` · `game.lost(skills, { spot, sign })` |
| 3 | **«Πάμε μαζί.» The names come onto his own circles.** Each circle of his that stands for one thing gets its sentence («μπήκε μόνο καφές»). One that mixes two is red: «Εδώ μπερδεύονται δύο πράγματα.» What is missing is written on an empty place, which blinks. From now on the strip asks every arrow in those words: «Μπήκε μόνο καφές, και μπαίνει νερό. Τι ισχύει τώρα;» For a line: the skeleton with its holes is laid over what he wrote, and what fits stays | the pairs of the product of his machine with the right one: a circle with one partner is clean · `stuck(spot)` |
| 4 | **the next piece blinks:** one «?» and the circle where it goes, or one hole with two tiles. He lays it himself, piece after piece, to the end | `hint` |

An order finished after step 4 counts with `hard: .5`, and its twin comes back after one other order, one form easier. Nobody ever says how many tries it took, and no line anywhere compares him with anybody.

He can also ask at any time: E on the person gives the next step at once, with no question.

**He walks off the floor in the middle.** The camera comes down one metre outside the edge (two limits, as `floor.inside(x, z, on ? 1.9 : .5)`), the arrow he held goes back to its «?». Everything else stays: `mem.floor = { n, text }` after every move, with the order, the tries, the ribbons and what X can still take back.

**He closes the page.** The same. On the way back the goal line says «Συνέχισε: η καφετιέρα του καφετζή» only while he is within 9 m of the floor. Nobody sends him there.

**He comes back after days.** The floor, the slip and the ribbons are as they were, and the strip shows the order again. If he sweeps, the order stays and its tries begin at nought.

**He turns up the other slip in the middle.** His machine is kept with the first slip, and comes back with it.

**He leaves the region.** Nothing happens. An order is never in a goal that leads on, and no road is behind one.

---

## 7. What stands where on the screen

Everything that has to be read is HTML at full size. The picture at 640 × 360 carries circles, arrows, stones and single letters, which it can.

**Computer, and a phone on its side**

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│▶ Βάλε τα βέλη: 3 από 8, ή σήκωσε κι άλλον κύκλο   G ▾                      ▭  L    │
│┌─ Καφετζής ─────────────────────────────────────────┐                             │
││ Η καφετιέρα θέλει και καφέ και νερό, με όποια σειρά. │    ┌ΚΑΦΕΣ ΚΑΙ ΝΕΡΟ┐  ΝΑΙ ΟΧΙ │
││ a: μπαίνει καφές · b: μπαίνει νερό                   │    └──────────────┘   🔔    │
││ ΝΑΙ: ab, ba · ΟΧΙ: ε, a, bb            [στην εξέταση]│                 ba        │
││ ↳ Η ba έχει και νερό και καφέ. Πρέπει να πάρει ΝΑΙ…  │                           │
│└──────────────────────────────────────────────────────┘                           │
│                >(q_0)──a──▶(q_1)──b──▶((q_2))                                      │
│                  ↺ b        ↺ a         ↺ a, b                                     │
│                 ( · )       ( · )        ( · )                                     │
│               [b][a][ ][ ][ ][ ][ ][ ][ ][ ]                    ο καφετζής         │
│                                                                                    │
│  [1 a] [2 b]      [E  Σήκωσε το βέλος b · Κύκλος q_0]    [X Σβήσε]  [Space Δοκίμασε]│
└────────────────────────────────────────────────────────────────────────────────────┘
```

- Top left the goal line, as everywhere. Under it the **strip of the order**, where the card of the goal stands elsewhere: who, the sentence, the letters, two or three words for ΝΑΙ and for ΟΧΙ, and after a try the line about the word. «στην εξέταση» turns the sentence into L = {w ∈ {a,b}* | …} and back.
- The floor has the rest of the picture, still, as `plan.frame` sets it today.
- Bottom: tiles left, what E does in the middle, X and Space right. On a phone on its side the thumbs have the two corners and the floor fits between them (`fit()` of `plan.js`).
- While he writes, the strip grows by the line with its cursor and «βγάζει:», and the tiles stand in the bottom row. The pigeon stands at the board, and the floor stays in the picture.
- A sheet (red orders, proofs) takes the left half (`createAnswer(…, { beside: true })`), the floor the right.

**Phone, upright (390 × 844)**

```
┌──────────────────────────────┐
│▶ Βάλε τα βέλη: 3 από 8    ▾  │ ▭  ❙❙
│┌ Καφετζής ─────────────── ▾ ┐│   the strip: two lines. A tap opens
││ Καφές και νερό, με όποια    ││   the letters and the words for ΝΑΙ, ΟΧΙ
││ σειρά.   a καφές · b νερό   ││
││ ↳ Η ba πρέπει να πάρει ΝΑΙ… ││   after a try
│└────────────────────────────┘│
│            ΝΑΙ ΟΧΙ  🔔  ba   │   post and ribbons, in the picture
│  >(q_0)──a─▶(q_1)──b─▶((q_2))│
│    ↺b        ↺a        ↺a,b  │   the six places fill the width:
│   ( · )     ( · )      ( · ) │   a circle is 77 px, a finger finds it
│  [b][a][ ][ ][ ][ ][ ][ ][ ] │   the row, just above the thumbs
│                              │
│  ↶                  [a] [b]  │   ↶ above the stick, tiles above the button
│ (stick)           [Άφησέ το] │   «Άφησέ το» only while he holds something
│                  ( ΔΟΚΙΜΑΣΕ )│   the yellow button (`game.jumpLabel`)
└──────────────────────────────┘
```

- Finger on the picture: tap an empty place to raise it, **drag from circle to circle for an arrow**, tap a circle for the second ring, hold a circle to send it down, tap a plate to lift its arrow. The stick is only for walking a word.
- While he writes: the picture keeps the upper half, the line stands under it at 28 px, the tiles are two rows of four at 80 × 56 px (a b ε ⌫ over ∪ * ( ), or a b S ⌫ over | ε X Y), «Δοκίμασε» right under them, «Φύγε» left. The stick is away.
- Nothing is ever shown over the row or the places: the strip folds to its two lines while a word runs.

---

## 8. How it grows from region to region

The floor has the same plan everywhere, in the stone of the place. Each region adds one or two hands and keeps the keys of the old ones.

| Region | New hands | What wakes on the floor | Kinds of order | The director sells |
|---|---|---|---|---|
| Χωριό | `Στήσε` · `Πες μια λέξη` | the places | walk a word · arrows that are missing · written circles · the empty floor, DFA only | nothing yet |
| Κάμπος | `Γράψε` a line · arrows that are turned round, ε, two with one letter · `Κόψε` · the sheet beside the floor | + the board. + the row with knives | expression for a language · the same language as automaton · the automaton for the reverse, the complement · a word that fools · the duel | a machine with k circles that «counts». The word, then the duel |
| Βουνό | `Γράψε` with capital letters: rules · the plate with three cells, and the pile | + the row as stones that derive | rules for a language · the derivation of one word, by hand · a stack machine · L ∩ R | a grammar «for everything»: a word it makes and must not |
| Οροπέδιο | the row as a tape, he as the head · lines of δ | + the board with lines | be the machine on a word · the line that is missing · ΝΑΙ, ΟΧΙ or never: walk until a square gets its chalk number twice · two machines in turns | a machine that «always answers»: the word on which it never stops |
| Πύργος | `Βάλε στη σειρά`: plates of M′ on the bench, lines of the reduction | the bench of plates stands where the row is | build M′ for a property of machines · both columns of the trial · the proof in order | the Παντογνώστης himself |

The slips of a region ask what that region taught, and one in four is from a region before it, at the form he has reached there, so that question 1 is still in the hands when he stands at the Πύργος.

**Where the floor is** (for the side that owns the places to confirm): the workshop floor of the village as it is. In the Κάμπος the exit plan of the signal, south of the road, which has seven places and keeps them, with the fifth line of the yard for the rails of what he writes. In the Βουνό the earth of Δέσπω with the board of the crane. In the Οροπέδιο the strip in the yard of the Αρχείο. In the Πύργος the bench of the landing. Never the plan of a machine that runs: the signal, the tolls and the boat keep theirs.

---

## 9. What exists, and what is new

### Exists, and is used as it is

| For | Code |
|---|---|
| Places that go up and down, «?» at the rim, the handle, blank or written, red and blinking, the whole floor as one text | `land/discs.js`, `land/hands.js`, `land/plan.js`, `land/look.js` |
| An arrow laid into an empty place, which comes up with it | in the Κάμπος that is being built: «Βάλε το στον ίδιο κύκλο, ή σε άδεια θέση για καινούργιο» |
| Two arrows with one letter, ε, turning round, several lanterns | `land/many.js`, `land/crowd.js` |
| Three cells on an arrow, the pile | `land/stacker.js`, `land/stackhands.js`, `land/pile.js` |
| Stones that derive, a grey word that is not made, rules written with buttons | `land/slab.js` (bench, `derive`, `ghost`, `want`), `land/rules.js` (`pen`, `choices`, `sign`, `finish`) |
| A row of squares without a machine, he as the head, a carriage, lines with plates | `land/strip.js` (`machine: null, plain: true`), `land/striphands.js` |
| Chalk numbers on circles, and «twice» | `land/chalk.js` |
| An expression as rails, the way of a word through it, its pieces with their paths | `land/rails.js`, `land/track.js` (`createNet`, `route`, `spell`) |
| The tiles a b ∪ * ( ) with their keys, and what is written on a board in the world | the telegraph of the Κάμπος |
| The lantern, the post, the ribbons with the last three words, sand over the floor | `floor.js`: `roll`, `light`, `hang`, `sand`, `sign` |
| The picture from above for every screen, a tap on the floor | `plan.frame`, `fit()`, the `ground` spot and `src/main.js` |
| The shortest word on which two things differ | `automata.differ`, `grammar.differ`, `pushdown.differ`, `practice/langs.js` `fails`, `practice/asks.js` `off` |
| Which circle holds two things, which ring is wrong, an example for each circle | `coast/village-play.js`: `judge`, `examples` |
| The duel | `theory/pumping.js`: `opponent`, `beats`, `escape`, `pump`, `splits` |
| A machine on a tape | `theory/turing.js`: `run`, `answer`, `show` |
| Languages with a sentence, a least machine, what each state means, an expression | `practice/langs.js`: `ends has hasnt starts mod length atleast atmost two`, `REGULAR` (20 of the exams), `FREE` (14), `HARD` (8) |
| Grammars with what the rules do | `practice/grams.js`: `KINDS` |
| What a hand is, as data with `check`, `why`, `best` | `practice/doing.js` |
| Proofs in order, holes, rules, Σωστό or Λάθος on a sheet beside the machine | `ui/answer.js`, `ui/marking.js`, `sheets/` |
| The word, the stack, the tape and buttons for the panel | `ui/pieces.js`, `ui/ring.js` |
| Goal with «θέλουμε» and «γιατί», memory, skills, the page «Πρόοδος» | `game.goal`, `game.mem`, `game.won`, `game.lost`, `game.stuck`, `ui/sheet.js` |
| The big button with another word, a jump that is only heard | `game.jumpLabel`, `hero.jumps = false`, `on.jump` |

### New

| # | What | Where | Size |
|---|---|---|---|
| 1 | **The floor of the workshop:** places, row, board and post as one thing with one text, which takes an order, wakes what it needs, tries, sweeps | `land/workfloor.js`, over discs, many, stacker, strip, slab | 350 lines |
| 2 | **The row** as one piece: stones for a word, the one that is read, grey, knives, the middle piece more or less often, a form that derives, the tape | `land/row.js`, from the bench of slab.js and strip.js | 220 |
| 3 | **X:** every move of the hands with its reverse, also the sweep, kept in the text of the floor | `land/hands.js`, `rules.js`, `stackhands.js` | 120 |
| 4 | **Tiles that take an arrow** from the circle he stands on · the > that lays itself and is carried · the middle of a circle is only the second ring | `land/discs.js`, `many.js` | 80 |
| 5 | **Drag from circle to circle,** hold to send down, with finger and mouse | `floor.js` and where `src/main.js` reads the `ground` spot | 140 |
| 6 | **Try at any time:** the lantern at a «?», the kept words first and fast, their ribbons green | `workfloor.js`, `floor.hang` | 90 |
| 7 | **The strip of the order:** who, sentence, letters, words, the line after a try, «στην εξέταση» | `ui/pieces.js` `order()`, `play.css` | 150 |
| 8 | **One writing line** for expression, rules and δ, with «βγάζει:» live | from the telegraph panel and the pen of rules.js | 180 |
| 9 | **The signs of a line light with the stones** | `route()` of track.js for an expression, `derivation()` for rules | 90 |
| 10 | **An order as data,** its judge, and what comes next | `practice/orders.js`, `practice/orders/<region>.js`, `test/orders.test.js` | 300 and the data |
| 11 | **The ladder of help:** names onto his own circles, the skeleton with holes | `practice/orders.js` | 150 |
| 12 | **The spike with two slips, the board of what he made** (one `game.writing`) | `workfloor.js` | 110 |
| 13 | Sounds: the bell that rises with the circles, whip, sweep, cadence | the `sounds.js` of each region | small |
| 14 | «↶» above the stick, «Δοκίμασε» on the yellow button | `play.css`, `workfloor.js` | small |

An order, as `practice/orders.js` holds it:

```js
{ id: 'coast-coffee', region: 'coast', who: 'cafe', form: 4, kind: 'build',        // build | line | rules | word | cut | stack | tape | order
  says: 'Η καφετιέρα θέλει και καφέ και νερό, με όποια σειρά.',
  letters: { a: 'μπαίνει καφές', b: 'μπαίνει νερό' }, asks: 'Μπήκαν και τα δύο;', board: 'ΚΑΦΕΣ ΚΑΙ ΝΕΡΟ',
  exam: 'L = {w ∈ {a,b}* | η w έχει τουλάχιστον ένα a και τουλάχιστον ένα b}', asked: '2014-07 1α',
  right: { …a machine of automata.js… }, means: { q0: 'δεν μπήκε τίποτα ακόμα', q1: 'μπήκε μόνο καφές', q2: 'μπήκε μόνο νερό', q3: 'μπήκαν και τα δύο' },
  yes: ['ab', 'ba'], no: ['', 'a', 'bb'], why: w => '…a whole sentence about w in the words of the order…',
  remember: 'Το νερό που μπήκε πρώτο πρέπει να το θυμάται. Θέλει δικό του κύκλο.',
  wrongs: [{ built: { … }, word: 'ba' }],                                            // the test holds each against its word
  thanks: 'Δουλεύει! Πέρνα από το καφενείο, κερνάω.', change: 'coffee', skills: ['dfa-design', 'dfa-two-things'] }
```

`test/orders.test.js` does for every order what `check-hands.mjs` does for these ten: the right answer has no word against it, every wrong one falls on its word, `why(word)` is a sentence for every word up to six letters, every line has at most 14 words, and no order needs more circles than the floor has places.

---

## 10. Ten orders

Only people who stay in the place sign a slip: the three of the village, the engine driver, the carter, Δέσπω, Μήτσος. A classmate signs one only while he or she is still there. Once they have woken up in the classroom the same slip is signed by whoever keeps the place, with the same words.

Every line a person says has at most 14 words and says one thing. «Πέφτει» is the first word, shortest first, on which the wrong answer and the language differ. All of it ran through `check-hands.mjs`, and `check-ids.mjs` holds each sentence against the entry of `src/theory/languages.js` that is named, on every word up to nine letters.

### 1. Η καφετιέρα · Χωριό · `Στήσε`, άδειο πάτωμα

| | |
|---|---|
| Who | Καφετζής. On the slip: «Η καφετιέρα θέλει και καφέ και νερό, με όποια σειρά.» |
| Why | «Ρωτούσε τον πύργο αν μπήκαν και τα δύο. Γι' αυτό κόλλησε.» |
| Letters | a: μπαίνει καφές · b: μπαίνει νερό. The post asks: «Μπήκαν και τα δύο;» ΝΑΙ: ab, ba, aab · ΟΧΙ: ε, a, bb |
| Language | L = {w ∈ {a,b}* \| η w έχει τουλάχιστον ένα a και τουλάχιστον ένα b}. July 2014, 1α. `bothLetters` of `languages.js` |
| Answer | Four circles, and it cannot be done with fewer. q_0 «δεν μπήκε τίποτα» with the >. q_1 «μόνο καφές». q_2 «μόνο νερό». q_3 «και τα δύο», double. q_0: a → q_1, b → q_2. q_1: a → q_1, b → q_3. q_2: a → q_3, b → q_2. q_3: a, b → q_3 |
| Most common wrong | Three circles in a row, «τίποτα, καφές, και τα δύο», and the b of the first is a loop. **Πέφτει στην ba:** has to get ΝΑΙ, gets ΟΧΙ. «Η ba έχει και νερό και καφέ. Πρέπει να πάρει ΝΑΙ, και πήρε ΟΧΙ.» |
| After two | «Το νερό που μπήκε πρώτο πρέπει να το θυμάται. Θέλει δικό του κύκλο.» |
| Thanks | «Δουλεύει! Πέρνα από το καφενείο, κερνάω.» |
| What stays | Steam over the roof of the café and a cup on the table of the square. His line is no longer «Κόλλησε και η καφετιέρα…» but «Καφέ; Κερνάω εγώ.» |

### 2. Το πλυντήριο · Χωριό · `Στήσε`, άδειο πάτωμα

| | |
|---|---|
| Who | Γειτόνισσα. «Το πλυντήριο θέλει δύο ξεβγάλματα μετά από κάθε πλύση. Αλλιώς μένει σαπούνι.» |
| Letters | a: πλύση · b: ξέβγαλμα. «Βγήκαν καθαρά;» ΝΑΙ: ε, b, abb, abbabb · ΟΧΙ: a, ab, aabb, abba |
| Language | L = {w ∈ {a,b}* \| μετά από κάθε a ακολουθούν τουλάχιστον δύο b}. June 2019, 1α. `twoBAfterA` |
| Answer | Four circles, no fewer. q_0 «καθαρά», > and double. q_1 «θέλει δύο ξεβγάλματα». q_2 «θέλει ένα ξέβγαλμα». q_3 «έμεινε σαπούνι», the trap. q_0: b → q_0, a → q_1. q_1: b → q_2, a → q_3. q_2: b → q_0, a → q_3. q_3: a, b → q_3. As a line: (b ∪ abb)* |
| Most common wrong | Three circles: a second a «starts counting again» and goes to q_1. **Πέφτει στην aabb:** has to get ΟΧΙ, gets ΝΑΙ. «Στην aabb ήρθε δεύτερη πλύση πριν από τα ξεβγάλματα.» / «Πήρε ΝΑΙ, και έμεινε σαπούνι.» |
| After two | «Αν χαλάσει μία φορά, δεν διορθώνεται. Βάλε έναν κύκλο απ' όπου δεν φεύγεις.» |
| Thanks | «Μοσχομύρισαν! Να 'σαι καλά.» |
| What stays | A second line of clean washing over the main street, and steam from her window |

In the same family, for the Λιμενάρχης: «Ο γερανός φορτώνει ως δύο κασόνια στη βάρκα. Οι επιβάτες δεν μετράνε.» (το πολύ δύο a, February 2012, 1α, `atMostTwoA`). The wrong machine keeps the third a on the last circle and falls on aaa.

### 3. Το τρένο του μηχανοδηγού · Κάμπος · `Γράψε` έκφραση

| | |
|---|---|
| Who | Μηχανοδηγός. «Δύο βαγόνια σιτάρι κολλητά δεν τα τραβάω. Σπάει ο γάντζος.» / «Γράψε στο Βουνό ποια τρένα παίρνω.» |
| Letters | a: βαγόνι με σιτάρι · b: βαγόνι με επιβάτες. ΝΑΙ: ε, a, ab, bab, aba · ΟΧΙ: aa, baa, aab |
| Language | L = {w ∈ {a,b}* \| η w δεν περιέχει aa}. The half of September 2019, 1α. Not in `languages.js` yet: `hasnt('aa')` of `practice/langs.js` |
| Answer | (b ∪ ab)*(a ∪ ε). Right too: (a ∪ ε)(b ∪ ba)*, and whatever `fails()` finds no word against |
| Most common wrong | (b ∪ ab)*, the a at the end forgotten. **Πέφτει στην a:** has to come out, does not. «Το τρένο a είναι ένα βαγόνι σιτάρι, μόνο του.» / «Η έκφρασή σου δεν το βγάζει.» With (a ∪ b)*: «Η έκφρασή σου βγάζει το aa: δύο βαγόνια σιτάρι κολλητά.» |
| After two | «Κάθε a θέλει ένα b μετά. Μόνο το τελευταίο a μένει μόνο του.» |
| Thanks | «Αυτά τα τραβάω όλα. Σφύριξε όποτε θες.» |
| What stays | On the third line of the yard a small train b a b a stands coupled. His expression lies as rails on the fifth line until the next one is written |

### 4. Το κάρο · Κάμπος · `Γράψε` έκφραση, κόκκινο χαρτάκι

| | |
|---|---|
| Who | Καροτσέρης. «Φορτώνω πρώτα κασόνια, μετά σακιά. Με μονό φορτίο το κάρο γέρνει.» |
| Letters | a: κασόνι με ψάρια · b: σακί αλεύρι. «Φεύγει ίσιο;» ΝΑΙ: ε, aa, ab, bb, aaab · ΟΧΙ: a, b, ba, aab |
| Language | L = {aⁿbᵐ \| n, m ≥ 0 και n + m άρτιο}. September 2016, 1α. `evenTotal` |
| Answer | (aa)*(bb)* ∪ a(aa)*b(bb)* |
| Most common wrong | (aa)*(bb)*. **Πέφτει στην ab:** «Το ab είναι ένα κασόνι κι ένα σακί: δύο πράγματα.» / «Η έκφρασή σου δεν το βγάζει.» With (aa ∪ bb ∪ ab)*, which falls on abaa: «Η έκφρασή σου βγάζει το abaa: σακί πριν από κασόνια.» |
| After two | «Ζυγό φορτίο βγαίνει με δύο τρόπους: ζυγά και ζυγά, ή μονά και μονά.» |
| At the end, in ink | «Ναι, είναι κανονική: την περιγράφει η κανονική έκφραση (aa)*(bb)* ∪ a(aa)*b(bb)*.» |
| Thanks | «Ίσιο σαν χάρακας. Πάω για τη γέφυρα.» |
| What stays | The cart leaves loaded, and from then on goes up and down the road to the bridge |

### 5. Ο Ισομετρητής · Κάμπος · `Πες μια λέξη`

| | |
|---|---|
| Who | A crate with the seal of the Πύργος on the ramp. Its card: «ΙΣΟΜΕΤΡΗΤΗΣ. ΛΕΕΙ ΝΑΙ ΟΤΑΝ ΤΑ ΚΑΣΟΝΙΑ ΕΙΝΑΙ ΟΣΑ ΤΑ ΣΑΚΙΑ. ΑΠΑΝΤΑΕΙ ΣΩΣΤΑ ΣΕ ΟΛΑ.» Λένα: «Μας το έστειλε ο διευθυντής του πύργου. Πριν το πληρώσω, δοκίμασέ το.» |
| What lies there | Five circles in a row, built, with words: «2 σακιά παραπάνω», «1 σακί παραπάνω», «ίσα» (> and double), «1 κασόνι παραπάνω», «2 κασόνια παραπάνω». a goes right and stays on the last, b goes left and stays on the first |
| Language it promises | {w ∈ {a,b}* \| η w έχει όσα a όσα b}. No automaton has it. `equalAb`, September 2006 |
| Answer | **aaabb**, the first there is: three and two, and it says ΝΑΙ. Also aaabbb, where it says ΟΧΙ |
| Most common try | aabb, or abab: there it is right. «Η aabb έχει δύο και δύο. Είπε ΝΑΙ, και σωστά.» |
| After two | «Έχει πέντε κύκλους. Δώσ' του πιο πολλά κασόνια στη σειρά από όσα χωράει.» After three, his steps leave chalk numbers, and the last circle blinks when he stands on it a second time |
| When he has it | Λένα: «Τρία κασόνια, δύο σακιά, και λέει ίσα. Το στέλνω πίσω.» |
| What stays | The crate is nailed shut at the end of the ramp, with a label: «ΓΥΡΙΖΕΙ ΣΤΟΝ ΠΥΡΓΟ». Under the director's poster on the wall of the station, in Λένα's hand: «aaabb» |

### 6. Όσους κύκλους κι αν έχει · Κάμπος · `Πες μια λέξη` και `Κόψε`, κόκκινο χαρτάκι

| | |
|---|---|
| Who | The tape of the telegraph: «ΔΙΕΥΘΥΝΤΗΣ: Ο ΝΕΟΣ ΙΣΟΜΕΤΡΗΤΗΣ ΕΧΕΙ p ΚΥΚΛΟΥΣ. ΟΣΟΥΣ ΖΗΤΗΣΕΤΕ.» Λένα: «Λέει ότι με πιο πολλούς κύκλους θα μετράει. Δείξ' του ότι δεν φτάνουν ποτέ.» |
| Language | L = {w ∈ {a,b}* \| η w έχει όσα a όσα b}. Is it regular? No. The shape of a 1β with «όχι» |
| How it goes | He says p (4 on the plate). The player types a word of L with at least p letters. He cuts it in x, y, z, with xy inside the first p letters and y not empty. The player makes y come more often or not at all, until the word is out of L |
| Answer | aaaabbbb. His best cut: x = ε, y = a. Without the y: aaabbbb, three and four |
| Most common wrong | abababab. He cuts y = ab, and no number of times gets out: «ΕΚΟΨΑ y = ab. ΟΣΕΣ ΦΟΡΕΣ ΚΙ ΑΝ ΤΟ ΒΑΛΕΙΣ, ΜΕΝΟΥΝ ΙΣΑ.» |
| After two | «Διάλεξε λέξη που στα πρώτα p γράμματα έχει μόνο a.» |
| Then | The sheet beside the floor, four lines with holes (the word, why y has only a, the i, the count), and in ink: «Όχι, η L δεν είναι κανονική.» |
| What stays | The tape prints «ΔΕΝ ΕΧΟΥΜΕ ΑΛΛΟ ΜΟΝΤΕΛΟ.» and hangs beside the telegraph. The poster is gone, and the wall is paler where it hung |

### 7. Η καμάρα · Βουνό · `Γράψε` κανόνες

| | |
|---|---|
| Who | Δέσπω. «Θέλω καμάρα που διαβάζεται ίδια κι από τις δύο όχθες.» |
| Letters | a, b: πέτρες με το γράμμα τους. ΝΑΙ: ε, a, aba, abba · ΟΧΙ: ab, abb |
| Language | L = {w ∈ {a,b}* \| w = wᴿ}, τα παλίνδρομα. September 2007, 2α, and inside September 2024, 2α. `palindromes` |
| Answer | S → aSa \| bSb \| a \| b \| ε |
| Most common wrong | S → aSa \| bSb \| ε. **Πέφτει στην a:** «Η a διαβάζεται ίδια κι από τις δύο μεριές.» / «Οι κανόνες σου δεν τη βγάζουν.» |
| After two | «Στη μέση μπορεί να μείνει μία πέτρα μόνη της. Θέλει δικό της κανόνα.» |
| Thanks | «Η ίδια πέτρα δεξιά κι αριστερά, ως τη μέση. Θα κρατήσει.» |
| What stays | A small arch a b a over the path to the steps. One walks under it |

### 8. Τα βαρίδια · Βουνό · `Γράψε` κανόνες, κόκκινο χαρτάκι

| | |
|---|---|
| Who | Μήτσος. «Πρώτα κρεμάω καμπίνες, μετά βαρίδια. Κάθε βαρίδι σηκώνει ως δύο καμπίνες.» |
| Letters | a: καμπίνα · b: βαρίδι. «Σηκώνονται όλες;» ΝΑΙ: ε, b, ab, aab, abb · ΟΧΙ: a, aa, aaab, ba |
| Language | L = {aᵐbⁿ \| m ≤ 2n}. June 2024, 2α. `atMostDouble` |
| Answer | S → aSb \| aaSb \| Sb \| ε |
| Most common wrong | S → aaSb \| ε, exactly two cabins for each weight. **Πέφτει στην b:** «Η b είναι ένα βαρίδι χωρίς καμπίνα.» / «Σηκώνεται, αλλά οι κανόνες σου δεν τη βγάζουν.» S → aSb \| aaSb \| ε falls on b too |
| After two | «Ένα βαρίδι σηκώνει δύο καμπίνες, ή μία, ή καμία.» / «Ένας κανόνας για το καθένα, κι ένας για το τέλος.» |
| At the end, in ink | «Ναι, είναι χωρίς συμφραζόμενα: την παράγει η γραμματική S → aSb \| aaSb \| Sb \| ε.» |
| Thanks | «Τα χέρια μου σε ευχαριστούν ξανά.» |
| What stays | A second cabin hangs under the first, and the two go up together |

### 9. Τα σακιά της αποβάθρας · Βουνό · `Στήσε` με στοίβα

| | |
|---|---|
| Who | Μηχανοδηγός, at the platform of the Βουνό. «Κάθε σακί που φεύγει έχει μπει πριν. Και στο τέλος η στοίβα άδεια.» |
| Letters | a: μπαίνει σακί στη στοίβα · b: φεύγει το πάνω σακί. ΝΑΙ: ε, ab, aabb, abab · ΟΧΙ: b, ba, aab, abb |
| Language | Όσες λέξεις έχουν ίσα a και b, και σε καμία αρχή τους τα b δεν είναι περισσότερα. The brackets of the slides (5, pages 4 and 13) |
| Answer | One circle, > and double, and two loops. «a, ε → a»: διαβάζει a, δεν βγάζει τίποτα, βάζει a. «b, a → ε»: διαβάζει b, βγάζει a, δεν βάζει τίποτα. ΝΑΙ on the double circle with the pile empty |
| Most common wrong | The loop of b takes nothing off: «b, ε → ε». **Πέφτει στην b:** has to get ΟΧΙ, gets ΝΑΙ. «Η b βγάζει σακί από άδεια στοίβα.» / «Πήρε ΝΑΙ, ενώ δεν είχε τι να βγάλει.» |
| After two | «Το βέλος b πρέπει να βγάζει ένα σακί. Γράψε a στο μεσαίο κουτάκι του.» |
| Thanks | «Ούτε ένα σακί λιγότερο. Φεύγω στην ώρα μου.» |
| What stays | The pile of the platform fills and empties by itself whenever the train is in |

### 10. Η γόμα · Οροπέδιο · γραμμές της μηχανής

| | |
|---|---|
| Who | Παύλος, or his note on the board of the yard if he has woken up. «Η γόμα μου τελείωσε. Θέλω μηχανή που σβήνει κάθε a της κορδέλας.» / «Τα b τα αφήνει. Σταματάει στο πρώτο κενό μετά τη λέξη.» |
| What lies there | The row as a tape: ▷, ⊔, and the word. Two states with words for names: «Προχώρα», where it begins, and «Κοίτα». Two lines are screwed on: δ(Προχώρα, ⊔) = (Κοίτα, →) and δ(Κοίτα, ⊔) = (Τέλος, ⊔) |
| Answer | δ(Κοίτα, a) = (Προχώρα, ⊔) · δ(Κοίτα, b) = (Κοίτα, →). On every word up to six letters each a is a ⊔ at the end and each b is where it was |
| Most common wrong | δ(Κοίτα, a) = (Κοίτα, ⊔): wipe and stay. **Πέφτει στην aa** (on a alone it is right by luck): «Στην aa έσβησε το πρώτο a και σταμάτησε.» / «Είδε το κενό που έγραψε η ίδια, και νόμισε ότι τελείωσε η λέξη.» |
| After two | «Σε ένα βήμα η μηχανή ή γράφει ή προχωράει, ποτέ και τα δύο.» / «Μετά το σβήσιμο θέλει ένα βήμα δεξιά.» |
| Thanks | «Ούτε ένα a. Το μολύβι το κρατάω εγώ.» |
| What stays | In the yard of the Αρχείο the carriage runs along the strip by itself and wipes. His eraser lies on the ledge of the board |

### Where the other forty come from

No order is written by hand twice. One language gives four forms and, from the Κάμπος on, two kinds (automaton and expression).

| Region | Supply that is checked already | Orders, about |
|---|---|---|
| Χωριό | `langs.js`: ends, has, hasnt, starts, mod, length, atleast, atmost, two · the word equations of the telegraph | 30 |
| Κάμπος | `REGULAR`: 20 languages of 1α, each as expression and as automaton · reverse and complement of any of them · `FREE` (14) and `PUMPED` (7) for the word that fools and the duel | 60 |
| Βουνό | `KINDS` of `grams.js` · `FREE` as rules and as stack machine | 40 |
| Οροπέδιο, Πύργος | the machines of `plateau/play.js` and `tower/play.js` with other lines · the sheets of `sheets/reduction.js` | 25 |
| All | the bank of 300, as soon as it is written, for the red slips | |

What a person says is written by one hand for each order, as `docs/script.md` wants it, and goes into the script of the region.

---

## 11. What has to be measured before more is built

1. **The floor of the village first, alone:** orders 1 and 2, the Λιμενάρχης, and their forms 1 to 4. Three people who have not seen it, with a clock. A blank floor has to be done in three minutes by somebody who came through the village, and in under one by somebody who knows.
2. **An upright phone,** 390 × 844 and 390 × 664: every circle found by a thumb at the first try, a drag never taken for a turn of the camera, the strip never over a circle.
3. **Triangles and objects:** the row and the board come on top of a floor that has about 1.500 today. With the lantern, the ribbons and one person it has to stay under the 30.000 and 300 of the place it stands in (`npm run fps`).
4. **Whether «βγάζει:» gives too much away.** If people write lines by trying signs until the list looks right, it appears only after the first try.
