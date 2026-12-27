#!/bin/sh
# tools/many.sh plan runs firstSeed  - one process per town, then a tally
for t in noonstead overgable saltpan nettlewick; do node tools/bot.mjs $1 $2 $3 $t & done | awk '{k=$3; n[k]++; w[k]+=($4!="none"&&$4!="empty"); kind[k]=kind[k]" "substr($4,1,1)$6; c[k]+=$14; l[k]+=$18; d[k]+=$20; v[k]+=$22} END {for(k in n) printf "%-10s won %d/%d  [%s ]  coins left %.0f  neighbours left %.1f  drifted %.1f  invited %.1f\n",k,w[k],n[k],kind[k],c[k]/n[k],l[k]/n[k],d[k]/n[k],v[k]/n[k]}' | sort
