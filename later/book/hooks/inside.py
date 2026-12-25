"""inside.py <folder>: the book in the hands of the player (user, 25/12/2026: «the book should be opened within the game, they wont open it like a site»)."""
import sys, os
F=sys.argv[1]
def change(path, *pairs):
    p=os.path.join(F,path); t=open(p,encoding='utf8').read()
    for a,b in pairs:
        assert t.count(a)==1, (path, t.count(a), a[:100]); t=t.replace(a,b)
    open(p,'w',encoding='utf8').write(t)
change('src/book/stations.js',
("     BY_ITSELF       the stations",
 "     around(place, area) → the station for what he has before him: the place of the game, and in it the machine he stands at (area of its probe). B opens the book there\n     BY_ITSELF       the stations"),
("export const STATIONS = {\n",
 "export const STATIONS = {\n  /* Before any machine: what the exam is and how this book is read, and in the class what a machine is */\n  'yard': '01-exam',\n  'class': '08-automata',\n\n"),
("export const BY_ITSELF =",
 "const AROUND = { yard: 'yard', k25: 'class', 'k25/coast': 'coast/gate', 'k25/coast/light': 'coast/lighthouse', 'k25/coast/tolls': 'coast/tolls', 'k25/plain': 'plain/signal-in' };\n"
 "export const around = (place, area) => AROUND[`${place}/${area}`] ?? AROUND[place] ?? '';\n\nexport const BY_ITSELF ="))
