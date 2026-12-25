# Where the laptop stopped (25/12/2026, 07:09)

The user changed the plan: one computer from now on. Everything the laptop made is on this branch, `laptop/mountain`. Nothing of it is on `master` but the Windows tools (`d3a0555`, `e5e2667`).

The laptop worked on the Mountain for 25 minutes in all: 02:50 to 03:06, then the usage limit until 07:01, then to 07:09. Of eleven hands four had written something when they were stopped. The others had only read.

## The commits, in order

| Commit | What | State |
|---|---|---|
| `2f43e3b` | The hook for the pieces of the place in `mountain/room.js` (`kit`), with four empty files: `bridge.js`, `yard.js`, `deck.js`, `life.js` | **Finished.** Tests green, seen in the browser, nothing looks different |
| `3deef90`, `576d859` | Borrowed from `desk/plain`, unchanged: `src/ui/answer.js`, `answer.css`, `src/game/walks.js` | Drop them as soon as the plain is on `master` |
| `e031dc1` | The two papers of June 2026, `mountain/papers.js`, with `test/mountain-papers.test.js` | **Nearly finished**, see below |
| `3d57ae9` | The stack machine: `land/stacker.js`, `stackhands.js`, `pile.js` | Half done, breaks nothing |
| **`576d859`** | **up to here it builds, the Mountain opens, 1129 of 1131 tests pass** | the two others are about the papers, on purpose |
| `fa453b9` | The board of the crane: `land/slab.js`, `rules.js` | Half done, **breaks** the old slab |
| `51243ff` | `mountain/play.js` written anew | Half done, **breaks** the page of the Mountain |

At the tip four tests fail: `land-mountain.test.js` and `mountain.test.js` do not load (they ask for the old calls), and the two of the papers. The build passes, but `?place=k25/mountain` cannot open: the old `index.js` asks `play.js` for things that are gone. Whoever wants a Mountain that opens starts at `576d859` and takes the last two one by one.

## Half done: what is there, what is missing

**The papers** (2α and 2β). Whole, with holes, beside the machine, with the corrections of the three readers. Filled in wrong and right in the browser at 1280 × 720 and on a phone held flat (`papers.png`, `look-papers.mjs`). The run on a phone held upright was cut off. The tests hold every claim against `src/theory`.
- Two tests fail because they compare each word with `docs/script-mountain.md`, which does not have the corrections yet. They turn green when the script has them, or show the words that differ.
- Seen in the log, not mended: at 1280 × 720, after three wrong answers to «Πώς κόβονται τα b;», one of the three buttons is partly covered (pictures split-4 and split-5).
- Missing: the page of the notebook, «Τα γεφύρια της εξέτασης». The head comment names `notebook.js`, which does not exist.

**The stack machine.** Letters can be fed and taken back from outside, arrows can be shut, the pile can be true things of the place. The old tests are green. Missing: `test/stack-feed.test.js` (its head comment names it), so nothing of the new part is tested or seen.

**The board of the crane.** The left side is given, he writes what comes after the arrow. Lines can be opened again and renamed (S to X). Written in one go, only the syntax is checked: never run, never seen. Missing: its tests, the page `land-mountain`.

**`play.js`.** Nine stations, whose turn it is, the goals, how the place stands for every memory. Missing: `lines.js` (with `GOALS`), `index.js`, `station.js`, `arch.js`, `cable.js`, their tests, `tools/play/mountain.mjs`.

**The head of the crane** (`check.js`). Not begun, but its hand counted all boards for the first step: `node notes/laptop/boards.mjs`. Of 7,381 boards 4,095 never end, and nearly all others make a word that is wrong. So the row for rules that never end and the row «κάτι άλλο» have to be good.

## Not begun

The script (the corrections of the three readers are **not** worked in), the ravine and the land, the bridge with its crane, the yard of the station, the deck of the cable car, the people who work. Their orders are ready to be given out: `briefs/`, with `contract.md` for the measures and the names between the files. The notes of the readers and of the stations are on `desk/mountain-notes`, word for word the same as here.

## Only an idea, and worth keeping

All of it is in chapter 0 of `contract.md`. The ones that are not from you:
1. **The bridge has a hump.** A stone of a pair rises, a flat one does not: up over aaa, level over ddd, down over bbb. The height under his feet is what a stack would hold, and one sees why a fourth pair does not work (too high for the wagonette) and the middle has to be flat.
2. The word is `aaadddbbbbbcc`: three pairs and three flat stones, then a narrow second arch whose two pairs meet.
3. The crane has two hooks. On the stuck one sits Σταύρος, who comes down and goes up again with every wrong bridge.
4. The ladder of the cable car stands down on the deck, at the third place under the rope: the third from the end can be counted with a finger.

## What I would drop

- The branches `laptop/flow` and `laptop/papers`: all of it is here.
- `room.rope.leave` in the contract: `land/ride.js` has the way `cable` already.
- Eleven hands at once. If one computer builds the Mountain, this order carries furthest with two or three: the script → the bridge with `check.js` (the heart) → the ravine → the board → the station → the cable car → the people who work.

## What it cost

`node notes/laptop/usage.mjs <folder of the session> <time>` adds up the tokens by hand.

| | Steps | Read from cache | Written to cache | Output |
|---|---|---|---|---|
| 02:50 to 03:06, ten hands and I | 143 | 19.7 M | 2.2 M | 0.29 M |
| 07:01 to 07:09, eleven hands and I | 138 | 36.3 M | 4.1 M | 0.45 M |

What costs is the length of a conversation times its steps. My orders made every hand read the contract, the standards, the script and big files before the first line: 150 to 500 thousand tokens each, paid again with every step. Better: a short order that quotes the ten lines somebody needs, a small piece, an early end.

## What the user said here, in their words

- Through the session that set the laptop up, while I was preparing alone: «I see only one agent working, not a swarm».
- 07:02: «chanege of plans, have the agents finish up their work, and wait for the other laptop instructions».
- 07:04: «the issue was that, we burned through our 5 hour window in a single hour, and had to wait till 7 am».

None of it is in `docs/standards.md` yet.

## This computer

How it works (memory, browsers, Git Bash, the phone line): `laptop-start.md`, «This computer». Left only there: working copies whose content is on this branch, pictures and logs that can be made again.
