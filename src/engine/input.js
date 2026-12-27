/* Keyboard, mouse and fingers. Keys are read by position, so a Greek layout works like an English one. */
import { createTouch } from './touch.js';

const WALK = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };
/* The same way as the mouse: right and down are positive. */
const LOOK = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
/* The same keys, while there is something to choose. */
const STEP = { KeyW: -1, ArrowUp: -1, KeyS: 1, ArrowDown: 1 };
const DO = ['KeyE', 'Enter', 'NumpadEnter'], TURN = .0024, TWICE = 320;   /* ms between two presses of the same key that mean: run */
const WRITES = 'textarea, select, [contenteditable], input:not([type=range], [type=checkbox], [type=radio])';

/* Every e.code that can arrive here. Control, Alt and the Windows key cannot: with them down, the press is the browser's. */
const CODE = /^(Key[A-Z]|Digit\d|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal|Comma|Equal|Enter)|Arrow(Up|Down|Left|Right)|F\d\d?|Shift(Left|Right)|Space|Enter|Escape|Tab|Backspace|CapsLock|Insert|Delete|Home|End|PageUp|PageDown|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash|Intl\w+)$/;
/** The names in this list that are no e.code, so that nobody can ever press them. */
export const unknown = names => names.filter(n => !CODE.test(n));

/** on: { walk() on a fresh walking press, jump(), act(), tap(x, y), menu(), book(), mute(), key(e), other(code), lost(), hands(kind), stick(at, dx, dy), rest(), step(n), take(i) }.
    tap: a finger, or the free mouse, on the picture at that point of the window. Whatever is not meant for a point does what E does. rest: see touch.js.
    key gets every press first and returns true if it used it. other gets those that mean nothing here. stick: see touch.js.
    hands: the player went over to 'keys' (with or without a mouse) or to 'touch'. input.hands is the one in use.
    step, take: after input.choose(true), W, S and the arrows move through the answers, 1 to 4 take one, E takes the marked one (no i).
    input.dash: he pressed the same direction twice, or put his thumb down twice, and wants to run for as long as he holds any of them.
    playing(): 'play' when the game wants the keys, 'watch' when it does but nobody can walk, otherwise false.
    input.free(why, yes): somebody needs the pointer of the mouse. When nobody does any more, the picture catches it again.
    input.take(map): these keys belong to a place for now, and nothing else hears them: { KeyA: fn } or { KeyA: { down, up } }, by
    e.code. up comes for every down, also when the keys are given back in between. null: they are the game's again.
    A name that no key has, like keyA or a, is told to whoever wrote it. */
