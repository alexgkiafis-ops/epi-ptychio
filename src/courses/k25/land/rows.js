/* Languages as rows of lamps (wall.js): what burns, what the player has made, where two rows differ. No picture, and right is only what diagonal() of
   src/theory/sets.js gives. test/land-plateau.test.js.

     createRows({ words, rows: [{ n, name, bits }], from: 'diagonal' | 'dark' }, { on }) → { words, rows, bits, golden, flip(i), set(bits), clear(), check(), differs(k), text(), load(text),
        with()  the list with the complement of every language under it, numbered anew       other  the complement of his row      both  the union of the two } */
import { diagonal } from '../../../theory/sets.js';
import { show } from '../../../theory/words.js';

export const flat = bits => typeof bits === 'string' ? bits : [...bits].map(b => b ? '1' : '0').join('');
export const against = bits => [...bits].map(b => b === '1' ? '0' : '1').join('');
export const together = (a, b) => [...a].map((x, i) => x === '1' || b[i] === '1' ? '1' : '0').join('');

export function createRows({ words, rows, from = 'diagonal' }, { on = {} } = {}) {
  const list = rows.map((r, i) => ({ ...r, n: r.n ?? i, bits: flat(r.bits) })), k = words.length, golden = () => words.map((_, i) => list[i]?.bits[i] ?? '0').join('');
  const first = () => from === 'dark' ? '0'.repeat(k) : golden();
  let bits = first();
  const me = {
    words, get rows() { return list; }, get bits() { return bits; }, get golden() { return golden(); }, get first() { return first(); },
    flip(i) { if (!(i >= 0 && i < k)) return false; bits = [...bits].map((b, j) => j === i ? against(b) : b).join(''); on.changed?.(); on.flip?.({ i, word: words[i], on: bits[i] === '1' }); return true; },
    set(b) { b = flat(b); if (b.length !== k || /[^01]/.test(b)) return false; bits = b; on.changed?.(); return true; },
    clear() { bits = first(); on.changed?.(); },
    check() {
      const { row } = diagonal(list.slice(0, k).map(r => r.bits), '01');
      for (let i = 0; i < Math.min(k, list.length); i++) if (bits[i] !== row[i]) return { i, row: list[i].n, word: show(words[i]) };
      return null;
    },
    differs(r) { const i = [...bits].findIndex((b, j) => b !== list[r]?.bits[j]); return i < 0 ? null : i; },
    with: () => list.flatMap((r, i) => [{ ...r, n: 2 * i }, { ...r, n: 2 * i + 1, name: `συμπλήρωμα της ${2 * i}`, bits: against(r.bits), other: true }]).slice(0, Math.max(k, 0)),
    get other() { return against(bits); }, get both() { return together(bits, against(bits)); },
    text: () => bits, load(t) { if (typeof t !== 'string' || !me.set(t)) me.clear(); }
  };
  return me;
}
