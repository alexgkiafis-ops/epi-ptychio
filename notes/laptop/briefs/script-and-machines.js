export const meta = {
  name: 'mountain-script-and-machines',
  description: 'The Mountain: one hand writes the script anew, three readers test it, and three hands build the machines without pictures',
  phases: [
    { title: 'Script', detail: 'one hand (Fable) works in 175 lines and 32 holes', model: 'fable' },
    { title: 'Readers', detail: 'an ear, an examiner, a player with gaps' },
    { title: 'Last hand', detail: 'the script after the readers', model: 'fable' },
    { title: 'Machines', detail: 'the rules of the crane, its board, the stack machine from outside' },
    { title: 'Breakers', detail: 'somebody who did not build it tries to break it, and mends it' },
  ],
}

const ROOT = 'C:/Users/alexg/study_project', NOTES = `${ROOT}/notes/mountain`, W = n => `${ROOT}/.claude/worktrees/${n}`
const COMMON = n => `You are one of many hands who build a game tonight. The game: a 3D adventure in the browser, in the style of an old RPG, that teaches the course «Θεωρία Υπολογισμού» so that students pass the exam. All words in the game are Greek. The code and its comments are English.
The region is the Mountain («το Βουνό», k25/mountain): question 2 of the exam, context-free grammars, stack machines, closure. One picture holds it together: a stone bridge is a word that is built from both banks towards the middle.

YOUR COPY of the project is ${W(n)} (branch laptop/${n}, a git worktree). Work only there: start every shell command with cd "${W(n)}" and use full paths under it for reading and writing files. ${ROOT} itself belongs to somebody else. The folder ${NOTES} holds notes that are not in git: read them by their full path, do not change them.
This is Windows 11 with Git Bash. Python is called py. Heavy commands: bash tools/cap.sh 2G npm test. No browser unless you are told so.
Commit often with clear English sentences as the log of this repo has them (git log), each message ending with the line
Co-Authored-By: Claude Code <noreply@anthropic.com>
and push to origin laptop/${n} at every state that works: this computer may stop without warning. Never push to master, never force. Commit only the files that are yours.
What the user wants most: docs/standards.md. Few steps with much thinking and writing in each. Do not ask anybody anything: decide, and write down what you decided. Your last text is read by the orchestrator, not by the user.`

const DESK = `Decisions of the other orchestrator (desk), who has the last word on the plan:
(a) the crane builds from S alone every time he pulls the lever, so each wrong rule shows its own bridge, and the S and the stones on the ground happen the same way: S goes away and a, S, b come in its place.
(b) S keeps one meaning; when the bridge becomes two pieces somebody says so before the letter changes.
(c) The gap in the middle takes three flat stones, so D → dd and D → dDd leave one open.
(d) At the cable car he hangs weights FIRST, sees what goes wrong, and only then writes the expression for the ladder; the ladder stands in one place.
(e) One moment that says: every regular language is context-free too, and a grammar and a stack machine can do the same (50 points of question 2 rest on that).
(f) No way round without a word: the gap, the two lifts, the crank.
Keep the walk over his own word: all three readers call it the best minute.
A villain (the director of the Tower, who had the arrows taken out of all machines) comes into the story in docs/spine.md, about an hour from now, with one or two scenes and a few signs here. Do not invent him, do not mention him: machines, bridge and the chain of reasons stay as they are.`

const REPORT = { type: 'object', required: ['commit', 'summary', 'forOthers'], properties: {
  commit: { type: 'string', description: 'the last commit that is pushed' },
  summary: { type: 'string', description: 'what is there now, what is tested and what is not, in at most 250 words' },
  forOthers: { type: 'array', items: { type: 'string' }, description: 'what the other hands must know: names that differ from the contract, things that somebody else has to do, each one sentence' },
} }
const FINDINGS = { type: 'object', required: ['holds', 'findings'], properties: {
  holds: { type: 'string', description: 'what is good and must not be touched, at most 60 words' },
  findings: { type: 'array', items: { type: 'object', required: ['where', 'what', 'repair', 'weight'], properties: { where: { type: 'string', description: 'the heading and the first words of the line' }, what: { type: 'string' }, repair: { type: 'string', description: 'the exact replacement, in Greek if it is said in the game' }, weight: { type: 'string', enum: ['must', 'better'] } } } } } }

