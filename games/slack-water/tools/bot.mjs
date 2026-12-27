// Plays whole runs with a plan in mind: `shore` wants dry townsfolk, `sea` wants seafolk.
// It tries every action, plays out the remaining known tides, and keeps the best.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import * as S from '../src/sim/sim.js'
import { poolFor, OMENS } from '../src/sim/data.js'
import { SHORES } from '../src/sim/map.js'
import { fileURLToPath } from 'node:url'
import os from 'node:os'
// What survives the spring tide if walls are bought at `price` townsfolk each: a min-cut from the sea to the homes.
function kept(s, price = 0.8) {
  const L = s.levels.at(-1) + (s.t === 11 ? s.shift : 0), w = S.water(s, L), M = S.N * 2 + 2, cap = Array.from({ length: M }, () => new Map())
  const add = (a, b, c) => { cap[a].set(b, (cap[a].get(b) || 0) + c); if (!cap[b].has(a)) cap[b].set(a, 0) }
  let total = 0
  for (let i = 0; i < S.N; i++) {
    const t = s.tiles[i]; if (w.eh[i] >= L) { if (t.b) total += t.b.town; continue }
    add(i * 2, i * 2 + 1, !t.b && !t.wall && t.h + 2 >= L ? price : 99)
    if (i >= S.N - 9) add(M - 2, i * 2, 99)
    for (const j of S.NB[i]) add(i * 2 + 1, j * 2, 99)
    if (t.b?.town) { total += t.b.town; add(i * 2 + 1, M - 1, t.b.town) }
  }
  let cut = 0
  for (;;) {
    const from = new Array(M).fill(-1), q = [M - 2]; from[M - 2] = M - 2
    while (q.length && from[M - 1] < 0) { const a = q.shift(); for (const [b, c] of cap[a]) if (c > 1e-6 && from[b] < 0) { from[b] = a; q.push(b) } }
    if (from[M - 1] < 0) break
    let f = 99; for (let b = M - 1; b !== M - 2; b = from[b]) f = Math.min(f, cap[from[b]].get(b))
    for (let b = M - 1; b !== M - 2; b = from[b]) { const a = from[b]; cap[a].set(b, cap[a].get(b) - f); cap[b].set(a, cap[b].get(a) + f) }
    cut += f
  }
  return total - cut
}
const PLANS = (process.env.PLANS || 'shore,sea,both').split(',')
const H = +(process.env.H || 99)   // how many tides ahead the bot thinks
export function value(s, plan) {
  const c = S.clone(s); let v = 0
  const stop = s.t + H
  while (!c.over && c.t < stop) { if (plan === 'shore' && c.t === 11) v += 3 * kept(c); const r = S.tide(c), n = S.count(c)
    // Credit for half-built plumbing, so the bot will place an oyster before it has a home below it.
    if (plan !== 'shore') { for (const e of r.ev) if (e.kind === 'ride' && e.good === 'pearl') v += 0.25; for (let i = 0; i < S.N; i++) if (c.tiles[i].b?.type === 'cottage' && r.w.wet[i] && !r.w.rip[i]) v += 0.1 }
    v += 0.12 * n[plan === 'shore' ? 'town' : 'sea'] + 0.01 * Math.min(12, c.wood) }
  const n = S.count(c)
  if (plan === 'both') return Math.min(n.town, n.sea) * 3 + (n.town + n.sea) * 0.5 + v * 0.3
  return v + 3 * n[plan === 'shore' ? 'town' : 'sea']
}
export function step(s, plan, eps = 0) {
  const acts_ = []
  for (let acts = 0; acts < 8; acts++) {
    let base = value(s, plan), best = null, bv = base + 0.15
    const tryIt = (fn, cost, note) => { const c = S.clone(s); if (fn(c)) return; const v = value(c, plan) - cost + Math.random() * eps; if (v > bv) { bv = v; best = [fn, note] } }
    for (let k = 0; k < 3; k++) if (s.offer[k] && (s.free || s.wood >= 3)) for (let i = 0; i < S.N; i++) if (!s.tiles[i].b && !s.tiles[i].wall) tryIt(c => S.place(c, k, i), s.free ? -0.5 : 0.8, ['card', k, i, s.offer[k]])
    if (s.wood >= 2) for (let i = 0; i < S.N; i++) { tryIt(c => S.wall(c, i), plan === 'shore' ? 0 : 0.6, ['wall', 0, i, 'wall']) }
    if (s.wood >= 1) for (let i = 0; i < S.N; i++) { tryIt(c => S.dig(c, i), 0.4, ['dig', 0, i, 'dig']) }
    if (s.wood >= S.moveCost(s)) for (let a = 0; a < S.N; a++) if (s.tiles[a].b?.type === 'cottage') for (let i = 0; i < S.N; i++) if (!s.tiles[i].b && !s.tiles[i].wall) tryIt(c => S.move(c, a, i), 1, ['move', a, i, 'move'])
    if (!best) break
    best[0](s); s.log?.push(best[1][3]); acts_.push(best[1])
  }
  return acts_
}
export function play(o, plan, eps) { const s = S.newRun(o); s.log = []; while (!s.over) { step(s, plan, eps); S.endTurn(s); const n = S.count(s); if (s.met === undefined && (n.town >= s.goal.town || n.sea >= s.goal.sea)) s.met = s.t } return s }
if (!isMainThread) {
  const out = []
  for (const j of workerData.jobs) { const s = play(j.o, j.plan, j.eps); out.push({ ...j, ...S.count(s), end: S.ending(s), log: s.log, stats: s.stats, wood: s.wood, met: s.met ?? 99 }) }
  parentPort.postMessage(out)
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +process.argv[2] || 24, runs = process.argv[3] === undefined ? 2 : +process.argv[3], eps = +process.argv[4] || 0, jobs = []
  const sh = Object.keys(SHORES), om = Object.keys(OMENS)
  for (let k = 0; k < n; k++) for (const plan of PLANS) jobs.push({ plan, eps, o: { seed: 1000 + k * 77, shore: sh[k % sh.length], omen: om[k % om.length], pool: poolFor(runs), mark: +(process.env.MARK || 0) } })
  const W = os.cpus().length, res = []
  await Promise.all(Array.from({ length: W }, (_, q) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { jobs: jobs.filter((_, i) => i % W === q) } }); w.on('message', m => { res.push(...m); ok() }); w.on('error', no) })))
  const med = a => a.sort((x, y) => x - y)[a.length >> 1]
  for (const plan of PLANS) {
    const r = res.filter(x => x.plan === plan), ends = {}, picks = {}
    for (const x of r) { ends[x.end] = (ends[x.end] || 0) + 1; for (const l of x.log) picks[l] = (picks[l] || 0) + 1 }
    console.log(`\n${plan}: median town ${med(r.map(x => x.town))} sea ${med(r.map(x => x.sea))}  endings ${JSON.stringify(ends)}  wood left ${med(r.map(x => x.wood))}  goal first met on tide ${med(r.map(x => x.met))}`)
    const key = plan === 'sea' ? 'sea' : 'town'; console.log(' ', key, r.map(x => plan === 'both' ? `${x.town}/${x.sea}` : x[key]).sort((a, b) => a - b).join(' '))
    console.log('  per run:', Object.entries(picks).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / r.length).toFixed(1)}`).join(', '))
    for (const [by, keys] of [['shore', sh], ['omen', om]]) console.log('  ', keys.map(k => { const q = r.filter(x => x.o[by] === k); return `${k} ${(q.reduce((a, x) => a + (plan === 'both' ? Math.min(x.town, x.sea) : x[key]), 0) / q.length).toFixed(1)}` }).join('  '))
  }
}
