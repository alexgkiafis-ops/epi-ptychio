/* Drives a headless Chrome over its own debugging protocol. No packages needed: Node has WebSocket.
   Sound is always muted, and the profile is a temporary folder that is deleted afterwards.
   Many run on one computer, so Chrome gets a hard limit on its memory (as in cap.sh) and on its life: if the tool that opened it
   is killed, it does not stay behind for ever. Linux does it with systemd, Windows with cap.cs. Where there is neither it runs without them. */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setFlagsFromString } from 'node:v8';
import { thin } from './thin.mjs';
import { cap } from './cap.mjs';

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
  await vite.build({ ...quiet, build: { outDir, emptyOutDir: true, manifest: true } });   /* .vite/manifest.json: which file asks for which (checks/build.mjs) */
  const s = await vite.preview({ ...quiet, build: { outDir }, preview: { host: '127.0.0.1', port: 0 } });
  return { url: s.resolvedUrls.local[0], outDir, close: async () => { await s.close(); await rm(outDir, { recursive: true, force: true }); } };
}

setFlagsFromString('--max-old-space-size=1000');   /* the tool itself: a script that fills a list for ever stops here */
const LIFE = 1200;   /* seconds, for whoever asks for nothing else: two players sat down at 18:13 and both lost their page at 18:33 (27/12/2026) */
/* With a session bus Chrome would move itself out of the limit, into a scope of its own. */
let caps;
const WINDOWS = process.platform === 'win32';
export const capped = (memory, command, { cores, peak, life }) => {
  if (WINDOWS) { const exe = cap(); return exe ? [exe, memory, `--life=${life}`, `--parent=${process.pid}`, `--peak=${peak}`, ...(cores ? [`--cores=${cores}`] : []), ...command] : command; }
  if (cores) command = ['taskset', '-c', cores, ...command];
  caps ??= process.platform === 'linux' && spawnSync('systemd-run', ['--user', '--scope', '-q', 'true'], { stdio: 'ignore' }).status === 0;
  return caps ? ['systemd-run', '--user', '--scope', '-q', '-p', 'CPUWeight=8', '-p', `MemoryMax=${memory}`, '-p', 'MemorySwapMax=0', '-p', 'OOMPolicy=continue', '-p', `RuntimeMaxSec=${life}`, 'env', 'DBUS_SESSION_BUS_ADDRESS=disabled:', ...command] : command;
};
/** Chrome of this computer. CHROME: another one */
const chromeHere = () => process.env.CHROME ?? (WINDOWS ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean).map(f => join(f, 'Google/Chrome/Application/chrome.exe')).find(existsSync) : null) ?? 'google-chrome';
/* Otherwise a signal ends Node without its 'exit', and with it goes the last chance to close Chrome. */
let signals = false;
const heed = () => { if (!signals) for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, () => process.exit(1)); signals = true; };

/* Where there is a graphics card it draws, without being asked: a run takes 27 s instead of 95 and leaves the processor to the others (25/12/2026).
   STUDY_GPU=0 turns it off. A weak computer (fps.mjs, play.mjs --slow) says gpu: false itself. */
const CARD = process.env.STUDY_GPU ? process.env.STUDY_GPU !== '0' : process.platform !== 'linux' || existsSync('/dev/dri/renderD128');
/** What browsers have left behind that were killed before they could tidy up: ours, and half a day old. On many computers that folder lives in memory: 118 of them held 1.6 GB of it (27/12/2026). */
async function sweep() {
  for (const name of (await readdir(tmpdir()).catch(() => [])).filter(n => /^study-(chrome|firefox)-/.test(n))) { const old = join(tmpdir(), name), s = await stat(old).catch(() => null); if (s && Date.now() - s.mtimeMs > 12 * 36e5) await rm(old, { recursive: true, force: true }).catch(() => {}); }
}
/** gpu: use the graphics card. cores: '0,1' pins Chrome to those processor threads. phone: a touch screen with fine pixels, no mouse.
    reach: fixed distance in a sharp picture, so the computer taking pictures never chooses it.
    memory: what all of Chrome may use together. One tab of the game needs about half a GB.
    lines: how sharp the game draws. It begins with 'sharp' for the players, and without a graphics card that is four times the work, so the tools
    look at 'low' unless they are told otherwise. null: whatever the game itself decides. */
