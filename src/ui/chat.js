/* The others who play at this moment, on the screen: how many they are, what they write, and the field he writes in himself.
   What somebody writes is a stranger's text. It is only ever set as text, never as HTML and never as mathematics, and it is cut
   to one line of LETTERS letters before it is shown. Style: chat.css.

   createChat({ sign, count, box, list, write, field, left, send, label, on, can, hands, most, mark, sound }) → {
     with(n)      so many OTHERS play now. null: there is no line to them, and nothing of this is seen. The count has himself
                  in it, and he can write also while he is alone (the user, 25/12/2026: «it should always be available»). Whoever writes at
                  the moment the line breaks keeps his field: it would shut in the middle of a word, and the rest of the word would be keys
                  of the game. What cannot be sent then waits for him
     line({ id, name, text, mine })   somebody has written. id: as over() has it. It stands in the box for SEEN ms after the last line that came, with the few
                  before it, and then the box goes quietly. The last LINES are kept for whoever opens it
     open()       he writes now: the field has the keyboard, and all the lines that are kept stand over it and scroll.
                  → true if it opened. false: there is no line, can() says no (a scene, a sheet, a menu), or it is open already
     close(drop, torn)  the field is put away. What he had typed waits for the next time, unless drop. torn: not by him. What he goes
                  on typing for a moment is nothing then, and no key of the game
     writing      true while he writes
     over({ id, name, text, at, mine })   his words over his head, for stay(text) ms: a label (labels.js) that asks at(o) for the
                  point in every frame. One for each id, and a new one takes the place of the old. His own carries no name
     gone(id)     his words over his head go at once      speaks(id)   do they stand there?
     scene(yes)   two bars are on the picture: nothing is written and nothing stands over a head meanwhile
     fit()        how many lines fit over the keyboard of a phone is measured again
   }
   sign: the count at the top right, and for a finger the way in. box: .chat, with the list of lines and the row of the field.
   label(options): labels.add. on.write(text): he has sent it, trimmed and never empty. false: not now, he has written too much at once. on.writes(yes): he began to write, or stopped.
   can(): may he write now? hands(): 'keys' or 'touch'. most(): how many lines stand there at once while nobody writes.
   mark(n): the count changed (the page moves aside for the sign).
   Enter sends and closes, an empty Enter and Esc close, and no key that is pressed in the field reaches the game. */

export const LETTERS = 120, LINES = 50;
const SHORT = 84, DEAF = 900, SLOW = 1600;   /* letters over a head: the whole of it is in the box. ms without a key after which keys count again, and that he reads «Λίγο πιο αργά» */
const SEEN = 10000, FADE = 600, FAR = 30;   /* ms a line is seen, ms the box takes to go, and metres from which a bubble is read */
const NEAR = 20;                             /* letters left from which the field says how many */

/** What may be sent of what he typed, and what is shown of what came: one line without spaces at its ends, LETTERS letters at most. */
export const tidy = (text, most = LETTERS) => [...String(text ?? '').replace(/\s+/g, ' ').trim()].slice(0, most).join('').trim();
/** What stands over a head: the beginning of a long line. */
export const brief = text => { const all = [...tidy(text)]; return all.length > SHORT ? all.slice(0, SHORT - 1).join('').trim() + '…' : all.join(''); };
/** ms that words stay over a head: longer for more of them. */
export const stay = text => Math.min(9000, 3000 + 60 * [...String(text ?? '')].length);

