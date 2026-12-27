/* The interface: start screen, HUD, pause menu, notebook and the doors between places. It is HTML over the 3D,
   at the full size of the screen, so the letters stay sharp. The look is in style.css (screens), play.css (what is on
   the picture while you play) and book.css (the notebook); the doors themselves are in index.html, so that they are
   already shut on the first frame. Mathematics anywhere in a text is written as in maths.js: q_0, a^n, L̅, ⟨⟨M⟩⟩, ▷, ⊔.

   createUI(root, on) is called once by src/main.js. The game calls:
     title(on)        start screen, over the live 3D (the camera is poster() in src/engine/shot.js). on: { called, text } for whoever has played: the place he was
                      at and what he was about to do. Then the button says «Συνέχισε», and a smaller one beside it begins in the yard
     play()           leave the start screen or the menu and show the HUD
     menu(settings)   pause menu over the frozen picture: continue, the notebook, progress, the settings, and a second page
                      for taking the progress to another computer and for starting over. It asks on.model() for the numbers.
     prompt(p)        what E does here: { key: 'E', verb, code?, title }, or null for nothing. For a finger it is the button itself.
                      The title may hold mathematics, like every text below. While a line of talk stands there too it sits over
                      the talk box, and the box hides its own E: the key is the prompt's (main.js decides when).
     say(line)        { who?, voice, text, at? } appears letter by letter. Calls on.letter(char, voice) per letter,
                      and once with a space where a new word begins. It stays until the player sends it away (act), unless he chose
                      «Μόνοι τους». A new line replaces the old one. at: the top of the head of whoever says it, a point or a function
                      that gives one: he gets a mark when he is far away or out of the picture, and the name says how far (voice.js).
                      Every line is written down (said.js), with on.where() and the goal of that moment.
     turn(step)       −1: the box shows the line before in this conversation, 1: the next one, up to the one being said. → true if
                      it showed another line. back: an older line is shown now. Nothing in the game changes by it (speech.js).
                      The wheel of the mouse and the ‹ in the box do the same; main.js gives it Q and the keys PageUp, PageDown.
                      quiet(yes): Q belongs to the place now, so the box names PgUp instead.
     said(yes)        open or close the page «Τι ειπώθηκε»: everything that was said on this visit, and what is asked now (said.js).
                      It lies over the menu, like the notebook. listening: it is open. forget(): nothing was ever said.
                      wrote({ who, text, voice }): what stands on a sheet is written down there too. With a voice it is said aloud: a call over somebody's head. Without text: that call has gone, and he stops.
                      unsaid(): it is put away, as with its own Esc.
                      keyed(code): a button of the panel has that key now.
     typing           true while letters are still appearing      finish()   show the rest at once
     saying           true while a line is on screen              hush()     take it away, and any question with it
     ask(line, answers) → Promise<index>   the line stays, and when it is all written two to four answers come in beside it, until
                      one is taken with a key (pick and confirm), the mouse or a finger. −1 if hush() or another line took it away.
                      See ask.js: E answers only after a moment without E, so nobody answers by pressing through the talk.
     asking           true while it waits      pick(step)   move the cursor, −1 or 1      confirm(i?) → true if that answered
     bars(on, { skip })   the two black bars of a scene. While they are there the stick and the jump button are away.
                      skip: show «Παράλειψη», true for the key E or the name of another key. Under a finger it is a button: on.act().
     panel(element | null)   a place's own thing at the top of the picture while you play, such as pieces.js makes.
                      One that has gone takes no press, click or drag, whatever its own style says, and leaves the page when it has faded
     press(code)      a key that means nothing to the game: clicks the button of the panel that has it (button() in pieces.js)
     label(options) → { set, look, show, remove }   words over a point of the 3D: see labels.js
     place(camera, width, height, wide, world, me)   once a frame, after the camera is set: puts the labels where they belong (labels.js).
                      width and height are the size of the picture in CSS pixels (the window, if left out).
                      world: { solids } of the place (src/engine/physics.js). With it, a label behind a wall is not shown.
     area(text)      where he has just come to, at the bottom left for three seconds
     machine(yes)    a machine is seen from above now. Nothing opens over it by itself, and on a phone on its side what
                      is pressed in a column over the jump button, so that all of the drawing is free between the two thumbs (play.css, «Over a machine»)
     rest()          → { x, y, r } | null: where the stick waits, for a thumb that comes down on it
     writing         the hall notebook stays closed while he writes, until correction
     exam            true while a sheet of the exam lies over the picture
     lift(where, framed)   framed: a fixed view, with speech below on a phone. With keys the lower middle of the picture belongs to a machine for now, so what is said stands at the 'top' or in the lower
                      'right' corner. null: where it always does. With keys only: under a finger it is at the top anyway. By itself the box
                      moves aside when it has lain on the player's character for a moment, and stays there until that conversation is over
     over()          what lies on the picture and would hide a face behind it: [{ l, r, b, t }] of the task, the panel and the talk box, from -1
                      to 1 as the camera counts. It reads the page, so it is asked once for each speaker and not in every frame
     goal(text | null, at, { want, why, parts })   the task (goal.js): what to do now, in one sentence at the top left, a mark over the
                      point `at` of the 3D, and under the sentence, when it is open, what is wanted in the end, its pieces and why.
                      → true if the sentence changed. aim: { text, mark, want, why, parts, open } as it stands now, for the tools.
                      task() opens or folds it, as its key G and a finger on it do → true if there was anything to open
     room({ name, restart, leave } | null)   what the menu offers for the place the player is in: «Ξεκίνα πάλι αυτό το δωμάτιο» if
                      restart is true, or its own words if it is { name, sub }, «Βγες από εδώ» if leave is (leave.sub: its own words under it), or «Ξύπνα» if he is asleep there (wake).
                      null, or neither: the two rows are not there
     jumps(text)      another word on the jump button of a phone, or null. The same word again costs nothing, so it may be said in every frame
     keys(yes)        a place has taken the keys that walk: the stick and the jump button are away
     toast({ kind, title, text })   'note' | 'award' | 'rescue' | 'grade': a slip in the corner that goes by itself (toast.js)
     book(model | null, tab)   open the notebook on 'notes' or 'progress', show new numbers in it, or close it
     reading          true while the notebook is open. Its keys are its own (book.js): the game never sees Esc then.
                      The menu prints N on the notebook's button, the key that src/engine/input.js gives it.
                      Whatever has data-vivlio on it, here or in the notebook, opens the book of the course (src/book/ingame.js): both go, and he takes it out where he stands
     curtain(down)    cover or uncover the picture, for going through doors. Returns a promise.
     muted(yes)       sound is off (key M): show it in the HUD. A finger turns it back on there.
     fps(n)           show the number, or null to hide it
     settle()         finish a change of screen at once, when the camera's glide is cut short (game.warp, tools)
     hands(kind)      'keys' or 'touch': what the player is using now. It can change at any moment, on any screen.
                      It becomes data-hands on the root, and the stylesheets do the rest: the stick, the jump and pause
                      buttons, a prompt and a talk box you can press, the other list of controls.
     stick(at, dx, dy)  the thumb on the picture (src/engine/touch.js): at { x, y } is the middle of the stick in the window,
                      dx, dy how far its knob is pushed. at null: nobody holds it, and it goes back to its corner.
     mates(all)       once a frame: the others in this place, or null. Each has his name over his head, and an arrow in the colour of his tie shows where he is whom one does not see (mates.js)
     chat             the others who play now (chat.js): with(n) how many they are, line({ name, text, mine }) what one of them wrote, open() and
                      close() for the field he writes in, writing, over({ id, name, text, at, mine }) and gone(id) for the words over a head.
                      Their count stands at the top right beside the other signs, with the key /, and under a finger it is the way in.
                      Whoever has never written sees the closed field as soon as somebody else plays, and may press it (chat.js, «How he finds it»):
                      what he knows of it is on.settings.chat, kept with on.set('chat', n). others: how many others play, or null.
                      In the menu he gives himself a name and other feathers (self.js).
   and listens through `on`:
     on.settings      { music 0–1, effects 0–1, mute, mouse .2–3, fps }
     on.set(name, value)   on.start(anew) (anew: from the yard, although he has played)   on.resume()
     on.jump()   on.act(from) (what E does; from is 'talk' for a finger on the talk box, which only sends the line on)   on.pause()   from the buttons under a finger
     on.sound(name)   'hover', 'click', 'back', 'tick' (slider moved)
     on.letter(char, voice)
     on.pick(i)       an answer was taken, however it was taken
     on.model()       the numbers for the menu and the notebook, or null:
                      { course: { code, name }, grade: 0…10, bar: 0…1, saved: [{ id, name, line }], seats: 12,
                        awards: [{ id, name, text, got: date | null }],
                        notes: [{ area, items: [{ id, name, simple, yes, no, formal, symbols: [[sign, words]], asked: ['2024-06 1α'], strength: 0…1, fresh }] }],
                        exams: [{ id: '2026-06', name: 'Ιούνιος 2026', share: 0…1 }],
                        paper: { name: 'Ιούνιος 2026', points: 0…1, today: 0…1 } or null: the exam he is filling in, what he has written of it, and what he would get today }
     on.where()       the name of the place the player is in, for the page of what was said
     on.said(yes)     the player asked for the page «Τι ειπώθηκε», or to close it. Answer with ui.said(…)
     on.book(tab)     the player pressed «Το σκονάκι» ('notes'), «Βιβλία» ('books') or «Πρόοδος» ('progress') in the menu, or asked to close it (null).
                      Answer with ui.book(…). If nothing answers, the notebook opens with on.model() and closes by itself.
     on.export()   on.copy()   on.import(text, from)   the progress as a file, on the clipboard, and back. from: 'file' or 'text'
                      (pasted), so that the words of the answer can fit what the player did.
                      Each may return (or promise) { ok, error?, summary? } or false, and the menu says what came of it.
                      The file itself is chosen with pickFile() of src/game/transfer.js.
     on.reset()       «Σβήσ’ τα όλα» was held down to the end
     on.again()   on.leave()   the two rows of ui.room() were pressed. The game closes the menu itself
     on.chats()       a finger asked for the field of the chat. Answer with ui.chat.open()
     on.write(text)   he has sent that to the others      on.writes(yes)   he began to write, or stopped (optional)
     on.nick()   on.style()   on.paint(style)   the name he has without having chosen one, the feathers he wears, and others put on (self.js)
   While he writes in the hall the notebook card tells him why it is closed. Books and progress are still his. */
