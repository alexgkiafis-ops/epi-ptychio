export const meta = {
  name: 'mountain-frame-and-papers',
  description: 'The Mountain: the frame of the flow with all its words and goals, and the two exam papers with the notebook page',
  phases: [
    { title: 'Build', detail: 'the frame (index, play, lines) and the papers' },
    { title: 'Breakers', detail: 'somebody who did not build it tries to break it, and mends it' },
  ],
}

const ROOT = 'C:/Users/alexg/study_project', NOTES = `${ROOT}/notes/mountain`, W = n => `${ROOT}/.claude/worktrees/${n}`, PICS = 'C:/Users/alexg/AppData/Local/Temp/claude/s/025195541769/scratchpad'
const COMMON = n => `You are one of many hands who build a game tonight. The game: a 3D adventure in the browser, in the style of an old RPG, that teaches the course «Θεωρία Υπολογισμού» so that students pass the exam. All words in the game are Greek. The code and its comments are English.
The region is the Mountain («το Βουνό», k25/mountain): question 2 of the exam, context-free grammars, stack machines, closure. One picture holds it together: a stone bridge is a word that is built from both banks towards the middle.

YOUR COPY of the project is ${W(n)} (branch laptop/${n}, a git worktree). Work only there: start every shell command with cd "${W(n)}" and use full paths under it for reading and writing files. ${ROOT} itself belongs to somebody else. The folder ${NOTES} holds notes that are not in git: read them by their full path, do not change them.
READ FIRST ${NOTES}/contract.md completely: decisions, measures, who owns which file, the names that one file gives to another, how to work. Then docs/standards.md (what the user wants).
THE SCRIPT is being written anew at this moment by one hand on branch laptop/script: git fetch && git show origin/laptop/script:docs/script-mountain.md (and docs/places/mountain.md there). Look again whenever you reach the words. What it says is said in the game word for word.
Desk, the other computer, finishes the region before this one, the plain («Κάμπος»), on branch origin/desk/plain: git show origin/desk/plain:<path>. It is the pattern for everything here. It is a snapshot and does not build by itself (src/courses/k25/sofar.js is missing there). If you need a file of it that is not on master (src/game/walks.js, src/ui/answer.js with answer.css, plain/train.js, …), bring it unchanged into your copy in ONE commit of its own called «Borrowed from desk/plain: …», because that commit is dropped as soon as desk has it on master. Never change files that belong to desk (land/many.js, land/country.js, land/far/, plain/, coast/, class/, sheets/, src/engine/, src/ui/, src/people/, src/game/): say in your report what they would need.
This is Windows 11 with Git Bash. Python is called py. Heavy commands: bash tools/cap.sh 2G npm test. Browsers only through bash tools/turn.sh (two places for many hands: prepare well, do several things in one run). Pictures into ${PICS}/${n}/, looked at as sheets (py -I tools/sheet.py sheet.png a.png b.png …, up to six), at most 20. The computers hang on a phone with little data: no downloads, no npm install.
Commit often with clear English sentences as the log of this repo has them, each message ending with the line
Co-Authored-By: Claude Code <noreply@anthropic.com>
and push to origin laptop/${n} at every state that works: this computer may stop without warning. Never push to master, never force. Commit only the files that are yours. Do not ask anybody anything: decide, and write down what you decided. Your last text is read by the orchestrator, not by the user.`

const REPORT = { type: 'object', required: ['commit', 'summary', 'forOthers'], properties: {
  commit: { type: 'string', description: 'the last commit that is pushed' },
  summary: { type: 'string', description: 'what is there now, what is tested and what is not, in at most 250 words' },
  forOthers: { type: 'array', items: { type: 'string' }, description: 'what the other hands must know: names that differ from the contract, what somebody else has to do, each one sentence' },
} }

