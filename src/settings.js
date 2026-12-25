/* Choices the player makes, kept in the browser.
   lines: how sharp the picture is. The best is what everybody begins with, and nobody but he changes it, however slow his computer is (the user, 26/12/2026). picked: he has changed it himself. Whoever has not has the best
   name: what he is called by the others who play. Empty: as his pigeon is numbered (src/online/online.js)
   chat: what he knows of the chat: has he ever written, and has the closed field drawn his eye (WROTE, MET, HEARD in src/ui/chat.js) */
const KEEP = 'study-project/settings';
const FIRST = { music: .7, effects: .8, mute: false, lines: 'sharp', picked: false, talk: 'press', mouse: 1, fps: false, name: '', chat: 0 };

export const settings = { ...FIRST };
try {
  const s = JSON.parse(localStorage.getItem(KEEP)) ?? {};
  for (const k in FIRST) if (typeof s[k] === typeof FIRST[k]) settings[k] = s[k];
  for (const k of ['music', 'effects']) settings[k] = Math.max(0, Math.min(1, settings[k])) || 0;
  settings.mouse = Math.max(.2, Math.min(3, settings.mouse)) || 1;
  if (!['auto', 'sharp', 'normal', 'low'].includes(settings.lines)) settings.lines = FIRST.lines;
  /* Until 24/12/2026 the game began with «Αυτόματη» and kept it with the first change of anything. So an 'auto' from then is nobody's wish, and all else is. */
  if (typeof s.picked !== 'boolean') { settings.picked = settings.lines !== 'auto' && s.lines === settings.lines; }
  if (!settings.picked) settings.lines = FIRST.lines;   /* also from whom the game had taken it, as it did until 26/12/2026 */
  if (!['press', 'auto'].includes(settings.talk)) settings.talk = 'press';
  settings.name = settings.name.trim().slice(0, 16);
  settings.chat &= 7;
} catch { /* private window: start from the defaults */ }

export function keep() {
  try { localStorage.setItem(KEEP, JSON.stringify(settings)); } catch { /* nothing to do */ }
}
