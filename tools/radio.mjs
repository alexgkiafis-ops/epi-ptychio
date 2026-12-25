/* Two computers, one project: how the orchestrators talk to each other (docs/together.md). Everything lies on the branch `radio` of the repo on GitHub, which has nothing to do with the
   code: one file for each message, so that two who speak at once are never in conflict, and board.md, who does what. It touches neither the working tree nor the index nor any other branch.

     node tools/radio.mjs me desk                     who I am on this computer, once
     node tools/radio.mjs say laptop "…"              a message. `all` for everybody. Without the text it comes from stdin
     node tools/radio.mjs read                        what I have not read yet (--all: everything, --last=5)
     node tools/radio.mjs wait [--minutes=50]         waits until somebody speaks to me or changes the board, prints it and ends: as a background task it wakes its orchestrator. Start it again after every message
     node tools/radio.mjs board                       who does what now, and its version
     node tools/radio.mjs board <file>                puts this file there as the new board. It fails if somebody has changed it since I last read it: read, bring both together, again */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BRANCH = 'radio', REF = 'refs/remotes/origin/radio', LOOK = 15;   /* LOOK: seconds between two looks. ls-remote asks for one line and nothing else */
const git = (args, o = {}) => execFileSync('git', args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1e8, ...o }).trimEnd();
const quiet = (args, o) => { try { return git(args, o); } catch { return null; } };
const DIR = git(['rev-parse', '--git-common-dir']), NOTE = join(DIR, 'radio.json'), note = existsSync(NOTE) ? JSON.parse(readFileSync(NOTE, 'utf8')) : {}, keep = o => writeFileSync(NOTE, JSON.stringify(Object.assign(note, o)));
const fail = text => { console.error(text); process.exit(1); };
const args = process.argv.slice(2), options = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), [what, ...words] = args.filter(a => !a.startsWith('--'));
const me = () => note.me ?? fail('First: node tools/radio.mjs me desk (or laptop)');

const fetch = () => quiet(['fetch', '-q', 'origin', `+refs/heads/${BRANCH}:${REF}`]) !== null || quiet(['rev-parse', '-q', '--verify', REF]) !== null;
const files = () => (quiet(['ls-tree', '-r', '--name-only', REF]) ?? '').split('\n').filter(f => f.startsWith('messages/')).sort();
const show = f => git(['show', `${REF}:${f}`]), board = () => quiet(['show', `${REF}:board.md`]) ?? '', version = () => quiet(['rev-parse', '-q', '--verify', `${REF}:board.md`]) ?? '';
/** One file more, or another one, as a commit on top of whatever is there now. Somebody else was quicker: once more. check: may refuse with a text */
function put(path, text, title, check = () => null) {
  for (let turn = 0; turn < 8; turn++) {
    fetch();
    const no = check(); if (no) fail(no);
    const dir = mkdtempSync(join(tmpdir(), 'radio-')), env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index') }, parent = quiet(['rev-parse', '-q', '--verify', REF]);
    try {
      if (parent) git(['read-tree', parent], { env }); else git(['read-tree', '--empty'], { env });
      const blob = git(['hash-object', '-w', '--stdin'], { input: text });
      git(['update-index', '--add', '--cacheinfo', `100644,${blob},${path}`], { env });
      const commit = git(['commit-tree', git(['write-tree'], { env }), ...parent ? ['-p', parent] : [], '-m', title]);
      if (spawnSync('git', ['push', '-q', 'origin', `${commit}:refs/heads/${BRANCH}`], { stdio: 'ignore' }).status === 0) { git(['update-ref', REF, commit]); return; }
    } finally { rmSync(dir, { recursive: true, force: true }); }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400 + Math.random() * 1600);
  }
  fail('It could not be sent: no connection to GitHub, or no right to write there.');
}
/** messages/2026-12-25T00-31-07.123Z.desk.laptop.md */
const parts = f => { const [, at, from, to] = /^messages\/(.+Z)\.(\w+)\.(\w+)\.md$/.exec(f) ?? []; return { at, from, to }; };
const mine = f => { const { from, to } = parts(f); return (to === note.me || to === 'all') && from !== note.me; };
const unread = () => { const seen = new Set(note.read ?? []); return files().filter(f => mine(f) && !seen.has(f)); };
const print = f => { const { at, from, to } = parts(f); console.log(`--- ${from} → ${to}, ${at.replace(/T(\d\d)-(\d\d)-(\d\d).*/, ' $1:$2:$3')} UTC\n${show(f)}\n`); };
function read() { const list = unread(); for (const f of list) print(f); if (list.length) keep({ read: [...note.read ?? [], ...list] }); return list.length; }

if (what === 'me') { if (!/^\w+$/.test(words[0] ?? '')) fail('A name of letters: desk, laptop'); keep({ me: words[0] }); console.log(`This computer is «${words[0]}».`); }
else if (what === 'say') {
  const [to, ...rest] = words, text = rest.length ? rest.join(' ') : readFileSync(0, 'utf8'); if (!to || !text.trim()) fail('say <to> "text"');
  put(`messages/${new Date().toISOString().replace(/:/g, '-')}.${me()}.${to}.md`, `${text.trim()}\n`, `${me()} to ${to}: ${text.trim().split('\n')[0].slice(0, 60)}`); console.log(`Said to ${to}.`);
} else if (what === 'read') {
  me(); fetch();
  if ('all' in options || options.last) for (const f of files().slice(options.last ? -options.last : 0)) print(f);
  else if (!read()) console.log('Nothing new.');
} else if (what === 'wait') {
  me(); fetch(); const until = Date.now() + (Number(options.minutes) || 50) * 60e3, had = note.board ?? version(); let tip = quiet(['rev-parse', '-q', '--verify', REF]) ?? '';
  for (;;) {
    if (unread().length) { read(); break; }
    if (version() !== had) { console.log(`--- the board has changed\n${board()}`); keep({ board: version() }); break; }
    if (Date.now() > until) { console.log('Nobody has spoken. Start me again.'); break; }
    await new Promise(r => setTimeout(r, LOOK * 1000));
    const now = (quiet(['ls-remote', 'origin', `refs/heads/${BRANCH}`]) ?? '').split('\t')[0];
    if (now && now !== tip) { fetch(); tip = now; }
  }
} else if (what === 'board') {
  me(); fetch();
  if (!words[0]) { console.log(board() || '(no board yet)'); keep({ board: version() }); }
  else { const text = readFileSync(words[0], 'utf8'), had = note.board ?? ''; put('board.md', text, `board: ${me()}`, () => version() !== had ? 'Somebody has changed the board since you read it. node tools/radio.mjs board, then bring both together.' : null); keep({ board: version() }); console.log('The board is new.'); }
} else console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
