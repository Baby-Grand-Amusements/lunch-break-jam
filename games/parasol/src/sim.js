// The rules. No rendering in here. The ground shader (shade.js) uses the same
// ray-against-box test as `hit`, so what you see is what the Pale get.
import { PIECES, DIRS } from './pieces.js'

export const N = 9, S = 3, G = N * S, T = 180, F = T + 1, CELLS = G * G
export const START = 6, HOURS = 12, TPH = T / HOURS, LAST = 8, MID = 4
export const hourOf = k => START + k / TPH
export const tickOf = h => Math.round((h - START) * TPH)
const RAD = Math.PI / 180, R = 0.165
export const RULE = { larkSun: 5, gardenSun: 8, moonSun: 3, dialGloom: 6, nightPale: 4, nightHours: 11.5, beam: 4, sheet: 2, smoke: 3, parasol: 12, dwell: 15, maxCalls: 1, callers: 2, keep: 2 }
// a friendship lasts until this many days pass without a call
export const daysLeft = (p, id, day) => p.invited === id ? 9 : RULE.keep - (day - (p.seen[id] ?? -9))

// Midsummer is day 8: the sun is highest and shadows are shortest.
export function sunAt(day, t) {
  const d = (day - 1) / (LAST - 1), a = Math.PI * t
  const lo = 17 + 9 * d, hi = 38 + 18 * d
  const el = (lo + (hi - lo) * Math.sin(a)) * RAD
  return { dx: -Math.cos(a), dy: Math.sin(a), tan: Math.tan(el), el }
}
const SUNS = {}
const suns = day => SUNS[day] ||= Array.from({ length: F }, (_, k) => sunAt(day, k / T))

// Does the ray from (px,py) at height z towards the sun meet the box on tile (x,y)?
export function hit(px, py, z, s, x, y, h) {
  if (z >= h - 1e-6) return false
  let a = 0, b = 1e9
  if (Math.abs(s.dx) < 1e-9) { if (px <= x || px >= x + 1) return false }
  else { const i = 1 / s.dx, p = (x - px) * i, q = (x + 1 - px) * i; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)) }
  if (Math.abs(s.dy) < 1e-9) { if (py <= y || py >= y + 1) return false }
  else { const i = 1 / s.dy, p = (y - py) * i, q = (y + 1 - py) * i; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)) }
  return b > a && z + a * s.tan < h
}

const OFF = [[0, 0], [R, R], [-R, R], [R, -R], [-R, -R], [R, 0], [-R, 0], [0, R], [0, -R]], ALL = 511
const maskCache = new Map()
// 9 bits per cell per tick: which sample points around a walker's feet are shaded by this one building
function mask(x, y, h, day) {
  const key = `${x},${y},${h},${day}`
  let m = maskCache.get(key)
  if (m) return m
  m = new Uint16Array(F * CELLS)
  const ss = suns(day)
  for (let k = 0; k < F; k++) {
    const s = ss[k], L = h / s.tan, ox = -s.dx * L, oy = -s.dy * L
    const x0 = Math.max(0, Math.floor((x + Math.min(0, ox) - R) * S)), x1 = Math.min(G - 1, Math.ceil((x + 1 + Math.max(0, ox) + R) * S))
    const y0 = Math.max(0, Math.floor((y + Math.min(0, oy) - R) * S)), y1 = Math.min(G - 1, Math.ceil((y + 1 + Math.max(0, oy) + R) * S))
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      let bits = 0
      const px = (cx + .5) / S, py = (cy + .5) / S
      for (let i = 0; i < 9; i++) if (hit(px + OFF[i][0], py + OFF[i][1], 0, s, x, y, h)) bits |= 1 << i
      m[k * CELLS + cy * G + cx] = bits
    }
  }
  if (maskCache.size > 320) maskCache.delete(maskCache.keys().next().value)
  maskCache.set(key, m)
  return m
}

