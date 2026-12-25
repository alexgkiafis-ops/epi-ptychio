#!/usr/bin/env bash
# make-game.sh <name>: the newest master with the whole book and everything that opens it inside the game → $T/w/<name>. Can be made again whenever master moves.
set -eu; T=HOME/.claude/jobs/bdb68482/tmp; H=$T/book2/hooks; W=HOME/study_project/.claude/worktrees/desk; to=$T/w/$1; [ -e "$to" ] && { echo "$to exists"; exit 1; }
cd "$W"; git fetch -q; mkdir -p "$to"; git archive origin/master | tar -x -C "$to"; git rev-parse origin/master > "$to.base"; cd "$to"; ln -s HOME/study_project/node_modules node_modules
E=$T/w/b3; rsync -a "$E/src/book" src/; rsync -a "$E/vivlio" .; rsync -a "$E/tools/book" tools/; cp "$E/tools/book.mjs" tools/; cp "$E/vite.config.js" .; cp "$E/test/book.test.js" test/; cp "$E/docs/book-format.md" docs/; cp "$E/src/ui/bookcard.css" src/ui/
patch -p1 -s -F3 < $H/hooks-nospots.patch; patch -p1 -s -F3 < $H/own.patch; python3 -I $H/places-test.py .; python3 -I $H/bag.py .; python3 -I $H/inside.py .; python3 -I $H/docs-ingame.py .; sed -i 's/timeout: 180000 }/timeout: 600000 }/' tools/release.mjs
cp $H/keep/*.test.js test/; cp $T/book2/chapters/*.md $T/book2/chapters/*.langs.js src/courses/k25/book/
find . -path ./node_modules -prune -o \( -name "*.orig" -o -name "*.rej" \) -print | grep -v node_modules | xargs -r rm -f
echo "$to on $(cut -c1-8 "$to.base")"
