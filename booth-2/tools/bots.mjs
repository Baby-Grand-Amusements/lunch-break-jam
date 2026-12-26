// Bots that play whole runs. node tools/bots.mjs [runs] [evals per year]
globalThis.TUNE = JSON.parse(process.env.TUNE || '{}')
const S = await import('../src/sim.js')
const N = +(process.argv[2] || 60), EV = +(process.argv[3] || 250)
const bad = s => (s.mood.W < 3 ? (3 - s.mood.W) * 30 : 0) + (s.mood.E < 3 ? (3 - s.mood.E) * 30 : 0) + (s.suspicion > 6 ? (s.suspicion - 6) * 25 : 0)
const common = (s, win) => s.ending ? (win.includes(s.ending) ? 1e5 : s.ending === 'pension' ? -500 : -1e5) : -bad(s) + 2 * Math.min(7, s.mood.W) + 2 * Math.min(7, s.mood.E)
const K = { c: 12, s: 5, o: 3, m: 8, k: 0, f: 0, d: .4, ...JSON.parse(process.env.K || '{}') }
const GOALS = {
  honest: { score: (s, o) => common(s, []) - 1000 * s.w.filter((v, r) => v !== s.e[r]).length },
  open: { score: (s, o) => common(s, ['open']) + 40 * o.commons + 8 * o.events.filter(e => e.t === 'wait').length - 30 * o.events.filter(e => e.t === 'brawl').length - 4 * s.suspicion },
  crease: { score: (s, o) => common(s, ['crease']) + K.c * o.citizens - K.s * s.suspicion + K.o * S.statuses(s).filter(v => v === 'O').length + K.m * (Math.min(9, s.mood.W) + Math.min(9, s.mood.E)) + K.k * o.commons + (s.flag ? K.f : 0) },
  free: { score: (s, o) => common(s, ['free']) + 30 * Math.min(6, o.commons) + 14 * Math.min(12, o.citizens) - 5 * s.suspicion + 6 * o.events.filter(e => e.t === 'wait').length },
  careless: { score: null },
}
const PREF = { open: ['cards', 'songs', 'wax', 'agent', 'deeds'], crease: ['invisible', 'agent', 'songs', 'wax', 'passport'], free: ['passport', 'invisible', 'songs', 'cards'], honest: ['wax', 'agent'], careless: [] }
// Look ahead: hold these lines for a couple more years, without knowing the crowns' real plans.
const DEPTH = +(process.env.DEPTH || 2)
function value(s, g, salt) {
  let o = S.resolve(s), v = g.score(o.next, o)
  if (o.next.ending) return v
  let sum = v, k = 1, q = s
  for (let d = 0; d < DEPTH; d++) {
    const rng = d ? q.rng : s.rng ^ (salt * 7919); q = S.endYear({ ...q, rng }).next; if (q.ending) break
    q.offer = null; o = S.resolve(q); k *= K.d
    sum += k * g.score(o.next, o); if (o.next.ending) break
  }
  return sum
}
export function play(seed, goal, ev = EV, trace, each, start) {
  let s = S.newGame(seed, process.env.LEVEL ? +process.env.LEVEL : undefined); const rnd = { rng: seed * 7 + 1 }
  while (!s.ending) {
    if (s.offer) S.takeTool(s, PREF[goal].find(t => s.offer.includes(t)) || s.offer[0])
    start?.(s)
    const g = GOALS[goal]
    const set = (w, e) => { s.w = w; s.e = e }
    if (!g.score) { for (let k = 0; k < 6; k++) S.moveThread(s, S.rand(rnd) < .5 ? 'W' : 'E', Math.floor(S.rand(rnd) * S.ROWS), 3 + Math.floor(S.rand(rnd) * 6)) }
    else {
      let best = -1e9, bw = s.w.slice(), be = s.e.slice(), cur = -1e9, cw = bw, ce = be
      for (let k = 0; k < ev; k++) {
        set(cw.slice(), ce.slice())
        if (k % 80 === 79) { set(bw.slice(), be.slice()) }
        if (k) for (let m = 0; m < 1 + S.rand(rnd) * 3; m++) {
          const row = Math.floor(S.rand(rnd) * S.ROWS), d = S.rand(rnd) < .5 ? 1 : -1, x = S.rand(rnd)
          if (goal !== 'honest' && x < .12) { // lend a whole row to one crown, or put it back as it was
            const a = S.rand(rnd)
            if (a < .4) S.moveThread(s, 'E', row, s.w[row]); else if (a < .8) S.moveThread(s, 'W', row, s.e[row]); else { S.moveThread(s, 'W', row, s.w0[row]); S.moveThread(s, 'E', row, s.e0[row]) }
          } else if (goal === 'honest' || x < .24) { S.moveThread(s, 'W', row, s.w[row] + d); S.moveThread(s, 'E', row, s.e[row] + d) }
          else if (x < .57) S.moveThread(s, 'W', row, s.w[row] + d); else S.moveThread(s, 'E', row, s.e[row] + d)
        }
        const v = value(s, g, s.year)
        const T = 25 * (1 - k / ev)
        if (v >= cur || S.rand(rnd) < Math.exp((v - cur) / (T + .01))) { cur = v; cw = s.w.slice(); ce = s.e.slice() }
        if (v > best) { best = v; bw = s.w.slice(); be = s.e.slice() }
      }
      set(bw, be)
    }
    each?.(s)
    const o = S.endYear(s)
    if (trace) console.log(`y${s.year} ink${s.ink} mood ${o.next.mood.W}/${o.next.mood.E} short ${s.want.W - o.show.W}/${s.want.E - o.show.E} susp ${o.next.suspicion} commons ${o.commons} citizens ${o.citizens} ${o.split ? 'SPLIT' : ''} ${o.events.filter(e => e.t === 'brawl').length} brawls`)
    s = o.next
  }
  return s
}
if (process.argv[1].endsWith('bots.mjs')) {
  const only = process.argv[4]
  for (const goal of Object.keys(GOALS)) {
    if (only && !only.split(',').includes(goal)) continue
    const ends = {}, yrs = []
    for (let i = 1; i <= N; i++) { const s = play(i * 101, goal); ends[s.ending] = (ends[s.ending] || 0) + 1; if (['open', 'crease', 'free'].includes(s.ending)) yrs.push(s.year) }
    yrs.sort((a, b) => a - b)
    console.log(goal.padEnd(9), JSON.stringify(ends), 'win years', yrs.length ? `${yrs[0]}..${yrs[yrs.length >> 1]}..${yrs.at(-1)}` : '-')
  }
}
