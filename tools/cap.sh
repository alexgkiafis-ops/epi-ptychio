#!/usr/bin/env bash
# Runs a command with a hard limit on its memory. If it needs more, only that command dies (exit 137), not the computer.
#   tools/cap.sh node probe.mjs          2 GB
#   tools/cap.sh 4G node --test test/    another limit
set -u
max=2G
if [[ "${1:-}" =~ ^[0-9]+[MG]$ ]]; then max=$1; shift; fi
exec systemd-run --user --scope -q -p MemoryMax="$max" -p MemorySwapMax=0 -p OOMPolicy=continue "$@"