export const inSquare = (x, y) => Math.abs(x - MID) <= 1 && Math.abs(y - MID) <= 1
export const at = (town, x, y) => town.b.find(b => b.x === x && b.y === y)
export const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
export const canBuild = (town, x, y) => x >= 0 && y >= 0 && x < N && y < N && !inSquare(x, y) && !at(town, x, y) && !town.ponds.some(p => p[0] === x && p[1] === y)
const larkOf = (town, id) => town.larks.find(l => l.home === id)
export const windy = ev => ev === 'wind'

// Light for a whole day. Order matters and never loops:
// building shade, cloud and smoke -> mirrors (a beam beats shade) -> washing (sheets beat everything).
export function lightDay(town, day, ev) {
  const bits = new Uint16Array(F * CELLS), shade = new Uint8Array(F * CELLS), ss = suns(day), bs = town.b
  for (const b of bs) { const m = mask(b.x, b.y, b.h, day); for (let i = 0; i < bits.length; i++) bits[i] |= m[i] }
  for (let i = 0; i < shade.length; i++) shade[i] = bits[i] === ALL ? 1 : 0
  const smokes = []
  const [wx, wy] = DIRS[town.wind]
  for (const b of bs) if (b.type === 'bakery' && larkOf(town, b.id)) {
    const n = RULE.smoke * (windy(ev) ? 2 : 1), x2 = b.x + wx * n, y2 = b.y + wy * n
    const r = [Math.max(0, Math.min(b.x + wx, x2)), Math.max(0, Math.min(b.y + wy, y2)), Math.min(N, Math.max(b.x + wx, x2) + 1), Math.min(N, Math.max(b.y + wy, y2) + 1)]
    if (r[2] > r[0] && r[3] > r[1]) smokes.push(r)
  }
  const smokeEnd = tickOf(10), c0 = tickOf(12), c1 = tickOf(14)
  const mirrors = bs.filter(b => b.type === 'mirror').map(b => ({ b, path: beamPath(town, b) }))
  const lines = windy(ev) ? [] : bs.filter(b => b.type === 'laundry' && larkOf(town, b.id)).map(b => ({ b, r: sheetRect(town, b) })).filter(l => l.r)
  const lit = new Map(bs.map(b => [b.id, new Uint8Array(F)]))
  const beams = [], sheets = [], smoke = [], cloud = new Uint8Array(F)
  const fill = (k, r, v) => { for (let y = r[1] * S; y < r[3] * S; y++) for (let x = r[0] * S; x < r[2] * S; x++) shade[k * CELLS + y * G + x] = v }
  for (let k = 0; k < F; k++) {
    const s = ss[k]
    cloud[k] = ev === 'cloud' && k >= c0 && k < c1 ? 1 : 0
    smoke[k] = k < smokeEnd ? smokes : []
    if (cloud[k]) shade.fill(1, k * CELLS, (k + 1) * CELLS)
    for (const r of smoke[k]) fill(k, r, 1)
    for (const b of bs) {
      let l = !cloud[k]
      if (l) for (const r of smoke[k]) if (b.x >= r[0] && b.x < r[2] && b.y >= r[1] && b.y < r[3]) l = false
      if (l) for (const o of bs) if (o !== b && o.h > b.h && hit(b.x + .5, b.y + .5, b.h, s, o.x, o.y, o.h)) { l = false; break }
      lit.get(b.id)[k] = l ? 1 : 0
    }
    const on = []
    for (let go = true; go;) {
      go = false
      for (const m of mirrors) if (m.path && !on.includes(m) && lit.get(m.b.id)[k]) {
        on.push(m); go = true
        for (const h of m.path.hits) lit.get(h.id)[k] = 1
      }
    }
    beams[k] = on.map(m => m.path.r)
    for (const r of beams[k]) fill(k, r, 0)
    sheets[k] = lines.filter(l => lit.get(l.b.id)[k]).map(l => l.r)
    for (const r of sheets[k]) fill(k, r, 1)
  }
  const dial = new Uint8Array(F)
  for (let k = 0; k < F; k++) {
    let d = 1
    for (let y = MID * S; y < MID * S + S && d; y++) for (let x = MID * S; x < MID * S + S; x++) if (!shade[k * CELLS + y * G + x]) { d = 0; break }
    dial[k] = d
  }
  const sun = new Map(bs.map(b => { let n = 0; const l = lit.get(b.id); for (let k = 0; k < T; k++) n += l[k]; return [b.id, n / TPH] }))
  return { day, shade, lit, beams, sheets, smoke, cloud, dial, sun }
}

