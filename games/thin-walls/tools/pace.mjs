// How busy is a night? Per hour: wakes, bangs, share of time somebody is annoyed, how many are awake.
import * as S from '../src/sim.js'
import { BOTS } from './bots.mjs'
const FULL = ['pallet', 'ames', 'echo', 'corvina']
for (const bot of ['hush', 'chorus', 'lazy']) {
  const h = Array.from({ length: 8 }, () => ({ wake: 0, bang: 0, sore: 0, awake: 0, n: 0, moves: 0 })), N = 25
  for (let i = 1; i <= N; i++) { const s = S.newNight(i + 500, i % 2 ? FULL : []), b = BOTS[bot](); let r = i; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; let seen = 0
    while (!s.over) { b(s, rnd); S.step(s, .5); const k = h[Math.min(7, s.t / 60 | 0)]; k.n++; k.sore += s.lodgers.some(l => l.net > 0) ? 1 : 0; k.awake += s.lodgers.filter(l => !l.asleep).length; for (const e of s.log) if (e.n > seen) { seen = e.n; if (e.kind in k) k[e.kind]++; if (e.kind == 'move') k.moves++ } } }
  console.log(bot); console.table(h.map((k, i) => ({ hour: S.clock(i * 60), wakes: +(k.wake / N).toFixed(1), bangs: +(k.bang / N).toFixed(1), moves: +(k.moves / N).toFixed(1), 'annoyed%': Math.round(k.sore / k.n * 100), awake: +(k.awake / k.n).toFixed(1) })))
}