change('src/book/keep.js',
("     keep.at()  keep.stand(at) ", "     from     'coast/gate'                            the station of the game he opened it at the last time (stations.js)\n\n     keep.at()  keep.stand(at)      keep.from()  keep.come(station) "),
("  read: id => new Set(", "  from: () => known('from') ?? '',\n  come(station) { if (keep.from() !== station) { mine().from = station; save.keep(); } },\n  read: id => new Set("))
change('src/book/library.js',
("     fetchSoon(id)   only the download ", "     forget()   the pages that were made are given back to the computer: the game calls it when the book is shut (page.js)\n     fetchSoon(id)   only the download "),
("export const words = ()", "export const forget = () => here.clear();\nexport const words = ()"))
change('src/book/page.js',
("     mount(root, { mode, at, sound, shut, scroller })", "     mount(root, { mode, at, left, sound, shut, scroller })"),
("       scroller  what scrolls", "       left      'proofs#cases': where he had been reading, when the game opens another chapter for him. A line on top leads back there\n       scroller  what scrolls"),
("import { CHAPTERS, fetchSoon, load, PLAN, words } from './library.js';", "import { CHAPTERS, fetchSoon, forget, load, PLAN, words } from './library.js';"),
("{ mode = 'page', at = '', sound = () => {}", "{ mode = 'page', at = '', left = '', sound = () => {}"),
("setTimeout(() => fetchSoon(CHAPTERS[i + 1]?.id), 1500);", "setTimeout(() => { if (!gone) fetchSoon(CHAPTERS[i + 1]?.id); }, 1500);"),
("      if (c) { dress(c);", "      if (c && game) keep.stand(want.at ? `${c.id}#${want.at}` : c.id);   /* at once: he may shut it again before he has read a word */\n      if (c) { dress(c);"),
("{ mode = 'page', at = '', left = '', sound", "{ mode = 'page', at = '', left = '', y = null, sound"),
("    go: at => go(at), at: () =>", "    go: at => go(at), top, at: () =>"),
("  go(begin, { first: true, push: false, y: !game && history.state?.y ? history.state.y : null });\n",
 "  go(begin, { first: true, push: false, y: game ? y : history.state?.y ? history.state.y : null }).then(() => {\n"
 "    const { id, at: there } = parse(left), c = CHAPTERS[by(id)]; if (!c || gone || id === here.id || !$('.running')) return;\n"
 "    $('.running').insertAdjacentHTML('afterend', `<p class=\"left-off\"><a href=\"#\" data-go=\"${safe(id + (there ? `#${there}` : ''))}\">Είχες μείνει στο ${c.number}: ${maths(c.short)}</a></p>`);\n"
 "  });\n"),
("live?.remove(); for (const off of offs) off(); root.replaceChildren(); }", "live?.remove(); live = null; for (const off of offs) off(); root.replaceChildren(); if (game) forget(); }"))
change('src/book/shell.js', ('<span>Πίσω στο παιχνίδι</span>', '<span class="long">Πίσω στο παιχνίδι</span><span class="short">Κλείσε</span>'))
change('src/book/index.js',
("     open(at, { sound, shut }) → Promise ", "     open(at, { sound, shut, left }) → Promise "),
("called after it has closed. Whoever opens it", "called after it has closed. left: where he had been reading, if at is another chapter (page.js). Whoever opens it"),
("export async function open(at = '', { sound = () => {}, shut = () => {} } = {}) {", "export async function open(at = '', { sound = () => {}, shut = () => {}, left = '' } = {}) {"),
("{ mode: 'game', at, sound, shut: close, scroller: desk }", "{ mode: 'game', at, left, y: at ? null : line.get(keep.at().split('#')[0]) ?? null, sound, shut: close, scroller: desk }"),
("let sheet = null, before = null;\n", "import { keep } from './keep.js';\n\nlet sheet = null, before = null;\nconst line = new Map();   /* chapter → how far down it stood when he shut it: the same line is there again, until the page of the game is loaded anew */\n"),
("  const { remove, shut } = sheet; sheet = null;\n", "  const { remove, shut, at, top } = sheet; sheet = null;\n  if (at && top) line.set(at().split('#')[0], top());\n"))
change('src/book/ingame.js',
("'Άγγιξέ το για να ανοίξει. Αλλιώς θα το βρεις στο μενού.'", "'Άγγιξέ το για να ανοίξει. Αλλιώς πάτα το μικρό κόκκινο βιβλίο, πάνω δεξιά.'"),
("     openAt(game, station)   lays it over the game at the page of that station (stations.js), or where he was last. The game stands still behind it, and Esc or «Πίσω» goes\n                             straight back to where he stood: into the game, the menu or the notebook. → false if it stays shut: he has none, or somebody speaks or a scene plays.\n                             B is this, everywhere (src/main.js), and so is B on a slip\n",
 "     openAt(game, station)   lays it over the game at the page of that station (stations.js). Without one: at the chapter for what he has before him, the first time he opens it\n                             there, and after that where he was reading. The game stands still behind it and is not drawn, and Esc, «Πίσω» or the back button of a phone goes\n                             straight back to where he stood: into the game, the menu, the notebook or the start screen. → false if it stays shut: he has none, or he is between\n                             two places. B is this, everywhere (src/main.js), and so are B on a slip and the little book beside the button for the pause (src/ui/ui.js)\n"),
("     attach(game)            once, from src/main.js: a slip when he gets the bag, and one at each station of BY_ITSELF\n     fromMenu(sound)         the same book over the menu or the notebook.",
 "     attach(game)            once, from src/main.js: a slip when he gets the bag, one at each station of BY_ITSELF, and the little book on the screen as long as he has it\n     fromMenu(sound)         the same book over the menu, the notebook or the start screen, where he was reading."),
("     SAYS                    every word of the slips. They stand in docs/script.md as well */", "     SAYS                    every word of the slips. They stand in docs/script.md as well\n   Nothing of it is downloaded with the game: the pages come when he opens it for the first time, and what was made of them is thrown away when he shuts it. */"),
("import { BY_ITSELF, page } from './stations.js';", "import { BY_ITSELF, around, page } from './stations.js';"),
("  title: 'Το βιβλίο της Κ25', page: 'Στο βιβλίο:',\n", "  title: 'Το βιβλίο της Κ25', page: 'Στο βιβλίο:', opens: 'Ανοίγει…',\n"),
("let lies = null;   /* the time it lies there now, from the press that opened it. null: it does not */\nfunction lay(at, { sound, shut }) {\n",
 "let lies = null, whole = null;   /* lies: the time it lies there now, from the press that opened it, or null. whole: the game, once attach() knows it */\nfunction lay(at, { sound, shut, left = '' }) {\n"),
("  offer?.(); root.dataset.reader = ''; for (const e of under) e.inert = true;\n",
 "  offer?.(); root.dataset.reader = ''; for (const e of under) e.inert = true;\n"
 "  /* Nothing is drawn behind it. And until it has come there is paper, not the menu of the pause. */\n"
 "  const held = whole?.held, cover = document.createElement('div'); if (whole) whole.held = true;\n"
 "  cover.className = 'tome-wait'; cover.innerHTML = `<i class=\"seal\" aria-hidden=\"true\"></i><p role=\"status\">${SAYS.opens}</p>`; root.append(cover);\n"
 "  /* The back button of a phone shuts the book and not the game. Its step in the history stays for the next time: to take it away again would be one more step back. */\n"
 "  const step = () => { if (opened()) close(); else back(); };\n"
 "  if (!history.state?.vivlio) history.pushState({ ...history.state, vivlio: 1 }, '');\n"
 "  addEventListener('popstate', step);\n"),
("    lies = null; removeEventListener('keydown', wait, true);\n", "    lies = null; removeEventListener('keydown', wait, true); removeEventListener('popstate', step); cover.remove(); if (whole) whole.held = held;\n"),
("fence(); return open(at, { sound, shut: back }); }).then(() => removeEventListener('keydown', wait, true),", "fence(); return open(at, { sound, shut: back, left }); }).then(() => { removeEventListener('keydown', wait, true); cover.remove(); },"),
("const looks = () => import('./looks.js'), fetchSoon = () => { looks().catch(() => {}); soon(); };\n", "const looks = () => import('./looks.js');\n"),
("import { close, open, opened, soon } from './index.js';", "import { close, open, opened } from './index.js';"),
("  const at = page(station), sound = n => game.sound(n);\n  if (game.mode === 'menu') { lay(at, { sound, shut: () => sound('back') }); return true; }\n  if (!free(game)) return false;\n  game.pause(); lay(at, { sound, shut: () => game.resume() });\n  return true;\n",
 "  const sound = n => game.sound(n);\n  if (game.mode === 'menu') { lay(page(station), { sound, shut: () => sound('back') }); return true; }\n  if (game.mode !== 'play' && game.mode !== 'scene') return false;\n"
 "  const here = station || around(game.name, game.place?.probe?.area), at = station || here !== keep.from() ? page(here) : '', was = keep.at();\n"
 "  if (here) keep.come(here);\n"
 "  game.pause(); lay(at, { sound, shut: () => game.resume(), left: at && was.split('#')[0] !== at.split('#')[0] ? was : '' });\n  return true;\n"),
("if (c) { fetchSoon(); present(game,", "if (c) { present(game,"),
("export function attach(game) {\n  const { won } = game;\n", "export function attach(game) {\n  const { won } = game, button = ui().querySelector('.tomekey'), has = () => { if (button.hidden !== !hasTheBook()) { button.hidden = !hasTheBook(); ui().toggleAttribute('data-tome', !button.hidden); } };\n  whole = game; if (button) { has(); setInterval(has, 500); }\n"),
("clearInterval(clock); fetchSoon(); present(game, SAYS.title, '', SAYS.got); }, TICK);", "clearInterval(clock); present(game, SAYS.title, '', SAYS.got); }, TICK);"))
change('src/ui/keys.js',
("const MOUSE = pixels(", "/** The book of the course: red cloth, a ring of gold, the pages at its foot. */\nexport const TOME = pixels(['.kkkkkkkkkk', 'kdrrrrrrrrk', 'kdrrryyrrrk', 'kdrryrryrrk', 'kdrryrryrrk', 'kdrrryyrrrk', 'kdrrrrrrrrk', 'kdrrrrrrrrk', 'kdkkkkkkkkk', 'kdccccccck.', '.kkkkkkkkk.'], { k: '#1c1208', d: '#9f241d', r: '#d23a2e', y: '#ffc42b', c: '#fff2cf' });\nconst MOUSE = pixels("),
("  <li>${key('Esc')}<span>Παύση</span></li>\n", "  <li>${key('B')}<span>Το βιβλίο</span></li>\n  <li>${key('Esc')}<span>Παύση</span></li>\n"),
("  <li>${shown('Άγγιξε την εικόνα', TAP)}<span>Άνοιγμα, ομιλία</span></li>\n", "  <li>${shown('Άγγιξε την εικόνα', TAP)}<span>Άνοιγμα, ομιλία</span></li>\n  <li>${shown('Το κόκκινο βιβλίο, πάνω δεξιά', TOME)}<span>Το βιβλίο</span></li>\n"))
change('src/ui/ui.js',
("import { BASE, HALT, JUMP, KEYS, KNOB, LOUD, QUIET, SAID } from './keys.js';", "import { BASE, HALT, JUMP, KEYS, KNOB, LOUD, QUIET, SAID, TOME } from './keys.js';"),
("      <button class=\"mute\" tabindex=\"-1\"", "      <button class=\"tomekey\" tabindex=\"-1\" aria-label=\"Το βιβλίο της Κ25\" hidden>${TOME}<kbd aria-hidden=\"true\">B</kbd></button>\n      <button class=\"mute\" tabindex=\"-1\""),
("$('.halt'), $('.log'), sign, prompt.classList", "$('.halt'), $('.log'), $('.tomekey'), sign, prompt.classList"),
("return [thumb, $('.jump'), $('.halt'), sign,", "return [thumb, $('.jump'), $('.halt'), $('.tomekey'), sign,"),
("  press($('.halt'), () => on.pause());\n", "  press($('.halt'), () => on.pause());\n  press($('.tomekey'), () => on.vivlio?.());\n"),
("<a class=\"read\" href=\"./vivlio/\">", "<a class=\"read\" href=\"./vivlio/\" data-vivlio>"),
("                      «Το βιβλίο» is a plain link to the book of the course on its own address, for whoever would rather only read\n", "                      «Το βιβλίο» lays the book of the course over it, for whoever would rather only read. As a link it still has its own address, for a tab of its own\n"),
("root.addEventListener('click', e => { if (!e.target.closest('[data-vivlio]')) return;", "root.addEventListener('click', e => { if (!e.target.closest('[data-vivlio]') || e.ctrlKey || e.metaKey || e.shiftKey) return;"))
change('src/main.js', ("resume: () => resume(), pause, jump, act,", "resume: () => resume(), pause, vivlio: () => openAt(game), jump, act,"),
("      if (e.code === 'KeyB' && (state === 'menu'", "      if (e.code === 'KeyB' && state === 'title') return take(() => document.querySelector('.title .read')?.click());\n      if (e.code === 'KeyB' && (state === 'menu'"))
p=os.path.join(F,'src/ui/bookcard.css'); t=open(p,encoding='utf8').read()
t+='''
/* ---------- While he plays: the little book, always there once he has it, with its key. Under a finger it is the button ---------- */
#ui .tomekey{position:absolute;top:max(.6rem,env(safe-area-inset-top));right:calc(max(.6rem,env(safe-area-inset-right)) + 4.3rem);display:flex;align-items:center;gap:.45rem;margin:0;padding:.35rem .45rem .45rem .5rem;background:var(--ink);pointer-events:none}
#ui .tomekey[hidden]{display:none}
.tomekey .pic{height:1.25rem}
.tomekey kbd{height:1.3rem;min-width:1.3rem;font-size:1.05rem;background:none;color:var(--dim);box-shadow:inset 0 0 0 .1rem var(--line)}
#ui[data-tome] .mute{right:calc(max(.6rem,env(safe-area-inset-right)) + 8.6rem)}
[data-hands=touch] .tomekey kbd{display:none}
#ui[data-hands=touch] .tomekey{top:calc(var(--t) + 100px);right:var(--e);width:44px;height:44px;padding:0;justify-content:center}
#ui[data-hands=touch][data-screen=play] .tomekey{pointer-events:auto}
[data-hands=touch] .tomekey .pic{height:26px}
#ui[data-hands=touch] .tomekey.down{background:var(--yellow)}
#ui[data-hands=touch][data-tome] .mute{top:calc(var(--t) + 150px);right:var(--e)}
@media(max-aspect-ratio:1/1){
  /* Held upright it stands in the row of the other two, and the line of the goal leaves room for it. */
  #ui[data-hands=touch] .tomekey{top:var(--t);right:calc(var(--e) + 100px)}
  #ui[data-hands=touch][data-tome] .mute{top:calc(var(--t) + 50px);right:var(--e)}
  [data-hands=touch][data-tome] .goal:not(.open){max-width:calc(100% - var(--l) - var(--e) - 152px)}
  #ui[data-hands=touch][data-tome] .goal.open .now{max-width:calc(100% - var(--e) - 152px + var(--l))}
}
/* On its way, the first time: the same paper that comes. */
#ui .tome-wait{position:fixed;inset:0;z-index:60;display:grid;place-content:center;justify-items:center;gap:1rem;background:#fbf4e3;color:#1c1208;font-size:1.2rem;font-weight:600}
.tome-wait .seal{width:3.4rem;height:3.4rem;border:.4rem solid #e0a82e;border-radius:50%;animation:turns 1.2s ease-in-out infinite alternate}
@keyframes turns{to{transform:scale(.8);opacity:.6}}
@media(prefers-reduced-motion:reduce){.tome-wait .seal{animation:none}}
'''
open(p,'w',encoding='utf8').write(t)
p=os.path.join(F,'src/book/book.css'); t=open(p,encoding='utf8').read()
t+='''
/* The game has opened the chapter for the machine he stands at, and he had been reading another one: the way back there. */
.vivlio .left-off{margin:.9em auto 0;text-align:center;font-size:.95em}
@media print{.vivlio .left-off{display:none}}
/* On a phone, over the game: the sheet and the bar under the thumb reach the lower edge, and the way out is one word that fits into the head: «Πίσω» was read as the page before. */
[data-hands=touch] .vivlio .to-game kbd,.vivlio .to-game .short{display:none}
@media(max-width:620px){
  .vivlio-desk{padding-bottom:0}
  .vivlio.in-game{min-height:100%}
  .vivlio.in-game .running{gap:.6em}
  .vivlio.in-game .running .home span,.vivlio .running .to-game .long{display:none}
  .vivlio .running .to-game .short{display:inline}
  .vivlio .running .to-game{--b-font:700 1.3em/1 Handjet;--b-pad:.1em .7em .2em;--b-min:1.95em;--b-drop:0em}
}
'''
open(p,'w',encoding='utf8').write(t)
print('done',F)
