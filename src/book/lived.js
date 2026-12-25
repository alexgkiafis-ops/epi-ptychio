/* What the player has lived through in the game: a ribbon in the book, and in the margin the drawing he made himself. The book only asks here. What the game's side has to do is
   call tell() once, when it knows more than the save says. Until then a skill counts as lived when he has won with it at least once.

     lived('dfa-run dfa-design') → true as soon as one of them is lived          mine('dfa-design') → { html, caption } | null, what he made there
     tell({ lived: skill → boolean, mine: skill → { html, caption } | null })    from the game's side, any time */
import { save } from '../game/save.js';

let knows = skill => (save.course('k25').skills[skill]?.won ?? 0) > 0, made = () => null;
export const tell = ({ lived: l, mine: m } = {}) => { if (l) knows = l; if (m) made = m; };
const each = skills => String(skills ?? '').split(/[\s,]+/).filter(Boolean);
export const lived = skills => each(skills).some(s => { try { return !!knows(s); } catch { return false; } });
export const mine = skills => { for (const s of each(skills)) try { const m = made(s); if (m) return m; } catch { /* the book goes on without it */ } return null; };
