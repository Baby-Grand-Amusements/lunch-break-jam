// Plays nights and checks after every step that nothing the screen reads is stale or impossible.
import * as S from '../src/sim.js'
import { BOTS } from './bots.mjs'
import { LODGERS } from '../src/data.js'
const FULL = ['pallet', 'ames', 'echo', 'corvina']; let steps = 0, bad = {}
const fail = (m, seed, bot, s) => { bad[m] = bad[m] || `seed ${seed} ${bot} at ${S.clock(s.t)}` }
for (let seed = 1; seed <= 24; seed++) for (const bot of ['lazy', 'hush', 'chorus']) {
  let s = S.newNight(seed * 37, seed % 2 ? FULL : []); const b = BOTS[bot](); let q = seed; const r = () => (q = q * 16807 % 2147483647) / 2147483647
  while (!s.over) {
    b(s, r)
    if (r() < .02) S.valve(s, r() * 3 | 0); if (r() < .02) { const l = s.lodgers[r() * s.lodgers.length | 0]; l && S.place(s, l.id, r() * 12 | 0) } if (r() < .01 && s.ready) S.countIn(s)
    S.step(s, .5); steps++
    const rooms = s.lodgers.filter(l => l.room != null).map(l => l.room)
    if (new Set(rooms).size != rooms.length) fail('two in one room', seed, bot, s)
    for (const x of s.sources) if (x.lodger && !S.get(s, x.by)) fail('noise from somebody who left', seed, bot, s)
    for (const k of s.groove) if (!S.get(s, k)) fail('ghost in the song', seed, bot, s)
    for (const l of s.lodgers) { for (const k of ['temper', 'drowsy', 'rest']) if (!Number.isFinite(l[k]) || l[k] < -.01 || l[k] > 130) fail(k + ' out of range', seed, bot, s); if (l.room == null && !s.trips.some(t => t.id == l.id)) fail('lost in the lift', seed, bot, s); for (const h of l.hears || []) if (!s.sources.some(x => x.key == h.key)) fail('hears a missing noise', seed, bot, s) }
    if (s.lodgers.length > 12) fail('too many', seed, bot, s)
    // a saved night must carry on exactly as the live one would
    if (steps % 400 == 0) { const c = JSON.parse(JSON.stringify({ ...s, sources: undefined, best: undefined, lodgers: s.lodgers.map(({ hears, worst, ...l }) => l) })); S.refresh(c); const d = structuredClone({ ...s, log: s.log }); S.refresh(d); for (let i = 0; i < 40; i++) { S.step(c, .5); S.step(d, .5) } if (JSON.stringify(c.lodgers.map(l => [l.id, l.room, l.asleep, l.temper.toFixed(3)])) != JSON.stringify(d.lodgers.map(l => [l.id, l.room, l.asleep, l.temper.toFixed(3)]))) fail('save differs from live', seed, bot, s) }
  }
}
console.log(steps, 'steps', Object.keys(bad).length ? bad : 'no problems')
process.exit(Object.keys(bad).length ? 1 : 0)
