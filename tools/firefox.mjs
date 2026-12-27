/* A Firefox of our own, for what it does otherwise than Chrome: the caught mouse and Esc (28/12/2026). Nobody sees it, it has an empty profile, and one that the player has open is never touched.
     firefox() → where it is, or null: then there is none here. FIREFOX: another one
     launch({ width, height, life }) → { version, page(url), close() }
     page: run(code) → value       code is text, and may be a promise         until(code, ms)      shot(file)
           click(x, y)             a real press of the mouse, which also counts as the player's doing
           down(key, code), up(key, code), hit(key, code, ms)      as a keyboard does it: into Firefox itself, which looks at Esc before the page does. Other tools of this kind press their keys inside the page,
                                   and there an Esc never lets the mouse go
   It speaks WebDriver BiDi. */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { capped } from './browser.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
export function firefox() {
  const snap = '/snap/firefox', kept = existsSync(snap) ? readdirSync(snap).filter(n => /^\d+$/.test(n)).sort((a, b) => b - a).map(n => `${snap}/${n}/usr/lib/firefox/firefox`) : [];
  return [process.env.FIREFOX, ...kept, '/usr/lib/firefox/firefox', '/usr/lib64/firefox/firefox', '/opt/firefox/firefox', '/Applications/Firefox.app/Contents/MacOS/firefox', join(process.env.ProgramFiles ?? '/', 'Mozilla Firefox/firefox.exe')].find(f => f && existsSync(f)) ?? null;
}
/* Nothing is asked of the network, and no preview of a tab opens under the mouse: that one keeps the next Esc for itself. */
const PREFS = { 'browser.tabs.hoverPreview.enabled': false, 'browser.shell.checkDefaultBrowser': false, 'browser.aboutwelcome.enabled': false, 'browser.startup.homepage': 'about:blank', 'app.update.enabled': false, 'app.normandy.enabled': false,
  'datareporting.policy.dataSubmissionEnabled': false, 'toolkit.telemetry.enabled': false, 'network.captive-portal-service.enabled': false, 'network.connectivity-service.enabled': false, 'extensions.getAddons.cache.enabled': false,
  'media.volume_scale': '0.0', 'webgl.force-enabled': true };

export async function launch({ width = 1280, height = 720, life = 110 } = {}) {
  const bin = firefox(); if (!bin) throw new Error('there is no Firefox here');
  const profile = await mkdtemp(join(tmpdir(), 'study-firefox-'));
  await writeFile(join(profile, 'user.js'), Object.entries(PREFS).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n'));
  const [first, ...rest] = capped('3G', [bin, '--headless', '--no-remote', '--new-instance', '--profile', profile, '--remote-debugging-port', '0', '--remote-allow-system-access', 'about:blank'], { life });
  const child = spawn(first, rest, { env: { ...process.env, MOZ_HEADLESS_WIDTH: `${width}`, MOZ_HEADLESS_HEIGHT: `${height}`, MOZ_CRASHREPORTER_DISABLE: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  const tidy = () => rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }), crash = () => { child.kill('SIGKILL'); tidy(); };
  process.once('exit', crash);
  let said = '', port; for (const s of [child.stdout, child.stderr]) s.on('data', d => { said += d; });
  const close = async () => {
    const gone = new Promise(r => child.once('exit', r)); child.kill();
    await Promise.race([gone, sleep(4000)]); if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL');
    process.off('exit', crash); await sleep(150); tidy();
  };
  for (let i = 0; i < 400 && !port; i++) { await sleep(50); port = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(said)?.[1]; }
  if (!port) { await close(); throw new Error('Firefox did not start: ' + said.slice(-400)); }

  const ws = new WebSocket(`ws://127.0.0.1:${port}/session`), waiting = new Map(); let id = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no line to Firefox')); });
  ws.onmessage = m => { const d = JSON.parse(m.data), f = waiting.get(d.id); if (!f) return; waiting.delete(d.id); if (d.type === 'error') f[1](new Error(`${d.error}: ${d.message}`)); else f[0](d.result); };
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
  const { capabilities } = await send('session.new', { capabilities: {} });
  /** Code in a page, or in the window of Firefox itself. */
  const run = async (context, code) => {
    const r = await send('script.evaluate', { expression: `(async () => JSON.stringify((await (${code})) ?? null))()`, target: { context }, awaitPromise: true });
    if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
    return JSON.parse(r.result.value);
  };
  return {
    version: capabilities.browserVersion, close,
    async page(url) {
      const [{ context }] = (await send('browsingContext.getTree')).contexts, [{ context: own }] = (await send('browsingContext.getTree', { 'moz:scope': 'chrome' })).contexts;
      await send('browsingContext.navigate', { context, url, wait: 'complete' });
      /* A window that nobody sees is never the one in front, and a page without the focus may not catch the mouse. */
      await run(own, '(() => { Services.focus.activeWindow = window; window.focus(); gBrowser.selectedBrowser.focus(); return 1; })()');
      const key = (type, key, code) => run(own, `(() => { const t = window.typist ??= Cc['@mozilla.org/text-input-processor;1'].createInstance(Ci.nsITextInputProcessor); if (!t.beginInputTransactionForTests(window)) throw new Error('nobody can type'); t.${type}(new KeyboardEvent('', { key: ${JSON.stringify(key)}, code: ${JSON.stringify(code)}, keyCode: ${key === 'Escape' ? 27 : key.toUpperCase().charCodeAt(0)} })); return 1; })()`);
      const p = {
        run: code => run(context, code), down: (k, code = k) => key('keydown', k, code), up: (k, code = k) => key('keyup', k, code),
        async hit(k, code = k, ms = 80) { await p.down(k, code); await sleep(ms); await p.up(k, code); },
        click: (x, y) => send('input.performActions', { context, actions: [{ type: 'pointer', id: 'mouse', parameters: { pointerType: 'mouse' }, actions: [{ type: 'pointerMove', x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }, { type: 'pointerUp', button: 0 }] }] }),
        async until(code, ms = 20000) { for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) if (await p.run(code).catch(() => false)) return; throw new Error(`Waited ${ms} ms for ${code}`); },
        async shot(file) { writeFileSync(file, Buffer.from((await send('browsingContext.captureScreenshot', { context })).data, 'base64')); }
      };
      return p;
    }
  };
}
