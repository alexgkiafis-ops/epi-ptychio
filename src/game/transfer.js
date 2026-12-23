/* Takes text out of the browser and brings it in: files, the share sheet of a phone, the clipboard.
   Call these straight from a click or a tap, because browsers allow them only there. None of them throws.

   download(name, text)   → Promise<'file' | 'sent' | null>   'file': it is in the downloads. A phone that can opens its share sheet
                            instead, to put it in a folder or send it somewhere: 'sent', or null if the player closed the sheet
   pickFile()             → Promise<text | null>   the player chooses a file. null if they changed their mind. '' if it cannot be read.
                            Browsers older than 2023 do not say that they did, so never block the screen while you wait
   copy(text)             → Promise<true | false>
   paste()                → Promise<text | null>   null: the browser does not hand it over, so give the player a box to paste into */

const LIMIT = 4e6;   /* bytes. A save has a few thousand, and somebody will choose a film */

export async function download(name, text) {
  const file = new File([text], name, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'sent'; } catch (e) {
      /* InvalidStateError: the sheet is already open. Anything else: Chrome on Android shares pictures and songs but not .json, so download it. */
      if (['AbortError', 'InvalidStateError'].includes(e.name)) return null;
    }
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name, hidden: true });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);   /* an iPhone asks first, and needs it until the answer */
  return 'file';
}

let giveUp = null;
export function pickFile() {
  giveUp?.();
  return new Promise(done => {
    const input = Object.assign(document.createElement('input'), { type: 'file', hidden: true });
    /* Android greys out files whose type it does not know, and a .json that came through a chat is one of them. There, let it be any file. */
    if (!/Android/.test(navigator.userAgent)) input.accept = '.json,.txt,application/json,text/plain';
    const end = text => { input.remove(); giveUp = null; done(text); };
    giveUp = () => end(null);
    input.oncancel = giveUp;
    input.onchange = () => { const file = input.files[0]; if (file) file.slice(0, LIMIT).text().then(end, () => end('')); else end(null); };
    document.body.append(input);   /* outside the page, Safari may forget it before the player has chosen */
    input.click();
  });
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* an old browser, or a page without https */ }
  const box = Object.assign(document.createElement('textarea'), { value: text, readOnly: true }), was = document.activeElement;
  box.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(box); box.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* not this one either */ }
  box.remove(); was?.focus?.({ preventScroll: true });
  return ok;
}

export async function paste() {
  try { return await navigator.clipboard.readText(); } catch { return null; }
}
