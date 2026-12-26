/* The settings as rows: sliders, ticks and choices. A change goes out through on.set at once.
   The key printed in a row is hidden from a player who has no keys (style.css, data-hands). */

const percent = v => Math.round(v * 100);
const SLOP = 8;   /* pixels a finger may wander before it means it */
const ROWS = {
  music: { label: 'Μουσική', min: 0, max: 1, step: .05, show: percent },
  effects: { label: 'Εφέ', min: 0, max: 1, step: .05, show: percent },
  mute: { label: 'Σίγαση', key: 'M' },
  lines: { label: 'Εικόνα', pick: [['sharp', 'Καθαρή', 'η καλύτερη'], ['normal', 'Κανονική', 'πιο απλά μακριά'], ['low', 'Πρόχειρη', 'μεγάλα pixels, η πιο γρήγορη'], ['auto', 'Αυτόματη', 'όσο αντέχει']] },
  talk: { label: 'Διάλογοι', pick: [['press', 'Περιμένουν', 'μέχρι να πατήσεις'], ['auto', 'Μόνοι τους', 'με την ώρα τους']] },
  mouse: { label: 'Ταχύτητα κάμερας', min: .2, max: 3, step: .1, show: v => v.toFixed(1).replace('.', ',') + '×' },
  fps: { label: 'Μετρητής fps', key: 'F3' }
};

/** Markup for these settings. id keeps the radio groups of two lists apart. */
export const rows = (names, id) => names.map(name => {
  const r = ROWS[name], label = `<span class="name">${r.label}</span>`;
  if (r.pick) return `<div class="row wide" role="radiogroup" aria-label="${r.label}">${label}<div class="pick">${r.pick.map(([value, text, note]) =>
    `<label><input type="radio" name="${id}-${name}" value="${value}" data-set="${name}"><span>${text}<small>${note}</small></span></label>`).join('')}</div></div>`;
  if (r.show) return `<label class="row slide">${label}<input type="range" min="${r.min}" max="${r.max}" step="${r.step}" data-set="${name}"><output aria-hidden="true"></output></label>`;
  return `<label class="row">${label}<span class="hint" aria-hidden="true"><kbd>${r.key}</kbd></span><input type="checkbox" data-set="${name}"></label>`;
}).join('');

/** Makes the rows inside `box` work. Returns a function that shows the given settings in them. */
export function wire(box, on) {
  const paint = el => {
    const r = ROWS[el.dataset.set], text = r.show(+el.value);
    el.style.setProperty('--p', (el.value - r.min) / (r.max - r.min) * 100 + '%');
    el.nextElementSibling.textContent = text;
    el.setAttribute('aria-valuetext', text);
  };
  box.addEventListener('input', e => {
    const el = e.target, name = el.dataset.set;
    if (!name) return;
    if (el.type === 'range') { paint(el); on.set(name, +el.value); on.sound('tick'); }
    else { on.set(name, el.type === 'checkbox' ? el.checked : el.value); on.sound('click'); }
  });

  /* A finger takes a slider anywhere along its row. Left to itself, an iPhone lets go of it unless the finger starts on the small
     handle, and the menu wants the same finger for scrolling. So for fingers the slider stays out of it (style.css) and its row
     listens: the menu keeps what goes up and down, and nothing changes until the finger has gone sideways or left again as a tap. */
  let grip = null;
  const reach = e => {
    const { el, left, width } = grip, r = ROWS[el.dataset.set], k = Math.max(0, Math.min(1, (e.clientX - left) / width));
    const v = +(r.min + Math.round(k * (r.max - r.min) / r.step) * r.step).toFixed(4);
    if (v !== +el.value) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
  };
  box.addEventListener('pointerdown', e => {
    const el = e.pointerType !== 'mouse' && e.isPrimary && e.target.closest('.row')?.querySelector('input[type=range]');
    if (!el) return;
    /* Measured once for each touch, and from the middle of the handle at one end to its middle at the other. */
    const b = el.getBoundingClientRect(), half = Math.min(12, b.width / 4);
    if (e.clientX > b.left - 2 * half && e.clientX < b.right + 2 * half) grip = { id: e.pointerId, el, left: b.left + half, width: b.width - 2 * half, x: e.clientX, y: e.clientY, sideways: false };
  });
  box.addEventListener('pointermove', e => {
    if (grip?.id !== e.pointerId) return;
    grip.sideways ||= Math.abs(e.clientX - grip.x) > SLOP;
    if (grip.sideways) reach(e);
  });
  box.addEventListener('pointerup', e => {
    if (grip?.id !== e.pointerId) return;
    if (grip.sideways || Math.abs(e.clientY - grip.y) < SLOP) reach(e);
    grip = null;
  });
  box.addEventListener('pointercancel', e => { if (grip?.id === e.pointerId) grip = null; });   /* the menu took it, to scroll */

  return s => {
    for (const el of box.querySelectorAll('[data-set]')) {
      const v = s[el.dataset.set];
      if (el.type === 'range') { el.value = v; paint(el); } else el.checked = el.type === 'checkbox' ? !!v : el.value === v;
    }
  };
}

