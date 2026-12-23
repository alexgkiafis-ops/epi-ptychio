/* Keyboard, mouse and fingers. Keys are read by position, so a Greek layout works like an English one. */
import { createTouch } from './touch.js';

const WALK = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };
/* The same way as the mouse: right and down are positive. */
const LOOK = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const TURN = .0024;

/** on: { jump(), act(), menu(), mute(), key(e), lost(), hands(kind), stick(at, dx, dy) }.
    key gets every press first and returns true if it used it. stick: see touch.js.
    hands: the player went over to 'keys' (with or without a mouse) or to 'touch'. input.hands is the one in use.
    `playing()` says whether the game wants the keys. */
export function createInput(stage, on, playing) {
  const held = new Set();
  const input = { right: 0, ahead: 0, turnX: 0, turnY: 0, lookX: 0, lookY: 0, speed: 1, locked: false, hands: matchMedia('(hover: none) and (pointer: coarse)').matches ? 'touch' : 'keys' };
  const sum = keys => {
    let x = 0, y = 0;
    for (const c of held) if (c in keys) { x += keys[c][0]; y += keys[c][1]; }
    return [Math.sign(x), Math.sign(y)];
  };
  const axes = () => {
    const [x, y] = sum(WALK), l = Math.hypot(x, y) || 1;
    input.right = x / l; input.ahead = y / l;
    [input.lookX, input.lookY] = sum(LOOK);
  };
  const touch = createTouch(stage, {
    walk: (right, ahead) => { input.right = right; input.ahead = ahead; },
    turn: (dx, dy) => { input.turnX += dx * input.speed; input.turnY += dy * input.speed; },
    tap: on.act, stick: on.stick
  }, playing);
  input.clear = () => { held.clear(); axes(); touch.clear(); input.turnX = input.turnY = 0; };

  /* A tablet with a keyboard, a laptop with a touch screen: whatever was used last decides what the screen shows. */
  const hands = kind => { if (kind !== input.hands) { input.hands = kind; on.hands(kind); } };
  addEventListener('pointerdown', e => hands(e.pointerType === 'mouse' ? 'keys' : 'touch'), true);

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(Key|Arrow|Space|Enter|Escape|Tab)/.test(e.code)) hands('keys');
    /* A key that opened or closed a screen must not do anything else in the same press. */
    if (!e.repeat && on.key?.(e)) return;
    if (!playing()) return;
    if (e.code in WALK || e.code in LOOK) { held.add(e.code); axes(); e.preventDefault(); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) on.jump(); }
    else if (e.repeat) return;
    else if (['KeyE', 'Enter', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); on.act(); }
    else if (e.code === 'Escape' || e.code === 'KeyP') on.menu();
    else if (e.code === 'KeyM') on.mute();
  });
  addEventListener('keyup', e => { if (held.delete(e.code)) axes(); });
  addEventListener('blur', input.clear);

  /* Mouse look: locked if the browser allows it, otherwise hold the button and drag. */
  const turn = (dx, dy) => {
    const cap = v => Math.max(-160, Math.min(160, v)); /* some browsers report a wild jump now and then */
    input.turnX += cap(dx) * TURN * input.speed; input.turnY += cap(dy) * TURN * input.speed;
  };
  input.lock = () => { if (input.hands === 'keys') try { stage.requestPointerLock?.()?.catch?.(() => {}); } catch { /* not allowed here: dragging still works */ } };
  input.unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
  document.addEventListener('pointerlockchange', () => {
    const was = input.locked;
    input.locked = document.pointerLockElement === stage;
    if (was && !input.locked && playing()) on.lost();
  });
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || !playing() || e.button) return;
    if (input.locked) return on.act();
    input.lock();
    drag = [e.clientX, e.clientY];
  });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !playing()) return;
    if (input.locked) turn(e.movementX, e.movementY);
    else if (drag) { turn(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; }
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => drag = null);
  stage.addEventListener('contextmenu', e => e.preventDefault());
  return input;
}
