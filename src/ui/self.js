/* Who he is for the others who play: the name they read and the feathers they see, as rows of the menu. The name is a button like
   every row, so that W and S walk past it, and only when it is pressed is there a field with letters in it. The feathers are three
   small choices: the coat, the shimmer of the neck, and the tie with the shoes, whose colours depend on the coat (src/player/plumage.js).
   Beside the name stands his picture from the front, because behind the menu he is seen from the back, and on a phone not at all.
   Style: chat.css, «In the menu».

   rows() → the markup. wire(box, on) → show(): makes them work inside the menu, and show() fills them in with what holds now.
     on.settings.name, on.nick(): what he called himself, and what he is called without that. on.set('name', text): he has written another, '' for none.
     on.style(): the feathers he wears. on.paint(style): he has chosen others, and wears them at once.
   portrait(style) → the picture, as SVG. named(text) → what is kept of a name: one line, LONGEST letters at most. */
import { choices, plumage, styleOf, swatches } from '../player/plumage.js';
import { PEN, pixels } from './keys.js';

export const LONGEST = 16;
export const named = text => [...String(text ?? '').replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('').trim();

/* H the head, h its shadow, L the breast, l the wings, N and M the two lights of the neck, w the collar, T the tie, S its stripe, t its shadow. */
const BUST = [
  '................',
  '.....kkkkkk.....',
  '....kHHHHHHk....',
  '...kHHHHHHHHk...',
  '...kHHHHoooHk...',
  '...kHHHHokoHbbk.',
  '...khHHHoooHbBk.',
  '...khhHHHHHHkk..',
  '....kNNMNNNNk...',
  '....kMNNNMNNk...',
  '...kkwwwwwwwkk..',
  '..klLLwwTwwLLlk.',
  '.kllLLLTTSLLLllk',
  '.kllLLLTSTLLLllk',
  '.kllLLLSTTLLLllk',
  '.kllLLLTTSLLLllk'
];
export function portrait(style) {
  const { coat, neck, accent } = plumage(style);
  return pixels(BUST, { k: '#1c1208', H: coat[3], h: coat[2], L: coat[4], l: coat[2], N: neck[2], M: neck[4], w: '#fbf6e6', T: accent[1], t: accent[0], S: accent[3], o: '#f28a1e', b: '#e6ab5e', B: '#b9783a' });
}

const COATS = ['γκρι', 'κανελί', 'άσπρα', 'σκούρα', 'λιλά', 'σταχτιά'], NECKS = ['πράσινος', 'γαλάζιος', 'πετρόλ'];
const PARTS = [['coat', 'Φτερά', 6, i => COATS[i]], ['neck', 'Λαιμός', 3, i => NECKS[i]], ['tie', 'Γραβάτα', 3, i => `${i + 1}η`]];
const part = ([name, label, n, says]) => `<div class="row wide wear ${name}" role="radiogroup" aria-label="${label}"><span class="name">${label}</span><div class="tones">${
  Array.from({ length: n }, (_, i) => `<label><input type="radio" name="wear-${name}" value="${i}" data-wear="${name}" aria-label="${says(i)}"><span></span></label>`).join('')}</div></div>`;

export const rows = () => `
  <div class="self">
    <button class="row me"><i class="photo" aria-hidden="true"></i><span class="tag"><small>Έτσι σε βλέπουν οι άλλοι</small><b></b></span><span class="pen" aria-hidden="true">${PEN}</span></button>
    <input class="called" type="text" maxlength="${LONGEST}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Το όνομά σου" hidden>
  </div>
  ${part(PARTS[0])}
  <div class="wears">${part(PARTS[1])}${part(PARTS[2])}</div>`;

export function wire(box, on) {
  const row = box.querySelector('.me'), photo = row.querySelector('.photo'), shown = row.querySelector('b'), field = box.querySelector('.called');
  const tones = name => [...box.querySelectorAll(`[data-wear=${name}]`)];
  let style = -1;
  /** Everything as it is now. The ties are other ones with every coat. */
  const show = () => {
    const now = on.style?.() ?? 0, own = on.settings?.name ?? '', nick = on.nick?.() ?? 'Περιστέρι';
    if (field.hidden) { shown.textContent = own || nick; row.setAttribute('aria-label', `Το όνομά σου: ${own || nick}. Άλλαξέ το`); }
    field.placeholder = nick;
    if (now === style) return;
    style = now;
    const at = choices(style), all = swatches(at.coat);
    photo.innerHTML = portrait(style);
    for (const [name, list] of [['coat', all.coats], ['neck', all.necks], ['tie', all.ties]]) tones(name).forEach((el, i) => {
      el.checked = i === at[name];
      const s = el.nextElementSibling.style, [a, b, c] = list[i];
      s.setProperty('--a', a); s.setProperty('--b', b); s.setProperty('--c', c);
    });
  };
  box.addEventListener('input', e => {
    const name = e.target.dataset?.wear;
    if (!name) return;
    on.paint?.(styleOf({ ...choices(style), [name]: +e.target.value }));
    on.sound?.('click'); show();
  });

  /* The name. Written is whatever stands there when he leaves the field: Enter, Tab, a press somewhere else. Esc leaves it as it was. */
  const edit = () => {
    field.value = on.settings?.name ?? ''; field.hidden = false; row.classList.add('edits');
    field.focus({ preventScroll: true }); field.select();
  };
  const done = (keep = true, back = false) => {
    if (field.hidden) return;
    const text = named(field.value);
    field.hidden = true; row.classList.remove('edits');
    if (keep && text !== (on.settings?.name ?? '')) on.set?.('name', text);
    show();
    if (back) row.focus({ preventScroll: true });
  };
  row.addEventListener('click', () => { on.sound?.('click'); edit(); });
  field.addEventListener('keydown', e => {
    /* Up and down leave the field and go on through the menu (steer() in options.js); every other key is a letter of his. */
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return done(true, true);
    if (e.key === 'Tab') return;
    e.stopPropagation();
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') { e.preventDefault(); on.sound?.('click'); done(true, true); }
    else if (e.key === 'Escape') { e.preventDefault(); on.sound?.('back'); done(false, true); }
  });
  field.addEventListener('blur', () => done());
  return show;
}
