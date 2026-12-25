#!/usr/bin/env bash
# checkall.sh <chapters…>: the checker, lengths, exam wording and names, for the finished chapters
T=HOME/.claude/jobs/bdb68482/tmp; cp $T/book2/chapters/*.md $T/book2/chapters/*.langs.js $T/w/b2/src/courses/k25/book/ 2>/dev/null; cd $T/w/b2
for c in "$@"; do echo "$T/book2/chapters/$c.md"; done | xargs -P 6 -I{} sh -c 'r=$(timeout 80 tools/cap.sh 2G node tools/book.mjs check --quiet {} 2>&1 | tail -1); case "$r" in Όλα*) echo "ok $(basename {} .md)";; *) echo "NOT GREEN $(basename {} .md): $r";; esac' | sort | tr '\n' ' '; echo
timeout 60 tools/cap.sh 3G python3 -I $T/bin/overlap2.py 2>/dev/null | cut -c1-250 | grep "chapters/" | while read -r l; do for c in "$@"; do case "$l" in *"/$c.md"*) echo "EXAM WORDING $l";; esac; done; done
for c in "$@"; do grep -lE ":::game|gkiafis|alexturing" $T/book2/chapters/$c.md; done; node $T/book2/words.mjs $(for c in "$@"; do echo $T/book2/chapters/$c.md; done)