export async function launch({ gpu = CARD, cores = null, width = 1280, height = 720, phone = false, lines = 'low', reach = 1, flags = [], memory = '2G', life = LIFE } = {}) {
  sweep();
  const profile = await mkdtemp(join(tmpdir(), 'study-chrome-'));
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-component-update', '--disable-background-networking', '--disable-sync', '--disable-default-apps', '--disable-domain-reliability', '--no-pings',
    '--disable-features=OptimizationHints,OptimizationGuideModelDownloading,MediaRouter', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1 , EXCLUDE localhost',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${width},${height}`,
    ...(gpu ? ['--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), ...(process.env.STUDY_CHROME?.split(' ') ?? []), ...flags, 'about:blank'];   /* STUDY_CHROME=--no-sandbox: for whoever is in a sandbox already and may not open another inside it (Codex) */
  const most = join(profile, 'peak.txt'), [first, ...rest] = capped(memory, [chromeHere(), ...args], { cores, peak: most, life }), child = spawn(first, rest, { stdio: 'ignore', windowsHide: true });
  heed();
  /* If a check crashes, do not leave a browser behind. */
  const crash = () => { child.kill(); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); };
  process.once('exit', crash);
  let port;
  for (let i = 0; i < 400 && !port; i++) { await sleep(25); port = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').then(t => +t.split('\n')[0]).catch(() => 0); }
  if (!port) { child.kill(); throw new Error('Chrome did not start'); }
  const close = async () => {
    process.off('exit', crash);
    const gone = new Promise(r => child.once('exit', r));
    child.kill();
    await Promise.race([gone, sleep(3000)]);
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  };
  /** The most memory it has used so far, in MB. 0: nobody counted. */
  const peak = () => {
    if (WINDOWS) try { return +readFileSync(most, 'utf8') || 0; } catch { return 0; }
    try { return caps ? Math.round(readFileSync(join('/sys/fs/cgroup', readFileSync(`/proc/${child.pid}/cgroup`, 'utf8').trim().split('::')[1], 'memory.peak'), 'utf8') / 2 ** 20) : 0; } catch { return 0; }
  };
  /** before: code for the page to run before any of its own, as text. */
  return { page: (url, { before } = {}) => page(port, url, width, height, phone, [`window.studyReach = ${reach};`, lines && `window.studyLines = ${JSON.stringify(lines)};`, before].filter(Boolean).join('\n')), close, peak };
}

const GONE = 'The page is gone. It crashed, or Chrome reached the limit of its memory or of its time (tools/browser.mjs)';

async function page(port, url, width, height, phone, before) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl), waiting = new Map(), logs = [];
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  let id = 0;
  const send = (method, params = {}) => new Promise((ok, bad) => {
    if (ws.readyState !== 1) return bad(new Error(GONE));
    waiting.set(++id, [ok, bad]); ws.send(JSON.stringify({ id, method, params }));
  });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const [ok, bad] = waiting.get(m.id); waiting.delete(m.id); m.error ? bad(new Error(m.error.message)) : ok(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push('error: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text));
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url ?? ''));
    /* alert() and confirm() would hold everything up, with nobody there to answer. */
    else if (m.method === 'Page.javascriptDialogOpening') { logs.push(`warning: the page asked «${m.params.message}» in a box of the browser, and got a yes`); send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); }
    else if (m.method === 'Inspector.targetCrashed') ws.close();
  };
  ws.onclose = () => { for (const [, bad] of waiting.values()) bad(new Error(GONE)); waiting.clear(); };
  await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Log.enable')]);
  /** Another window size, or the phone turned on its side. */
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: phone ? 3 : 1, mobile: phone });
  await size(width, height);
  if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  /* Every tab believes it is the one in front. Otherwise the game pauses in all but the last. */
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (before) await send('Page.addScriptToEvaluateOnNewDocument', { source: before });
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
    const picture = Buffer.from(data, 'base64');
    await writeFile(file, file.endsWith('.png') && process.env.STUDY_PICTURES !== 'full' ? thin(picture) : picture);   /* 256 colours, a third of the size (thin.mjs) */
  };
  const KEYS = { Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowDown: ['ArrowDown', 40],
    Tab: ['Tab', 9], Slash: ['/', 191], Backspace: ['Backspace', 8], Delete: ['Delete', 46], ShiftLeft: ['Shift', 16], F3: ['F3', 114], F13: ['F13', 124] };
  const key = (type, code) => {
    const [k, vk] = KEYS[code] ?? [code.replace(/^(Key|Digit)/, '').toLowerCase(), code.charCodeAt(code.length - 1)];
    /* Without its text, Enter would not press a focused button as it does for a person. */
    const text = k === 'Enter' ? '\r' : k.length === 1 ? k : '';
    return send('Input.dispatchKeyEvent', { type, code, key: k, windowsVirtualKeyCode: vk, ...(type === 'keyDown' && text ? { text } : {}) });
  };
  /** type: 'mousePressed', 'mouseMoved' or 'mouseReleased'. held: is the button down meanwhile? */
  const mouse = (type, x, y, held = type === 'mousePressed') => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !held ? 'none' : 'left', buttons: +held, clickCount: type === 'mouseMoved' ? 0 : 1 });
  /* Fingers have a number each, and several can be down at once. */
  const down = new Map(), points = type => send('Input.dispatchTouchEvent', { type, touchPoints: [...down.values()] });
  const finger = {
    put: (id, x, y) => { down.set(id, { id, x, y }); return points('touchStart'); },
    move: (id, x, y) => { down.set(id, { id, x, y }); return points('touchMove'); },
    /* touchEnd names the fingers that go up. One that is only left out of a touchMove stays down for the page, and when it is put
       somewhere else it has jumped there. */
    lift: id => { const f = down.get(id); down.delete(id); return send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: f && down.size ? [f] : [] }); }
  };
  const tap = async (x, y, ms = 60) => { await finger.put(9, x, y); await sleep(ms); await finger.lift(9); };
  const close = () => send('Page.close').catch(() => {});
  return { send, run, until, close, shot, size, mouse, finger, tap, logs, down: c => key('keyDown', c), up: c => key('keyUp', c), press: async (c, ms = 60) => { await key('keyDown', c); await sleep(ms); await key('keyUp', c); } };
}
