/* The two sheets of the mountain (docs/places/mountain.md, 7 and 9), for src/ui/answer.js. 2(β) is sheets/closure.js as it stands there. 2(α) is that of
   sheets/grammar.js, with X and Y as on the slab of the great lift, and with the player's own rules already in it.
     june2a(rules) → the sheet. rules: mem.lift.text, a rule in every line. They stand in `given` of the part with the grammar: { S: ['X', 'Y'], … }
     rowsOf(rules) → the same as the sheet writes them, one list of tiles for S, X, Y */
import { parse } from '../../../theory/grammar.js';
import { JUN26_2A } from '../sheets/grammar.js';
export { JUN26_2B } from '../sheets/closure.js';

const NEW = { A: 'X', B: 'Y' }, change = t => t.replace(/[AB]/g, l => NEW[l]), keys = (o, f = v => v) => Object.fromEntries(Object.entries(o).map(([k, v]) => [NEW[k] ?? k, f(v)]));

export function rowsOf(rules) {
  const rows = { S: [], X: [], Y: [] };
  let list = []; try { list = rules?.trim() ? parse(rules, ['a', 'b', 'c']).rules : []; } catch { /* a text that was cut off is no text */ }
  for (const [left, body] of list) if (rows[left]) rows[left].push(...rows[left].length ? ['|'] : [], ...body.length ? body : ['ε']);
  return rows;
}
export function june2a(rules = '') {
  const [split, grammar] = JUN26_2A.parts;
  return { ...JUN26_2A, parts: [split, {
    ...grammar, given: rowsOf(rules), rows: grammar.rows.map(change), tiles: grammar.tiles.map(change), help: keys(grammar.help, change), model: keys(grammar.model, change), goal: 'Γράψε τους κανόνες, και δώσ’ τους για έλεγχο',
    tell: 'Γράψε εδώ τους κανόνες που έβαλες στην πλάκα του μεγάλου ασανσέρ. Το S είναι η αρχή. Το X και το Y είναι για τα δύο κομμάτια της λέξης.',
    says: grammar.says.map(s => ({ ...s, ...s.if && { if: keys(s.if) }, lines: s.lines.map(change) }))
  }] };
}
