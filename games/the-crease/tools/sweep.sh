#!/bin/bash
# tools/sweep.sh runs evals goals '{"json"}' ... : compare rule constants side by side
D=$(mktemp -d); n=$1; e=$2; g=$3; shift 3; i=10
for t in "$@"; do i=$((i+1)); (echo "== $t"; TUNE=$t timeout 100 node "$(dirname "$0")/bots.mjs" $n $e $g) > $D/$i 2>&1 & done; wait; cat $D/*
