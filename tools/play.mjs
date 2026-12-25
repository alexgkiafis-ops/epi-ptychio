/* Plays the game as a player does, but fast: a minute of it takes a second or two.
     tools/turn.sh node tools/play.mjs <script.mjs> <folder for pictures> [options]
     tools/turn.sh node tools/play.mjs --do="await p.use('k04'); console.log(await p.read())" <folder>     without a file

   Options: --phone (two thumbs, 844x390)   --phone --size=390x844 (held upright)   --size=1280x720   --save=progress.json (start with it)
            --slow (one weak core, no graphics card, real time)   --seed=2 (other luck)   --limit=600 (seconds it may take, 300 if not told)
            --sharp (the picture as most players see it. Slower: without a graphics card it is four times the work)

   A script is `export default async p => { … }`. Copy one from tools/play/: yard.mjs (a first walk), tour.mjs (uses everything in
   any place), progress.mjs (what is remembered), demo.mjs (all of docs/engine.md on the test bench). Every word below is a promise: write `await` before each.
   Whatever happens is written down as it happens: lines, questions, messages, what the place reports, errors of the game.
   If a step fails, it says which one, why, and leaves stopped.png in the folder. The same script gives the same run every time,
   chance included. The keys, the mouse and the fingers are real, so what a player cannot do does not work here either.

   Where       begin()                   from the start screen into the yard, also with a progress. Straight on to where he was: click('.title .go')
               travel('k25/gate')        straight into a place, from anywhere (a player has to walk there). read() begins anew
               warp(x, z, yaw)           straight to a point of this place, for what has been tested already
   Walking     go(x, z, { near: .3 })    finds the way round things, jumps if there is no other. Fails with what stands in the way
                                         near: so near will do where nobody can stand right there. People step aside when they are walked against
                                         Ends early, and without an error, where the place takes the pigeon away (hero.fly, place or push):
                                         a plate that carries it off is go(x, z, { near: .2 }), with near smaller than the plate.
                                         → { place, x, y, z, moved }: where it stands now. moved: the same point if the place put it there, or null
                                         Into a way out it goes only if x, z is in it. Whoever ends up elsewhere on the way has failed
               use('lever')              walks up to a spot, turns to it, presses E
               walk(right, ahead, secs)  pushes the stick, −1 to 1 as the camera sees it, whatever is in front
               jump()   act()            act() is E, wherever you are: the next line, the spot in front of you
               still = true              from now on go() and use() leave the camera alone and walk as it looks (W A S D), as one does on
                                         a floor that is read from above. false: they turn to where they go
   Talking     read()                    until they have finished, or somebody asks. → [{ who, text }…], .ask = { who, text, options } or null
                                         What was said since the last read(), or since travel(). Older lines are in heard
                                         For a picture of somebody talking: use(…), wait(2), shot(…), and then read()
               choose(1)   choose('Ναι') an answer, counted from 1 or by a part of it        skip()   a scene that was seen before
   Camera      turn(right, down)         in degrees from where it looks       look(yaw, pitch)   0 south, 90 east, 180 north, 270 west
               aim(x, z, y)              turns until this point is in the middle
   Pressing    key('KeyR', secs)         taps it, or holds it so long. A phone presses the button that has the key written on it
               down('KeyR')  up('KeyR')  holds it over other steps      type('text')
               click(what)  drag(what, to)   what: a selector, a text on the screen, or [x, y] in pixels
   Time        wait(secs)                of the game, not yours       until('game.mem.open', 10)   some code of the page is true
   Looking     state()                   what a player knows: place, what is written and where (labels over things, written on things: % of the screen
                                         from the left and the top; size: how high the letters are, readable from 10), what is near, what the place remembers. console.log it, or use its fields
               shot('name')              a picture of the screen, with what it costs to draw. picture: of the last one, { calls, triangles, colours }. Fewer than 60 colours: the lens is in a wall
               run(code, …args)          a function or an expression in the page, where `game` is the game
               ok('label', true?, more)  a check that goes on when it fails (needs no await). A script with a failed one ends with 1
               heard                     every line so far          options    whatever stood on the command line
               goals                     every goal line so far, [{ at, text, want, why }…]: null where the game asked for nothing.
                                         The goal of the moment is state().goal: { text, mark: 'seen' | 'edge' | null, x, y }
   Progress    save('file.json')         into the folder     load('file.json')   instead of what is there, and starts the page again
               reload()                  leaves and comes back, to the start screen */
