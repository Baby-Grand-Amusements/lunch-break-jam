// Plays whole runs with no graphics, to check both ways to win.  node tools/bot.mjs table|night|random|both [runs] [firstSeed] [town]
import { newRun, place, buildCost, endDay, today, midsummer, withPiece, event, reroll, demolish, raise, canRaise, RAISE, clone, TOWN_ORDER, unlockedCards } from '../src/run.js'
import { PIECES, CARDS, DIRS } from '../src/pieces.js'
import { canBuild, N, income, LAST, RULE, TPH, MID, hit, sunAt, T, at, dialCover } from '../src/sim.js'
const [, , plan = 'table', runs = '6', first = '1', town = ''] = process.argv
let seedR = 7; const rnd = () => { seedR = (seedR * 16807) % 2147483647; return seedR / 2147483647 }
function score(st, plan, day) {
  if (plan === 'both') return score(st, 'night', day) * .7 + score(st, 'table', day)
  const a = today(st), m = midsummer(st), left = LAST - day
  const friends = a.walkers.reduce((n, w) => n + w.friends.length, 0)
  const loseL = a.leaving.filter(l => l.lark).length, loseP = a.leaving.filter(l => l.pale).length
  const dim = a.larks.filter(l => l.dim).length, lon = a.walkers.filter(w => w.lonely).length
  const base = income(a) * (left > 1 ? 1 : .1)
  if (plan === 'night') {
    const need = Math.max(0, RULE.nightPale - st.town.pale.length)
    // look good but stay under the gloom line until late
    const gloom = a.dark >= RULE.dialGloom && left > 0 ? 1 : 0
    return soft(grown(st, day)) * (+process.env.W || 140) + m.dark * (left < 2 ? 2 : .5) + (m.fullDark ? 20 : 0) - need * 4 + base * 1.2 - gloom * left * .8 - loseL * left * .5 - loseP * 4 - lon * 1.5
  }
  const uniq = new Set(a.walkers.flatMap(w => w.friends)).size
  return (Math.min(RULE.seats, st.town.pale.length) + Math.min(RULE.seats, st.town.larks.length)) * 2.5 + uniq * 2 + friends * .25 + m.pairs.length * (left < 3 ? 8 : 4) + base - loseL * 4 - loseP * 4 - dim * 2 - lon * 1.5
}
// how much of the dial's midsummer is covered, counted point by point so half-finished walls still score
const PTS = [.1, .5, .9].flatMap(a => [.1, .5, .9].map(b => [MID + a, MID + b])), KS = Array.from({ length: 48 }, (_, i) => sunAt(LAST, (i + .5) / 48))
function soft(bs) { let n = 0; for (const s of KS) for (const p of PTS) if (bs.some(b => hit(p[0], p[1], 0, s, b.x, b.y, b.h))) n++; return n / (48 * 9) }
function grown(st, day) { return st.town.b.map(b => { let h = b.h; for (const m of st.town.b) if (m.type === 'mason' && at(st.town, m.x + DIRS[m.rot][0], m.y + DIRS[m.rot][1]) === b) h = Math.min(6, h + LAST - day); return { x: b.x, y: b.y, h } }) }
function nightOptions(st) {
  const out = [], g = grown(st, st.day)
  st.offers.forEach((t, i) => { if (!t) return
    const c = []
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (canBuild(st.town, x, y)) {
      if (t === 'mason') for (let r = 0; r < 4; r++) { const o = at(st.town, x + DIRS[r][0], y + DIRS[r][1]); if (o && o.h > 1.5) c.push([soft(g.map(b => b.x === o.x && b.y === o.y ? { ...b, h: Math.min(6, b.h + LAST - st.day) } : b)), [i, x, y, r]]) }
      else c.push([soft([...g, { x, y, h: PIECES[t].h }]) + rnd() * .001, [i, x, y, Math.floor(rnd() * 4)]])
    }
    c.sort((a, b) => b[0] - a[0]); out.push(...c.slice(0, 7).map(q => q[1]))
  })
  return [...out, ...options(st, 6)]
}
function options(st, n) {
  const out = [], tiles = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (canBuild(st.town, x, y)) tiles.push([x, y])
  st.offers.forEach((t, i) => { if (t) for (let j = 0; j < n; j++) { const [x, y] = tiles[Math.floor(rnd() * tiles.length)]; out.push([i, x, y, Math.floor(rnd() * 4)]) } })
  return out
}
export function playRun(seed, plan, town, verbose) {
  const st = newRun(seed, town, unlockedCards(process.env.FIRST ? 0 : 9))
  let placed = 0, trail = [], moves = []
  while (st.phase !== 'over') {
    for (;;) {
      const cost = buildCost(st)
      if (cost > st.coins) break
      const ops = plan === 'night' || plan === 'both' ? nightOptions(st) : options(st, plan === 'random' ? 1 : 22)
      if (!ops.length) break
      let best
      if (plan === 'random') { if (cost) break; best = ops[Math.floor(rnd() * ops.length)] }
      else {
        const s0 = score(st, plan, st.day)
        let bs = -1e9
        for (const o of ops) { const s = score(withPiece(st, st.offers[o[0]], o[1], o[2], o[3]), plan, st.day); if (s > bs) { bs = s; best = o } }
        if (bs - s0 < (cost ? cost * .7 : .01)) break
      }
      trail.push(st.offers[best[0]]); moves.push(['place', st.day, ...best]); place(st, ...best); placed++
    }
    let lifts = 0
    if (plan !== 'table' && plan !== 'random') while (st.coins >= RAISE) {
      let bs = score(st, plan, st.day) + 2.5, best
      for (const b of st.town.b) if (canRaise(st, b)) { const c = clone(st); raise(c, b.id); const s = score(c, plan, st.day); if (s > bs) { bs = s; best = b.id } }
      if (!best) break
      { const b = st.town.b.find(b => b.id === best); moves.push(['raise', st.day, b.x, b.y]) } raise(st, best); lifts++
    }
    trail.push('+' + lifts)
    const r = today(st)
    if (verbose) console.log(`  d${st.day} ${event(st)} placed ${trail.splice(0)} | coins ${st.coins}+${income(r)} larks ${st.town.larks.length} pale ${st.town.pale.length} dark ${r.dark.toFixed(1)} mid ${midsummer(st).dark.toFixed(1)} pairs ${midsummer(st).pairs.length} came ${midsummer(st).came} calls ${r.walkers.map(w => w.calls.length)}`)
    const news = endDay(st, r)
    if (verbose && news.length) console.log('    ', news.join(' '))
  }
  return { ...st.result, placed, b: st.town.b.length, moves }
}
if (process.argv[1].endsWith('bot.mjs')) for (let s = +first; s < +first + +runs; s++) {
  const t = town || TOWN_ORDER[s % 4]
  const r = playRun(s, plan, t, process.env.V)
  if (process.env.MOVES) { (await import('fs')).writeFileSync(process.env.MOVES, JSON.stringify({ seed: s, town: t, kind: r.kind, first: !!process.env.FIRST, moves: r.moves })) }
  console.log(plan, s, t, r.kind, 'pairs', r.pairs.length, 'dark', r.dark.toFixed(1), 'pale', r.pale, 'larks', r.larks, 'coins', r.coins, 'placed', r.placed)
}