function rectOf(ax, ay, bx, by) { return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx) + 1, Math.max(ay, by) + 1] }
export function beamPath(town, b) {
  const [dx, dy] = DIRS[b.rot], hits = []
  let x = b.x, y = b.y, n = 0
  while (n < RULE.beam) {
    const nx = x + dx, ny = y + dy
    if (nx < 0 || ny < 0 || nx >= N || ny >= N) break
    x = nx; y = ny; n++
    const o = at(town, x, y)
    if (o) { hits.push(o); if (o.h >= b.h) break }
  }
  return n ? { r: rectOf(b.x + dx, b.y + dy, x, y), hits } : null
}
export function sheetRect(town, b) {
  const [dx, dy] = DIRS[b.rot]
  for (let n = 1; n <= RULE.sheet + 1; n++) {
    const x = b.x + dx * n, y = b.y + dy * n
    if (x < 0 || y < 0 || x >= N || y >= N) return null
    const o = at(town, x, y)
    if (o) return n > 1 && o.h >= 1 ? rectOf(b.x + dx, b.y + dy, x - dx, y - dy) : null
  }
  return null
}

// ---- walking -------------------------------------------------------------
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
function doors(b, walk) {
  const out = [], X = b.x * S, Y = b.y * S
  for (let i = 0; i < S; i++) for (const [x, y] of [[X + i, Y - 1], [X + i, Y + S], [X - 1, Y + i], [X + S, Y + i]])
    if (x >= 0 && y >= 0 && x < G && y < G && walk[y * G + x]) out.push(y * G + x)
  return out
}
function walkable(town) {
  const w = new Uint8Array(CELLS).fill(1)
  const block = (x, y) => { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) w[(y * S + j) * G + x * S + i] = 0 }
  for (const b of town.b) block(b.x, b.y)
  for (const p of town.ponds) block(p[0], p[1])
  return w
}
function neighbours(walk) {
  const nb = []
  for (let c = 0; c < CELLS; c++) {
    const x = c % G, y = (c / G) | 0, l = []
    if (walk[c]) for (const [i, j] of NB) {
      const a = x + i, b = y + j
      if (a < 0 || b < 0 || a >= G || b >= G || !walk[b * G + a]) continue
      if (i && j && (!walk[y * G + a] || !walk[b * G + x])) continue
      l.push(b * G + a)
    }
    nb.push(l)
  }
  return nb
}
const INF = 99, STOP = -2 // a goal says STOP when it has seen enough and needs no route
const usedA = new Uint8Array(F * CELLS), par = new Int16Array(F * CELLS)

