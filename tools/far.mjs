/* The other computer as one more place for heavy work. What lies in this working copy, committed or not, goes there over GitHub, runs there, and the text, the pictures and the exit code
   come back. Nobody sits there and no agent runs there: only this program. docs/together.md.

     node tools/far.mjs serve [--places=3]        on the computer that helps, in the folder of the project. It stays until it is stopped. Never more places than a third of its threads, and one for each
                                                 3.4 GB of its memory: with six on 14 GB it was full within ten minutes (25/12/2026). With less than 2.5 GB free it takes one job at a time
     node tools/far.mjs run <command>             here. Exit code and text are those of the command. 125: nobody there could take it, run it here
     node tools/far.mjs takes <command>           is somebody there with a free place, and is it a command for him? Exit code 0 or 1. turn.sh and cap.sh ask this by themselves when it is full here
     node tools/far.mjs state                     who is there and what waits

   What can go there: npm test · node --test … · node tools/play.mjs … · node tools/shot.mjs …, with tools/cap.sh and tools/turn.sh before it or not. Nothing else runs there.
   Files outside the working copy that the command names (a script for play.mjs with what lies beside it, --save=…) go with it. The folder for pictures is filled here.
   On GitHub it is three kinds of branches, which nobody else looks at: far/alive/<time>.<places>, far/jobs/<id>, far/done/<id>. The one who helps takes them away again. */
