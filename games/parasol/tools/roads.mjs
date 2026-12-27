// The warnings about roads that will close: every call the Pale really make today has to be on the list of open roads,
// and looking ahead has to finish, even in towns where everyone can reach everyone.
import { newRun, today, endDay, withPiece, roadsAhead, TOWN_ORDER } from '../src/run.js'
import { CARDS } from '../src/pieces.js'
import { N, canBuild, callable, LAST } from '../src/sim.js'
let R = 0, towns = 0, calls = 0, missing = 0, everyone = 0, worst = 0, sum = 0; const rnd = () => (R = (R * 48271 + 12345) % 2147483647) / 2147483647
for (let seed = 1; seed <= 40; seed++) {
  let st = newRun(seed * 17, TOWN_ORDER[seed % 4]); R = seed
  for (let d = 0; d < 5 && st.phase !== 'over'; d++) {
    for (let i = 0; i < 2; i++) { let x, y, n = 0; do { x = Math.floor(rnd() * N); y = Math.floor(rnd() * N) } while (!canBuild(st.town, x, y) && ++n < 400); if (n < 400) st = withPiece(st, CARDS[Math.floor(rnd() * 12)], x, y, Math.floor(rnd() * 4)) }
    const t0 = performance.now(), ahead = roadsAhead(st), ms = performance.now() - t0, open = callable(st.town, st.day, st.events[st.day - 1]), r = today(st); towns++; sum += ms; worst = Math.max(worst, ms)
    for (const s of open.values()) if (s.size === st.town.larks.length) everyone++
    for (const w of r.walkers) { const p = st.town.pale.find(p => p.id === w.id); w.calls.slice(0, 1).forEach(c => { const l = st.town.larks.find(l => l.home === c.b); if (!l) return; calls++; if (!open.get(p.id).has(l.id)) missing++; if (st.day < LAST && p.friends.includes(l.id) && !(ahead.get(p.id + ':' + l.id) >= st.day)) missing++ }) }
    endDay(st, r)
  }
}
console.log({ towns, calls, callsNotOnTheOpenList: missing, paleWhoCouldReachEveryone: everyone, lookAheadMs: { average: Math.round(sum / towns), worst: Math.round(worst) } })
if (missing || !everyone) process.exit(1)
