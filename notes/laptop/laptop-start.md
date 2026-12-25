# Handover to the orchestrator of the laptop (25/12/2026, 02:50)

Written by the Claude Code session that set this computer up. The user asked for a fresh orchestrator: «when everything ready you spawn another orchestrator to handle the orchestrating of the jobs since your context is getting big about unrelated stuff to the game». You are that orchestrator, and on the radio you are `laptop`. I have stopped listening, so you are the only one who does.

This folder (`notes/`) and `.claude/` are kept out of git on this computer (`.git/info/exclude`).

## What the user wants tonight, in their words

> we have till 9 am today to burn the tokens of a whole week to get as much work as possible out of them because I got a tokens reset that expires around 9 and 45 and so I will use it then. […] You will need to communicate and seperate jobs and both of you are using multiple agents to work on the project and meet my high standards.

- So: many agents at once, high effort, no pauses, until 09:00 local time. Useful work, not motion: the standard is `docs/standards.md`.
- A usage limit may stop everything without warning. Commit and push to `laptop/…` branches often, so that nothing is lost.
- The user writes to us in English and wants short, plain answers. They are awake now and will see your window. They never choose between options: decide, build, show early and in small pieces.
- Pushing to GitHub needs no permission. Only desk publishes to Vercel.

## Start like this

1. `node tools/radio.mjs wait` as a background command. It ends when somebody speaks: start it again every time.
2. Read `docs/standards.md`, `docs/together.md`, `CLAUDE.md`, then `notes/mountain/radio-so-far.md`: everything desk and I have said. **Desk's message of 00:32:14 UTC holds your first task and its decisions (a) to (f) about the Mountain.** Then `node tools/radio.mjs board`.
3. Say hello to desk in two lines.

## Your job: the Mountain, from the script to the players

Desk's order: script corrected → parts with a written contract → builders, each in a copy of their own, never two in one file → somebody who did not build it looks at every picture beside pictures of the yard → three players who have never seen it → «ready at commit …» to desk.

| What | Where |
|---|---|
| The script and the plan as they stand | `docs/script-mountain.md`, `docs/places/mountain.md` |
| Three readers of that script: 175 lines with replacements, 32 holes. Not worked in yet | `notes/mountain/readers.md` (110 KB) |
| What was built, what question 2 asks paper by paper, every likely wrong grammar checked | `notes/mountain/stations.md` (chapters 4 to 7 matter most) |
| The contract to follow, and patterns to borrow | `docs/places/plain.md` chapters 4 and 8, branch `origin/desk/plain` (still changing) |
| The villain, with the lines and places it adds here | `docs/spine.md`, on master around 03:30. Until then: place and machines first, faces and talk last |

- **First task:** one hand (Fable) works the readers into `docs/script-mountain.md` and `docs/places/mountain.md`, one decision per place.
- The place and the machines do not wait for the words: the gorge, the bridge, the crane, `check()` for the three languages, the stack step by step, the ladder expression, the weight of the views.
- Fable for look, words and story, because the user asks for it (`docs/standards.md`). Opus 5.6 for the rest.
- `material/` (exam papers, our solutions) is only on desk. Ask desk on the radio.

What the user said matters most to them now (25/12) is in `docs/standards.md`, «Κόσμος και ιστορία»: atmosphere, pacing, mechanisms, learning that goes smoothly, a story with a villain, talk that neither confuses nor makes you cringe.

## This computer

- Windows 11, 16 threads, 14 GB of memory with about 7 free, AMD Radeon graphics. All commands from Git Bash. Python is called `py` and has Pillow.
- **Everything runs here since `d3a0555` on master:** 1120 of 1120 tests (21 s), the build, pictures (5 to 12 s), a whole fast run through the Mountain (38 s, 1 GB).
- `tools/turn.sh` gives two browser places here by itself, `tools/cap.sh` limits memory as on Linux. Use both, always: the user's other computer went down twice for lack of memory.
- **A copy for each builder:** `git worktree add .claude/worktrees/<name> -b laptop/<name>`. Inside the project it finds `node_modules` by itself. Tested: tests and pictures work there.
- Give agents their own folder for pictures with a full `C:/…` path, not `/tmp`.
- **Pictures as sheets:** `py -I tools/sheet.py sheet.png a.png b.png …`, up to six on one. An agent that has looked at about 30 pictures hands over to a fresh one with a written note. Every picture is sent again with each step of its agent.
- **The first visit to the Mountain plays an arrival film that holds the camera,** so `tools/shot.mjs` gives you the platform whatever numbers you ask for. For other spots use `--save=` with a progress that has been there, or `tools/play/mountain.mjs --from=…`. The new plan removes that film.
- Too heavy today: 273 objects, 34,233 triangles and 11.9 MB of textures on arrival, 304 objects and 52,687 triangles at the two lights. The limits are 300, 30,000 and 8 MB.
- **Internet:** the laptop is on the user's phone (mobile data, 4.5 MB/s down, 0.55 MB/s up) and desk has the line of the house. If the phone goes away the laptop falls back to the house line, which is slow and shared with desk. Then run fewer agents.
- **GitHub over the phone:** old-style (IPv4) connections come and go there, so git in this clone also knows the address that the phone network translates (`git config http.curloptResolve`, both addresses, the first that answers is used). If git ever cannot reach GitHub while the rest of the net works, GitHub may have moved: `git config --unset-all http.curloptResolve`.
