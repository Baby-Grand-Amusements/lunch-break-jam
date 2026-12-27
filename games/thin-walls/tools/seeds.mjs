// Finds a good first house: a teaching pair upstairs, a real choice at the door, and both endings reachable.
import * as S from '../src/sim.js'
import { play } from './bots.mjs'
let n = 0; const t0 = Date.now()
for (let i = 1; i < 60000 && n < 5 && Date.now() - t0 < 45000; i++) {
  const s = S.newNight(i), a = s.lodgers.map(l => l.id), d = s.door.ids
  if (!(a.includes('oakes') && (a.includes('quill') || a.includes('tomas')) && d.includes('brill') && (d.includes('anselm') || d.includes('cogg')))) continue
  const r = s.lodgers.map(l => l.room); if (S.rowOf(r[0]) == S.rowOf(r[1]) && Math.abs(r[0] - r[1]) < 2) continue
  const h = play('hush', i), c = play('chorus', i); if (h.over != 'hush' || c.over != 'chorus') continue
  n++; console.log(i, a.join(), r.map(S.roomNo).join(), d.join(), s.events.map(e => e.id).join(), 'chorus', S.clock(c.t), s.pipes.map(p => S.roomNo(p.a) + '-' + S.roomNo(p.b)).join(' '))
}