const PARTS = [
  { id: 'flow', what: `YOU BUILD THE FRAME OF THE FLOW: src/courses/k25/mountain/index.js, play.js, lines.js, three station files as stubs (station.js, arch.js, cable.js), test/mountain.test.js, a new test/script-mountain.test.js, and the skeleton of tools/play/mountain.mjs. The old flow (lifts, well, lanterns) goes completely. Three others will write the three stations against your frame in about an hour, at the same time, each in one file: your head comments are their contract, so make them exact.
Pattern: origin/desk/plain, files plain/index.js (the frame: its head comment describes stations, ctx, tell, act, exam, people, view …), plain/play.js, plain/lines.js, plain/signal.js (a station), test/plain.test.js, test/script-plain.test.js, tools/play/plain.mjs. Take over what is general, word for word where it fits: the two regions should feel and read the same. What is only about the plain stays out.
- index.js: the place, the people (grandma, the driver, Δέσπω, Σταύρος, Μήτσος, Ελευθερία; the six workers come from room.folk and get their words from lines.js), who speaks, whose turn it is, goals with θέλουμε and γιατί, memory, talk that waits for E while he walks on, papers beside the machine, pictures for a few seconds, arrival with the train of the plain (without a film: he gets off the bench, the camera is his), the way out with the cable car, benches and books, what the barriers answer (on.insist: ravine, gap, lift, crank, wall, gate, cabin: each its one thought), what one looks at («Αν κοιτάξεις»). As long as the plateau is not open he falls asleep on the way up and wakes in class (docs/script-mountain.md, «Η καμπίνα»; how the plain does it).
- Stations and their order: station.js createPile (the wagonette, the drawing, three sacks, the letter for Δέσπω) · arch.js createGround (stones on the ground), createCrane (board and crane, three steps: pairs, middle, pieces), createCrossing (over his own word, and the paper of Σταύρος) · cable.js createRope (hang first), createRule (which rows are right), createBoth (both lamps, the paper of Ελευθερία, the cabin). Choose other cuts if the script asks for them.
- play.js: without a picture, plain data and arithmetic. mem only grows and everything follows from it. turn(mem), GOALS for every state, what is remembered (docs/places/mountain.md, chapter 4, «mem», brought in line with the script), what is left out later or done early. shared.lit.bridge and shared.lit.cable are set here.
- lines.js: every word of the script, in pieces named after the station, with the row names of the tables as keys (L.CRANE.pairs.noMate …). test/script-mountain.test.js compares both directions: what the code says stands in the script, and what stands in the script is in the code. When the last hand of the script changes a word, this test must tell which one.
- test/mountain.test.js: every state of mem that can be reached has a goal with want and why, at most 14 words in a line, at most 45 before he does something, everybody has something to say in every state. What the old test covered and is gone, goes.
- The stubs already let one walk from the train to the cabin: a station without a hand is passed with a debug key or by itself, so that the frame can be tried alone with tools/play/mountain.mjs --from=….
- The pieces of the place are being built on branches laptop/land, bridge, yard, deck, life: their names are in the contract. Write against the contract and be patient with what is not there yet (room.x?.()). Merge laptop/land when it has the new land.
- What depends on the old play.js elsewhere in the project (LAMPS and practice, places.js, class/seats.js, content/talk.js, land-mountain, tests): find it (grep), keep it working, and say in forOthers what desk has to change in files of theirs (dreams in class, awards, the line of grandma in the yard).` },
  { id: 'papers', what: `YOU BUILD THE PAPERS: src/courses/k25/mountain/papers.js and a new test/mountain-papers.test.js. Two true exam questions of June 2026 that he fills in right after he has done the same with his hands: JUN26_2A (the paper of Σταύρος, 15 points: a grammar for {a^ib^jc^k | j = i + k} with the reason why it is right) and JUN26_2B (the paper of Ελευθερία, 10 points: words of a context-free language with an a in the third place from the end), as docs/script-mountain.md has them: every pencil note, every gap, every wrong choice with what is said about it. And the page of the notebook «Τα γεφύρια της εξέτασης» of the same script.
Pattern: origin/desk/plain: plain/papers.js, test/plain-papers.test.js, src/ui/answer.js (gaps, { beside: true }), sheets/list.js; and what the mountain has today: mountain/papers.js, sheets/grammar.js, sheets/closure.js, test/answer.test.js, src/ui/marking.js. Everything with gaps (ask: 'gap'), and the finished answer stays whole on the paper in ink, so that one reads the full solution as the exam wants it, and finds it again in «Πρόοδος».
- The words of question and solution are ours, no picture of the exam. docs/material.md, docs/book.md and docs/places/hall.md tell what the graders look for.
- Check with src/theory in the test: the finished grammar makes exactly the language (up to 9 letters), every wrong choice really is wrong and for the reason that is said, with the word that is named.
- The notebook («σκονάκι»): find out how a page gets there today (grep: sheet.js, pages.js, sofar, notes) and make this one: five or eight small drawings of bridges as the script lists them, each with its rules under it, clear enough to learn from the night before the exam. The drawings are small lines and arcs of stones with letters, made by a function, in the style of the paper. If that needs a change in files of desk, build it as a module of your own in mountain/ and say what has to be hooked in where.
- Look at both papers and at the page in the browser, at 1280x720 and on a phone (--phone): the machine stays visible beside the paper, nothing is cut off, every button can be hit.
The script changes while you work: at the end compare every word with origin/laptop/script once more.` },
]
return await pipeline(PARTS,
  p => agent(`${COMMON(p.id)}

${p.what}

Finish with npm test green, committed and pushed.`, { label: `build: ${p.id}`, phase: 'Build', schema: REPORT }),
  (built, p) => built && agent(`${COMMON(p.id)}

You did NOT build this, and you do not trust it. Somebody else has just finished it in this copy:
${JSON.stringify(built)}
What it was to be:
${p.what}

Bring it in line with the script as it stands now on origin/laptop/script, word for word. Then try to break it: what a tired, clumsy or curious player would do, somebody who leaves in the middle and comes back, who runs ahead, who does everything twice, who reloads at the worst moment, who reads nothing; a contract in a head comment that is not true of the code; tests that test nothing; for the frame: whether three people who have never seen it could write their stations against its head comments alone (try it: write a tiny station in your scratch folder, and see what is missing or unclear). Mend what you found, in the same files, with a test for each thing. Leave alone what is good. Finish with npm test green, committed and pushed. In the report say what was broken.`, { label: `break: ${p.id}`, phase: 'Breakers', schema: REPORT }).then(r => ({ id: p.id, built, mended: r })))