/* ---------- the script ---------- */
const script = async () => {
  const hand = await agent(`${COMMON('script')}

YOU ARE THE ONE HAND of the script. Everything that is said on the Mountain is written by you, so that it sounds as if one person had written it. Your files: docs/script-mountain.md and docs/places/mountain.md. Nobody else touches them.

READ, in this order and completely:
1. docs/standards.md, and docs/script.md from its beginning to the first «---» (the six rules for lines, and what is true in this world).
2. docs/script-mountain.md and docs/places/mountain.md as they stand.
3. ${NOTES}/contract.md: chapter 0 holds decisions that stand (hump of the bridge, two hooks, three places under the rope, …), the rest is what the builders are building at this moment.
4. ${NOTES}/readers.md: three readers of the script: 175 lines with exact replacements, 32 holes.
5. ${NOTES}/stations.md, chapters 4, 6 and 7: what question 2 asks, and every likely wrong grammar.
6. docs/script-plain.md, from the telegraph to its end: the region before this one. Its signs, people and names go on here. In docs/rules.md what is said about teaching, in docs/world.md what is said about the Mountain and its people (search for «Βουνό», «Δέσπω», «Μήτσος»).

${DESK}

YOUR WORK: rewrite both documents so that all of this is worked in. One decision for each place, never two versions, never an option, no notes to yourself. Where two readers contradict each other or the decisions above, choose what is better for somebody who knows nothing yet and has fun. Take a replacement of a reader only when it is better than the line, and write a better one when you can: you are the writer.
- The lines: at once clear, everyday words, what somebody would really say there. No wisdom, no wink, no metaphor, nothing that sounds clever and means nothing. At most 14 words for a line, at most 45 before he does something. Whoever speaks stands there and is seen. Greek without a fault.
- Every goal has what, «θέλουμε» and «γιατί», and he has seen the reason before he is asked. No moment without a goal. No talk of more than 45 words without his hands in between.
- Every likely mistake has its line, and what the line says is true of the picture that he sees at that moment (the crane builds from S alone). A last row for everything else, with the shortest wrong word filled in. Give every row of every table a short English name in a column of its own (for example noStop, noMate, beside, one, lean, turned, twoByTwo, onlyHere, empty, noPair, other), because the code asks for the line by that name.
- First see, then hear why, then write: at the rope as well as at the bridge. Learning goes smoothly, one new sign at a time, and every sign (ε, →, |, ∩, S, D, X, Y, «γραμματική», «χωρίς συμφραζόμενα») is said by somebody before it is needed.
- He should want to go on: people with a trouble of their own, something that moves, now and then something to laugh about that comes out of the situation by itself (Σταύρος on his stone, stones that fall into the water).
- Everybody one sees has something to say, always, at whatever moment of the story: also the six workers (hammer, barrow, carrier, donkey, cauldron, rope), with a second line once the bridge stands.
- Keep the form of docs/script-mountain.md (headings, tables, «quotes», > lines), because a test compares it word for word with what the code says.
- docs/places/mountain.md: chapters 1 to 5 as they are now meant, in Greek, short, with the measures and the names of ${NOTES}/contract.md, and a new short chapter «Βιβλία»: where the three books lie.
- What you claim about languages and grammars you check with src/theory (a small node script in your scratch folder ${NOTES.replace('/notes/mountain', '')}/.claude/worktrees/script/.scratch, never committed).
When you have finished, read the whole script once more from the first line to the last as a student with gaps who has never seen it. Wherever he would ask «γιατί;» or «τι εννοεί;», repair it.
docs/script-plain.md belongs to desk: put the two new lines for the ride to the Mountain into your report (forOthers), word for word. Put there also whatever the builders must do differently from ${NOTES}/contract.md because of the script.
Commit and push after each of the big parts, so that others can read along.`, { label: 'script: the hand', phase: 'Script', model: 'fable', schema: REPORT })

  const readers = [
    ['ear', `You are a GREEK EAR: a student of twenty who has a good ear and no patience. Read every line of docs/script-mountain.md aloud in your head. You look for: what nobody would say like that; what one has to read twice; words that are too learned, too childish or translated from English; what wants to be clever and is only strange («κριντζ»); two names for one thing, one name for two; wrong Greek, wrong accents, wrong cases; speech that does not fit the person; a joke that does not come out of the situation. The user hates exactly this: «Νομίζεις λέει κάτι έξυπνο, αλλά απλά λέει κάτι περίεργο και πρέπει να σκεφτείς τι καν εννοεί».`],
    ['examiner', `You are an EXAMINER of the course. Everything that is said about grammars, languages, stack machines and closure in docs/script-mountain.md has to be true, and what Δέσπω says about a wrong rule has to be true of the picture that the crane makes from S alone. Check every row of every table with src/theory (node scripts in ${W('script')}/.scratch, never committed): which language the rules make, which word is the shortest wrong one, what is built. Check both papers, every right and every wrong choice. Look for likely mistakes that have no row, for a sign that is used before anybody explained it, and for what question 2 needs (see ${NOTES}/stations.md, chapter 4) and nobody says.`],
    ['player', `You are a PLAYER WITH GAPS: you never understood grammars, you have not opened the slides, you are tired and you like games. Play docs/script-mountain.md in your head from the train to the cabin, together with docs/places/mountain.md for what you see. At every step write down for yourself: what do I see, what do they want from me, why, what do I do with my hands, what have I learned. You look for: a step without a reason that you have seen; a moment without a goal; too much talk before your hands move; two new things at once; a way round that nobody answers; a mistake you would make and nobody has a line for; a stretch where nothing happens or that is boring; people who have nothing to say when you come back to them.`],
  ]
  const read = await parallel(readers.map(([id, who]) => () => agent(`${COMMON('script')}
You only READ: change nothing, commit nothing.
${who}
The script was just written anew after a first round of readers (${NOTES}/readers.md, look something up there only if you must). The decisions in chapter 0 of ${NOTES}/contract.md stand. docs/standards.md says what the user wants.
Report at most 30 findings, the heaviest first, each with an exact replacement that is ready to be pasted. Only what really is a fault: where it is good, say so in «holds» and leave it alone.`, { label: `reader: ${id}`, phase: 'Readers', schema: FINDINGS }).then(r => r && ({ id, ...r }))))

  const last = await agent(`${COMMON('script')}

YOU ARE THE ONE HAND of the script: docs/script-mountain.md and docs/places/mountain.md are yours alone. You have written them an hour ago, and three readers have read them since. Read docs/standards.md, the head of docs/script.md up to its first «---», chapter 0 of ${NOTES}/contract.md, and then both documents completely.
Then work in what the readers found. Take what makes it better, write it better still where you can, leave what is a matter of taste, and never let two versions stand. At most 14 words for a line, at most 45 before he does something. Keep the names of the rows in the tables: the code asks for the lines by them.
What the readers found:
${JSON.stringify(read.filter(Boolean))}
At the end read the whole script once more in one go and repair what does not flow. Commit and push. In the report say in «summary» what you changed and what you left and why, and in «forOthers» what the builders of the place, the machines, the papers and the flow must know, and the two new lines for the ride in docs/script-plain.md word for word.`, { label: 'script: last hand', phase: 'Last hand', model: 'fable', schema: REPORT })
  return { hand, readers: read.filter(Boolean).map(r => ({ id: r.id, holds: r.holds, n: r.findings.length })), last }
}

