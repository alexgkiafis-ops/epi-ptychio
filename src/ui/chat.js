/* The others who play at this moment, on the screen: how many they are, what they write, and the field he writes in himself.
   What somebody writes is a stranger's text. It is only ever set as text, never as HTML and never as mathematics, and it is cut
   to one line of LETTERS letters before it is shown. Style: chat.css.

   createChat({ sign, count, box, list, write, field, left, send, label, on, can, seen, hands, most, mark, sound, knows }) → {
     with(n)      so many OTHERS play now. null: there is no line to them, and nothing of this is seen. The count has himself
                  in it, and he can write also while he is alone (the user, 25/12/2026: «it should always be available»). Whoever writes at
                  the moment the line breaks keeps his field: it would shut in the middle of a word, and the rest of the word would be keys
                  of the game. What cannot be sent then waits for him
     line({ id, name, text, mine, came })   somebody has written, or came is 'came' or 'went'. id: as over() has it. It stands in the box for SEEN ms after the last line that came, with the few
                  before it, and then the box goes quietly. The last LINES of speech are kept for whoever opens it. A single arrival or departure may stand above them for five seconds, eight while reading
     open()       he writes now: the field has the keyboard, and all the lines that are kept stand over it and scroll.
                  → true if it opened. false: there is no line, can() says no (a scene, a sheet, a menu), or it is open already
     close(drop, torn)  the field is put away. What he had typed waits for the next time, unless drop. torn: not by him. What he goes
                  on typing for a moment is nothing then, and no key of the game
     writing      true while he writes
     over({ id, name, text, at, mine })   his words over his head, for stay(text) ms: a label (labels.js) that asks at(o) for the
                  point in every frame. One for each id, and a new one takes the place of the old. His own carries no name
     gone(id)     his words over his head go at once      speaks(id)   do they stand there?
     scene(yes)   two bars are on the picture: nothing is written and nothing stands over a head meanwhile
     fit()        the book or the keyboard of a phone has changed how much room is left
     others       what with(n) was told last
     met(calm)    somebody stands near him and in sight: in every frame for as long as it is so. calm: nothing else asks for his eyes (see below)
   }
   enters(others, busy, quiet)   may Enter open the field now? For src/main.js, which gives it «/» at any time.
   How he finds it (the user, 25/12/2026: «many players do not figure out that they can chat»). The field itself stands there closed, one quiet row with «Γράψε στους άλλους»
   and its key (box.rest) while somebody else plays. 27/12/2026. A reader who tapped just as it faded typed B into the game and closed the book. Whoever is alone does not see it. A free mouse or a finger on it opens it (on.ask), like the key. Twice it draws his eye, for a moment and never
   again (box.nudge): the first time somebody stands near him, once it has stood there for SETTLED ms with nothing else going on, and the first time somebody writes.
   knows: what this browser remembers of that, WROTE | MET | HEARD. on.knows(n): it is more now, keep it.
   sign: the count at the top right, and for a finger the way in. box: .chat, with the list of lines and the row of the field.
   label(options): labels.add. on.write(text): he has sent it, trimmed and never empty. false: not now, he has written too much at once. on.writes(yes): he began to write, or stopped.
   on.ask(): he pressed the closed field. → true if it opened. Without it the field opens itself. on.rests(yes): the closed field has come, or gone.
   can(): may he write now? seen(): is the box in sight, as far as can() does not say? hands(): 'keys' or 'touch'. most(): how many lines stand there at once while nobody writes.
   blocked(): the book drawer covers the chat. reads(): the pages are open. one(): a phone on its side with the book open has room for only the newest line, for five seconds.
   mark(n): the count changed (the page moves aside for the sign).
   Enter sends and closes, an empty Enter and Esc close, and no key that is pressed in the field reaches the game. */

