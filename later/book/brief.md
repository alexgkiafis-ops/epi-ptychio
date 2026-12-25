# The book of K25: brief for everybody who works on it (25/12/2026, 02:35)

## What the user asked for, word for word
«even though we do learn stuff through the game, I must admit the user will still need to be grabbing a book early on, that gets updated with more proper and structured content as he progress, so he can read things properly too instead of just through the game»
«I would like the books to work as full stand alone studying material, should be well structured so, theoretically, someone could use just the book to study and not play the game if they dont want to, this means it even includes problems for you, and content of the book is not locked before you progress the game, I mean, you can see what pages you have unlocked by playing the game, but it doesnt stop you from looking further at next pages»
«so far I also feel I would not have learned important information like what one language that cannot be described by an automaton is like»
«I care a lot about teaching the material in a simple to understand way so even someone stupid with gaps can follow. Some people could get stuck at some part just because they have a fundamental gap.»
«[Αφού έφτιαξε το πρώτο αυτόματο] Επίσης δεν νιώθω ότι έχω μάθει τι ακριβώς είναι αυτή η μηχανή, ούτε τη διατύπωσή του με τα βέλη και τα λοιπά, όπως θα τα δω στην εξέταση.»

## What it is
One book in Greek, whole from the first day. Who reads only this book and solves its problems passes the exam of K25 (Θεωρία Υπολογισμού, ΕΚΠΑ). docs/book.md of the project has the contents and what every chapter must have. docs/material.md says what the exam asks and which mistakes the slides have. docs/rules.md («Γλώσσα», «Για όποιον δεν ξέρει τίποτα») holds for every sentence.

- Reader: a tired student with gaps, on a phone at night, or on a laptop, or with the printed pages. Every sign is explained the first time it appears. One new thing at a time. An example before each rule, and beside what holds one thing that does not.
- Voice: a friend who is good at it and patient. Singular («γράφεις», «κοίτα»), short sentences, everyday words, the terms of the slides. No jokes at the cost of somebody who does not know, no «προφανώς», «απλώς», «εύκολα βλέπουμε», no wisdom, no metaphor that has to be translated back. The small volumes in src/courses/k25/books/ and the skill map src/courses/k25/skills/ already have this voice and have been checked: what is good there comes in.
- Signs as in the slides: ∪ union, ◦ concatenation, * star, ε empty word, wᴿ reversal, |w|, ⟨⟨M⟩⟩ encoding, ▷ and ⊔ on the tape, (K, Σ, δ, s, F), ⊢, ⇒. src/ui/maths.js turns a^nb^n and q_0 into raised and lowered signs.
- Our own words everywhere: no sentence of an exam or a slide is copied. Nothing of material/ goes into git. No name of a real person.

## Where it is read (all from the same files)
1. On its own address, /vivlio/ (epi-ptychio.vercel.app/vivlio), without the game: a quiet page, light (no three.js, first chapter readable in a second on a bad phone), every chapter and every section with an address of its own that can be sent to a friend.
2. Inside the game, laid over the picture: from the bag at any time, from a bench, and after a machine on exactly the page that explains it; one press goes back.
3. On paper: a chapter or the whole book prints well, with drawings, without buttons; solutions at the end.
The page and the game have the same origin, so they share the save of the browser: what has been read, what has been solved, and what the player has lived through in the game (a ribbon, and in the margin the drawing the player made).

## The pieces a chapter is made of (these names everywhere: in the text format, in the code, as CSS class)
| name | what it is |
|---|---|
| head | part, number, title, «Μετά από αυτό μπορείς» (two to four things), and what it is worth in the exam («Θέμα 1α, 15 μονάδες») |
| text | paragraphs, h2, h3, lists, tables, **strong**, [[term]] where a term appears for the first time (goes to the glossary by itself, with a link back) |
| def | a definition: first in plain words, then as the exam writes it, then each sign of it explained |
| example / counter | an example that holds, and one that does not, side by side |
| draw | a figure: automaton, table of moves, derivation and tree, stack, tape, word with its parts. An automaton can be tried: a word goes in, letter by letter, and one sees where it ends |
| recipe | «Συνταγή»: a method in numbered steps, always followed by one example that uses exactly these steps |
| solved | a solved example WITH the thinking: what I look at first, what I try, what goes wrong, what I write |
| try | «Δοκίμασε»: one small question in the middle of the text, answered on the spot and checked by the code, which names the word on which the answer fails |
| mistake | a mistake that is really made, why, and what is right |
| paper | «Στο χαρτί»: exactly what one writes in the exam to get all points |
| problem | «Πρόβλημα», levels 1 (warming up) to 4 (exam): statement, own answer (checked by code where that is possible), hints that open one after the other, whole solution, and what the corrector wants to see |
| game | «Στο παιχνίδι»: where the player has done this, with the ribbon |

## Answers that code can check (src/theory, src/courses/k25/practice/doing.js, src/ui/drawing.js exist)
a word · a set of words · yes or no with the reason · one of several · a regular expression (compared with the language) · a finite automaton that one draws (deterministic or not) · the missing arrows or finals of one · a grammar (compared on all words up to a length) · a pushdown automaton · cutting a word (pumping) and choosing i · the steps of a proof put in order, or its blanks filled · which reduction, which direction · countable or not, recursive or not.
Where no code can decide (a free proof) the reader writes on paper, opens the solution, and ticks what he had, point by point, as the corrector would.