import { STICK, TITLE } from '../config.js';
import { mine, onChange } from '../book/ingame.js';
import { pickFile } from '../game/transfer.js';
import { createAsk } from './ask.js';
import { createBook } from './book.js';
import { createChat } from './chat.js';
import { createMates } from './mates.js';
import { createGoal } from './goal.js';
import { BASE, FLOCK, HALT, JUMP, KEYS, KNOB, LOUD, QUIET, SAID, SEND, SHUT, TOME } from './keys.js';
import { createLabels, figure } from './labels.js';
import { maths } from './maths.js';
import { rows, steer, wire } from './options.js';
import { shelf } from './books.js';
import { many, percent, tally } from './sheet.js';
import { createRecord, createSaid } from './said.js';
import { rows as plumes, wire as plumed } from './self.js';
import { createSpeech } from './speech.js';
import { createToasts } from './toast.js';
import { createVoice } from './voice.js';

const HOLD = 1600;   /* ms «Σβήσ’ τα όλα» must be held. The same number is in style.css. */
const CLEAR = 26;    /* pixels a label keeps away from a button of the phone */
const LEAST = 40;    /* pixels: the strip at the end of a menu that goes on, high enough for a finger */

/* A word of the logo is four copies of itself, back to front: two outlines, the side and the face. */
const word = text => `<span class="w">${['edge', 'edge', 'side', 'face'].map(c => `<span class="${c}">${text}</span>`).join('')}</span>`;

