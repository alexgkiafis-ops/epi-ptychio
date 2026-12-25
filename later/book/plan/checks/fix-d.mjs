import { readFileSync, writeFileSync } from 'node:fs';
const f = '/home/alexturing/.claude/jobs/bdb68482/tmp/book/plan-notes/parts/p3-D.md';
let t = readFileSync(f, 'utf8');
const swap = (a, b) => { const n = t.split(a).length - 1; if (n !== 1) { console.log('NOT ONCE', n, a.slice(0, 70)); return; } t = t.replace(a, () => b); };

// 34: a*b* is bounded, so a*b* ⊆ L(G) can be decided
swap('3. (2) Which are solvable: ε ∈ L(G) · L(G) = Σ* · L(G) ⊆ a*b* · a*b* ⊆ L(G). New: sides. → ναι, όχι, ναι, όχι',
 '3. (2) Which are solvable: ε ∈ L(G) · L(G) = Σ* · L(G) ⊆ (a ∪ b)*b · (a ∪ b)*b ⊆ L(G). New: sides. → ναι, όχι, ναι, όχι (the last: from G make a grammar for L(G) ◦ {b}). Do not take a*b* for the last one: with a language of that form (a few words, each repeated, in a fixed order) the question can be answered, by a method that is not in the course');
swap('1. **Λύνονται.** w ∈ L(G); (29) · L(G) = ∅; · είναι άπειρη; (a nonterminal that gives itself again with a letter beside it: − S → S | b).',
 '1. **Λύνονται.** A grammar is written down as a word like a machine: ⟨⟨G⟩⟩, and ⟨⟨G⟩⟩⟨⟨M⟩⟩ for a grammar and an automaton. Then: w ∈ L(G); (29) · L(G) = ∅; · είναι άπειρη; (9/2024, 4θ: a nonterminal that is used and gives itself again with a letter beside it: + A → aA, − A → A.)');
swap('**Before.** 25 (τομή με κανονική), 14 (συμπλήρωμα), 22 (τι δεν τελειώνει ποτέ), 32 (αναγωγή).',
 '**Before.** 25 (τομή με κανονική), 14 (συμπλήρωμα), 22 (τι δεν τελειώνει ποτέ), 31 (⟨⟨M⟩⟩, επιλύσιμο), 32 (αναγωγή).');

// 33
swap('2. **Ισχύει για όλες, ή για καμία;** «Η L(M) είναι αναδρομικά απαριθμήσιμη»: all (29). «Η M δέχεται μη αριθμήσιμο πλήθος λέξεων»: none (this one waits for 37: here «καμία, γιατί …» with infinite against not listable is not said; the example is «η L(M) δεν είναι αναδρομικά απαριθμήσιμη»). «Υπάρχει άλλη μηχανή με την ίδια γλώσσα»: all, add a state that is never reached. Such a language is recursive: all codes, or ∅.',
 '2. **Ισχύει για όλες, ή για καμία;** «Η L(M) είναι αναδρομικά απαριθμήσιμη»: all (29; 9/2025, 4η and 6/2018, 4θ). «Η L(M) δεν είναι αναδρομικά απαριθμήσιμη»: none (6/2025, 4η and 6/2018, 4ι). «Υπάρχει άλλη μηχανή με την ίδια γλώσσα»: all, add a state that is never reached (6/2024, 4ι). Such a language is recursive: all codes, or ∅. (6/2025, 4θ belongs here too, but needs «μη αριθμήσιμο»: it is a problem of 37.)');
swap('4. **Έχει όριο στα βήματα;** «Σταματάει με κάποια λέξη σε 50 βήματα»: only the first 50 letters can be seen, so finitely many words (6/2025, 4ι). − a limit on the length of the word is none: 6/2022.',
 '4. **Έχει όριο στα βήματα;** «Σταματάει με κάποια λέξη σε 50 βήματα το πολύ»: in 50 steps the head sees no letter after the 50th, so the words with at most 50 letters are enough, and they are finitely many. − «υπάρχει λέξη με μήκος κάτω από 100 με την οποία τερματίζει» (6/2022, 3): there the words are limited, not the steps.');
swap('After 4: how many steps, how many words are enough for a limit of 3 over {a, b}? `word` (digits) → 15 words.',
 'After 4: a limit of 3 steps over {a, b}: how many words have at most 3 letters? `word` (digits) → 15, with ε.');

// 30
swap('2. **Ψάχνω σε κάτι που δεν τελειώνει.** Is 88 somewhere in the digits of √2? They come one by one: if it is there, one finds it. So recursively enumerable. Nothing is said about «αναδρομική» (6/2024, 4θ).',
 '2. **Ψάχνω σε κάτι που δεν τελειώνει.** The digits of √2 come one by one, as many as one wants. Is there somewhere 88? One looks until it comes (it does, soon). Then the language: a^n belongs to it when somewhere stand exactly n sevens in a row (6/2024, 4θ). With a^n: look until they come. So recursively enumerable. Nobody says «αναδρομική» here: if they do not come, one looks for ever.');
swap('3. (2) Which words are seen in round 6 for the first time? New: two ways to be late.',
 '3. (2) Which pairs (place of the word, step where it stops) are found first in round 6? New: two ways to be late. → place 6 with at most 6 steps, or place at most 6 with exactly 6 steps');

// 28
swap('→ cross out every second, ΟΧΙ when an odd number greater than one is left',
 '→ empty: ΟΧΙ. One a left: ΝΑΙ. An odd number, more than one: ΟΧΙ. Else cross out every second one, and again');
swap('8. (3) A machine that accepts words with an even number of a. New: the states of 10 in here. ', '8. (3) The table of a machine that accepts the words with an even number of a. New: the states of 10 in here, only →, and y or n at the first blank.');
writeFileSync(f, t);
console.log('ok', t.length);
