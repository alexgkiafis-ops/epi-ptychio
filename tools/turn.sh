#!/usr/bin/env bash
# Many agents, one computer: waits for a free place, then runs the command.
#   tools/turn.sh node tools/shot.mjs …       one of three places
#   tools/turn.sh --alone npm run fps         waits for all three, so nothing else spoils the numbers
# A place is a lock on a file. It is given back when the command ends, however it ends.
set -u
places="${TMPDIR:-/tmp}/epi-ptychio-turns"; mkdir -p "$places"
if [ "${1:-}" = "--alone" ]; then
  shift
  exec 7>"$places/1" 8>"$places/2" 9>"$places/3"
  flock 7; flock 8; flock 9
  "$@"; exit $?
fi
while :; do
  for n in 1 2 3; do
    exec 9>"$places/$n"
    if flock -n 9; then "$@"; exit $?; fi
  done
  sleep 1
done
