/* The sheets that can be read again once they are written, by the name of their award: the card on «Πρόοδος» opens them (src/ui/book.js).
     load() → { sheet, machine }   for finished() of src/ui/exam.js, or { sheet } for that of src/ui/answer.js, when the answer is written and not drawn */
const plain = pick => async () => ({ sheet: pick(await import('../plain/papers.js')) });
export const SHEETS = {
  'june-1a': { load: async () => { const [{ JUNE_1A: sheet }, { PAPER: machine }] = await Promise.all([import('./june.js'), import('../coast/play.js')]); return { sheet, machine }; } },
  'june21-1a': { load: async () => { const { JUN21_1A: sheet } = await import('./abb.js'); return { sheet, machine: sheet.machine }; } },
  'sept-1b': { load: plain(p => p.SEP25_1B) },
  'sept-1b-no': { load: plain(p => p.SEP19_1B) }
};
