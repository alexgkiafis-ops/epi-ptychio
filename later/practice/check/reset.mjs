// The line of chapter 7 about an arrow that goes back to the >: «τελειώνει σε ab», and from «τελειώνει σε a» the a leads back to q0.
import { judge } from '/home/alexturing/study_project/src/courses/k25/coast/village-play.js';
import { differ } from '/home/alexturing/study_project/src/theory/automata.js';
const AB = ['a', 'b'], M = (states, start, finals, rows) => ({ alphabet: AB, states, start, finals, moves: rows.split(';').map(r => r.trim().split(/\s+/)) });
const right = M(['r0', 'r1', 'r2'], 'r0', ['r2'], 'r0 a r1; r0 b r0; r1 a r1; r1 b r2; r2 a r1; r2 b r0');
const his = M(['q0', 'q1', 'q2'], 'q0', ['q2'], 'q0 a q1; q0 b q0; q1 a q0; q1 b q2; q2 a q1; q2 b q0');
console.log(JSON.stringify(judge(his, right)), 'first word:', differ(his, right).word);