import { execFile, execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { cpus, freemem, tmpdir, totalmem } from 'node:os';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';

const HEADS = 'refs/heads/far/', BIG = 6e6, STALE = 150e3, sleep = ms => new Promise(r => setTimeout(r, ms)), later = promisify(execFile);
const O = { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1e8 }, plain = ['-c', 'gc.auto=0', '-c', 'core.longpaths=true'];
const git = (args, o = {}) => execFileSync('git', [...plain, ...args], { ...O, ...o }).trimEnd(), quiet = (args, o) => { try { return git(args, o); } catch { return null; } };
const gitLater = async (args, o = {}) => (await later('git', [...plain, ...args], { encoding: 'utf8', maxBuffer: 1e8, ...o })).stdout.trimEnd();
const again = async (f, times = 4) => { for (let i = 1; ; i++) try { return await f(); } catch (e) { if (i === times) throw e; await sleep(600 * i + Math.random() * 900); } };
const options = Object.fromEntries(process.argv.slice(3).filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), [what, ...rest] = process.argv.slice(2);

/** What waits, what is done and who is there. One question to GitHub */
async function look() {
  const refs = (await gitLater(['ls-remote', 'origin', `${HEADS}*`], { timeout: 7000 })).split('\n').filter(Boolean).map(l => l.split('\t')).map(([id, ref]) => [id, ref.slice(HEADS.length)]);
  const of = kind => refs.filter(([, r]) => r.startsWith(`${kind}/`)).map(([commit, r]) => ({ commit, id: r.slice(kind.length + 1) }));
  const alive = of('alive').map(({ id }) => { const [at, places] = id.split('.').map(Number); return { at, places, id }; }).filter(a => Math.abs(Date.now() - a.at) < STALE).sort((a, b) => b.at - a.at)[0] ?? null;
  return { alive, jobs: of('jobs'), done: of('done'), refs };
}

/** The command without what holds its memory or its place, or null if it is not one for the other computer */
function known(command) {
  let c = [...command];
  while (/(^|\/)(turn|cap)\.sh$/.test(c[0] ?? '')) { c.shift(); while (/^(\d+[MG]|--alone)$/.test(c[0] ?? '')) { if (c[0] === '--alone') return null; c.shift(); } }
  if (c[0] === 'npm' && c[1] === 'test' && c.length === 2) return ['node', '--test', '--test-reporter=spec', '--test-concurrency=8', 'test/*.test.js'];   /* the same words as here, whichever Node is there */
  if (c[0] === 'node' && c[1] === '--test') return c.some(a => a.startsWith('--test-reporter')) ? c : [...c.slice(0, 2), '--test-reporter=spec', ...c.slice(2)];
  return c[0] === 'node' && /^(\.\/)?tools\/(play|shot)\.mjs$/.test(c[1] ?? '') ? c : null;
}

/* ---------- Here ---------- */
const NOTE = join(tmpdir(), 'epi-ptychio-turns', 'far.json');
async function takes(command) {
  if (!known(command) || !quiet(['rev-parse', '--show-toplevel']) || !quiet(['remote', 'get-url', 'origin'])) return false;   /* a copy without git stays here */
  /* Many ask at once: what one has heard holds for the others for a few seconds, and whoever hears yes has taken a place. Nobody there, or a bad line: asked again after five minutes,
     so that nobody waits for GitHub before every run. */
  const note = o => { mkdirSync(dirname(NOTE), { recursive: true }); writeFileSync(NOTE, JSON.stringify(o)); };
  try { const n = JSON.parse(readFileSync(NOTE, 'utf8')); if (Date.now() - n.at < (n.there ? 5e3 : 300e3)) { if (n.free > 0) note({ ...n, free: n.free - 1 }); return n.free > 0; } } catch { /* nobody has asked yet */ }
  let free = 0, there = false;
  try { const { alive, jobs } = await look(); there = !!alive; free = alive ? alive.places + 1 - jobs.length : 0; } catch { /* no line */ }   /* one more than there are places: it is on its way while another one ends */
  note({ at: Date.now(), there, free: Math.max(0, free - 1) });
  return free > 0;
}

async function run(command) {
  const c = known(command); if (!c) return 125;
  const root = git(['rev-parse', '--show-toplevel']), id = `${Date.now()}-${process.pid}`, files = [], back = [], shot = /shot\.mjs$/.test(c[1]), play = /play\.mjs$/.test(c[1]);
  const inside = f => { const r = relative(root, f); return !r.startsWith('..') && !quiet(['check-ignore', '-q', f]) && quiet(['check-ignore', f]) === null; };
  /* A file it names: from the working copy as it is, from anywhere else with the scripts beside it. */
  const bring = value => {
    const f = resolve(value); if (inside(f)) return relative(root, f);
    const to = `.far/in/${files.length}`, near = /\.m?js$/.test(f) ? readdirSync(dirname(f)).filter(n => /^\.(m?js|json)$/.test(extname(n)) && statSync(join(dirname(f), n)).size < 3e5) : [];
    for (const n of new Set([basename(f), ...near])) files.push([`${to}/${n}`, join(dirname(f), n)]);
    return `${to}/${basename(f)}`;
  };
  let words = 0;
  const args = c.slice(play || shot ? 2 : 1).map(a => {
    if (!(play || shot)) return a;
    const [, name, value] = a.match(/^(--[\w-]+=)([^]*)$/) ?? [];
    if (name) return name !== '--do=' && existsSync(value) && statSync(value).isFile() ? name + bring(value) : a;
    if (a.startsWith('--')) return a;
    const n = words++, script = play && !c.some(x => x.startsWith('--do='));
    if (script && n === 0) return bring(a);
    if (n === (script ? 1 : 0)) { back.push(resolve(a)); return `.far/out/${back.length - 1}`; }
    return a;
  });
  if (files.some(([, f]) => /from\s+['"](\.\.\/|\/)|import\(['"](\.\.\/|\/)/.test(readFileSync(f, 'utf8')))) return 125;   /* it reaches for something that will not be there */
  const dir = mkdtempSync(join(tmpdir(), 'far-')), env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index') }, at = { cwd: root, env };
  try {
    copyFileSync(resolve(root, git(['rev-parse', '--git-path', 'index'], { cwd: root })), env.GIT_INDEX_FILE);
    git(['add', '-A'], at);
    const put = (path, blob) => git(['update-index', '--add', '--cacheinfo', `100644,${blob},${path}`], at);
    for (const [path, f] of files) put(path, git(['hash-object', '-w', f], at));
    const limit = Number(args.find(a => a.startsWith('--limit='))?.slice(8)) || 300;
    put('.far/job.json', git(['hash-object', '-w', '--stdin'], { ...at, input: JSON.stringify({ command: ['node', ...play || shot ? [c[1]] : [], ...args], back: back.length, limit: limit + 60 }) }));
    const commit = git(['commit-tree', git(['write-tree'], at), '-p', 'HEAD', '-m', `far: ${c.join(' ').slice(0, 100)}`], at), job = `${HEADS}jobs/${id}`;
    await again(() => gitLater(['push', '-q', 'origin', `${commit}:${job}`], { cwd: root }));
    const until = Date.now() + (limit + 240) * 1e3; let lost = 0;
    for (; ;) {
      await sleep(2500);
      let s; try { s = await look(); lost = 0; } catch { if (++lost > 20) return 125; continue; }
      if (s.done.some(d => d.id === id)) break;
      if (!s.alive || Date.now() > until) { quiet(['push', '-q', 'origin', `:${job}`]); return 125; }
    }
    const ref = `refs/far/${id}`; await again(() => gitLater(['fetch', '-q', '--no-tags', 'origin', `+${HEADS}done/${id}:${ref}`], { cwd: root }));
    const { code, there } = JSON.parse(git(['show', `${ref}:code.json`]));
    for (const f of (quiet(['ls-tree', '-r', '--name-only', ref, 'back/']) ?? '').split('\n').filter(Boolean)) {
      const [, n, name] = /^back\/(\d+)\/(.+)$/.exec(f), to = join(back[n], name);
      mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, execFileSync('git', ['show', `${ref}:${f}`], { maxBuffer: 1e8 }));
    }
    let text = execFileSync('git', ['show', `${ref}:out.txt`], { encoding: 'utf8', maxBuffer: 1e8 });
    back.forEach((folder, n) => { for (const p of [join(there, '.far', 'out', String(n)), `${there}/.far/out/${n}`, `.far/out/${n}`]) text = text.replaceAll(p, folder).replaceAll(p.replaceAll('\\', '/'), folder); });
    process.stdout.write(text); quiet(['update-ref', '-d', ref]);
    return code;
  } catch (e) { console.error(`far: ${String(e.stderr || e.message).trim().split('\n')[0]}`); return 125; } finally { rmSync(dir, { recursive: true, force: true }); }
}

/* ---------- There ---------- */
async function serve() {
  const root = git(['rev-parse', '--show-toplevel']), places = Math.min(Number(options.places) || 4, Math.max(1, Math.floor(cpus().length / 3)), Math.max(1, Math.floor(totalmem() / 2 ** 30 / 3.4))), home = join(tmpdir(), 'epi-far'), busy = new Map(), seen = new Set();
  const modules = [root, dirname(resolve(root, git(['rev-parse', '--git-common-dir'], { cwd: root })))].map(d => join(d, 'node_modules')).find(existsSync);
  if (!modules) { console.error('First: npm ci'); process.exit(1); }
  await gitLater(['fetch', '-q', 'origin'], { cwd: root });
  const slots = Array.from({ length: places }, (_, n) => join(home, `place-${n + 1}`));
  quiet(['worktree', 'prune'], { cwd: root });
  for (const s of slots) {
    if (!existsSync(join(s, '.git'))) { mkdirSync(home, { recursive: true }); git(['worktree', 'add', '-q', '-f', '--detach', s, 'origin/master'], { cwd: root }); }
    if (!existsSync(join(s, 'node_modules'))) symlinkSync(modules, join(s, 'node_modules'), 'junction');
  }
  let shown = null;
  const say = async () => { const now = `${Date.now()}.${places}`; await gitLater(['push', '-q', 'origin', `origin/master:${HEADS}alive/${now}`, ...shown ? [`:${HEADS}alive/${shown}`] : []], { cwd: root }); shown = now; };
  await again(say); let said = Date.now();
  console.log(`Here to help with ${places} places. Stop me with Ctrl+C.`);
  const stop = () => { if (shown) quiet(['push', '-q', 'origin', `:${HEADS}alive/${shown}`], { cwd: root }); process.exit(0); };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, stop);

  async function work(job, cwd) {
    const began = Date.now(); let out = '', code = 1, title = job.id;
    const o = { cwd };
    try {
      await again(() => gitLater(['fetch', '-q', '--no-tags', 'origin', `+${HEADS}jobs/${job.id}:refs/far/${job.id}`], o));
      rmSync(join(cwd, '.far'), { recursive: true, force: true });
      await gitLater(['checkout', '-q', '-f', '--detach', `refs/far/${job.id}`], o);
      const { command, back, limit } = JSON.parse(readFileSync(join(cwd, '.far', 'job.json'), 'utf8'));
      title = command.join(' ').slice(0, 90);
      if (command[0] !== 'node' || !(command[1] === '--test' || /^(\.\/)?tools\/(play|shot)\.mjs$/.test(command[1]))) throw new Error('Not a command for here.');
      for (let n = 0; n < back; n++) mkdirSync(join(cwd, '.far', 'out', String(n)), { recursive: true });
      code = await new Promise(done => {
        const child = spawn(process.execPath, command.slice(1), { cwd, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }), over = setTimeout(() => { out += `\nfar: stopped after ${limit} s.\n`; child.kill(); }, limit * 1e3);
        for (const s of [child.stdout, child.stderr]) s.setEncoding('utf8').on('data', d => { if (out.length < 4e6) out += d; });
        child.on('error', e => { out += e.message; done(1); }); child.on('close', c => { clearTimeout(over); done(c ?? 1); });
      });
    } catch (e) { out += `\nfar: ${e.stderr || e.message}\n`; }
    const dir = mkdtempSync(join(tmpdir(), 'far-')), env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index') };
    try {
      git(['read-tree', '--empty'], { cwd, env }); let size = 0; const list = [], over = [];
      const put = (path, blob) => list.push(`100644 ${blob}\t${path}`), walk = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]) : [];
      const all = walk(join(cwd, '.far', 'out')).map(f => [f, statSync(f).size]).sort((a, b) => a[1] - b[1]);
      for (const [f, n] of all) { if ((size += n) > BIG) { over.push(basename(f)); continue; } put(`back/${relative(join(cwd, '.far', 'out'), f).replaceAll('\\', '/')}`, git(['hash-object', '-w', f], { cwd })); }
      if (over.length) out += `\nfar: too heavy to send: ${over.join(', ')}\n`;
      put('out.txt', git(['hash-object', '-w', '--stdin'], { cwd, input: out })); put('code.json', git(['hash-object', '-w', '--stdin'], { cwd, input: JSON.stringify({ code, there: cwd, secs: (Date.now() - began) / 1e3 }) }));
      git(['update-index', '--add', '--index-info'], { cwd, env, input: `${list.join('\n')}\n` });
      const commit = git(['commit-tree', git(['write-tree'], { cwd, env }), '-m', `far: ${title}`], { cwd });
      await again(() => gitLater(['push', '-q', 'origin', `${commit}:${HEADS}done/${job.id}`, `:${HEADS}jobs/${job.id}`], o), 6);
      quiet(['update-ref', '-d', `refs/far/${job.id}`], o);
    } catch (e) { console.log(`  could not answer: ${e.stderr || e.message}`); } finally { rmSync(dir, { recursive: true, force: true }); }
    console.log(`${new Date().toTimeString().slice(0, 8)}  ${code === 0 ? 'ok  ' : `exit ${code}`}  ${Math.round((Date.now() - began) / 1e3)} s  ${title}`);
  }
  for (; ; await sleep(2000)) {
    try {
      if (Date.now() - said > 45e3) { await say(); said = Date.now(); }
      const { jobs, done, refs } = await look();
      for (const j of jobs.sort((a, b) => a.id < b.id ? -1 : 1)) {
        const s = slots.find(p => !busy.has(p)); if (!s) break;
        if (busy.size && freemem() < 2.5 * 2 ** 30) break;   /* the computer is somebody's: with little memory left only one at a time */
        if (seen.has(j.id)) continue;
        seen.add(j.id); busy.set(s, j.id); work(j, s).finally(() => busy.delete(s));
      }
      /* What nobody has fetched for ten minutes, and whoever was here before. */
      const old = [...done.filter(d => Date.now() - parseInt(d.id) > 6e5).map(d => `done/${d.id}`), ...refs.map(([, r]) => r).filter(r => r.startsWith('alive/') && r !== `alive/${shown}` && Date.now() - parseInt(r.slice(6)) > STALE)];
      if (old.length) await gitLater(['push', '-q', 'origin', ...old.map(r => `:${HEADS}${r}`)], { cwd: root });
    } catch (e) { console.log(`  no line: ${String(e.stderr || e.message).trim().split('\n')[0]}`); await sleep(4000); }
  }
}

if (what === 'serve') await serve();
else if (what === 'run') process.exit(await run(rest).catch(e => { console.error(`far: ${e.message.split('\n')[0]}`); return 125; }));
else if (what === 'takes') process.exit(await takes(rest) ? 0 : 1);
else if (what === 'state') { const { alive, jobs, done } = await look(); console.log(alive ? `Somebody is there with ${alive.places} places. ${jobs.length} at work or waiting, ${done.length} answers.` : 'Nobody is there.'); }
else console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