import { mkdir } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, serve } from './browser.mjs';
import { createPlayer } from './play/kit/player.mjs';
import { picture } from './play/kit/words.js';

const args = process.argv.slice(2), options = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [, k, v] = a.match(/^--([^=]+)=?([^]*)$/); return [k, v]; }));
const words = args.filter(a => !a.startsWith('--')), script = options.do === undefined ? words.shift() : null, folder = resolve(words[0] ?? '.');
if (!script && !options.do) { console.log('tools/turn.sh node tools/play.mjs <script.mjs> <folder> [--phone] [--size=390x844] [--save=progress.json] [--slow] [--seed=2]\nThe words of a script are at the top of tools/play.mjs, examples in tools/play/.'); process.exit(1); }
const phone = 'phone' in options, slow = 'slow' in options, [width, height] = (options.size ?? (phone ? '844x390' : '1280x720')).split('x').map(Number);

const began = Date.now(), Async = (async () => {}).constructor;
let site, chrome, p, code = 0;
async function finish() {
  await Promise.race([Promise.all([chrome?.close(), site?.close()]), new Promise(r => setTimeout(r, 5000))]);
  process.exit(code);
}
let over = false;
async function stopped(e) {
  if (over) return;
  over = true; code = 1;
  const step = e.step ?? p?.last, own = e.constructor.name === 'Stop';
  console.log(`\nSTOPPED${step ? ` at step ${step.n}, p.${step.name}(${step.args})${step.where ? ` in line ${step.where} of ${script ? basename(script) : 'the script'}` : ''}` : ''}\n${own ? e.message : e.stack ?? e}`);
  if (p) {
    try {
      await p.diary();
      const file = join(folder, 'stopped.png');
      await p.page.run('play.paint()'); await p.page.shot(file);
      console.log(`\n${picture(await p.page.run('play.look()'))}\n  picture  ${file}`);
    } catch (e) { console.log(`(no picture: ${e.message})`); }
  }
  await finish();
}
process.on('unhandledRejection', stopped);

try {
  await mkdir(folder, { recursive: true });
  const play = script ? (await import(pathToFileURL(resolve(script)))).default : new Async('p', options.do);
  if (typeof play !== 'function') throw new Error(`${script} has no «export default async p => { … }»`);
  site = await serve();
  /* A weak computer: one core, two threads, no graphics card (docs/tech.md). Several at once take different ones. */
  const core = 2 * (process.pid % 3);
  chrome = await launch({ width, height, phone, lines: 'sharp' in options ? 'sharp' : slow ? null : 'normal', ...(slow && { gpu: false, cores: `${core},${core + 1}` }) });
  p = await createPlayer(chrome, site.url, { folder, phone, slow, seed: +(options.seed ?? 1), options: { ...options, script: script && basename(script) } });
  if (options.save) await p.load(options.save);
  const limit = +(options.limit ?? 300), late = setTimeout(() => stopped(new Error(`The script did not end in ${limit} s. A longer one needs --limit=${2 * limit}`)), limit * 1000);
  await play(p);
  clearTimeout(late);
  if (p.busy) throw new Error(`The script ended before p.${p.busy.name} did: an await is missing`);
  const { errors, bad } = p.faults;
  if (errors || bad) code = 1;
  const used = chrome.peak();
  console.log(`\n${bad ? `${bad} FAILED. ` : ''}${errors ? `The game threw ${errors} errors. ` : ''}Done in ${((Date.now() - began) / 1000).toFixed(1)} s${used ? `, ${used} MB` : ''}.`);
  await finish();
} catch (e) { await stopped(e); }
