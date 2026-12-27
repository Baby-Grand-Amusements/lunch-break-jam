// How long do Chorus wins take? node tools/length.mjs [nights] [songRate] [songPer]
import * as S from '../src/sim.js'
import { play } from './bots.mjs'
const N = +process.argv[2] || 40
if (process.argv[3]) S.TUNE.songRate = +process.argv[3]
if (process.argv[4]) S.TUNE.songPer = +process.argv[4]
for (const unl of [[], ['pallet', 'ames', 'echo', 'corvina']]) {
  const t = []; const c = {}
  for (let i = 1; i <= N; i++) { const s = play('chorus', i, unl); c[s.over] = (c[s.over] || 0) + 1; if (s.over == 'chorus') t.push(s.t) }
  t.sort((a, b) => a - b); const q = p => (t[Math.floor(p * (t.length - 1))] / 60).toFixed(1)
  console.log(unl.length ? 'full' : 'base', JSON.stringify(c), 'minutes at 1x: fastest', q(0), 'p10', q(.1), 'median', q(.5), 'p90', q(.9))
}
