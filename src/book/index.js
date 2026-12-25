/* The book of the course inside the game: the open pages (held.js), fetched when somebody opens them the first time and not with the game, unless soon() was called.

     open({ at, start, left, sound, shut }) → Promise of what hold() of held.js gives: host, ready, paper(), picture(), show(), hide(), go(at), close(). Broken when it could not be downloaded
     soon()     only the download, so that it opens at once later on

   Who holds the game still meanwhile, when the pages appear and when they go is the business of ingame.js. */
const bring = () => import('./held.js');
export const soon = () => { bring().catch(() => {}); };
export const open = async o => (await bring()).hold(o);
