/* Choices the player makes, kept in the browser. */
const KEEP = 'study-project/settings';
const FIRST = { music: .7, effects: .8, mute: false, lines: 'auto', talk: 'press', mouse: 1, fps: false };

export const settings = { ...FIRST };
try {
  const s = JSON.parse(localStorage.getItem(KEEP)) ?? {};
  for (const k in FIRST) if (typeof s[k] === typeof FIRST[k]) settings[k] = s[k];
  for (const k of ['music', 'effects']) settings[k] = Math.max(0, Math.min(1, settings[k])) || 0;
  settings.mouse = Math.max(.2, Math.min(3, settings.mouse)) || 1;
  if (!['auto', 'sharp', 'normal', 'low'].includes(settings.lines)) settings.lines = 'auto';
  if (!['press', 'auto'].includes(settings.talk)) settings.talk = 'press';
} catch { /* private window: start from the defaults */ }

export function keep() {
  try { localStorage.setItem(KEEP, JSON.stringify(settings)); } catch { /* nothing to do */ }
}
