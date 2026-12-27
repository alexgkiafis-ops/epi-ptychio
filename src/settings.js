/* Choices the player makes, kept in the browser.
   lines: how sharp the picture is. There is one for everybody, for now: «Κανονική», every dot near him and simple shapes far away (the user, 26/12/2026: «lets remove the εικονα settings and only keep κανονική being fixed one»).
          Whatever somebody had chosen before does not count any more. The others are still there for our tools: window.studyLines (src/engine/pace.js)
   every: this computer has shown that it can draw every pixel of the screen (src/main.js, every()). It has no row in the menu, and nothing takes it back
   name: what he is called by the others who play. Empty: as his pigeon is numbered (src/online/online.js)
   chat: what he knows of the chat: has he ever written, and has the closed field drawn his eye (WROTE, MET, HEARD in src/ui/chat.js) */
const KEEP = 'study-project/settings';
const FIRST = { music: .7, effects: .8, mute: false, lines: 'normal', talk: 'press', mouse: 1, fps: false, name: '', chat: 0, every: false };

export const settings = { ...FIRST };
try {
  const s = JSON.parse(localStorage.getItem(KEEP)) ?? {};
  for (const k in FIRST) if (typeof s[k] === typeof FIRST[k]) settings[k] = s[k];
  for (const k of ['music', 'effects']) settings[k] = Math.max(0, Math.min(1, settings[k])) || 0;
  settings.mouse = Math.max(.2, Math.min(3, settings.mouse)) || 1;
  if (!['press', 'auto'].includes(settings.talk)) settings.talk = 'press';
  settings.name = settings.name.trim().slice(0, 16);
  settings.chat &= 7;
} catch { /* private window: start from the defaults */ }
settings.lines = ['auto', 'sharp', 'normal', 'low'].includes(globalThis.studyLines) ? studyLines : FIRST.lines;

export function keep() {
  try { localStorage.setItem(KEEP, JSON.stringify(settings)); } catch { /* nothing to do */ }
}
