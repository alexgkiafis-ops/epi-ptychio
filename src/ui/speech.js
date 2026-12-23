/* One line of talk at a time, letter by letter. The whole line is laid out at once and its letters only
   become visible, so the box has its final size from the start and nothing is measured while it types. */
const STEP = 36, GAP = 16;   /* ms for a letter, and for the space between words */
const REST = { ',': 130, ':': 190, '·': 190, '\u0387': 190, '—': 160, '.': 290, '!': 290, '?': 290, ';': 290, '…': 290 };
const READ = 2200, PER = 6;   /* a line stays this long once it is all there: READ + PER a letter. With the typing, a little over 2 s + 45 ms a letter. */

/** box: the .talk element. live: where screen readers hear the whole line, once. */
export function createSpeech(box, live, on) {
  const name = box.querySelector('.who'), text = box.querySelector('.text');
  let line = null, letters = [], due = [], first = new Set(), shown = 0, began = 0, ends = 0, timer = 0, held = null;

  const stay = () => READ + PER * letters.length;
  const leave = () => { clearTimeout(timer); line = null; held = null; box.classList.remove('on'); };
  const tick = () => {
    const now = performance.now() - began;
    for (; shown < letters.length && due[shown] <= now; shown++) {
      letters[shown].className = 'on';
      if (first.has(shown)) on.letter(' ', line.voice); /* a new word: the voice starts from another pitch */
      on.letter(letters[shown].textContent, line.voice);
    }
    if (shown === letters.length && !ends) ends = now + stay();
    if (shown === letters.length && now >= ends) leave();
    else timer = setTimeout(tick, (shown < letters.length ? due[shown] : ends) - now);
  };

  return {
    say(l) {
      clearTimeout(timer);
      line = l; letters = []; due = []; first = new Set(); shown = 0; held = null;
      /* A rest after punctuation only where a breath would be: before a space, not inside 3.141 or 11:05. */
      const parts = [], chars = [...l.text];
      let t = 90, plain = '';
      chars.forEach((c, i) => {
        if (/\s/.test(c)) { plain += c; t += GAP; first.add(letters.length); return; }
        if (plain) { parts.push(plain); plain = ''; }
        const s = document.createElement('span');
        s.textContent = c;
        parts.push(s); letters.push(s); due.push(t);
        /* «Έρχομαι.» rests after the closing mark, for as long as its full stop asks. */
        t += STEP + (/\s/.test(chars[i + 1] ?? '') ? REST[/[»”’)]/.test(c) ? chars[i - 1] : c] ?? 0 : 0);
      });
      if (plain) parts.push(plain);
      text.replaceChildren(...parts);
      text.classList.remove('all');
      name.textContent = l.who ?? ''; name.hidden = !l.who;
      box.classList.toggle('thought', !l.who);
      box.classList.add('on');
      live.textContent = (l.who ? l.who + ': ' : '') + l.text;
      began = performance.now(); ends = 0;
      tick();
    },
    get typing() { return !!line && shown < letters.length; },
    get saying() { return !!line; },
    /** Show the rest at once. */
    finish() {
      if (!line || shown === letters.length) return;
      shown = letters.length;
      text.classList.add('all');
      ends = (held ?? performance.now() - began) + stay();
      if (held === null) { clearTimeout(timer); tick(); }
    },
    hush: leave,
    /** The game is paused: the line waits. */
    hold() { if (line && held === null) { held = performance.now() - began; clearTimeout(timer); } },
    go() { if (line && held !== null) { began = performance.now() - held; held = null; tick(); } }
  };
}