// Everyone knows the town's shadows by heart, so they plan the whole trip ahead:
// flood fill through (place, time), waiting in shade is allowed. `spare` is parasol time.
function trip(shade, nb, from, k0, spare, bell, goal) {
  const steps = [k0]
  const b0 = tickOf(12), b1 = tickOf(14)
  while (true) { const k = steps[steps.length - 1], n = k + (bell && k >= b0 && k < b1 ? 1 : 2); if (n > T) break; steps.push(n) }
  usedA.fill(INF, 0, CELLS)
  const cost = (c, k) => shade[k * CELLS + c] ? 0 : 1
  for (const c of from) { const u = cost(c, k0); if (u <= spare) { usedA[c] = u; par[c] = -1 } }
  let g = goal(0, k0, usedA)
  if (g === STOP) return null
  if (g >= 0) return trace(steps, 0, g)
  for (let i = 1; i < steps.length; i++) {
    const k = steps[i - 1], n = steps[i], P = (i - 1) * CELLS, Q = i * CELLS, half = n - k === 2
    usedA.fill(INF, Q, Q + CELLS)
    for (let c = 0; c < CELLS; c++) {
      const u = usedA[P + c]
      if (u > spare) continue
      const stay = u + (half ? cost(c, k + 1) : 0) + cost(c, n)
      if (stay <= spare && stay <= usedA[Q + c]) { usedA[Q + c] = stay; par[Q + c] = c }
      const leave = half ? cost(c, k + 1) : cost(c, n), list = nb[c]
      for (let j = 0; j < list.length; j++) {
        const d = list[j]
        let m = Math.max(leave, half ? cost(d, k + 1) : cost(d, k))
        // cutting a corner needs shade on both sides of the cut
        if (!m && d % G !== c % G && ((d / G) | 0) !== ((c / G) | 0)) { const e = ((c / G) | 0) * G + d % G, f = ((d / G) | 0) * G + c % G; m = Math.max(cost(e, k), cost(f, k), cost(e, n), cost(f, n), cost(e, k + 1), cost(f, k + 1)) }
        const v = u + m + cost(d, n)
        if (v <= spare && v < usedA[Q + d]) { usedA[Q + d] = v; par[Q + d] = c }
      }
    }
    for (const c of from) { const u = cost(c, n); if (u <= spare && u < usedA[Q + c]) { usedA[Q + c] = u; par[Q + c] = -1 } }
    g = goal(i, n, usedA.subarray(Q, Q + CELLS))
    if (g === STOP) return null
    if (g >= 0) return trace(steps, i, g)
  }
  return null
}
function trace(steps, i, c) {
  const pts = [], used = usedA[i * CELLS + c]
  while (true) { pts.push([steps[i], c]); const p = par[i * CELLS + c]; if (p < 0) break; c = p; i-- }
  return { pts: pts.reverse(), used }
}

export function hostsOpen(town, light, b, k) {
  const p = PIECES[b.type]
  if (p.lark) return !!larkOf(town, b.id) && !!light.lit.get(b.id)[k]
  if (b.type === 'teahouse') return !light.lit.get(b.id)[k]
  return true
}
export function teaLarks(town, tea) { return town.larks.filter(l => dist(town.b.find(b => b.id === l.home), tea) <= 2) }
const near = (town, type, b, r) => town.b.some(o => o.type === type && dist(o, b) <= r)