export function createUI(root, on) {
  /* The last word of the name is the big one: ΕΠΙ over ΠΤΥΧΙΩ. */
  const cut = TITLE.lastIndexOf(' ');
  root.insertAdjacentHTML('afterbegin', `
    <div class="hud">
      <div class="aim off" aria-hidden="true"><i></i></div>
      <div class="voice off" aria-hidden="true"><i></i></div>
      <div class="mates" aria-hidden="true"></div>
      <div class="labels" aria-hidden="true"></div>
      <div class="scene" aria-hidden="true"><i></i><i></i></div>
      <div class="panel"></div>
      <div class="talk" aria-hidden="true"><p class="who" hidden><b></b><span class="far" hidden><i></i><u></u></span></p><p class="text"></p><p class="old"></p><span class="trail"><i></i><i></i><i></i></span><button class="prev" tabindex="-1" aria-label="Η προηγούμενη ατάκα"><kbd>Q</kbd><i></i><b></b></button><span class="next"><kbd>E</kbd><b>συνέχεια</b><i></i></span></div>
      <div class="ask" role="group" aria-label="Τι λες;" inert>${[1, 2, 3, 4].map(n => `<button tabindex="-1" hidden><kbd aria-hidden="true">${n}</kbd><span></span></button>`).join('')}</div>
      <div class="hand"></div>
      <div class="dock"><button class="prompt" tabindex="-1"><kbd></kbd><b><span></span></b><span class="what"><span class="code"></span><span class="name"></span></span></button></div>
      <button class="skip" tabindex="-1"><kbd aria-hidden="true">E</kbd><span>Παράλειψη</span></button>
      <div class="area" aria-hidden="true"></div>
      <div class="goal" hidden>
        <button class="now" tabindex="-1" aria-expanded="false" aria-controls="goal-card" aria-label="Τι σου ζητάνε: άνοιξε ή κλείσε"><i></i><p></p><span class="fold" aria-hidden="true"><kbd>G</kbd><i></i></span></button>
        <div class="card" id="goal-card"><p class="want" hidden></p><ul class="parts" hidden></ul><p class="why" hidden><b>Γιατί</b> <span></span></p></div>
      </div>
      <div class="toasts" aria-hidden="true"></div>
      <button class="log" tabindex="-1" aria-label="Τι ειπώθηκε">${SAID}<kbd aria-hidden="true">L</kbd></button>
      <button class="tomekey" tabindex="-1" aria-label="Το βιβλίο της Κ25" hidden>${TOME}<kbd aria-hidden="true">B</kbd></button>
      <button class="mute" tabindex="-1" aria-label="Ο ήχος είναι κλειστός. Άνοιξέ τον." hidden>${QUIET}<kbd aria-hidden="true">M</kbd></button>
      <button class="online" tabindex="-1" hidden>${FLOCK}<b></b><kbd aria-hidden="true">/</kbd></button>
      <div class="chat" hidden>
        <ol class="lines" role="log" aria-live="polite" aria-label="Τι γράφουν οι άλλοι"></ol>
        <div class="write"><input type="text" tabindex="-1" maxlength="120" enterkeyhint="send" autocomplete="off" autocapitalize="sentences" spellcheck="false" aria-label="Γράψε στους άλλους" placeholder="Γράψε στους άλλους"><output aria-hidden="true"></output><kbd class="way" aria-hidden="true">/</kbd><kbd aria-hidden="true">Enter</kbd><button class="send" tabindex="-1" aria-label="Στείλε, ή κλείσε αν δεν έγραψες τίποτα">${SEND}${SHUT}</button></div>
      </div>
      <div class="stick" aria-hidden="true">${BASE}<i class="knob">${KNOB}</i></div>
      <button class="jump" tabindex="-1" aria-label="Άλμα">${JUMP}<b></b></button>
      <button class="halt" tabindex="-1" aria-label="Παύση">${HALT}</button>
    </div>
    <div class="veil"></div>
    <div class="frame">
      <div class="bar top"></div>
      <div class="mid">
        <section class="title" aria-label="Αρχική οθόνη">
          <h1 class="logo" aria-label="${TITLE}"><span aria-hidden="true">${cut < 0 ? '' : `<span class="over">${word(TITLE.slice(0, cut))}<i class="tie"></i></span>`}${word(TITLE.slice(cut + 1))}</span></h1>
          <p class="tagline">Χρωστάς ένα μάθημα.</p>
          <div class="starts"><button class="go"><span class="face">Ξεκίνα</span></button><button class="anew" hidden><b>Από την αυλή</b><small>η πρόοδός σου μένει</small></button></div>
          <div class="sound">
            <button aria-expanded="false" aria-controls="sound-box"><span></span><span></span></button>
            <div class="box" id="sound-box" inert>${rows(['music', 'effects', 'mute'], 'first')}<p>Ο ήχος αρχίζει όταν ξεκινήσεις.</p></div>
          </div>
        </section>
        <section class="pause" role="dialog" aria-modal="true" aria-labelledby="pause-name">
          <h2 id="pause-name">Παύση</h2>
          <button class="go"><span class="face">Συνέχεια</span></button>
          <div class="here" hidden>
            <button class="row again" data-room="again"><span class="name">Ξεκίνα πάλι αυτό το δωμάτιο</span><span class="sub">ξεχνιέται μόνο ό,τι έκανες εδώ μέσα</span><i></i></button>
            <button class="row out" data-room="leave"><span class="name">Βγες από εδώ</span><span class="sub">ό,τι έκανες μένει όπως είναι</span><i></i></button>
          </div>
          <button class="row heard"><span class="name">Τι ειπώθηκε</span><span class="sub">οι κουβέντες ως τώρα</span><kbd aria-hidden="true">L</kbd><i></i></button>
          <div class="docs">
            <button class="tome" data-vivlio hidden><i class="seal" aria-hidden="true"></i><b>Το βιβλίο της Κ25</b><small></small><kbd aria-hidden="true">B</kbd></button>
            <button class="doc crib" data-book="notes"><b>Το σκονάκι</b><small></small><kbd aria-hidden="true">N</kbd></button>
            <button class="doc shelf" data-book="books"><b>Βιβλία</b><small></small></button>
            <button class="doc slip" data-book="progress"><b>Πρόοδος</b><small></small><i class="meter"><i></i></i></button>
          </div>
          ${plumes()}
          ${rows(['music', 'effects', 'mute', 'talk', 'mouse', 'fps'], 'pause')}
          <button class="row more"><span class="name">Η πρόοδός σου</span><span class="sub">πάρ’ τη, φέρ’ τη, σβήσ’ τη</span><i></i></button>
          <div class="deep" aria-hidden="true"><p><span>κι άλλα</span><i></i></p></div>
        </section>
        <section class="keep" role="dialog" aria-modal="true" aria-labelledby="keep-name" inert>
          <button class="back"><i></i><span>Πίσω</span></button>
          <h2 id="keep-name">Η πρόοδός σου</h2>
          <p class="lead">Σώζεται μόνη της, σε αυτόν τον browser. Για άλλον υπολογιστή, πάρ’ τη μαζί σου.</p>
          <h3>Πάρ’ τη μαζί σου</h3>
          <div class="pair"><button class="key" data-do="export">Σε αρχείο</button><button class="key" data-do="copy">Αντίγραψέ τη</button></div>
          <h3>Φέρ’ την από αλλού</h3>
          <div class="pair"><button class="key" data-do="file">Από αρχείο</button><button class="key" data-do="text" aria-expanded="false" aria-controls="keep-paste">Από κείμενο</button></div>
          <div class="paste" id="keep-paste" hidden>
            <textarea rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Το κείμενο της προόδου" placeholder="Επικόλλησε εδώ το κείμενο που αντέγραψες"></textarea>
            <button class="key" data-do="load">Φόρτωσέ το</button>
          </div>
          <p class="fine">Ό,τι φέρεις ενώνεται με ό,τι έχεις εδώ. Δεν χάνεται τίποτα.</p>
          <p class="said" role="status"></p>
          <h3>Από την αρχή</h3>
          <p class="fine" id="keep-hold">Σβήνει ό,τι έχεις κάνει σε αυτόν τον browser. Κράτα το κουμπί πατημένο μέχρι να γεμίσει.</p>
          <button class="hold" aria-describedby="keep-hold"><span>Σβήσ’ τα όλα</span><i></i></button>
          <div class="deep" aria-hidden="true"><p><span>κι άλλα</span><i></i></p></div>
        </section>
      </div>
      <div class="bar bottom">${KEYS}</div>
    </div>
    <p class="fps" hidden></p>
    <p class="sr" aria-live="polite"></p>
    <p class="sr" aria-live="polite"></p>`);
  const $ = s => root.querySelector(s), later = (f, ms = 0) => setTimeout(f, ms), wait = ms => new Promise(r => setTimeout(r, ms));
  const title = $('.title'), pause = $('.pause'), keep = $('.keep'), go = $('.title .go'), back = $('.pause .go'), doors = $('#curtain');
  const sound = $('.sound'), ear = sound.querySelector('button'), box = $('.sound .box');
  const prompt = $('.prompt'), [key, { firstChild: verb }, what] = prompt.children, [code, name] = what.children, sign = $('.mute'), rate = $('.fps');
  const hud = $('.hud'), talk = $('.talk'), thumb = $('.stick'), knob = $('.knob'), skip = $('.skip'), stand = $('.panel'), hand = $('.hand');
  const [heard, news] = root.querySelectorAll('.sr[aria-live]');
  /* Everything that is said is written down as it comes, and the page that shows it is built the first time somebody asks for it. */
  const record = createRecord(), pages = createSaid(root, { record, sound: n => on.sound(n), shut: () => (on.said ?? ui.said)(false), task: () => ui.aim });
  const speech = createSpeech(talk, heard, on, root, () => { low_ = null; if (!speech.saying) { record.rest(); voice.put(null); } slips(); },
    l => { voice.put(l.at ?? null); return record.add(l, { where: on.where?.() ?? '', task: goal.text }); });
  const asker = createAsk($('.ask'), { speech, live: heard, on, root, talk });
  const labels = createLabels($('.labels')), toasts = createToasts($('.toasts'), news), leap = $('.jump');
  /* The others who play (chat.js). He may write while he plays and nothing lies over the picture. While there is a line to them the page
     carries data-with, and makes room for their count beside the other signs (chat.css). */
  const flock = $('.online'), told = $('.chat');
  const reads = () => root.dataset.lap === 'open', lowBook = matchMedia('(max-height: 549px) and (orientation: landscape)');
  /* 27/12/2026. Leave the tabs and the binding clear as well as the paper. Measure once on opening or resizing. */
  let paper = [], band = null, bookUp = false;
  const behind = (x, y, w, h) => paper.some(r => x + w / 2 > r[0] && y > r[1] && x - w / 2 < r[2] && y - h < r[3]);
  const mates = createMates($('.mates'), { behind, space: () => band, pad: () => pad(), covered: (...b) => covered(...b), speaks: id => chat.speaks(id) });
  const chat = createChat({
    sign: flock, count: flock.querySelector('b'), box: told, list: told.querySelector('.lines'), write: told.querySelector('.write'), field: told.querySelector('input'), left: told.querySelector('output'), send: told.querySelector('.send'),
    label: o => labels.add(o), on: { write: text => on.write?.(text), writes: yes => on.writes?.(yes), ask: () => on.chats ? on.chats() : chat.open(), knows: n => on.set?.('chat', n), rests: () => { moved = true; } }, knows: on.settings?.chat, sound: n => on.sound(n), hands: () => root.dataset.hands, most: () => root.dataset.hands !== 'touch' ? 5 : low.matches || speech.saying ? 2 : 3,
    can: () => root.dataset.screen === 'play' && !root.hasAttribute('data-bars') && !root.hasAttribute('data-exam') && !notebook.reading && !pages.reading && (!root.dataset.lap || reads()),
    reads, blocked: () => root.hasAttribute('data-book-drawer'), one: () => reads() && lowBook.matches,
    mark: n => { root.toggleAttribute('data-with', n !== null); stale = moved = true; hang(); }
  });
  /* On a phone what they write hangs under whatever has the top left corner: the task, a panel, what is said, the slips. Where that ends
     is read from the page after one of them has changed, and never in a frame. */
  let hung = 0, moved = true;   /* moved: the closed field may stand somewhere else now, or not at all */
  const hang = () => { hung ||= requestAnimationFrame(() => {
    hung = 0; moved = true;
    if (root.dataset.hands !== 'touch' || !root.hasAttribute('data-with')) return;
    if (!reads()) told.style.setProperty('--free', Math.ceil($('.toasts').getBoundingClientRect().bottom) + 'px');
    chat.fit();
  }); };
  new ResizeObserver(hang).observe($('.toasts'));
  /* The count and field move when the book opens. There need not be a new frame of the world (on the carousel, for instance). */
  new MutationObserver(() => { stale = moved = true; chat.fit(); }).observe(root, { attributes: true, attributeFilter: ['data-lap', 'data-book-drawer'] });
  /* Esc and a caught mouse: the browser keeps that key for itself and lets the mouse go, and the game takes a mouse that got away for «pause» (lost, in
     src/engine/input.js). While he writes, Esc only puts the field away. So when the mouse goes at that moment, the menu the game asks for in the same breath
     does not come, and the game is told to play on (menu(), below). Where the game frees the mouse itself for as long as he writes (on.writes), Esc reaches
     the field as a key, and none of this happens. */
  let fled = false;
  addEventListener('pointerlockchange', () => { if (!chat.writing || document.pointerLockElement || !document.hasFocus() || document.hidden) return; fled = true; setTimeout(() => { fled = false; }); }, true);
  /* The arrow of the goal keeps clear of the sentence itself and, under fingers, of the thumbs. */
  const edges = { left: 0, right: 0, top: 0, bottom: 0, for: '' };
  const pad = () => {
    const now = `${root.dataset.hands} ${innerWidth} ${innerHeight}`;
    if (now === edges.for) return edges;   /* measured again only when the window or the hands change */
    const touch = root.dataset.hands === 'touch', rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    edges.for = now; edges.left = edges.right = touch ? 56 : 2.6 * rem; edges.top = Math.max(4.6 * rem, 76); edges.bottom = touch ? Math.min(innerHeight * .42, 190) : 3.4 * rem;
    return edges;
  };
  /* Is somebody talking, or was a moment ago? Between two lines of one conversation nothing is said for an instant, and the card must not flap. */
  let spoken = -1e9;
  const talked = () => { if (speech.saying) spoken = performance.now(); return performance.now() - spoken < 700; };
  /* The whole of the task makes way for whoever talks, for a question that is open, for a machine that is seen from above, and for a sheet of the exam. */
  let over = false;   /* over a machine */
  const goal = createGoal($('.goal'), $('.aim'), { live: news, sound: n => on.sound(n), pad, covered: (...b) => covered(...b), room: () => root.hasAttribute('data-exam') ? 'exam' : talked() || asker.asking ? 'talk' : shownPanel ? 'panel' : over ? 'machine' : true });
  /* Every box that lies on the picture now. Where one of them is, no arrow is drawn. Read from the page a few times a second, as they come and go: some move for a moment. */
  let boxes = [], mouth = null, slip = null, since0 = -1e9;
  /** What is drawn of a panel: its rows are frames that nobody sees, and larger than what lies in them (pieces.js, row). */
  const pieces = el => !el ? [] : el.classList?.contains('pieces') ? [...el.children].flatMap(pieces) : [el];
  /** Is a box there? The mark of who talks is one for the arrow of the goal, so that the two never lie on each other over the same head, but not for itself. 'slip': nothing but the slips, on which the arrow of the goal may stand (goal.js). */
  const covered = (l, t, r, b, own = false) => {
    const now = performance.now();
    if (now - since0 > 120) { since0 = now; boxes = [row, room.open && card, ...pieces(shownPanel), speech.saying && talk, asker.asking && $('.ask'), thumb, leap, $('.halt'), $('.log'), $('.tomekey'), sign, flock, told, prompt.classList.contains('on') && prompt, hand.firstChild, skip.classList.contains('on') && skip].filter(Boolean).map(e => e.getBoundingClientRect()).filter(o => o.width && o.height); slip = $('.toasts').getBoundingClientRect(); mouth = voice.mark ? $('.voice i').getBoundingClientRect() : null; }
    const on = o => l < o.right && r > o.left && t < o.bottom && b > o.top;
    return boxes.some(on) || !own && !!mouth && on(mouth) || slip.height > 0 && on(slip) && 'slip';
  };
  /* On a computer what is said stands at the bottom, where nothing happens. Seen from far above, the pigeon may be right there, small, on the circle
     that is being talked about: then the box goes into the lower right corner, or to the top if he is there, and stays until the
     conversation is over (data-aside, play.css). */
  const self = { l: 0, t: 0, r: 0, b: 0 }, UP = 400;   /* ms */
  let lifted = null, aside_ = null, since = 0, low_ = null;   /* low_: where the box is while it stands below */
  const rise = to => { if (to === aside_) return; aside_ = to; since = 0; if (to) root.dataset.aside = to; else delete root.dataset.aside; };
  const heights = (camera, width, height, me) => {
    if (root.dataset.hands === 'touch' || asker.asking || !talked() || root.hasAttribute('data-exam')) return rise(null);
    if (aside_) return;
    if (lifted) return rise(lifted);
    if (!me || !speech.saying || talk.classList.contains('thought')) return;
    low_ ??= talk.getBoundingClientRect();
    const on = figure(camera.matrixWorldInverse.elements, camera.projectionMatrix.elements, me, width, height, self) && self.b - self.t < height * .3 && self.r > low_.left && self.l < low_.right && self.b - (self.b - self.t) * .3 > low_.top - 12 && self.t < low_.bottom;
    if (!on) since = 0; else if (!since) since = performance.now(); else if (performance.now() - since > UP) rise(self.r < width * .56 ? 'right' : 'top');
  };
  /* The mark of who talks may stand higher than the arrow of the goal: it is small, and a head far away is near the top of the picture. */
  const upper = { left: 0, right: 0, top: 0, bottom: 0 };
  const voice = createVoice($('.voice'), $('.talk .far'), { covered: (l, t, r, b) => covered(l, t, r, b, true), pad() { const e = pad(); upper.left = e.left; upper.right = e.right; upper.bottom = e.bottom; upper.top = 34; return upper; } });
  const shows = [wire(box, on), wire(pause, on)], show = s => shows.forEach(f => f(s)), dress = plumed(pause, on);
  const tick = (set, yes) => { for (const el of root.querySelectorAll(`[data-set=${set}]`)) el.checked = yes; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), low = matchMedia('(max-height: 480px)');
  let shownRate = null, slow = 0, held = false, page = '', stale = true, shownPanel = null, cleared = 0, named = '', penned = false, lowered = 0;
  root.style.setProperty('--stick', STICK + 'px');
  stand.inert = true;
  /* Our own two fonts (signs/make.mjs) are fetched now and not with the first ∈ or the first q_0, which would show in other letters first. */
  for (const [font, text] of [['1rem Commissioner', '∈'], ['700 1rem Zero', '0Δ()']]) document.fonts?.load(font, text).catch(() => {});

  /* A slip does not use up its time where nobody can read it: behind a menu, while a place has the keys that walk (in front of a door
     or over a sheet it would cover what is played on), and on a phone on its side when a panel and a line of talk leave no row
     between them: the panel hangs from the top there and the line stands at the bottom (play.css, «Fingers»). high: how tall each
     is, as the browser reports it, so nothing is measured here. SLIP: what a slip needs, with the air around it. */
  const high = { goal: 0, panel: 0, said: 0 }, SLIP = 92;
  const slips = () => {
    const full = !!shownPanel && speech.saying && root.dataset.hands === 'touch' && low.matches && 16 + high.goal + high.panel + SLIP > innerHeight - 18 - high.said;
    if (full !== root.hasAttribute('data-full')) root.toggleAttribute('data-full', full);
    if (root.dataset.screen !== 'play' || root.hasAttribute('data-keys') || full || over || root.hasAttribute('data-framed') && (speech.saying || shownPanel)) toasts.hold(); else toasts.go();
    hang();
  };
  /* Whoever is not in front cannot be reached with Tab or by a screen reader. */
  const sync = () => {
    const s = root.dataset.screen, away = notebook.reading || pages.reading;
    title.inert = s !== 'title'; pause.inert = s !== 'menu' || page !== '' || away; keep.inert = s !== 'menu' || page !== 'keep' || away;
    /* Behind a menu the HUD is not seen, and then it is not pressed either: a place's own buttons are in it. */
    hud.inert = s !== 'play' || away;
    stale = true;
  };
  const screen = to => {
    root.dataset.from = root.dataset.screen ?? '';
    root.dataset.screen = to;
    if (to !== 'play') chat.close(); else chat.met(false);   /* what he had typed waits for him. And the closed field does not draw his eye in the moment he begins, or comes back from a menu */
    sync();
  };

  /* ---------- Start screen ---------- */
  const listen = yes => {
    if (yes === sound.classList.contains('open')) return;
    sound.classList.toggle('open', yes);
    ear.setAttribute('aria-expanded', yes);
    box.inert = !yes;
    if (yes) { show(on.settings); box.querySelector('input').focus({ preventScroll: true }); }
  };
  go.onclick = () => on.start(); /* the game plays its own sound for this one */
  const anew = $('.title .anew');
  anew.onclick = () => on.start(true);
  /* Two buttons: the keys that walk go from the one to the other. */
  title.addEventListener('keydown', e => { if (anew.hidden || sound.contains(e.target) || !/^(Arrow|Key[WASD]$)/.test(e.code)) return; e.preventDefault(); (document.activeElement === anew ? go : anew).focus({ preventScroll: true }); on.sound('hover'); });
  go.onpointerenter = anew.onpointerenter = ear.onpointerenter = e => { if (e.pointerType === 'mouse') on.sound('hover'); };
  ear.onclick = () => { const yes = !sound.classList.contains('open'); on.sound(yes ? 'click' : 'back'); listen(yes); };
  sound.addEventListener('keydown', e => {
    if (e.code !== 'Escape' || !sound.classList.contains('open')) return;
    on.sound('back'); listen(false); ear.focus({ preventScroll: true });
  });
  addEventListener('pointerdown', e => { if (!sound.contains(e.target)) listen(false); });
  steer(box, on);

  /* ---------- Pause ---------- */
  back.onclick = () => on.resume();
  steer(pause, on, true);
  /* A click on the picture takes the cursor out of the menu. Any key that moves it brings it back. */
  addEventListener('keydown', e => {
    const at = page ? keep : pause;
    if (root.dataset.screen !== 'menu' || notebook.reading || pages.reading || at.contains(document.activeElement) || !/^(Arrow|Tab|Enter|Space|Key[WASD])/.test(e.code)) return;
    e.preventDefault(); (page ? $('.keep .back') : back).focus({ preventScroll: true });
  });

  /* No row is cut through by the lower edge: whatever does not fit whole lies under a strip that says that it goes on, and leads there. */
  const folds = [pause, keep].map(box => {
    const deep = box.querySelector('.deep'), strip = deep.firstChild, rows = () => [...box.children].flatMap(e => e.matches('.here, .docs, .wears') ? [...e.children] : e === deep ? [] : [e]);
    let next = null;   /* the first that lies under the strip: there it leads. Going on by so much of the page instead, it jumped over the papers where the page is low */
    const fold = () => {
      const more = box.scrollHeight - box.clientHeight - box.scrollTop > 6;
      if (more !== deep.classList.contains('on')) deep.classList.toggle('on', more);
      if (!more) return;
      const { top, bottom } = box.getBoundingClientRect();
      let edge = bottom - Math.max(LEAST, 2.6 * parseFloat(getComputedStyle(document.documentElement).fontSize));
      next = null;
      for (const r of rows()) { const b = r.getBoundingClientRect(), from = b.top - (r.matches('.doc') ? 12 : 0); if (b.height && b.bottom > edge + 1 && from > top + 60) { edge = Math.min(edge, from); next = r.closest('.docs') ?? r; break; } }   /* the tape of the paper stands out of its row */
      strip.style.height = Math.round(bottom - edge) + 'px';
    };
    let due = 0;
    const soon = () => { due ||= requestAnimationFrame(() => { due = 0; fold(); }); };
    box.addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
    strip.addEventListener('click', () => { on.sound('hover'); box.scrollBy({ top: next ? next.getBoundingClientRect().top - box.getBoundingClientRect().top : box.clientHeight * .7, behavior: calm.matches ? 'auto' : 'smooth' }); });
    return fold;
  });
  const fold = () => { for (const f of folds) f(); };

  /* The notebook. The game is asked first; if it does not answer, the notebook opens and closes by itself. */
  let wanted = null, closing = false, opener = null;
  const notebook = createBook(root, {
    sound: n => on.sound(n),
    shut() { closing = true; try { on.book?.(null); } finally { closing = false; } if (notebook.reading) ui.book(null); }
  });
  for (const b of root.querySelectorAll('[data-book]')) b.onclick = () => {
    on.sound('click');
    wanted = b.dataset.book;
    on.book?.(wanted);
    if (!notebook.reading) ui.book(on.model?.() ?? {}, wanted);
    wanted = null;
  };
  /* The book of the course, from its button on the menu and from the top of «Βιβλία». */
  root.addEventListener('click', e => { if (!e.target.closest('[data-vivlio]')) return; e.preventDefault(); e.stopPropagation(); on.vivlio?.(); }, true);
  onChange(() => {
    if (root.dataset.screen !== 'menu') return;
    count();
    if (!notebook.reading || notebook.tab !== 'books') return;
    const was = document.activeElement?.closest('[data-vivlio]'); notebook.open(on.model?.() ?? {}, 'books'); if (was) root.querySelector('.book [data-vivlio]')?.focus({ preventScroll: true });
  });
  const count = () => {
    const own = mine(), tome = $('.docs .tome'); tome.hidden = !own;
    if (own) tome.querySelector('small').innerHTML = !own.at ? 'Άρχισε' : own.at.chapter ? `Συνέχισε από: ${maths(own.at.chapter)}` : 'Συνέχισε';
    const t = tally(on.model?.()), [crib, books, slip] = root.querySelectorAll('.doc small'), found = shelf(), unread = found.filter(b => b.fresh).length;
    crib.parentNode.disabled = ui.writing;
    crib.textContent = ui.writing ? root.dataset.closed : t.notes ? many(t.notes, 'σημείωση', 'σημειώσεις') + (t.fresh ? ` · ${many(t.fresh, 'νέα', 'νέες')}` : '') : 'Άδειο ακόμα';
    crib.parentNode.classList.toggle('fresh', !ui.writing && t.fresh > 0);
    books.textContent = unread ? many(unread, 'αδιάβαστο', 'αδιάβαστα') : found.length ? many(found.length, 'βιβλίο', 'βιβλία') : 'Κανένα ακόμα';
    books.parentNode.classList.toggle('fresh', unread > 0);
    slip.textContent = t.grade === null ? 'Τίποτα ακόμα' : `${percent(t.bar)} του μαθήματος`;
    $('.doc .meter i').style.setProperty('--k', t.bar);
  };

  /* ---------- The second page of the menu: the progress leaves, comes back, or is thrown away ---------- */
  const said = $('.keep .said'), paste = $('.keep .paste'), field = paste.querySelector('textarea'), more = $('.pause .more');
  const turn = to => {
    page = to; root.dataset.page = to; sync();
    if (!to) { paste.hidden = true; $('[data-do=text]').setAttribute('aria-expanded', false); said.textContent = ''; }
    (to ? $('.keep .back') : more).focus({ preventScroll: true }); fold();
  };
  /* Into sight, if it is not: the page is longer than a phone on its side is high. Only this page moves: scrollIntoView would move #ui too. */
  const reveal = el => {
    const line = el.getBoundingClientRect(), box = keep.getBoundingClientRect();
    if (!line.height) return;
    if (line.top < box.top + 8) keep.scrollTop -= box.top + 8 - line.top; else if (line.bottom > box.bottom - 8) keep.scrollTop += line.bottom - box.bottom + 8;
  };
  /** What came of a press is written under the buttons it came from, where the player is looking, and the page shows it.
      by: the button. Without one it stands where it always stood, over «Από την αρχή». */
  const home = said.previousElementSibling;
  const tell = (text, bad = false, by = null) => {
    const under = by?.closest('.pair, .paste') ?? home;
    if (said.previousElementSibling !== under) under.after(said);
    said.classList.toggle('bad', bad); said.textContent = text;
    reveal(said);
  };
  /** Does it and says what came of it: the game's own words if it gave any. */
  const report = async (work, done, by) => {
    let r;
    try { r = await work(); } catch (e) { r = { ok: false, error: e?.message }; }
    const bad = r === false || r?.ok === false;
    tell(bad ? r?.error || 'Δεν έγινε. Δοκίμασε ξανά.' : r?.summary || done, bad, by);
    return !bad;
  };
  const ask = (name, ...args) => on[name] ? on[name](...args) : { ok: false, error: 'Αυτό δεν δουλεύει ακόμα.' };
  more.onclick = () => { on.sound('click'); turn('keep'); };
  $('.keep .back').onclick = () => { on.sound('back'); turn(''); };
  keep.addEventListener('click', async e => {
    const by = e.target.closest('[data-do]'), what = by?.dataset.do;
    if (!what) return;
    on.sound('click');
    if (what === 'export') report(() => ask('export'), 'Κατέβηκε. Άνοιξέ το από το ίδιο μενού στον άλλον υπολογιστή.', by);
    if (what === 'copy') report(() => ask('copy'), 'Αντιγράφηκε. Επικόλλησέ τη στο ίδιο μενού, εκεί που θα παίξεις.', by);
    if (what === 'file') {
      const text = await pickFile();   /* null: no file was chosen after all */
      if (text !== null && await report(() => text ? ask('import', text, 'file') : { ok: false, error: 'Αυτό το αρχείο δεν διαβάζεται.' }, 'Ήρθε. Συνεχίζεις από εκεί που ήσουν.', by)) count();
    }
    if (what === 'text') { paste.hidden = !paste.hidden; by.setAttribute('aria-expanded', !paste.hidden); if (!paste.hidden) { field.focus({ preventScroll: true }); reveal(paste); } }
    if (what === 'load') {
      if (!field.value.trim()) { tell('Το κουτί είναι άδειο.', true, by); return field.focus({ preventScroll: true }); }
      if (await report(() => ask('import', field.value, 'text'), 'Ήρθε. Συνεχίζεις από εκεί που ήσουν.', by)) { field.value = ''; paste.hidden = true; count(); reveal(said); }
    }
  });
  /* Letters typed in the box are letters: W must not walk the cursor away, and P must not start the game again. */
  field.addEventListener('keydown', e => { if (e.code !== 'Escape') e.stopPropagation(); });
  steer(keep, on, true);
  /* Esc goes one step back, not out of the whole menu: out of the box first, then to the first page. */
  addEventListener('keydown', e => {
    if (e.code !== 'Escape' || root.dataset.screen !== 'menu' || page !== 'keep' || notebook.reading || root.dataset.reader !== undefined) return;
    e.preventDefault(); e.stopImmediatePropagation(); on.sound('back');
    if (document.activeElement === field) $('[data-do=text]').focus({ preventScroll: true }); else turn('');
  }, true);

  /* It must be held to the end, with a key, the mouse or a finger. Let go early, nothing happens, and the line that says to hold
     lights up. It stands over the button, where no finger covers it and where whoever scrolled down to the button has it in sight,
     and it was there all along: a new line would push the button away from under the finger. */
  const wipe = $('.keep .hold'), how = $('#keep-hold'), gone = () => report(() => ask('reset'), 'Σβήστηκαν όλα. Χρωστάς πάλι ένα μάθημα.').then(count);
  let holding = 0, sure = 0, pressed = 0;
  const letGo = tell => {
    if (!holding) return;
    clearTimeout(holding); holding = 0; wipe.classList.remove('holding');
    if (tell) {
      how.classList.add('again'); news.textContent = 'Δεν σβήστηκε τίποτα. Κράτα το πατημένο ως το τέλος.';
      reveal(how);   /* the page may have been scrolled just far enough for the button */
    }
  };
  const hold = () => {
    pressed = performance.now();
    if (holding) return;
    how.classList.remove('again');
    wipe.classList.add('holding'); on.sound('tick');
    holding = later(() => { letGo(false); gone(); }, HOLD);
  };
  wipe.addEventListener('pointerdown', e => { if (!e.button) hold(); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) wipe.addEventListener(t, () => letGo(true));
  wipe.addEventListener('blur', () => letGo(false));
  wipe.addEventListener('keydown', e => { if (/^(Enter|NumpadEnter|Space)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) hold(); } });
  wipe.addEventListener('keyup', e => { if (/^(Enter|NumpadEnter|Space)$/.test(e.code)) { e.preventDefault(); letGo(true); } });
  /* A long press brings up a phone's own menu, and that would let go of the button. */
  wipe.addEventListener('contextmenu', e => e.preventDefault());
  /* A screen reader presses without holding: no finger or key came before its click. For that one it asks twice instead. */
  wipe.addEventListener('click', () => {
    const now = performance.now();
    if (now - pressed < HOLD + 1500) return;
    if (now - sure < 8000) { sure = 0; gone(); }
    else { sure = now; tell('Θα σβηστούν όλα. Πάτα το άλλη μία φορά για να γίνει.'); }
  });

  /* ---------- Under a finger ---------- */
  /* These answer when the finger lands, not when it leaves: a click comes late, and it never comes for a second finger
     while the first one holds the stick. `down` is for the look, because :active is late on a phone too. */
  const press = (el, then) => {
    el.addEventListener('pointerdown', () => { el.classList.add('down'); then(); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, () => el.classList.remove('down'));
  };
  press($('.jump'), () => on.jump());
  press($('.halt'), () => on.pause());
  press($('.tomekey'), () => on.vivlio?.());
  press(prompt, () => on.act());
  press(talk, () => on.act('talk'));   /* finishes the line, or asks for the next: never what the prompt offers */
  /* The ‹ in the box is its own button: the press must not reach the box, which would go on. */
  const prev = $('.talk .prev');
  prev.addEventListener('pointerdown', e => { e.stopPropagation(); prev.classList.add('down'); ui.turn(-1); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) prev.addEventListener(t, () => prev.classList.remove('down'));
  press($('.goal .now'), () => ui.task());
  press($('.log'), () => (on.said ?? ui.said)(true));
  /* The count is the way into the chat for a finger, and out of it. It answers when the finger leaves: only then does a phone bring up its keyboard for the field. */
  for (const el of [flock, $('.log'), $('.tomekey')]) el.addEventListener('mousedown', e => e.preventDefault());   /* or the button has the keys afterwards, and not the game */
  flock.addEventListener('pointerdown', () => flock.classList.add('down'));
  flock.addEventListener('pointerup', () => { if (!flock.classList.contains('down')) return; flock.classList.remove('down'); if (chat.writing) chat.close(); else on.chats?.(); });
  for (const t of ['pointercancel', 'pointerleave']) flock.addEventListener(t, () => flock.classList.remove('down'));
  $('.pause .heard').onclick = () => { on.sound('click'); (on.said ?? ui.said)(true); };
  /* The wheel turns the talk back and forth while a line is on the screen. One notch, one line, however the mouse counts it. */
  let rolled = 0, notch = 0;
  addEventListener('wheel', e => {
    if (chat.writing) { if (!told.contains(e.target)) told.querySelector('.lines').scrollTop += e.deltaY; return; }   /* a caught mouse turns its wheel over the picture */
    if (root.dataset.screen !== 'play' || !speech.saying || e.ctrlKey || e.target.closest?.('.panel')) return;
    const now = performance.now();
    if (now - notch > 400) rolled = 0;
    notch = now; rolled += e.deltaY;
    if (Math.abs(rolled) < 40) return;
    ui.turn(Math.sign(rolled)); rolled = 0;
  }, { passive: true });
  press(skip, () => on.act());
  press(sign, () => { on.set('mute', false); on.sound('click'); });
  /* No click follows a finger on the HUD. Otherwise the one that pauses would also press whatever the menu puts under it,
     and an iPhone would answer two quick jumps with a zoom. */
  /* The panel is not ours: what a place puts there may want its click. And the field of the chat wants its finger, as its lines want to be pushed up and down. */
  hud.addEventListener('touchstart', e => { if (!stand.contains(e.target) && !hand.contains(e.target) && !told.contains(e.target)) e.preventDefault(); }, { passive: false });

  /* ---------- Over the picture ---------- */
  /* Where the buttons of a phone are, so that no label is drawn on them. Read from the page only after something changed. */
  const zones = () => {
    stale = false;
    if (reads() || root.dataset.hands !== 'touch' || root.dataset.screen !== 'play') return [];
    return [thumb, $('.jump'), $('.halt'), $('.tomekey'), sign, flock, skip, prompt, hand].filter(el => el !== prompt || el.classList.contains('on')).map(el => el.getBoundingClientRect()).filter(r => r.width)
      .map(r => [r.left - CLEAR, r.top - CLEAR, r.right + CLEAR, r.bottom + CLEAR]);
  };
  /* The count and closed field keep bubbles away. The words are still in the chat. Measure only when something moved,
     and once a second in case a sheet or panel came in the meantime. */
  const closed = told.querySelector('.write');
  let looked = 0;
  const fields = () => {
    const keep = [];
    const book = reads() && root.querySelector('.held.on')?.shadowRoot;
    paper = []; band = null;
    if (book) {
      const r = book.querySelector('#binding'), controls = book.querySelector('#controls').getBoundingClientRect();
      /* Offsets stay put while he drags the view. The book returns there as soon as he lets go. */
      const side = r.offsetWidth > 1000 ? 99 : 9;
      /* 27/12/2026. A second edge for the arrows, where the binding and tabs begin. */
      const left = r.offsetLeft + r.offsetWidth + side;
      band = innerWidth - left >= 165 && r.offsetTop < innerHeight * .26
        ? { left, right: 0, top: 0, bottom: 0 }
        : { left: 0, right: 0, top: 0, bottom: innerHeight - r.offsetTop + 57 };
      if (bookUp) band = { left: 60, right: 0, top: 0, bottom: 0 };
      else paper.push([r.offsetLeft - side, r.offsetTop - 57, r.offsetLeft + r.offsetWidth + side, r.offsetTop + r.offsetHeight + 14],
        [controls.left - 6, controls.top - 6, controls.right + 6, controls.bottom + 6]);
      /* The name can cross an edge before the spring that keeps the bubble inside catches up.
         Leave the words in the chat until the whole bubble fits, clear of the conversation itself. */
      paper.push([-Infinity, -Infinity, 3, Infinity], [innerWidth - 3, -Infinity, Infinity, Infinity],
        [0, -Infinity, innerWidth, 14], [0, innerHeight - 3, innerWidth, Infinity]);
    }
    for (const el of [flock.hidden ? null : flock, book ? told : told.classList.contains('rest') && !root.hasAttribute('data-exam') ? closed : null]) {
      const r = el?.getBoundingClientRect();
      if (r?.width && r.height > 8) keep.push([r.left - 6, r.top - 6, r.right + 6, r.bottom + 6]);
    }
    if (book) paper.push(...keep);
    return book ? paper : keep;
  };
  new ResizeObserver(() => { if (reads()) moved = true; }).observe(told);
  addEventListener('resize', () => { stale = moved = true; low_ = null; hang(); });
  /* The talk box of a phone stands under the panel, and the slips under both, so each has to know how tall the one above it is.
     The browser says so when that changes: nothing is measured by us. Only those who ask are told, not #ui: a custom property
     that changes on the root has every element under it styled again, the whole notebook included. */
  const tall = (el, name, ...whom) => new ResizeObserver(([e]) => { const h = Math.ceil(e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height); high[name.slice(2)] = h; for (const w of whom) w.style.setProperty(name, h + 'px'); slips(); }).observe(el);
  tall(stand, '--panel', talk, $('.toasts')); tall(talk, '--said', $('.toasts'), $('.dock'), $('.area'), told);
  /* The task has the top left corner, and whatever else lives at the top begins under its sentence, or beside or under its card while
     that is open: --goal, --task and --beside on the .hud say how far down the sentence and the card reach, with the gap, and how
     wide the open card is (play.css, «The task»). They change a few times a minute at most. */
  const card = $('.goal'), row = $('.goal .now'), size = e => [Math.ceil(e.borderBoxSize?.[0]?.inlineSize ?? e.contentRect.width), Math.ceil(e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height)];
  const room = { goal: 0, task: 0, beside: 0, open: false, due: 0 };
  /* Written on the next frame and not in the observer: what moves aside for the card is observed too (the panel), and a size
     that changes again while the browser is still reporting sizes is an error to it. */
  const settle = () => {
    room.due = 0; high.goal = room.goal;
    hud.style.setProperty('--goal', room.goal + 'px'); hud.style.setProperty('--task', room.task + 'px'); hud.style.setProperty('--beside', room.beside + 'px');
    root.toggleAttribute('data-task', room.open);
    stale = true; slips();
  };
  const sizes = new ResizeObserver(list => {
    for (const e of list) {
      const [w, h] = size(e);
      if (e.target === row) room.goal = h ? h + 6 : 0;
      else { room.open = goal.open && h > 0; room.task = h ? h + 6 : 0; room.beside = room.open ? w : 0; }
    }
    room.due ||= requestAnimationFrame(settle);
  });
  sizes.observe(card); sizes.observe(row);
  /* What the menu offers for the room the player is in. The game does it, and closes the menu. */
  const roomy = $('.pause .here');
  for (const b of roomy.querySelectorAll('[data-room]')) b.onclick = () => { on.sound('click'); (b.dataset.room === 'again' ? on.again : on.leave)?.(); };

  /* «Άφησέ το», the button of Q, has a place of its own under a finger, the same at every machine: over what E does, in reach of the right thumb. With keys it is
     a sign beside the question. */
  const keyed = code => [...stand.querySelectorAll('button'), ...hand.children].find(b => b.dataset.key === code && !b.disabled) ?? null;
  function back2hand() {
    const b = shownPanel && [...stand.querySelectorAll('.press'), ...hand.children].find(b => b.dataset.key === 'KeyQ');
    if (!b) return hand.replaceChildren();
    if (root.dataset.hands === 'touch') { if (b.parentNode !== hand) hand.replaceChildren(b); } else if (b.parentNode === hand) (stand.querySelector('.pieces') ?? stand).append(b);
  }

  const ui = {
    title(o = null) {
      screen('title'); show(on.settings);
      go.classList.remove('down');
      go.firstChild.textContent = o ? 'Συνέχισε' : 'Ξεκίνα'; anew.hidden = !o?.from;
      if (o) $('.tagline').innerHTML = `<b>${maths(o.called)}</b>${o.text ? `<span>${maths(o.text)}</span>` : ''}`; $('.tagline').classList.toggle('at', !!o);
      go.focus({ preventScroll: true });
    },
    play() {
      const was = root.dataset.screen;
      if (notebook.reading) notebook.close();
      if (pages.reading) pages.close();
      page = ''; root.dataset.page = '';
      screen('play'); listen(false); speech.go(); slips();
      if (was === 'title') go.classList.add('down');
      if (was === 'menu') later(() => on.sound('back')); /* after the game has turned its sound back on */
    },
    menu(settings = on.settings) {
      if (fled) { fled = false; chat.close(true); on.sound('back'); return void queueMicrotask(() => on.resume()); }   /* Esc in the field of the chat */
      page = ''; root.dataset.page = '';
      screen('menu'); show(settings); dress(); count(); speech.hold(); slips(); pause.scrollTop = 0; fold();
      /* The pen of the notebook is a font of its own: fetch it now, so that the paper never shows in other letters first. */
      if (!penned) { penned = true; document.fonts?.load('1rem Hand', 'αa').catch(() => {}); }
      if (!notebook.reading && !pages.reading) back.focus({ preventScroll: true });
    },
    settle() { root.dataset.from = 'now'; },
    hands(kind) { root.dataset.hands = kind; stale = true; back2hand(); slips(); },
    machine(yes) { over = !!yes; root.toggleAttribute('data-machine', over); stale = true; slips(); },
    rest() { if (held) return null; const r = thumb.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 } : null; },
    /** Called for every move of the thumb, so it writes two transforms and reads nothing. Where the stick waits is in style.css. */
    stick(at, dx, dy) {
      if (held !== !!at) { held = !!at; thumb.classList.toggle('held', held); if (!held) thumb.style.transform = knob.style.transform = ''; }
      if (!at) return;
      thumb.style.transform = `translate3d(${at.x}px,${at.y}px,0)`;
      knob.style.transform = `translate3d(${dx}px,${dy}px,0)`;
    },

    /** Changing the words costs one small layout; showing and hiding is only opacity. The old words stay while it fades. */
    prompt(p) {
      if (p) {
        key.textContent = p.key; verb.textContent = p.verb; name.innerHTML = maths(p.title);
        code.textContent = p.code ?? ''; code.hidden = !p.code;
      }
      prompt.classList.toggle('on', !!p);
      /* Beside a line that rests, E is the prompt's now: the box takes its own E away, so that one thing answers to the key. */
      talk.classList.toggle('yield', !!p); stand.classList.toggle('lifted', !!p);
      stale = true;
    },

    say(line) { asker.cancel(); speech.say(line); if (root.dataset.screen === 'menu') speech.hold(); },
    turn(step) { const did = speech.turn(step); if (did) { on.sound('hover'); stale = true; } return did; },
    get back() { return speech.back; },
    quiet(yes) { const k = yes ? 'PgUp' : 'Q'; if (prev.firstChild.textContent !== k) prev.firstChild.textContent = k; },
    keyed: code => !!shownPanel && !!keyed(code),
    said(yes) {
      if (!yes) { if (pages.reading) { pages.close(); sync(); on.sound('back'); } return; }
      pages.open(); sync();
    },
    get listening() { return pages.reading; },
    unsaid() { (on.said ?? ui.said)(false); },
    /** Does a sheet of the exam lie over the picture? */
    get writing() { return root.dataset.exam === 'write'; },
    get exam() { return root.hasAttribute('data-exam'); },
    /** Something that was read and not said, such as an explanation on a sheet: it is written down with the rest. */
    wrote(line) { if (line.text) { record.add(line, { where: on.where?.() ?? '', task: goal.text }); record.rest(); } speech.aloud(line); },
    forget() { record.clear(); },
    get typing() { return speech.typing; },
    get saying() { return speech.saying; },
    get waiting() { return speech.waiting; },   /* the line stays until E or a tap: then nothing else is offered to E */
    finish: speech.finish,
    hush() { asker.cancel(); speech.hush(); },
    lift(where, framed) { lifted = where ?? null; if (!!framed !== root.hasAttribute('data-framed')) { root.toggleAttribute('data-framed', !!framed); slips(); } },
    over() {
      const boxes = [row, room.open && card, shownPanel, speech.saying && talk].filter(Boolean).map(e => e.getBoundingClientRect()).filter(b => b.width);
      return boxes.map(b => ({ l: b.left / innerWidth * 2 - 1, r: b.right / innerWidth * 2 - 1, t: 1 - b.top / innerHeight * 2, b: 1 - b.bottom / innerHeight * 2 }));
    },
    /* On a phone on its side the name stands over the stick, where the box of the chat may end: for as long as it is there the box ends over it (chat.css, «low»). */
    area(text) { const a = $('.area'); a.textContent = text; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); news.textContent = text; clearTimeout(lowered); told.classList.add('low'); lowered = later(() => told.classList.remove('low'), 3400); },

    ask(line, answers) {
      const list = [...answers ?? []], p = asker.ask(line, answers); stale = true; if (root.dataset.screen === 'menu') speech.hold();
      /* What he answered is part of the conversation too. */
      p.then(i => { if (i >= 0 && list[i] !== undefined) record.add({ who: 'Εσύ', text: String(list[i]), mine: true }, { where: on.where?.() ?? '', task: goal.text }); });
      return p.finally(() => { stale = true; });
    },
    get asking() { return asker.asking; },
    /* While an older line is read, the keys that answer only turn back to the question. */
    pick: step => { if (!speech.back) asker.pick(step); }, confirm: i => speech.back ? (ui.turn(1), false) : asker.confirm(i),

    bars(yes, { skip: hint = false } = {}) {
      root.toggleAttribute('data-bars', !!yes); chat.scene(yes);
      if (yes && hint) skip.firstChild.textContent = typeof hint === 'string' ? hint : 'E';
      skip.classList.toggle('on', !!(yes && hint));
      stale = true;
    },

    panel(el) {
      el ??= null;
      if (el === shownPanel) return;
      shownPanel = el;
      /* The old one stays while it fades, like the prompt, and then it leaves. Meanwhile nothing in it can be pressed: a button
         nobody sees would still do its work, on a place that has already put the thing away. */
      clearTimeout(cleared);
      if (el) stand.replaceChildren(el); else cleared = later(() => stand.replaceChildren(), 200);
      hand.replaceChildren(); back2hand();
      stand.inert = !el;
      stand.classList.toggle('on', !!el);
      /* 'word': a word that is being read, with its buttons. On a phone held upright that stands down by the thumbs (play.css). */
      if (el) root.dataset.panel = el.querySelector?.('.word') && !el.querySelector('.asks') ? 'word' : ''; else delete root.dataset.panel;
      slips();
    },

    /** true if there was a button for it. A caught mouse cannot click, so on a computer this is how the panel is used. */
    press(code) {
      const b = shownPanel && !asker.asking && keyed(code);
      b?.click();
      return !!b;
    },

    label: options => labels.add(options),
    place(camera, width = innerWidth, height = innerHeight, wide = 1, world = null, me = null) {
      if (stale && !held) labels.keep(zones());
      const up = reads() && !!root.querySelector('.held.on.up');
      if (up !== bookUp) { bookUp = up; moved = true; }
      if (moved || performance.now() - looked > 1000) { moved = false; looked = performance.now(); labels.clear(fields()); }
      labels.place(camera, width, height, wide, world, me);
      mates.place(camera, width, height, world);
      if (mates.near) chat.met(!speech.saying && !asker.asking);   /* the first time, the closed field draws his eye (chat.js) */
      heights(camera, width, height, me);
      goal.place(camera, width, height, performance.now() / 1000, me);
      voice.place(camera, width, height, performance.now() / 1000, me, world);
    },
    labels, chat, mates: all => mates.put(all),

    toast(t) { toasts.show(t); },
    goal: (text, at, more) => goal.put(text, at, more),
    get aim() { return { text: goal.text, mark: goal.mark, want: goal.want, why: goal.why, parts: goal.parts, open: goal.open, voice: voice.mark }; },
    task: () => goal.toggle(),
    room(o) {
      const [again, out] = roomy.children;
      /* The room can offer a page without giving up the move that is waiting behind the menu. */
      for (const row of roomy.querySelectorAll('.paper-row')) row.remove();
      for (const paper of o?.papers ?? []) {
        const row = out.cloneNode(true); row.className = 'row paper-row'; row.hidden = false; row.removeAttribute('data-room');
        row.querySelector('.name').textContent = paper.name; row.querySelector('.sub').textContent = paper.sub;
        row.onclick = () => { on.resume(); paper.open(); }; roomy.append(row);
      }
      again.hidden = !o?.restart; out.hidden = !o?.leave; roomy.hidden = again.hidden && out.hidden && !o?.papers?.length;
      again.querySelector('.name').textContent = o?.restart?.name ?? 'Ξεκίνα πάλι αυτό το δωμάτιο'; again.querySelector('.sub').textContent = o?.restart?.sub ?? 'ξεχνιέται μόνο ό,τι έκανες εδώ μέσα';
      out.querySelector('.name').textContent = o?.wake ? 'Ξύπνα' : 'Βγες από εδώ';
      out.querySelector('.sub').textContent = o?.wake ? 'ξυπνάς στην αίθουσα και συνεχίζεις από εδώ όποτε θέλεις' : o?.leave?.sub ?? 'ό,τι έκανες μένει όπως είναι';
    },
    /** A place may say its word in every frame: the page is only written when the word is another one. */
    jumps(text) {
      text = String(text ?? '');
      if (text === named) return;
      named = text;
      leap.classList.toggle('named', !!text); leap.lastChild.textContent = text; leap.setAttribute('aria-label', text || 'Άλμα');
    },
    /* What has been earned waits until the player walks again: see slips(). */
    keys(yes) { root.toggleAttribute('data-keys', !!yes); stale = true; slips(); },

    book(model, tab) {
      if (!model) {
        if (!notebook.reading) return;
        notebook.close(); sync(); on.sound('back');
        (opener?.isConnected && !opener.closest('[inert]') ? opener : back).focus({ preventScroll: true });
        return;
      }
      if (closing) return;   /* the game answered «close» by opening: the player's word stands */
      if (!notebook.reading) opener = document.activeElement;
      notebook.open(model, tab ?? wanted ?? undefined);
      sync();
    },
    get reading() { return notebook.reading; },

    /** Resolves when the picture is fully covered (down) or fully clear again. */
    curtain(down) {
      const ms = calm.matches ? 40 : 260;
      clearTimeout(slow);
      doors.classList.toggle('shut', down);
      doors.inert = !down;
      /* A wait behind shut doors gets the note. It goes once the doors have opened, out of sight. */
      slow = down ? later(() => doors.classList.add('slow'), 700) : later(() => doors.classList.remove('first', 'slow'), ms);
      return wait(ms);
    },

    muted(yes) {
      sign.hidden = !yes; tick('mute', yes); stale = true;
      ear.firstChild.innerHTML = yes ? QUIET : LOUD;
      ear.lastChild.textContent = yes ? 'Ήχος κλειστός' : 'Ήχος';
    },
    /** Called every second while the counter is on, so it only touches the page when the number changes. */
    fps(n) {
      if (n === shownRate) return;
      if ((n === null) !== rate.hidden) { rate.hidden = n === null; tick('fps', n !== null); root.toggleAttribute('data-fps', n !== null); }
      if (n !== null) rate.textContent = n + ' fps';
      shownRate = n;
    }
  };
  ui.muted(!!on.settings.mute);
  return ui;
}
