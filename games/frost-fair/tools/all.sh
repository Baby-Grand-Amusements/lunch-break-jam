#!/bin/sh
# every bot plan at once: tools/all.sh [games] [winter]
cd "$(dirname "$0")/.."; d=$(mktemp -d)
for p in fortune winter floe random idle; do timeout 100 node tools/bots.mjs ${1:-12} ${2:-0} $p > $d/$p & done; wait; cat $d/fortune $d/winter $d/floe $d/random $d/idle; rm -r $d
