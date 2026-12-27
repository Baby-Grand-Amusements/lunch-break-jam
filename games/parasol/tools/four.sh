#!/bin/sh
# tools/four.sh plan runsEach firstSeed town  - one town, four processes, then a tally
for i in 0 1 2 3; do node tools/bot.mjs $1 $2 $(($3 + i * $2)) $4 & done | awk '{n++; w+=($4!="none"&&$4!="empty"); k=k" "substr($4,1,1)$6; dk=dk" "$8; c+=$14; d+=$20} END {printf "%s %s won %d/%d [%s ] dark[%s ] coins left %.0f drifted %.1f\n",$1,$3,w,n,k,dk,c/n,d/n}'
