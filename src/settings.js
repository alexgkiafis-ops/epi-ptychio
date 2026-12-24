/* Choices the player makes, kept in the browser.
   picked: he chose the picture himself. Otherwise the game may take the sharp one back from a computer that cannot do it (src/engine/pace.js). */
const KEEP = 'study-project/settings';
const FIRST = { music: .7, effects: .8, mute: false, lines: 'sharp', picked: false, talk: 'press', mouse: 1, fps: false };

export const settings = { ...FIRST };
try {
  const s = JSON.parse(localStorage.getItem(KEEP)) ?? {};
  for (const k in FIRST) if (typeof s[k] === typeof FIRST[k]) settings[k] = s[k];
  for (const k of ['music', 'effects']) settings[k] = Math.max(0, Math.min(1, settings[k])) || 0;
  settings.mouse = Math.max(.2, Math.min(3, settings.mouse)) || 1;
  if (!['auto', 'sharp', 'normal', 'low'].includes(settings.lines)) settings.lines = FIRST.lines;
  /* Until 24/12/2026 the game began with «Αυτόματη» and kept it with the first change of anything. So an 'auto' from then is nobody's wish, and all else is. */
  if (typeof s.picked !== 'boolean') { settings.picked = settings.lines !== 'auto' && s.lines === settings.lines; if (!settings.picked) settings.lines = FIRST.lines; }
  if (!['press', 'auto'].includes(settings.talk)) settings.talk = 'press';
} catch { /* private window: start from the defaults */ }

export function keep() {
  try { localStorage.setItem(KEEP, JSON.stringify(settings)); } catch { /* nothing to do */ }
}
