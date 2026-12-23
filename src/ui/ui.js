/* The interface: start screen, HUD, pause menu and the doors between places. It is HTML over the 3D,
   at the full size of the screen, so the letters stay sharp. The look is in style.css; the doors themselves
   are in index.html, so that they are already shut on the first frame.

   createUI(root, on) is called once by src/main.js. The game calls:
     title()          start screen, over the live 3D (the camera is poster() in src/engine/shot.js)
     play()           leave the start screen or the menu and show the HUD
     menu(settings)   pause menu over the frozen picture
     prompt(p)        what E does here: { key: 'E', verb, code?, title }, or null for nothing. For a finger it is the button itself.
     say(line)        { who?, voice, text } appears letter by letter. Calls on.letter(char, voice) per letter,
                      and once with a space where a new word begins.
                      Leaves by itself after enough time to read it. A new line replaces the old one.
     typing           true while letters are still appearing      finish()   show the rest at once
     saying           true while a line is on screen              hush()     take it away
     curtain(down)    cover or uncover the picture, for going through doors. Returns a promise.
     muted(yes)       sound is off (key M): show it in the HUD. A finger turns it back on there.
     fps(n)           show the number, or null to hide it
     settle()         finish a change of screen at once, when the camera's glide is cut short (game.warp, tools)
     hands(kind)      'keys' or 'touch': what the player is using now. It can change at any moment, on any screen.
                      It becomes data-hands on the root, and style.css does the rest: the stick, the jump and pause
                      buttons, a prompt and a talk box you can press, the other list of controls.
     stick(at, dx, dy)  the thumb on the picture (src/engine/touch.js): at { x, y } is the middle of the stick in the window,
                      dx, dy how far its knob is pushed. at null: nobody holds it, and it goes back to its corner.
   and listens through `on`:
     on.settings      { music 0–1, effects 0–1, mute, lines: 'auto'|'normal'|'low', mouse .2–3, fps }
     on.set(name, value)   on.start()   on.resume()
     on.jump()   on.act() (what E does)   on.pause()   from the buttons under a finger
     on.sound(name)   'hover', 'click', 'back', 'tick' (slider moved)
     on.letter(char, voice) */
import { STICK, TITLE } from '../config.js';
import { BASE, HALT, JUMP, KEYS, KNOB, LOUD, QUIET } from './keys.js';
import { rows, steer, wire } from './options.js';
import { createSpeech } from './speech.js';

/* A word of the logo is four copies of itself, back to front: two outlines, the side and the face. */
const word = text => `<span class="w">${['edge', 'edge', 'side', 'face'].map(c => `<span class="${c}">${text}</span>`).join('')}</span>`;

