/* Drives a headless Chrome over its own debugging protocol. No packages needed: Node has WebSocket.
   Sound is always muted, and the profile is a temporary folder that is deleted afterwards. */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
export const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Serve the project. built: build it first and serve the result, as players will get it. */
export async function serve({ built = false } = {}) {
  const vite = await import('vite'), quiet = { root: ROOT, logLevel: 'error' };
  if (!built) {
    const s = await vite.createServer({ ...quiet, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
    await s.listen();
    return { url: s.resolvedUrls.local[0], close: () => s.close() };
  }
  const outDir = await mkdtemp(join(tmpdir(), 'study-build-'));
  await vite.build({ ...quiet, build: { outDir, emptyOutDir: true } });
  const s = await vite.preview({ ...quiet, build: { outDir }, preview: { host: '127.0.0.1', port: 0 } });
  return { url: s.resolvedUrls.local[0], outDir, close: async () => { await s.close(); await rm(outDir, { recursive: true, force: true }); } };
}

/** gpu: use the graphics card. cores: '0,1' pins Chrome to those processor threads. phone: a touch screen with fine pixels, no mouse. */
export async function launch({ gpu = false, cores = null, width = 1280, height = 720, phone = false, flags = [] } = {}) {
  const profile = await mkdtemp(join(tmpdir(), 'study-chrome-'));
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${width},${height}`,
    ...(gpu ? ['--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), ...flags, 'about:blank'];
  const chrome = process.env.CHROME ?? 'google-chrome';
  const child = spawn(cores ? 'taskset' : chrome, cores ? ['-c', cores, chrome, ...args] : args, { stdio: 'ignore' });
  /* If a check crashes, do not leave a browser behind. */
  const crash = () => { child.kill(); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); };
  process.once('exit', crash);
  let port;
  for (let i = 0; i < 100 && !port; i++) { await sleep(100); port = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').then(t => +t.split('\n')[0]).catch(() => 0); }
  if (!port) { child.kill(); throw new Error('Chrome did not start'); }
  const close = async () => {
    process.off('exit', crash);
    const gone = new Promise(r => child.once('exit', r));
    child.kill();
    await Promise.race([gone, sleep(3000)]);
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  };
  return { page: url => page(port, url, width, height, phone), close };
}

async function page(port, url, width, height, phone) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl), waiting = new Map(), logs = [];
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  let id = 0;
  const send = (method, params = {}) => new Promise((ok, bad) => { waiting.set(++id, [ok, bad]); ws.send(JSON.stringify({ id, method, params })); });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const [ok, bad] = waiting.get(m.id); waiting.delete(m.id); m.error ? bad(new Error(m.error.message)) : ok(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push('error: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text));
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url ?? ''));
  };
  await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Log.enable')]);
  /** Another window size, or the phone turned on its side. */
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: phone ? 3 : 1, mobile: phone });
  await size(width, height);
  if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  /* Every tab believes it is the one in front. Otherwise the game pauses in all but the last. */
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url });
  /** Run code in the page and get its value back. Give it a function, or the source of an expression. */
  const run = async (code, ...args) => {
    const r = await send('Runtime.evaluate', { expression: typeof code === 'function' ? `(${code})(...${JSON.stringify(args)})` : code, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (code, ms = 20000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (await run(code).catch(() => false)) return;
    throw new Error(`Waited ${ms} ms for ${code}\n${logs.join('\n')}`);
  };
  const shot = async file => {
    const { data } = await send('Page.captureScreenshot', { format: file.endsWith('.jpg') ? 'jpeg' : 'png' });
    await writeFile(file, Buffer.from(data, 'base64'));
  };
  const KEYS = { Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowDown: ['ArrowDown', 40] };
  const key = (type, code) => {
    const [k, vk] = KEYS[code] ?? [code.replace('Key', '').toLowerCase(), code.charCodeAt(code.length - 1)];
    /* Without its text, Enter would not press a focused button as it does for a person. */
    const text = k === 'Enter' ? '\r' : k.length === 1 ? k : '';
    return send('Input.dispatchKeyEvent', { type, code, key: k, windowsVirtualKeyCode: vk, ...(type === 'keyDown' && text ? { text } : {}) });
  };
  /* Fingers have a number each, and several can be down at once. */
  const down = new Map(), points = type => send('Input.dispatchTouchEvent', { type, touchPoints: [...down.values()] });
  const finger = {
    put: (id, x, y) => { down.set(id, { id, x, y }); return points('touchStart'); },
    move: (id, x, y) => { down.set(id, { id, x, y }); return points('touchMove'); },
    lift: id => { down.delete(id); return points(down.size ? 'touchMove' : 'touchEnd'); }
  };
  const tap = async (x, y, ms = 60) => { await finger.put(9, x, y); await sleep(ms); await finger.lift(9); };
  return { send, run, until, shot, size, finger, tap, logs, down: c => key('keyDown', c), up: c => key('keyUp', c), press: async (c, ms = 60) => { await key('keyDown', c); await sleep(ms); await key('keyUp', c); } };
}