/* Has the mouse itself moved? A browser also says that the mouse is over something when it is the page that changed under a mouse
   lying still: a menu that opens where it lies, a pointer that is given back after the game had caught it. That is not the player
   pointing at anything. So every event of the mouse is looked at before anybody else gets it, and a move counts when the mouse
   is somewhere else on the screen than the last time it was heard of. The very first event has nothing to be compared with. */
const mouse = { x: NaN, y: NaN, moved: false, heard: false };
function hear() {
  if (mouse.heard) return;
  mouse.heard = true;
  for (const type of ['pointermove', 'pointerdown', 'pointerup']) addEventListener(type, e => {
    if (e.pointerType !== 'mouse') return;
    mouse.moved = type === 'pointermove' && wandered(mouse, e.screenX, e.screenY);
    mouse.x = e.screenX; mouse.y = e.screenY;
  }, true);
}
/** Is x, y another place than the one the mouse was last seen at? */
export const wandered = (last, x, y) => !Number.isNaN(last.x) && (x !== last.x || y !== last.y);

/** The cursor of an old menu: up and down (or W and S) walk through the controls of `box`, A and D change the one you are on.
    The mouse moves the same cursor, but only by moving: what merely comes to lie under it leaves the cursor where it is, so the
    key that opened a menu can be followed by Enter. trap: Tab goes round inside the box instead of leaving it. */
export function steer(box, on, trap = false) {
  let keyed = false, over = null;
  hear();
  box.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    keyed = true;
    /* Where the cursor can stand: not on what is put away for now, and on one choice of each group. */
    const el = document.activeElement, stops = [...box.querySelectorAll('button, input')].filter(s => (s.type !== 'radio' || s.checked) && !s.closest('[hidden]')), i = stops.indexOf(el);
    const walk = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code], turn = { KeyA: -1, KeyD: 1 }[e.code], tab = e.code === 'Tab' && (e.shiftKey ? -1 : 1);
    if (walk || trap && tab && !stops[i + tab]) {
      e.preventDefault();
      stops[(i + (walk || tab) + stops.length) % stops.length].focus();
    } else if (turn && el.type === 'range') {
      const was = el.value;
      turn > 0 ? el.stepUp() : el.stepDown();
      if (el.value !== was) el.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (turn && el.type === 'radio') {
      const all = [...box.querySelectorAll(`input[name="${el.name}"]`)], next = all[all.indexOf(el) + turn];
      if (next) { next.checked = true; next.focus(); next.dispatchEvent(new Event('input', { bubbles: true })); }
    } else if (e.code === 'Enter' && el.type === 'checkbox') el.click();
  });
  /* A sound when the cursor moves, but not when the mouse put it there or the game did. */
  box.addEventListener('pointerdown', () => { keyed = false; }, true);
  box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) keyed = false; });
  /* When the cursor comes into the box from outside, the box has just come to the front: what the mouse pointed at before is forgotten. */
  box.addEventListener('focusin', e => { if (keyed) on.sound('hover'); if (!box.contains(e.relatedTarget)) over = null; });
  /* The mouse moves the same cursor: the row it goes over is the one the keys will change. A finger has no cursor to move. */
  box.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !mouse.moved) return;
    if (document.activeElement?.matches?.('textarea, input:not([type=range], [type=checkbox], [type=radio])')) return;   /* somebody writes there: only a press or a key takes him away */
    const at = e.target.closest('.row, button');
    if (at && at !== over) {
      keyed = false;
      on.sound('hover');
      if (!at.contains(document.activeElement)) (at.matches('button') ? at : at.querySelector('input:checked, input:not([type=radio])')).focus({ preventScroll: true });
    }
    over = at;
  });
  box.addEventListener('pointerleave', () => { over = null; });
}
