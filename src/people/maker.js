/* The paper of the one who makes the game: squared, as that of a school exercise book. His pad and what he has thrown away wear it (src/world/easel.js), and the floor of his tests is a sheet of it
   (src/trials/look.js). How he looks himself: `maker` in cast.js.
     squared()     the picture of that paper, 16 × 16
     PAPER, FAINT  its two colours */
import { paint } from '../world/kit.js';

export const PAPER = '#f4ecd6', FAINT = '#cfdde4';
export const squared = () => paint(16, 16, [PAPER, FAINT, '#e6dcc2'], (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = FAINT; for (let i = 2; i < w; i += 4) { g.fillRect(i, 0, .6, h); g.fillRect(0, i, w, .6); } }, { grain: 4 });
