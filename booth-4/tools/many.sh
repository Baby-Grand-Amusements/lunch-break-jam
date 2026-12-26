#!/bin/sh
# tools/many.sh plan runs firstSeed  - splits the runs over four processes
for t in noonstead overgable saltpan nettlewick; do node tools/bot.mjs $1 $2 $3 $t & done; wait