export function createChat({ sign, count, box, list, write, field, left, send, label, on = {}, can = () => true, hands = () => 'keys', most = () => 5, mark = () => {}, sound = () => {} }) {
  const lines = [], fresh = [], heads = new Map(), view = globalThis.visualViewport;
  let n = null, writing = false, draft = '', scene = false, quiet = 0, clear = 0, heard = -Infinity, laid = 0, deaf = 0, slow = 0, last = null;
  const called = name => tidy(name, 24) || 'Περιστέρι';
  const settle = () => { clearTimeout(quiet); clearTimeout(clear); box.classList.remove('fade'); };
  /* The box goes: first out of sight, then the lines are put away, so nothing jumps while it can be seen. */
  const hush = () => { box.classList.add('fade'); clear = setTimeout(() => { for (const li of fresh.splice(0)) li.classList.remove('fresh'); box.classList.remove('fade'); }, FADE); };
  const counted = () => {
    if (slow) return;
    const room = LETTERS - [...field.value].length;
    left.textContent = room <= NEAR ? String(room) : '';
    write.classList.toggle('has', !!tidy(field.value));
  };
  const send_ = () => {
    const text = tidy(field.value);
    if (text && n === null) { sound('back'); return api.close(); }   /* the line has broken meanwhile: it waits */
    if (text && on.write?.(text) === false) {
      clearTimeout(slow); left.textContent = 'Λίγο πιο αργά'; sound('back'); slow = setTimeout(() => { slow = 0; counted(); }, SLOW);
      return;
    }
    api.close(true); sound(text ? 'tick' : 'back');
  };

  const api = {
    with(m) {
      n = typeof m === 'number' && m >= 0 ? Math.floor(m) : null;
      sign.hidden = n === null; box.hidden = n === null && !writing;
      mark(n);
      if (n === null) return;
      count.textContent = String(n + 1);
      sign.setAttribute('aria-label', `${n < 1 ? 'Παίζεις μόνος τώρα' : `Παίζετε ${n + 1} τώρα`}. Γράψε στους άλλους`);
    },
    line({ id = null, name, text, mine = false } = {}) {
      text = tidy(text);
      if (!text) return;
      const li = document.createElement('li'), strip = li.appendChild(document.createElement('p')), who = strip.appendChild(document.createElement('b')), words = strip.appendChild(document.createElement('span'));
      who.textContent = called(name); words.textContent = text;
      li.className = mine ? 'mine fresh new' : 'fresh new';
      li.style.order = String(-++laid);   /* the newest is laid first: chat.css */
      /* Whoever reads further up is left there. */
      const end = writing && list.scrollHeight - list.scrollTop - list.clientHeight < 30;
      list.append(li); lines.push(li); last = { id, li };
      if (lines.length > LINES) { const old = lines.shift(), i = fresh.indexOf(old); if (i >= 0) fresh.splice(i, 1); old.remove(); }
      fresh.push(li);
      while (fresh.length > Math.max(1, most())) fresh.shift().classList.remove('fresh');
      setTimeout(() => li.classList.remove('new'), 400);
      settle(); quiet = setTimeout(hush, SEEN);
      if (end) list.scrollTop = list.scrollHeight;
      const now = Date.now();
      if (!mine && !writing && can() && now - heard > 1500) { heard = now; sound('hover'); }
    },
    open() {
      if (writing || n === null || scene || !can()) return false;
      writing = true;
      box.classList.add('open');
      field.value = draft; counted();
      field.focus({ preventScroll: true });
      api.fit(); list.scrollTop = list.scrollHeight;
      sound('click'); on.writes?.(true);
      return true;
    },
    close(drop = false, torn = false) {
      if (!writing) return;
      writing = false; clearTimeout(slow); slow = 0;
      if (torn) deaf = Date.now() + DEAF;
      draft = drop ? '' : field.value;
      box.classList.remove('open');
      field.value = '';
      if (document.activeElement === field) field.blur();
      box.hidden = n === null;
      on.writes?.(false);
    },
    get writing() { return writing; },

    over({ id, name, text, at, mine = false } = {}) {
      text = tidy(text);
      if (!text || typeof at !== 'function') return;
      const old = heads.get(id);
      if (old) { clearTimeout(old.timer); old.l.remove(); }
      const l = label({ text: brief(text), at, look: 'speech wrote', far: FAR, raw: true, who: mine ? '' : called(name), through: !!mine, when: () => !scene });
      heads.set(id, { l, li: last?.id === id ? last.li : null, timer: setTimeout(() => api.gone(id), stay(text)) });
      watch();
    },
    gone(id) {
      const b = heads.get(id);
      if (!b) return;
      heads.delete(id); clearTimeout(b.timer);
      /* Read over his head, it does not come up in the box afterwards. */
      if (b.li?.classList.contains('told')) { const i = fresh.indexOf(b.li); if (i >= 0) fresh.splice(i, 1); b.li.classList.remove('told', 'fresh'); }
      b.l.show(false); setTimeout(() => b.l.remove(), 200);   /* it fades first (play.css, «Labels») */
    },
    speaks: id => heads.has(id),
    scene(yes) { scene = !!yes; if (scene) api.close(false, true); },
    /* A phone lays its keyboard over the lower part of the page and tells how much is left: the lines end above it. */
    fit() {
      if (!writing || !view || hands() !== 'touch') return;
      const end = list.scrollHeight - list.scrollTop - list.clientHeight < 30;
      box.style.setProperty('--room', Math.max(44, Math.round(view.offsetTop + view.height - list.getBoundingClientRect().top - 8)) + 'px');
      if (end) list.scrollTop = list.scrollHeight;
    }
  };

  /* On a phone the box has the same corner of the picture as the heads: what can be read over a head is not in the box as well (chat.css, «told»). */
  let looks = 0;
  function watch() {
    looks ||= setInterval(() => {
      for (const { l, li } of heads.values()) li?.classList.toggle('told', hands() === 'touch' && !!l.on);
      if (!heads.size) { clearInterval(looks); looks = 0; }
    }, 150);
    looks.unref?.();
  }
  /* The field was taken from him in the middle of a word: its other letters are not for the game. */
  globalThis.addEventListener?.('keydown', e => {
    if (Date.now() >= deaf || [...e.key ?? ''].length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    deaf = Date.now() + DEAF; e.stopImmediatePropagation(); e.preventDefault();
  }, true);
  field.addEventListener('keydown', e => {
    e.stopPropagation();   /* the letters are his: W does not walk, and Esc opens no menu */
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') { e.preventDefault(); send_(); }
    else if (e.key === 'Escape') { e.preventDefault(); api.close(true); sound('back'); }
    else if (e.key === 'PageUp' || e.key === 'ArrowUp' || e.key === 'PageDown' || e.key === 'ArrowDown') { e.preventDefault(); list.scrollTop += (e.key.endsWith('Up') ? -1 : 1) * (e.key.startsWith('Page') ? list.clientHeight * .8 : 40); }
  });
  field.addEventListener('input', counted);
  /* The keyboard of a phone was put away, or he went somewhere else: the field goes, and keeps what he had typed. */
  field.addEventListener('blur', () => setTimeout(() => { if (writing && document.activeElement !== field) api.close(); }, 0));
  /* The button beside the field sends, and with nothing to send it closes. It answers when it is touched and takes no focus, so the keyboard stays. */
  send.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); send_(); });
  /* A press anywhere else puts the field away, and does nothing else: a finger did not mean the picture by it, and neither did a mouse
     that the picture has caught. A free mouse did: its click is the picture's. */
  globalThis.addEventListener?.('pointerdown', e => {
    if (!writing || box.contains(e.target) || sign.contains(e.target)) return;
    if (e.pointerType !== 'mouse' || document.pointerLockElement) e.stopPropagation();
    api.close();
  }, true);
  view?.addEventListener('resize', () => api.fit());
  return api;
}
