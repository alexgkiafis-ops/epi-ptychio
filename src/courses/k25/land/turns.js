/* Two machines that run together (pair.js), worked out with step() of src/theory/turing.js. No picture. test/land-plateau.test.js, docs/places/plateau.md 2 Γ.

     together([m1, m2], word, { order: 'row' | 'turns', stop: 'one' | 'both', limit: 300 })
        → { opens, round, runs: [{ steps, halted, started }, …], moves: [0, 0, 1, …] }     moves: which machine makes its step, in order, until the gate opens or the limit
          round: in turns, the round in which it opens (one step of each is a round), else null. In a row the second begins when the first has halted
     should([m1, m2], word, 'or' | 'and') → what the sign says: does the word belong to L(M₁) ∪ L(M₂), or to L(M₁) ∩ L(M₂)?
     wrongWord([m1, m2], { order, stop }, want, { letters, longest: 5 }) → the first word, by the order of the catalogue, for which the levers do not do that, or null */
import { begin, step } from '../../../theory/turing.js';
import { upTo } from '../../../theory/words.js';

export function together(machines, word, { order, stop, limit = 300 }) {
  const c = machines.map(m => begin(m, word)), runs = machines.map(() => ({ steps: 0, halted: false, started: false })), moves = [];
  const stands = i => machines[i].halts.includes(c[i].state);
  const go = i => { if (runs[i].halted) return; runs[i].started = true; const n = step(machines[i], c[i]); moves.push(i); if (n) { c[i] = n; runs[i].steps++; if (stands(i)) runs[i].halted = true; } };
  const open = () => stop === 'one' ? runs.some(r => r.halted) : runs.every(r => r.halted);
  for (let n = 1; n <= limit; n++) {
    if (order === 'turns') { for (const i of machines.keys()) { go(i); if (open()) return { opens: true, round: n, runs, moves }; } }
    else { go(runs[0].halted ? 1 : 0); if (open()) return { opens: true, round: null, runs, moves }; }
  }
  return { opens: false, round: null, runs, moves };
}
const halts = (m, word, limit) => { let c = begin(m, word); for (let n = 0; n <= limit; n++) { if (m.halts.includes(c.state)) return true; c = step(m, c); if (!c) return false; } return false; };
export const should = (machines, word, want, limit = 300) => { const h = machines.map(m => halts(m, word, limit)); return want === 'and' ? h.every(Boolean) : h.some(Boolean); };
export function wrongWord(machines, set, want, { letters = ['a', 'b'], longest = 5, limit = 300 } = {}) {
  for (const w of upTo(letters, longest)) if (together(machines, w, { ...set, limit }).opens !== should(machines, w, want, limit)) return w;
  return null;
}
/** The two levers as one text. */
export const pack = ({ order, stop }) => JSON.stringify({ order, stop });
export function unpack(text) { let t = null; try { t = JSON.parse(text); } catch { /* no text */ } return { order: ['row', 'turns'].includes(t?.order) ? t.order : null, stop: ['one', 'both'].includes(t?.stop) ? t.stop : null }; }
