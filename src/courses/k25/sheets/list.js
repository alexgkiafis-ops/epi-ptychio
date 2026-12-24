/* The sheets that can be read again once they are written, by the name of their award: the card on «Πρόοδος» opens them (src/ui/book.js).
     load() → { sheet, machine }   for finished() of src/ui/exam.js */
export const SHEETS = {
  'june-1a': { load: async () => { const [{ JUNE_1A: sheet }, { PAPER: machine }] = await Promise.all([import('./june.js'), import('../coast/play.js')]); return { sheet, machine }; } }
};