export const LETTERS = 120, LINES = 50;
const SHORT = 84, DEAF = 900, SLOW = 1600;   /* letters over a head: the whole of it is in the box. ms without a key after which keys count again, and that he reads «Λίγο πιο αργά» */
const SEEN = 10000, FADE = 600, FAR = 30;   /* ms a line is seen, ms the box takes to go, and metres from which a bubble is read */
const BRIEF = 5000, MORE = 1200;           /* ms on a phone on its side with the book, and ms the number lights up */
const NEAR = 20;                             /* letters left from which the field says how many */
export const WROTE = 1, MET = 2, HEARD = 4;  /* he has written a line; the field has drawn his eye when somebody stood near; and when somebody wrote */
const SETTLED = 2000, DRAWN = 2000, LEAVES = 250;   /* ms the closed field has stood there in peace before it moves; ms it draws the eye; ms it takes to go (chat.css) */

/** Does Enter open the field? It is the key for «do» as well, so the game says what is going on. others: as with(n) has it. busy: there is something to do or to go on with, a scene,
    a machine, a line of talk. quiet: ms since anything was done or said: within ENTER of it one has only pressed once too often. Alone it opens nothing: the key that is shown is «/». */
export const ENTER = 1500, enters = (others, busy, quiet) => others > 0 && !busy && quiet >= ENTER;
/** What may be sent of what he typed, and what is shown of what came: one line without spaces at its ends, LETTERS letters at most. */
export const tidy = (text, most = LETTERS) => [...String(text ?? '').replace(/\s+/g, ' ').trim()].slice(0, most).join('').trim();
/** What stands over a head: the beginning of a long line. */
export const brief = text => { const all = [...tidy(text)]; return all.length > SHORT ? all.slice(0, SHORT - 1).join('').trim() + '…' : all.join(''); };
/** ms that words stay over a head: longer for more of them. */
export const stay = text => Math.min(9000, 3000 + 60 * [...String(text ?? '')].length);

