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
# All tests take a minute of every core. When it is busy here and the other computer has a place, they run there (far.mjs). STUDY_FAR=0: only here
far="$(dirname "$0")/far.mjs"
if [ "$*" = "npm test" ] && [ "${STUDY_FAR:-}" != 0 ] && [ -f "$far" ] && read -r load _ < /proc/loadavg && [ "${load%.*}" -ge $(($(nproc) * 3 / 4)) ] && node "$far" takes "$@" 2>/dev/null; then
  node "$far" run "$@"; code=$?; [ $code = 125 ] || exit $code
fi
exec systemd-run --user --scope -q -p MemoryMax="$max" -p MemorySwapMax=0 -p OOMPolicy=continue "$@"
