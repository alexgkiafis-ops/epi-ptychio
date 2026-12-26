#!/usr/bin/env bash
# Runs a command with a hard limit on its memory. If it needs more, only that command dies (exit 137), not the computer.
#   tools/cap.sh node probe.mjs          2 GB
#   tools/cap.sh 4G node --test test/    another limit
# Linux: systemd. Windows, from Git Bash: a job of its own (cap.cs).
set -u
max=2G
if [[ "${1:-}" =~ ^[0-9]+[MG]$ ]]; then max=$1; shift; fi
if [ "${OS:-}" = Windows_NT ]; then
  exe=$(node "$(dirname "$0")/cap.mjs") || exec "$@"
  shell=$(cygpath -m "$BASH"); exec "$exe" "$max" "${shell%.exe}.exe" -c 'exec "$@"' cap "$@"
fi
# All tests take half a minute of every core. When it is busy here they run on the other computer, if somebody helps there and has a place (far.mjs), and never more than two at once here:
# five side by side end later than five one after the other. STUDY_FAR=0: only here
if [ "$*" = "npm test" ] || [[ "$*" == "node --test "* ]]; then
  far="$(dirname "$0")/far.mjs"; places="${TMPDIR:-/tmp}/epi-ptychio-turns"; mkdir -p "$places"; looks=0
  while :; do
    if [ $((looks++ % 5)) = 0 ] && [ "${STUDY_FAR:-}" != 0 ] && [ -f "$far" ] && read -r load _ < /proc/loadavg && [ "${load%.*}" -ge $(($(nproc) * 3 / 4)) ] && node "$far" takes "$@" 2>/dev/null; then
      node "$far" run "$@"; code=$?; [ $code = 125 ] || exit $code
    fi
    [ "$*" = "npm test" ] || break
    exec 8>"$places/tests-1"; flock -n 8 && break
    exec 8>"$places/tests-2"; flock -n 8 && break
    sleep 1
  done
fi
exec systemd-run --user --scope -q -p CPUWeight=8 -p MemoryMax="$max" -p MemorySwapMax=0 -p OOMPolicy=continue "$@"
