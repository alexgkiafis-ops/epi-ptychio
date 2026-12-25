#!/usr/bin/env bash
# Many agents, one computer: waits for a free place, then runs the command.
#   tools/turn.sh node tools/shot.mjs …       one of four places (STUDY_PLACES=5: one of five, for whoever is in a hurry)
#   tools/turn.sh --alone npm run fps         waits for all of them, so nothing else spoils the numbers
# A place is a lock on a file. It is given back when the command ends, however it ends. Windows has no such locks: turn.mjs.
set -u
if [ "${OS:-}" = Windows_NT ]; then
  alone=(); if [ "${1:-}" = "--alone" ]; then alone=(--alone); shift; fi
  shell=$(cygpath -m "$BASH"); exec node "$(dirname "$0")/turn.mjs" "${alone[@]}" "${shell%.exe}.exe" -c 'exec "$@"' turn "$@"
fi
places="${TMPDIR:-/tmp}/epi-ptychio-turns"; mkdir -p "$places"
if [ "${1:-}" = "--alone" ]; then
  shift
  exec 3>"$places/7" 4>"$places/6" 5>"$places/1" 6>"$places/2" 7>"$places/3" 8>"$places/4" 9>"$places/5"
  flock 3; flock 4; flock 5; flock 6; flock 7; flock 8; flock 9
  "$@"; exit $?
fi
# First the other computer, if somebody helps there and has a place (far.mjs): it costs seven seconds, and a full processor here costs more. STUDY_FAR=0: only here
far="$(dirname "$0")/far.mjs" looks=0
while :; do
  if [ $((looks++ % 5)) = 0 ] && [ "${STUDY_FAR:-}" != 0 ] && [ -f "$far" ] && node "$far" takes "$@" 2>/dev/null; then
    node "$far" run "$@"; code=$?; [ $code = 125 ] || exit $code
  fi
  for n in $(seq "${STUDY_PLACES:-4}"); do
    exec 9>"$places/$n"
    if flock -n 9; then "$@"; exit $?; fi
  done
  sleep 1
done
