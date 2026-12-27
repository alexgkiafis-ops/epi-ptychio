/* A picture of the open pages, for the paper of the book that the pigeon holds: what stands on it while he sits down, and when he shuts it, is what one has just read (held.js).
     createPicture({ root, sheets, rect }) → { take(), stale(), defer(), stop() }
       root     the shadow root of the open book        sheets   its style sheets, as text        rect() → { left, top, width, height }, the part of the window that is wanted
       take() → Promise of a canvas with that part, or null where the browser cannot (Safari lets nobody have the pixels of such a picture). Never an error. If nothing has changed
                since the last one it is that one, at once
       stale()  something has changed. When it has been quiet for a while a new one is made, so that there is one when he shuts the book
       defer()  he is pressing a key or touching the page. Give him time to finish before painting again
   The browser draws it itself: the same HTML and the same rules inside an SVG that is as large as the window (else vh and the rules for small screens would mean something else),
   with everything it needs in it, as a data: address. From a blob: one WebGL would not take it. */
const FAMILIES = ['Commissioner', 'Handjet', 'Zero', 'Hand'], QUIET = 700, MOST = 1.5, AREA = 1.1e6;   /* ms. Pixels of the canvas for one of CSS, at most, and all of them: more than that the game does not draw either */
let faces = null, never = false, sure = false;