export function createUI(root, on) {
  /* The last word of the name is the big one: ΕΠΙ over ΠΤΥΧΙΩ. */
  const cut = TITLE.lastIndexOf(' ');
  root.insertAdjacentHTML('afterbegin', `
    <div class="hud">
      <div class="talk" aria-hidden="true"><p class="who" hidden></p><p class="text"></p><span class="trail"><i></i><i></i><i></i></span></div>
      <div class="dock"><button class="prompt" tabindex="-1"><kbd></kbd><b><span></span></b><span class="what"><span class="code"></span><span class="name"></span></span></button></div>
      <button class="mute" tabindex="-1" aria-label="Ο ήχος είναι κλειστός. Άνοιξέ τον." hidden>${QUIET}<kbd aria-hidden="true">M</kbd></button>
      <div class="stick" aria-hidden="true">${BASE}<i class="knob">${KNOB}</i></div>
      <button class="jump" tabindex="-1" aria-label="Άλμα">${JUMP}</button>
      <button class="halt" tabindex="-1" aria-label="Παύση">${HALT}</button>
    </div>
    <div class="veil"></div>
    <div class="frame">
      <div class="bar top"></div>
      <div class="mid">
        <section class="title" aria-label="Αρχική οθόνη">
          <h1 class="logo" aria-label="${TITLE}"><span aria-hidden="true">${cut < 0 ? '' : `<span class="over">${word(TITLE.slice(0, cut))}<i class="tie"></i></span>`}${word(TITLE.slice(cut + 1))}</span></h1>
          <p class="tagline">Χρωστάς ένα μάθημα.</p>
          <button class="go"><span class="face">Ξεκίνα</span></button>
          <div class="sound">
            <button aria-expanded="false" aria-controls="sound-box"><span></span><span></span></button>
            <div class="box" id="sound-box" inert>${rows(['music', 'effects', 'mute'], 'first')}<p>Ο ήχος αρχίζει όταν ξεκινήσεις.</p></div>
          </div>
        </section>
        <section class="pause" role="dialog" aria-modal="true" aria-labelledby="pause-name">
          <h2 id="pause-name">Παύση</h2>
          <button class="go"><span class="face">Συνέχεια</span></button>
          ${rows(['music', 'effects', 'mute', 'lines', 'mouse', 'fps'], 'pause')}
        </section>
      </div>
      <div class="bar bottom">${KEYS}</div>
    </div>
    <p class="fps" hidden></p>
    <p class="sr" aria-live="polite"></p>`);
  const $ = s => root.querySelector(s), later = (f, ms = 0) => setTimeout(f, ms), wait = ms => new Promise(r => setTimeout(r, ms));
  const title = $('.title'), pause = $('.pause'), go = $('.title .go'), back = $('.pause .go'), doors = $('#curtain');
  const sound = $('.sound'), ear = sound.querySelector('button'), box = $('.sound .box');
  const prompt = $('.prompt'), [key, { firstChild: verb }, what] = prompt.children, [code, name] = what.children, sign = $('.mute'), rate = $('.fps');
  const hud = $('.hud'), talk = $('.talk'), thumb = $('.stick'), knob = $('.knob');
  const speech = createSpeech(talk, $('.sr[aria-live]'), on);
  const shows = [wire(box, on), wire(pause, on)], show = s => shows.forEach(f => f(s));
  const tick = (set, yes) => { for (const el of root.querySelectorAll(`[data-set=${set}]`)) el.checked = yes; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let shownRate = null, slow = 0, held = false;
  root.style.setProperty('--stick', STICK + 'px');

  const screen = to => {
    root.dataset.from = root.dataset.screen ?? '';
    root.dataset.screen = to;
    title.inert = to !== 'title'; pause.inert = to !== 'menu';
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
  go.onpointerenter = ear.onpointerenter = e => { if (e.pointerType === 'mouse') on.sound('hover'); };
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
    if (root.dataset.screen !== 'menu' || pause.contains(document.activeElement) || !/^(Arrow|Tab|Enter|Space|Key[WASD])/.test(e.code)) return;
    e.preventDefault(); back.focus({ preventScroll: true });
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
  press(prompt, () => on.act());
  press(talk, () => on.act());   /* finishes the line, or asks for the next */
  press(sign, () => { on.set('mute', false); on.sound('click'); });
  /* No click follows a finger on the HUD. Otherwise the one that pauses would also press whatever the menu puts under it,
     and an iPhone would answer two quick jumps with a zoom. */
  hud.addEventListener('touchstart', e => e.preventDefault(), { passive: false });

  const ui = {
    title() {
      screen('title'); show(on.settings);
      go.classList.remove('down');
      go.focus({ preventScroll: true });
    },
    play() {
      const was = root.dataset.screen;
      screen('play'); listen(false); speech.go();
      if (was === 'title') go.classList.add('down');
      if (was === 'menu') later(() => on.sound('back')); /* after the game has turned its sound back on */
    },
    menu(settings = on.settings) {
      screen('menu'); show(settings); speech.hold();
      back.focus({ preventScroll: true });
    },
    settle() { root.dataset.from = 'now'; },
    hands(kind) { root.dataset.hands = kind; },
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
        key.textContent = p.key; verb.textContent = p.verb; name.textContent = p.title;
        code.textContent = p.code ?? ''; code.hidden = !p.code;
      }
      prompt.classList.toggle('on', !!p);
    },

    say(line) { speech.say(line); if (root.dataset.screen === 'menu') speech.hold(); },
    get typing() { return speech.typing; },
    get saying() { return speech.saying; },
    finish: speech.finish, hush: speech.hush,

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
      sign.hidden = !yes; tick('mute', yes);
      ear.firstChild.innerHTML = yes ? QUIET : LOUD;
      ear.lastChild.textContent = yes ? 'Ήχος κλειστός' : 'Ήχος';
    },
    /** Called every second while the counter is on, so it only touches the page when the number changes. */
    fps(n) {
      if (n === shownRate) return;
      if ((n === null) !== rate.hidden) { rate.hidden = n === null; tick('fps', n !== null); }
      if (n !== null) rate.textContent = n + ' fps';
      shownRate = n;
    }
  };
  ui.muted(!!on.settings.mute);
  return ui;
}
