// Follows every Pale's feet at a finer step than the planner uses and asks the raw rule: is this spot in shade?
import { newRun, today, midsummer, withPiece, TOWN_ORDER } from '../src/run.js'
import { CARDS } from '../src/pieces.js'
import { hit, sunAt, T, N, S, G, canBuild, tickOf, RULE } from '../src/sim.js'
const cell = c => [((c % G) + .5) / S, (((c / G) | 0) + .5) / S], inR = (r, x, y) => x >= r[0] && y >= r[1] && x < r[2] && y < r[3]
let steps = 0, bad = 0, para = 0, over = 0, worst = 0, R = 0; const rnd = () => (R = (R * 48271 + 12345) % 2147483647) / 2147483647
for (let seed = 1; seed <= 24; seed++) {
  let st = newRun(seed * 31, TOWN_ORDER[seed % 4]); R = seed
  for (let i = 0; i < 9; i++) { let x, y; do { x = Math.floor(rnd() * N); y = Math.floor(rnd() * N) } while (!canBuild(st.town, x, y)); st = withPiece(st, CARDS[Math.floor(rnd() * 12)], x, y, Math.floor(rnd() * 4)) }
  st.day = 1 + seed % 7
  for (const r of [today(st), midsummer(st)]) for (const w of r.walkers) for (const l of w.legs) {
    let out = 0
    for (let i = 1; i < l.pts.length; i++) for (let q = 0; q < 8; q++) {
      const [k0, a] = l.pts[i - 1], [k1, b] = l.pts[i], t = q / 8, k = k0 + (k1 - k0) * t, A = cell(a), B = cell(b), x = A[0] + (B[0] - A[0]) * t + 1e-4, y = A[1] + (B[1] - A[1]) * t + 1e-4
      const s = sunAt(r.day, k / T), kk = Math.round(k); let lit = !r.light.cloud[kk] && !st.town.b.some(o => hit(x, y, 0, s, o.x, o.y, o.h))
      if (r.light.smoke[kk].some(R => inR(R, x, y))) lit = false; if (r.light.beams[kk].some(R => inR(R, x, y))) lit = true; if (r.light.sheets[kk].some(R => inR(R, x, y))) lit = false
      steps++; if (lit) { if (w.parasolAtStart || w.parasol) { para++; out += (k1 - k0) / 8 } else { bad++ } }
    }
    worst = Math.max(worst, out)
  }
}
console.log({ steps, sunlitWithoutParasol: bad, sunlitUnderParasol: para, longestParasolCrossingTicks: worst, allowed: RULE.parasol })