const whole = async url => { const r = await fetch(url); if (!r.ok) throw Error(url); const b = await r.blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); };
/** The letters, as rules with the files in them. The page has declared them, wherever they lie. Fetched once. */
const letters = () => faces ??= Promise.all([...document.styleSheets].flatMap(s => {
  let rules = []; try { rules = [...s.cssRules]; } catch { /* a sheet of somebody else */ }
  return rules.filter(r => r instanceof CSSFontFaceRule && FAMILIES.includes(r.style.getPropertyValue('font-family').replace(/["']/g, ''))).map(async r => {
    const url = /url\(["']?([^"')]+)["']?\)/.exec(r.cssText); return url ? r.cssText.replace(url[0], `url(${await whole(new URL(url[1], s.href ?? document.baseURI))})`) : r.cssText;
  });
})).then(all => [...new Set(all)].join('\n')).catch(e => { faces = null; throw e; });

const svg = (w, h, inside) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">`)}${inside}${encodeURIComponent('</foreignObject></svg>')}`;
/* A picture does not wait for its letters: the first one of a visit was painted without them, and only after that did the browser read the files. So one sign of each file is painted,
   again and again, until it looks other than without them. From then on every picture has them at once, as long as somebody holds this one. */
const SIGNS = { Commissioner: 'ΩQ⊢', Handjet: 'ΩQ', Zero: '0', Hand: 'ΩQ' }, CELL = 32, LONG = 2500;
let awake = null, held = null;
const wake = css => awake ??= (async () => {
  const cells = Object.entries(SIGNS).flatMap(([family, signs]) => [...signs].map(c => [family, c])), w = cells.length * CELL, canvas = document.createElement('canvas'), g = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = w; canvas.height = CELL;
  const image = async style => { const img = new Image(); img.src = svg(w, CELL, encodeURIComponent(`<div xmlns="http://www.w3.org/1999/xhtml" style="display:flex">${style}${cells.map(([f, c]) => `<b style="flex:none;width:${CELL}px;height:${CELL}px;overflow:hidden;font:400 ${CELL * .8}px/1 ${f},monospace">${c}</b>`).join('')}</div>`)); await img.decode(); return img; };
  const look = img => { g.clearRect(0, 0, w, CELL); g.drawImage(img, 0, 0); return cells.map((_, i) => g.getImageData(i * CELL, 0, CELL, CELL).data.join()); };
  const without = look(await image('')); held = await image(css);
  for (const till = performance.now() + LONG; performance.now() < till && look(held).some((c, i) => c === without[i]);) await new Promise(ok => setTimeout(ok, 30));
})().catch(e => { awake = null; throw e; });

const escaped = css => css.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
/** The page as it stands. A copy alone would forget what is written in the fields, what is ticked, and how far anything was scrolled. */
function copied(root) {
  const paper = root.querySelector('#paper'), copy = paper.cloneNode(true), was = [...paper.querySelectorAll('*')], now = [...copy.querySelectorAll('*')];
  was.forEach((e, i) => {
    const c = now[i];
    if (e.matches('input')) { if (e.type === 'checkbox' || e.type === 'radio') c.toggleAttribute('checked', e.checked); else c.setAttribute('value', e.value); } else if (e.matches('textarea')) c.textContent = e.value;
    /* a leaf that just fits got a bar in the picture and none on the page (the browser lays it out a second time), and the middle of the paper lay 5 px aside while the pages came: the copy has a bar where the page has one, and nowhere else */
    if (e.matches('.scroll')) c.style.overflowY = e.offsetWidth === e.clientWidth ? 'hidden' : 'scroll';
    if (e.scrollTop || e.scrollLeft) {
      c.style.overflow = 'hidden'; const bar = e.offsetWidth - e.clientWidth; if (e.matches('.scroll') && bar) c.style.paddingRight = `${bar}px`;
      for (const x of c.children) { x.style.position = 'relative'; x.style.top = `${-e.scrollTop}px`; x.style.left = `${-e.scrollLeft}px`; }
    }
  });
  copy.querySelector('#turning')?.remove();
  /* What stands round it, empty: the rules ask for it, and it gives the paper its place. */
  let all = copy; for (let e = paper.parentElement; e; e = e.parentElement) { const c = e.cloneNode(false); c.append(all); all = c; }
  return new XMLSerializer().serializeToString(all);
}

export function createPicture({ root, sheets, rect }) {
  let turn = 0, last = null, head = null, clock = 0, idle = 0;   /* last: { turn, made: a promise } */
  async function make() {
    try {
      const faces = escaped(await letters()); await wake(`<style>${faces}</style>`);
      head ??= encodeURIComponent(`<style>${faces}\n${escaped(`${sheets.join('\n').replace(/:host\((\.[\w-]+)\)/g, '.host$1').replaceAll(':host', '.host')}`)}</style>`);
      const r = rect(); if (!r?.width) return null;
      const k = Math.min(MOST, devicePixelRatio || 1, Math.max(1, Math.sqrt(AREA / (r.width * r.height)))), img = new Image(), canvas = document.createElement('canvas');
      img.src = svg(innerWidth, innerHeight, `${encodeURIComponent('<div xmlns="http://www.w3.org/1999/xhtml" class="host on" lang="el">')}${head}${encodeURIComponent(`${copied(root)}</div>`)}`);
      await img.decode();
      canvas.width = Math.round(r.width * k); canvas.height = Math.round(r.height * k);
      /* Painted by the processor: on the graphics card the first one of a visit held up every picture of the game for 0.7 s, while he takes the book out. */
      const g = canvas.getContext('2d', { willReadFrequently: true }); g.scale(canvas.width / r.width, canvas.height / r.height); g.drawImage(img, -r.left, -r.top);
      if (!sure) g.getImageData(0, 0, 1, 1);   /* it throws where nobody may have the pixels */
      sure = true;
      return canvas;
    } catch (e) { if (e.name === 'SecurityError') never = true; else console.warn('no picture of the pages', e); return null; }
  }
  /* 27/12/2026. A slow picture of the world can leave the idle callback of the last leaf waiting until the next one turns.
     Cancel both waits. In the town the old callback took 150 ms right in the middle of the turn (tools/fps.mjs --reads). */
  const stop = () => { clearTimeout(clock); window.cancelIdleCallback?.(idle); clock = idle = 0; };
  const later = () => { stop(); clock = setTimeout(() => { if (window.requestIdleCallback) idle = window.requestIdleCallback(take, { timeout: 2000 }); else take(); }, QUIET); };
  function take() {
    stop();
    if (never) return Promise.resolve(null);
    if (last?.turn !== turn) last = { turn, made: make() };
    return last.made;
  }
  return { take, stale() { turn++; if (!never) later(); }, defer() { if (clock || idle) later(); }, stop };
}
