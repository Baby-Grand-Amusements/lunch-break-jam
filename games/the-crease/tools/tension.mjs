// Is the end of a Crease run the tense part? And how long does a run last if you never touch the border?
// node tools/tension.mjs [runs] [levels]
import { play } from './bots.mjs'
import * as S from '../src/sim.js'
const N = +(process.argv[2] || 24), med = a => a.sort((x, y) => x - y)[a.length >> 1]
for (const level of (process.argv[3] || '0,1,3').split(',').map(Number)) {
  process.env.LEVEL = level
  const opening = {}, idle = [], ends = {}, into = [], peak = [], jump = [], len = []
  for (let i = 1; i <= 300; i++) { let s = S.newGame(i * 37, level); while (!s.ending) { if (s.offer) S.takeTool(s, s.offer[0]); s = S.endYear(s).next } idle.push(s.year) }
  for (let i = 1; i <= N; i++) {
    let first; const ys = [], s = play(i * 101, 'crease', 180, false, q => ys.push([q.suspicion, S.citizens(q)]), q => { if (q.flag) { const e = S.resolve(q); first = e.next.ending || (e.lowered ? 'flag falls' : 'on') } })
    if (first) opening[first] = (opening[first] || 0) + 1
    ends[s.ending] = (ends[s.ending] || 0) + 1
    if (s.ending === 'crease') { into.push(ys.at(-1)[0]); peak.push(Math.max(...ys.map(y => y[0]), s.suspicion)); jump.push(S.citizens(s) - ys.at(-1)[1]); len.push(s.year) }
  }
  console.log(`level ${level} | untouched border: median year ${med(idle)}, first tenth out by ${idle[30]} | country bot ${JSON.stringify(ends)} | wins: median year ${med(len)}, suspicion going into last year median ${med(into)} max ${into.at(-1)}, final peak median ${med(peak)}, last-year jump median ${med(jump)} | flag year if you change nothing ${JSON.stringify(opening)}`)
}