export function createChat({ sign, count, box, list, write, field, left, send, label, on = {}, can = () => true, seen = () => true, hands = () => 'keys', reads = () => false, blocked = () => false, one = () => false, most = () => 5, mark = () => {}, sound = () => {}, knows = 0 }) {
  const lines = [], fresh = [], heads = new Map(), view = globalThis.visualViewport;
  let n = null, writing = false, draft = '', scene = false, quiet = 0, clear = 0, heard = -Infinity, laid = 0, deaf = 0, slow = 0, last = null;
  let resting = false, rested = 0, busy = 0, leave = 0, drawn = 0, flash = 0;
  knows = knows & (WROTE | MET | HEARD); box.classList.toggle('known', !!(knows & WROTE));
  const called = name => tidy(name, 24) || 'Περιστέρι';
  const settle = () => { clearTimeout(quiet); clearTimeout(clear); box.classList.remove('fade'); };
  /* The closed field: is it there? quick: without a motion of its own, for it comes out of the open field or goes into it, or it has gone out of sight with the lines. */
  const rests = (quick = false) => {
    const yes = n > 0 && !writing;
    if (yes === resting) return;
    resting = yes; clearTimeout(leave); box.classList.remove('leaves', 'comes'); on.rests?.(yes);
    if (yes) { rested = Date.now(); box.classList.add('rest'); if (!quick) box.classList.add('comes'); }
    else if (quick) box.classList.remove('rest', 'nudge');
    else { box.classList.add('leaves'); leave = setTimeout(() => box.classList.remove('rest', 'leaves', 'nudge'), LEAVES); }
  };
  const learn = what => { knows |= what; box.classList.toggle('known', !!(knows & WROTE)); on.knows?.(knows); };
  /* 'comes' goes first: left there, the field would come in a second time when the hop is over and its motion is the old one again. */
  const nudge = what => { learn(what); clearTimeout(drawn); box.classList.remove('comes'); box.classList.add('nudge'); drawn = setTimeout(() => box.classList.remove('nudge'), DRAWN); };
  const ask = () => on.ask ? on.ask() : api.open();
  /* Does he see the closed field now? Where it has no room the sheet takes it away (chat.css, «Fingers»): only the page knows, and it is asked at the moment that counts, never in a frame. */
  const sight = () => !scene && can() && seen() && !document.hidden, stands = () => write.getBoundingClientRect().height > 20;
  /* The box goes: first out of sight, then the lines are put away, so nothing jumps while it can be seen. */
  /* 27/12/2026. Three seconds in sight count as read. A drawer, the film, a hidden
     tab or scrolling the line out of its box interrupts those seconds. Watch only new
     speech, and only until it has been seen or leaves the history. */
  const unread = new Map();
  const watchLine = globalThis.IntersectionObserver && new IntersectionObserver(entries => {
    for (const e of entries) {
      const row = unread.get(e.target);
      if (row) row.visible = e.intersectionRatio >= .9;
    }
    check();
  }, { threshold: .9 });
  function check() {
    sign.classList.toggle('unread', !!unread.size);
    for (const [li, row] of unread) {
      if (!row.visible || blocked() || !sight() || !writing && !li.classList.contains('fresh')) {
        clearTimeout(row.timer); row.timer = 0;
      } else row.timer ||= setTimeout(() => {
        if (sight() && !blocked()) { unread.delete(li); watchLine?.unobserve(li); }
        row.timer = 0; check();
      }, 3000);
    }
  }
  document.addEventListener?.('visibilitychange', check);
  const hide = () => { for (const li of fresh.splice(0)) li.classList.remove('fresh'); rests(true); box.classList.remove('fade'); };
  const hush = () => { box.classList.add('fade'); clear = setTimeout(hide, FADE); };
  /* The phone can turn, or the book open, halfway through those seconds. Keep the time of the last line, and the whole history for the open field. */
  const preview = () => {
    if (!fresh.length) return;
    const short = one(), limit = short ? 1 : Math.max(1, most());
    while (fresh.length > limit) fresh.shift().classList.remove('fresh');
    settle();
    const ms = last.at + (short ? BRIEF : SEEN) - Date.now();
    if (ms <= 0) hide(); else quiet = setTimeout(short ? hide : hush, ms);
  };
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
    if (text && !(knows & WROTE)) learn(WROTE);
    api.close(true); sound(text ? 'tick' : 'back');
  };

  /* 27/12/2026. A classmate joining is worth seeing, but the few words somebody has written come first.
     The notice has its own clock and comes last in the column. A busy room changes only the count. */
  const changes = [];
  let notice = null, expiry;
  const forget = () => { clearTimeout(expiry); notice?.remove(); notice = null; };
  const recent = now => { while (changes.length && now - changes[0] >= 60000) changes.shift(); return changes.length; };
  const api = {
    with(m) {
      const before = n;
      n = typeof m === 'number' && m >= 0 ? Math.floor(m) : null;
      if (before !== n) {
        clearTimeout(flash); sign.classList.remove('more');
        if (before !== null && n > before && recent(Date.now()) < 3) {
          sign.classList.add('more');
          flash = setTimeout(() => sign.classList.remove('more'), MORE);
        }
      }
      sign.classList.toggle('company', n > 0); sign.hidden = n === null; box.hidden = n === null && !writing;
      mark(n); rests();
      if (n === null) { forget(); return; }
      count.textContent = String(n + 1);
      sign.setAttribute('aria-label', `${n < 1 ? 'Παίζεις μόνος τώρα' : `Παίζετε ${n + 1} τώρα`}. Γράψε στους άλλους`);
    },
    line({ id = null, name, text, mine = false, came } = {}) {
      text = tidy(text);
      if (!text) return;
      const li = document.createElement('li'), strip = li.appendChild(document.createElement('p')), who = strip.appendChild(document.createElement('b')), words = strip.appendChild(document.createElement('span'));
      who.textContent = called(name); words.textContent = text;
      li.className = came ? 'came fresh new' : mine ? 'mine fresh new' : 'fresh new';
      if (came) {
        forget(); const now = Date.now(), busy = recent(now) >= 3;
        if (busy) changes.shift(); changes.push(now);
        if (busy || writing || one() && fresh.length) return;
        notice = li; list.append(li); /* 27/12/2026. Leave time to finish a sentence before looking up. */
        expiry = setTimeout(forget, reads() ? 8000 : BRIEF);
        if (came === 'came' && can()) sound('hover');
        return;
      }
      if (one()) forget();
      if (!mine) {
        unread.set(li, { visible: !watchLine, timer: 0 }); watchLine?.observe(li);
      }
      li.style.order = String(-++laid);   /* the newest is laid first: chat.css */
      /* Whoever reads further up is left there. */
      const end = writing && list.scrollHeight - list.scrollTop - list.clientHeight < 30;
      list.append(li); lines.push(li); last = { id, li, at: Date.now() };
      if (lines.length > LINES) { const old = lines.shift(), i = fresh.indexOf(old); if (i >= 0) fresh.splice(i, 1); clearTimeout(unread.get(old)?.timer); unread.delete(old); watchLine?.unobserve(old); old.remove(); }
      fresh.push(li);
      setTimeout(() => li.classList.remove('new'), 400);
      preview(); rests(); check();
      if (end) list.scrollTop = list.scrollHeight;
      const now = Date.now();
      if (!mine && can() && !writing && now - heard > 1500) { heard = now; sound('hover'); }
      if (!mine && resting && !(knows & (WROTE | HEARD)) && sight() && stands()) nudge(HEARD);   /* somebody writes to him, and he has never written: here is where */
    },
    open() {
      if (writing || n === null || scene || !can()) return false;
      forget();
      writing = true; rests(true);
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
      box.hidden = n === null; rests(true);
      on.writes?.(false); check();
    },
    get writing() { return writing; }, get others() { return n; },
    met(calm = true) {
      if (knows & (WROTE | MET) || !resting) return;
      const now = Date.now();
      if (!calm || !sight()) { busy = now; return; }
      if (now - Math.max(busy, rested) < SETTLED) return;
      if (stands()) nudge(MET); else busy = now;
    },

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
      if (!reads() && b.li?.classList.contains('told')) { const i = fresh.indexOf(b.li); if (i >= 0) fresh.splice(i, 1); b.li.classList.remove('told', 'fresh'); rests(); }
      b.l.show(false); setTimeout(() => b.l.remove(), 200);   /* it fades first (play.css, «Labels») */
    },
    speaks: id => reads() ? !!heads.get(id)?.l.on : heads.has(id),
    scene(yes) { scene = !!yes; if (scene) api.close(false, true); else busy = Date.now(); check(); },
    /* A phone lays its keyboard over the lower part of the page and tells how much is left: the lines end above it. */
    fit() {
      if (one() && fresh.length) forget();
      if (reads()) for (const li of fresh) li.classList.remove('told');
      preview(); rests(); check();
      if (!writing || !view || hands() !== 'touch') return;
      const end = list.scrollHeight - list.scrollTop - list.clientHeight < 30;
      box.style.setProperty('--keyboard', Math.max(44, Math.round(view.offsetTop + view.height - list.getBoundingClientRect().top - 8)) + 'px');
      if (end) list.scrollTop = list.scrollHeight;
    }
  };

  /* On a phone the box has the same corner of the picture as the heads: what can be read over a head is not in the box as well (chat.css, «told»). */
  let looks = 0;
  function watch() {
    looks ||= setInterval(() => {
      for (const { l, li } of heads.values()) li?.classList.toggle('told', !reads() && hands() === 'touch' && !!l.on);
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
  /* A free mouse or a finger on the closed field opens it, wherever in the row it came down. A mouse that the picture has caught never gets here: its way in is the key. */
  field.addEventListener('focus', () => { if (!writing && !ask()) field.blur(); });
  write.addEventListener('click', e => { if (resting && !writing && e.target !== field) ask(); });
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