/* ---------- the machines ---------- */
const MACHINES = [
  { id: 'check', build: `YOU BUILD the head of the crane: src/courses/k25/mountain/check.js and test/mountain-check.test.js (new files). No picture, no words: it says which rule is wrong, by the name of a row, and what the crane builds out of the rules. Its contract is «check» in chapter 3 of ${NOTES}/contract.md, with chapter 0 for what the bridge is. Read also: ${NOTES}/stations.md chapter 7 (every likely wrong grammar), ${NOTES}/readers.md from line 286 to 412 (the examiner: 1,544 of 3,240 boards had no row), the tables in docs/script-mountain.md (they are being rewritten at this moment on branch laptop/script: look at origin/laptop/script again before you finish and take over the names of its rows), src/theory/grammar.js and regex.js (use them, do not write a second theory), and check() in src/courses/k25/mountain/play.js, which it replaces.
What it has to be:
- judge(rules, stage) knows ALL boards that he can write with the buttons of that step, not only the likely ones. For every board: is it right, else which row, which shortest word shows it (one that is made and must not be, or one that is missing), and the full plan for the crane from S alone up to the moment where one sees what is wrong. The crane fills the opening as far as it goes: three pairs in the first arch (a fourth is «over»), three flat stones, two pairs in the second arch. If the rules are right the plan is the true derivation of aaabbb (stage pairs), aaadddbbb (middle), aaadddbbbbbcc (pieces).
- What the row says must be true of what the plan shows. Write that as a test over all boards of two lines with up to four signs in stage pairs (all 3,240, or more), and over a large part of the others: nobody hears «έπεσε» about a bridge that stands, no plan is empty, none is endless, places stay inside the opening unless «over», no two stones on one place.
- Rules that never end, a sign without a rule, a line that is still empty, two equal lines, rules that make the right words in another way (S → aSb | ab makes no empty word: the script says what happens then).
- stairs(expression): an expression over a, b, (a ∪ b), * as he writes it with buttons, against all words with an a in the third place from the end: the row of the table, and the shortest word that is wrong or missing. rope(row): the two lamps, and the line of Μήτσος.
- Fast: judge answers within a frame or two (measure it, tell the number), because the board asks after every sign.` },
  { id: 'slab', build: `YOU BUILD the board of the crane: src/courses/k25/land/slab.js and src/courses/k25/land/rules.js (yours alone), the part of test/land-mountain.test.js about them, and the place to try it: src/courses/k25/land-mountain/ (?place=k25/land-mountain). The contract is «slab» in chapter 3 of ${NOTES}/contract.md. Read the heads of both files, src/ui/pieces.js, docs/engine.md about game.panel and game.writing, the script (docs/script-mountain.md, «Ο πίνακας του γερανού», «η μέση», «δύο κομμάτια»: at first two lines with S on the left, then two for D and one line that is written anew, then S becomes X in every line and three lines come).
What he does there: he stands before a big slate, the line is open, he sees «S → » and writes what comes after it with four to seven buttons (or the number keys, one key takes the last sign back, one finishes). It is the most important minute of the region: calm, big letters, one sees at every moment which line is open and what the next key does. The signs that he writes come onto the slab as with chalk or a chisel, each with its sound name. A line can be written again. rename() is a little scene of its own: one S after the other becomes an X.
The bench with the stones is not needed any more (the bridge shows the stones). If nothing else in the project uses it (check: grep), take it out completely with its tests and with what it needs in rules.js; keep what other places use.
You may use the browser for this: bash tools/turn.sh node tools/shot.mjs <folder> … (read its head; two places on this computer, others wait, so take several views in one run). Pictures go into C:/Users/alexg/AppData/Local/Temp/claude/s/025195541769/scratchpad/slab/, look at them as sheets: py -I tools/sheet.py sheet.png a.png b.png … Look at the slab from where he stands, at 1280x720 and on a phone (--phone), beside something of the yard of the department for size and weight. At most 30 pictures.` },
  { id: 'stacker', build: `YOU BUILD the stack machine that is moved from outside: src/courses/k25/land/stacker.js, stackhands.js and pile.js (yours alone) and a new test/stack-feed.test.js. The contract is «stacker» in chapter 3 of ${NOTES}/contract.md. Read the heads of the three files, the stack part of test/land-mountain.test.js, HOIST and CARGO in src/courses/k25/mountain/play.js, and in the script (docs/script-mountain.md) «Ο σταθμός» and «Το τελεφερίκ».
Two uses. At the station he walks the machine himself: a plate that is shut stays up and tells the flow that he stepped on it (first only a is open, three times, then only b), «Τέλος λέξης» is pressed by him, the pile is made of true sacks that somebody else builds (it has the calls of land/pile.js), so everything that moves the pile goes through those calls and through on.push / on.pop, never through its insides. At the rope nobody walks: every thing he hangs feeds one letter, taking it down takes the letter back, the lantern goes over the arrow within half a second, and where no arrow reads the letter it stands dark until that letter is taken back again (rows like aab, or b after a). unfeed() and put() bring everything back exactly as it was, whatever came in between, also in the middle of a movement.
Play it in Node, without a picture, with random rows against src/theory/pushdown.js: thousands of feeds and unfeeds, the lamp says exactly what the theory says. Also with a pile that comes from outside. The page to try things, ?place=k25/land-mountain, belongs to the hand of the slab: do not change it, say what it should show.` },
]
const machines = pipeline(MACHINES,
  m => agent(`${COMMON(m.id)}

${m.build}

First read ${NOTES}/contract.md completely. If a name in it cannot work, choose a better one and say so in forOthers.
Finish with npm test green (tests of the old puzzles of the mountain that cannot hold any more: say which, do not mend them), committed and pushed.`, { label: `build: ${m.id}`, phase: 'Machines', schema: REPORT }),
  (built, m) => built && agent(`${COMMON(m.id)}

You did NOT build this, and you do not trust it. Somebody else has just finished it in this copy:
${JSON.stringify(built)}
Its contract: «${m.id}» in chapter 3 of ${NOTES}/contract.md, with chapter 0. The script it serves: docs/script-mountain.md on origin/laptop/script (git show origin/laptop/script:docs/script-mountain.md), which has been rewritten meanwhile: names of rows, order of steps and what he does there may differ from what the builder knew.
Try to break it: what a tired, clumsy or curious player would do; what the flow that is built on it will need and is not there; things done twice, too early, in the middle of a movement, after a reload; a contract in the head comment that is not true of the code; tests that test nothing. Then mend what you found, in the same files, with a test for each thing. Bring it in line with the script as it is now. Leave alone what is good. Finish with npm test green, committed and pushed. In the report say what was broken.`, { label: `break: ${m.id}`, phase: 'Breakers', schema: REPORT }).then(r => ({ id: m.id, built, mended: r })))

const [s, m] = await Promise.all([script(), machines])
return { script: s, machines: m }