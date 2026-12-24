/* The papers that lie on the desk of the hall (docs/places/hall.md, 3), newest first. A paper is one file of plain data and one line here. test/hall.test.js
   checks each: the points make 100, our own answer gets 100, a white paper 0, every machine, expression and grammar is worked out again by src/theory.

   PAPER   { id: '2026-06', name: 'Ιούνιος 2026', of: 'Ιουνίου 2026', stamp: 'ΙΟΥΝ 2026', questions: [four of them] }
   QUESTION  { n: 1, points: 25, parts, stamp?: 5 }      stamp: what «ΔΕΝ ΓΝΩΡΙΖΩ» alone gets here
   PART    { id: '1α', label: '1(α)', points: 15, award?, print: [lines as printed, maths.js reads them], pieces }
           award: of src/game/places.js, for whoever gets all its points
   PIECE   what is written and marked by itself. All have { id, kind, of: points, skill }. The skill says where it is learned (../where.js)
     verdict   { options: [two words], right: 0 | 1, says }      says: the right answer as a whole sentence
     language  a machine or an expression for a language: { alphabet, regex, machine: { states, start, finals, moves }, has(word), why(word), calls, reason: [lines] }
               regex and machine: two right answers of ours. places: { q_0: [x, y, loop?] }, where the circles of ours stand, if not two and two. why: is this word in L or not, a whole sentence. calls: «η L» · reason: what one writes beside it
     grammar   { alphabet, upTo, has(word), why(word), model: { S, A, B } in tiles, reason }
     proof     { steps: [{ id, text, needs, hole?, skill? }], wrong: [{ id, text, why }] }
               needs: what has to stand above it. text may have [hole]: hole { ask, choices: [{ text, ok?, why? }] }, the first choice is ours. There is room for as many
               lines as there are steps. Points: the same for every step and every hole
     truth     { items: [{ id: 'α', text, truth, why, skill }] }   why: two sentences. Points: the same for each */
import JUN26 from './jun26.js';
import SEP24 from './sep24.js';
import JUN24 from './jun24.js';

export const PAPERS = [JUN26, SEP24, JUN24];
export const paperOf = id => PAPERS.find(p => p.id === id) ?? null;
/** The parts of a paper one after the other: 1α, 1β, 2α, 2β, 3, 4. */
export const partsOf = paper => paper.questions.flatMap(q => q.parts);