export function createInput(stage, on, playing) {
  const held = new Set(), loose = new Set(), down = new Set();
  let taken = null;
  const input = { right: 0, ahead: 0, dash: false, turnX: 0, turnY: 0, lookX: 0, lookY: 0, speed: 1, locked: false, choosing: false, hands: matchMedia('(hover: none) and (pointer: coarse)').matches ? 'touch' : 'keys' };
  const sum = keys => {
    let x = 0, y = 0;
    for (const c of held) if (c in keys) { x += keys[c][0]; y += keys[c][1]; }
    return [Math.sign(x), Math.sign(y)];
  };
  let last = null, when = 0;   /* the direction that was pressed last */
  const twice = (code, at) => { on.walk?.(); if (last === code && at - when < TWICE) input.dash = true; last = code; when = at; };
  const axes = () => {
    const [x, y] = sum(WALK), l = Math.hypot(x, y) || 1;
    input.right = x / l; input.ahead = y / l;
    if (!x && !y) input.dash = false;
    [input.lookX, input.lookY] = sum(LOOK);
  };
  const touch = createTouch(stage, {
    walk: (right, ahead) => { input.right = right; input.ahead = ahead; if (!right && !ahead) input.dash &&= touch.held; },
    down: at => twice('thumb', at), up: () => { input.dash = false; },
    turn: (dx, dy) => { input.turnX += dx * input.speed; input.turnY += dy * input.speed; },
    tap: on.tap ?? on.act, stick: on.stick, rest: on.rest
  }, playing);
  const release = code => { if (down.delete(code)) taken?.[code]?.up?.(); };
  input.clear = () => { [...down].forEach(release); held.clear(); axes(); touch.clear(); input.turnX = input.turnY = 0; };

  /* A tablet with a keyboard, a laptop with a touch screen: whatever was used last decides what the screen shows. */
  const hands = kind => { if (kind !== input.hands) { input.hands = kind; on.hands(kind); } };
  addEventListener('pointerdown', e => hands(e.pointerType === 'mouse' ? 'keys' : 'touch'), true);

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    /* Somebody is writing: the letters are his. */
    if (e.target.closest?.(WRITES)) { if (e.code === 'Escape' && playing()) e.target.blur(); return; }
    if (/^(Key|Digit|Numpad|Arrow|Space|Enter|Escape|Tab|Slash)/.test(e.code)) hands('keys');
    /* A key that opened or closed a screen must not do anything else in the same press. */
    if (!e.repeat && on.key?.(e)) return;
    if (!playing()) return;
    /* A button of a panel that was reached with Tab. */
    if (['Space', 'Enter', 'NumpadEnter'].includes(e.code) && e.target !== stage && e.target.matches?.('button:focus-visible, a:focus-visible')) return;
    if (input.choosing) {
      const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1], take = DO.includes(e.code) || e.code === 'Space';
      if (n || take || e.code in STEP) {
        e.preventDefault();
        if (!e.repeat) n ? on.take(n - 1) : take ? on.take() : on.step(STEP[e.code]);
        return;
      }
    }
    if (taken && Object.hasOwn(taken, e.code)) {
      const t = taken[e.code];
      e.preventDefault();
      if (e.repeat) return;
      down.add(e.code);
      if ((t?.down ?? t)?.() !== false) return;
      down.delete(e.code);   /* not now, it says: then the key means what it always does */
    }
    if (e.code in WALK || e.code in LOOK) { if (!e.repeat && e.code in WALK) twice(e.code, e.timeStamp); held.add(e.code); axes(); e.preventDefault(); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) on.jump(); }
    else if (e.repeat) return;
    else if (DO.includes(e.code)) { e.preventDefault(); on.act(); }
    else if (e.code === 'Escape' || e.code === 'KeyP') on.menu();
    else if (e.code === 'KeyM') on.mute();
    else if (e.code === 'KeyN') on.book?.();
    else on.other?.(e.code);
  });
  addEventListener('keyup', e => { release(e.code); if (held.delete(e.code)) axes(); });
  addEventListener('blur', input.clear);

  /* Mouse look: locked if the browser allows it, otherwise hold the button and drag. */
  const turn = (dx, dy) => {
    const cap = v => Math.max(-160, Math.min(160, v)); /* some browsers report a wild jump now and then */
    input.turnX += cap(dx) * TURN * input.speed; input.turnY += cap(dy) * TURN * input.speed;
  };
  let again = false, ours = false, drag = null;   /* ours: it was the game that let the pointer go, not the player */
  /* 28/12/2026, «in firefox when I am in menu and I press esc menu closes and opens again immediately». Firefox lets the mouse go as Esc comes up, whoever has it by then, and a mouse that got away means «pause».
     Whatever is shut with Esc wants the mouse back while the key is still down. So the picture waits for the key: the menu, the chat, the notebook and the page of what was said, all of them ask here.
     Another key or a press of the mouse, and nobody waits any more: the browser may have kept the end of that Esc for itself. */
  let esc = false, waits = false;
  addEventListener('keydown', e => { esc = e.code === 'Escape'; }, true);
  addEventListener('pointerdown', () => { esc = false; }, true);
  addEventListener('keyup', e => { if (e.code !== 'Escape') return; esc = false; if (waits) { waits = false; input.lock(); } }, true);
  addEventListener('blur', () => { esc = waits = false; });
  input.lock = () => {
    if (input.hands !== 'keys') return;
    if (loose.size) { again = true; return; }
    if (esc) { waits = true; return; }
    waits = false;
    try { stage.requestPointerLock?.()?.catch?.(() => {}); } catch { /* not allowed here: dragging still works */ }
  };
  input.unlock = () => { again = waits = false; if (document.pointerLockElement) { ours = true; document.exitPointerLock(); } };
  input.free = (why, yes) => {
    if (yes === loose.has(why)) return;
    if (yes) { const was = input.locked || again || waits; loose.add(why); drag = null; input.unlock(); again = was; return; }
    loose.delete(why);
    if (!loose.size && again) { again = false; input.lock(); }
  };
  input.take = map => {
    [...down].forEach(release);
    taken = map ?? null;
    const no = unknown(Object.keys(taken ?? {}));
    if (no.length) console.warn(`game.keys: no key is called ${no.join(', ')}. The names are those of e.code: KeyA, Digit1, Space, ArrowLeft`);
    for (const code in taken) held.delete(code);
    axes();
  };
  input.choose = yes => { input.choosing = yes; input.free('answers', yes); };
  document.addEventListener('pointerlockchange', () => {
    const was = input.locked;
    input.locked = document.pointerLockElement === stage;
    if (!was || input.locked) return;
    if (!ours && playing()) on.lost();
    ours = false;
  });
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || !playing() || e.button) return;
    if (input.locked) return on.act();
    input.lock();
    drag = { x: e.clientX, y: e.clientY, far: 0, since: e.timeStamp };
  });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !playing()) return;
    if (input.locked) turn(e.movementX, e.movementY);
    else if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; turn(dx, dy); drag.x += dx; drag.y += dy; drag.far += Math.hypot(dx, dy); }
  });
  addEventListener('pointerup', e => {
    /* While the pointer is free, a click on the picture still does what E does. */
    if (drag && loose.size && e.target === stage && drag.far < 5 && e.timeStamp - drag.since < 300 && playing()) (on.tap ?? on.act)(e.clientX, e.clientY);
    drag = null;
  });
  addEventListener('pointercancel', () => { drag = null; });
  stage.addEventListener('contextmenu', e => e.preventDefault());
  return input;
}