export function simulate(town, day, ev = 'clear', supper = day === LAST) {
  const light = lightDay(town, day, ev), walk = walkable(town), nb = neighbours(walk)
  const bell = town.b.some(b => b.type === 'tower')
  const byId = new Map(town.b.map(b => [b.id, b]))
  const D = new Map(town.b.map(b => [b.id, doors(b, walk)]))
  const newFriend = ev === 'market' ? 1 : 0
  const coins = [], walkers = [], leaving = []
  const add = (k, n, b, why) => coins.push({ k, n, b, why })
  const square = []
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (inSquare((x / S) | 0, (y / S) | 0)) square.push(y * G + x)

  const toSq = c => { const x = Math.floor((c % G) / S), y = Math.floor(((c / G) | 0) / S); return Math.max(0, Math.abs(x - MID) - 1, Math.abs(y - MID) - 1) }
  const visits = new Map() // a kitchen only holds two callers a day; tea, theatre and parasols have room for all
  // whoever is about to lose a friend goes first
  const urgent = p => !supper && p.friends.some(f => daysLeft(p, f, day) <= 0)
  for (const p of [...town.pale].sort((a, b) => urgent(b) - urgent(a))) {
    const seen2 = { ...p.seen }, friends = new Set(p.friends), legs = [], calls = []
    let parasol = p.parasol, spare = parasol ? RULE.parasol : 0, here = p.home, k = 0, table = false, short = null
    if (supper) {
      short = { d: 9, k: 0 }
      const t = trip(light.shade, nb, D.get(here), 0, spare, bell, (i, n, u) => {
        let near = 9
        for (let c = 0; c < CELLS; c++) if (u[c] <= spare) { const d = toSq(c); if (d < near) near = d }
        if (near <= short.d && near < 9) short = { d: near, k: n }
        if (n < T) return -1
        let best = -1, bu = INF
        for (const c of square) if (u[c] <= spare && (u[c] < bu || (u[c] === bu && (c * 7 + p.id * 13) % 31 > (best * 7 + p.id * 13) % 31))) { best = c; bu = u[c] }
        return best
      })
      if (t) { legs.push({ from: here, to: null, pts: t.pts }); table = true; short = null }
    } else {
      const seen = new Set([here])
      while (calls.length < RULE.maxCalls) {
        const targets = town.b.filter(b => !seen.has(b.id) && !(PIECES[b.type].lark && (visits.get(b.id) || 0) >= RULE.callers)).map(b => {
          const pc = PIECES[b.type], l = larkOf(town, b.id)
          let want = 0
          if (l) want = !friends.has(l.id) ? 3 : daysLeft(p, l.id, day) <= 0 ? 4 : 1
          else if (b.type === 'teahouse') want = teaLarks(town, b).some(l => friends.has(l.id) && daysLeft(p, l.id, day) <= 0) ? 4 : teaLarks(town, b).some(l => !friends.has(l.id)) ? 3 : 1
          else if (b.type === 'parasol') want = parasol ? 0 : 3
          else if (b.type === 'theatre') want = 2
          return { b, want, d: D.get(b.id) }
        }).filter(t => t.want)
        if (!targets.length) break
        // the first door they can reach wins, but new company beats old
        const find = min => {
          let hitB = null
          const ts = targets.filter(t => t.want >= min)
          if (!ts.length) return null
          const t = trip(light.shade, nb, D.get(here), k, spare, bell, (i, n, u) => {
            for (const t of ts) if (hostsOpen(town, light, t.b, n)) for (const c of t.d) if (u[c] <= spare) { hitB = t.b; return c }
            return -1
          })
          return t && { t, b: hitB }
        }
        const r = find(4) || find(3) || find(1)
        if (!r) break
        legs.push({ from: here, to: r.b.id, pts: r.t.pts })
        spare -= r.t.used; visits.set(r.b.id, (visits.get(r.b.id) || 0) + 1)
        const ka = r.t.pts[r.t.pts.length - 1][0], made = [], l = larkOf(town, r.b.id)
        for (const q of r.b.type === 'teahouse' ? teaLarks(town, r.b) : l ? [l] : []) { seen2[q.id] = day; if (!friends.has(q.id)) { friends.add(q.id); made.push(q.id) } }
        if (made.length && newFriend) add(ka, newFriend * made.length, r.b.id, 'friend')
        if (r.b.type === 'theatre' || (r.b.type === 'cottage' && !coins.some(c => c.b === r.b.id && c.why === 'cottage'))) add(ka, 1, r.b.id, r.b.type)
        if (r.b.type === 'teahouse' && !made.length) add(ka, 1, r.b.id, 'tea')
        let gift = false
        if (r.b.type === 'parasol' && !parasol) { parasol = gift = true; spare = RULE.parasol }
        calls.push({ k: ka, b: r.b.id, made, gift })
        seen.add(r.b.id); here = r.b.id; k = ka + RULE.dwell
        if (k >= T) break
      }
    }
    const home = byId.get(p.home)
    const comfort = town.b.some(b => b.type === 'garden' && light.sun.get(b.id) <= RULE.moonSun && dist(b, home) <= 2)
    const lonely = supper || calls.length || comfort ? 0 : p.lonely + 1
    if (lonely >= 2) leaving.push({ pale: p.id })
    const mate = larkOf(town, p.home); if (mate && friends.has(mate.id)) seen2[mate.id] = day // under one roof
    const lost = supper ? [] : [...friends].filter(f => p.invited !== f && day + 1 - (seen2[f] ?? -9) > RULE.keep)
    for (const f of lost) { friends.delete(f); delete seen2[f] }
    walkers.push({ id: p.id, legs, calls, table, short, lost, seen: seen2, friends: [...friends], parasol, parasolAtStart: p.parasol, lonely })
  }

  walkers.sort((a, b) => town.pale.findIndex(p => p.id === a.id) - town.pale.findIndex(p => p.id === b.id))
  const larks = town.larks.map(l => {
    const b = byId.get(l.home), sun = light.sun.get(b.id), show = near(town, 'theatre', b, 2)
    const dim = sun >= RULE.larkSun || show ? 0 : l.dim + 1
    return { id: l.id, sun, show, dim }
  })
  for (const b of town.b) if (b.type === 'garden') {
    const s = light.sun.get(b.id)
    if (s >= RULE.gardenSun) add(T, 2, b.id, 'garden')
    else if (s <= RULE.moonSun) add(T, 2, b.id, 'moon')
  }
  let dark = 0
  for (let k = 0; k < T; k++) dark += light.dial[k]
  dark /= TPH
  if (!supper) {
    for (const l of larks) if (l.dim >= 2) leaving.push({ lark: l.id })
    if (dark >= RULE.dialGloom) {
      const g = larks.filter(l => !l.show && l.dim < 2).sort((a, b) => a.sun - b.sun)[0]
      if (g) leaving.push({ lark: g.id, dial: true })
    }
  }
  const fullDark = dark >= RULE.nightHours - 1e-6 // a glint or two is forgiven
  // Supper seats invited pairs. `maybe` is who else could still be paired up if somebody sent the invitation.
  const here = new Set(town.larks.map(l => l.id)), came = walkers.filter(w => w.table), host = new Map()
  const asked = new Set(town.pale.map(p => p.invited).filter(f => f && here.has(f)))
  const inv = w => town.pale.find(p => p.id === w.id).invited
  const pairs = came.filter(w => here.has(inv(w))).map(w => [w.id, inv(w)])
  const seat = (w, tried) => { for (const f of w.friends) if (here.has(f) && !asked.has(f) && !tried.has(f)) { tried.add(f); if (!host.has(f) || seat(host.get(f), tried)) { host.set(f, w); return true } } return false }
  for (const w of came) if (!here.has(inv(w))) seat(w, new Set())
  const maybe = [...host].map(([l, w]) => [w.id, l])
  return { day, ev, light, walkers, larks, coins, leaving, dark, fullDark, pairs, maybe, came: came.length }
}
// Every family each Pale could call on that day, ignoring how full the kitchens are. Used to warn about roads that will close.
export function callable(town, day, ev = 'clear') {
  const light = lightDay(town, day, ev), walk = walkable(town), nb = neighbours(walk), bell = town.b.some(b => b.type === 'tower')
  const ds = town.larks.map(l => { const b = town.b.find(b => b.id === l.home); return { id: l.id, b, d: doors(b, walk) } }), out = new Map()
  for (const p of town.pale) {
    const got = new Set(ds.filter(t => t.b.id === p.home).map(t => t.id)), spare = p.parasol ? RULE.parasol : 0
    trip(light.shade, nb, doors(town.b.find(b => b.id === p.home), walk), 0, spare, bell, (i, n, u) => { for (const t of ds) if (!got.has(t.id) && light.lit.get(t.b.id)[n]) for (const c of t.d) if (u[c] <= spare) { got.add(t.id); break } return got.size === ds.length ? STOP : -1 })
    out.set(p.id, got)
  }
  return out
}
// Which ticks of midsummer is the dial fully dark, from buildings alone? Cheap enough to try every tile.
export function dialCover(bs, day = LAST) {
  const out = new Uint8Array(T), ss = suns(day)
  for (let k = 0; k < T; k++) {
    let dark = 1
    for (let i = 0; i < 9 && dark; i++) for (let j = 0; j < 5 && dark; j++) {
      const px = MID + ((i % 3) + .5) / 3 + OFF[j][0], py = MID + (((i / 3) | 0) + .5) / 3 + OFF[j][1]
      if (!bs.some(b => hit(px, py, 0, ss[k], b.x, b.y, b.h))) dark = 0
    }
    out[k] = dark
  }
  return out
}
export const income = r => r.coins.reduce((a, c) => a + c.n, 0)
