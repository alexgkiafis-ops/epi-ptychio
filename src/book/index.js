/* The book of the course inside the game: the open pages (held.js), fetched when somebody opens them the first time and not with the game, unless soon() was called.

     open({ at, start, left, sound, shut }) → Promise of what hold() of held.js gives: host, ready, paper(), picture(), show(), hide(), go(at), close(). Broken when it could not be downloaded
     soon({ quiet, busy })     so that it opens at once later on: the download, and what only its very first opening costs, at quiet moments (warm.js)

   Who holds the game still meanwhile, when the pages appear and when they go is the business of ingame.js. */
import { detail } from '../engine/pace.js';

const bring = () => import('./held.js');
let stop = null;   /* he takes it out before all of that is done */
export async function soon(moments) {
  try { const { hold } = await bring(); if (stop || detail.step === 'low') return; const { warm } = await import('./warm.js'); stop ??= warm(() => hold({ trial: true }), moments); } catch { /* then it comes when he opens it */ }
}
export async function open(o) { (stop ??= () => {})(); const { hold } = await bring(); stop(); return hold(o); }
