import { COLS, ROWS, RIP, SPRING_RIP, BELL_AT, WALL_H, HOME_CAP, TIDES, COST, B, OMENS, GOAL, BASE_WOOD } from './data.js'
import { irnd, pick, shuffle } from './rng.js'
import { makeHeights, makeTides, SHORES } from './map.js'

const N = COLS * ROWS
export const NB = Array.from({ length: N }, (_, i) => {
  const r = Math.floor(i / COLS), c = i % COLS, o = []
  if (r > 0) o.push(i - COLS); if (r < ROWS - 1) o.push(i + COLS); if (c > 0) o.push(i - 1); if (c < COLS - 1) o.push(i + 1)
  return o
})
const dist = (a, b) => Math.abs(a % COLS - b % COLS) + Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS))
export const clone = s => ({ ...s, tiles: s.tiles.map(t => ({ ...t, b: t.b && { ...t.b } })), offer: s.offer.slice(), returning: s.returning.map(p => ({ ...p })), stats: { ...s.stats } })

// Mark 0 has the gentle spring tide, mark 1 the full one, and each mark after that asks for more folk.
export const goalsFor = (mark, first) => { const k = Math.max(0, mark - 1); return { town: first ? 12 : GOAL.town + 2 * k, sea: GOAL.sea + 2 * k, both: GOAL.both + k } }
export function newRun({ seed, shore, omen = 'calm', pool, mark = 0, first = false }) {
  const s = { v: 1, seed, rng: seed | 0, shore, omen, pool, mark, goal: goalsFor(mark, first), first, t: 0, shift: 0, wood: 5, free: true, returning: [], offer: [], noCottage: 0, over: false, stats: { swept: 0, turned: 0, fish: 0, pearls: 0, walls: 0, lost: 0 } }
  s.tiles = makeHeights(s, shore).map(h => ({ h, wall: false, b: null }))
  Object.assign(s, makeTides(s, omen))
  if (mark === 0) s.levels = s.levels.map((l, t) => t === TIDES - 1 ? 5 : Math.min(4, l))   // a gentler spring tide until you've beaten it once
  if (omen === 'ruins') { let n = 0; while (n < 3) { const i = irnd(s, N); if (!s.tiles[i].b) { s.tiles[i].b = mk(pick(s, pool.filter(p => p !== 'cottage'))); n++ } } }
  deal(s)
  if (first) s.offer = ['cottage', 'oyster', 'net']
  return s
}
const mk = type => ({ type, town: 0, sea: 0, wetLast: false })
export function deal(s) {
  const rest = shuffle(s, s.pool.filter(p => p !== 'cottage')).slice(0, 3)
  const cot = s.noCottage >= 2 || irnd(s, 100) < 30
  s.noCottage = cot ? 0 : s.noCottage + 1
  if (cot) rest[irnd(s, 3)] = 'cottage'
  s.offer = rest
}
export const levelAt = (s, t) => s.levels[t] + (t === s.t ? s.shift : 0)
export const wallCost = s => COST.wall + (s.omen === 'sand' ? 1 : 0)
export const digCost = s => s.omen === 'sand' ? 0 : COST.dig

// Player actions. Each returns an error string, or null when it worked.
export function place(s, slot, i) {
  const t = s.tiles[i], type = s.offer[slot]
  if (!type) return 'Already placed'
  if (t.b) return 'Something already stands here'
  if (t.wall) return 'There is a wall here'
  if (!s.free) { if (s.wood < COST.extra) return `A second building costs ${COST.extra} wood`; s.wood -= COST.extra }
  s.free = false; t.b = mk(type); s.offer[slot] = null
  return null
}
export function wall(s, i) {
  const t = s.tiles[i]
  if (t.b) return 'Something already stands here'
  if (t.wall) return 'Already a wall'
  if (s.wood < wallCost(s)) return `A wall costs ${wallCost(s)} wood`
  s.wood -= wallCost(s); t.wall = true; s.stats.walls++
  return null
}
export function dig(s, i) {
  const t = s.tiles[i]
  if (t.b) return 'You can\u2019t dig under a building'
  if (!t.wall && t.h === 0) return 'This is as deep as it goes'
  if (s.wood < digCost(s)) return `Digging costs ${digCost(s)} wood`
  s.wood -= digCost(s)
  if (t.wall) t.wall = false; else t.h--
  return null
}
// Everyone inside comes along. Each move in a run costs 1 more than the last.
export const moveCost = s => COST.move + (s.moves || 0)
export function move(s, from, i) {
  const a = s.tiles[from], t = s.tiles[i]
  if (!a?.b) return 'There is no building here to move'
  if (t.b) return 'Something already stands here'
  if (t.wall) return 'There is a wall here'
  if (s.wood < moveCost(s)) return `Moving a building costs ${moveCost(s)} wood`
  s.wood -= moveCost(s); s.moves = (s.moves || 0) + 1; t.b = a.b; a.b = null
  return null
}
export function reroll(s) {
  if (s.wood < COST.reroll) return `New driftage costs ${COST.reroll} wood`
  if (!s.offer.some(Boolean)) return 'Nothing left to swap'
  s.wood -= COST.reroll
  const keep = s.offer.map(o => !o); deal(s); s.offer = s.offer.map((o, k) => keep[k] ? null : o)
  return null
}

// Where the water goes. The sea reaches every tile lower than the tide that it can flow to,
// each by its lowest, shortest route. Those routes form streams, and a stream's
// strength is how many tiles it feeds. Goods always follow the strongest branch.
export function water(s, level) {
  const T = s.tiles, bonus = new Array(N).fill(0)
  let w
  for (let pass = 0; pass < 6; pass++) {
    w = flood(T, level, bonus)
    let changed = false
    for (let i = 0; i < N; i++) {
      const b = T[i].b
      if (!b || w.wet[i]) continue
      if (b.type === 'pump') for (const j of NB[i]) if (!(bonus[j] & 1)) { bonus[j] |= 1; changed = true }
      if (b.type === 'mill') for (const j of NB[i]) if (T[j].wall && !(bonus[j] & 2)) { bonus[j] |= 2; changed = true }
    }
    if (!changed) break
  }
  const calm = new Array(N).fill(false)
  for (let i = 0; i < N; i++) if (T[i].b?.type === 'kelp' && w.wet[i]) { calm[i] = true; for (const j of NB[i]) calm[j] = true }
  w.calm = calm
  w.rip = w.flow.map((f, i) => w.wet[i] && f >= (s.t === TIDES - 1 ? SPRING_RIP : RIP) && !calm[i])
  w.level = level
  return w
}
function flood(T, level, bonus) {
  const eh = T.map((t, i) => t.h + (t.wall ? WALL_H : 0) + (bonus[i] & 1) + (bonus[i] & 2 ? 1 : 0))
  const cost = new Array(N).fill(Infinity), parent = new Array(N).fill(-2), wet = new Array(N).fill(false), order = []
  const enter = i => 0.6 + Math.max(0, eh[i]) ** 2 * 0.45
  for (let c = 0; c < COLS; c++) { const i = (ROWS - 1) * COLS + c; if (eh[i] < level) { cost[i] = enter(i); parent[i] = -1 } }
  for (;;) {
    let k = -1
    for (let i = 0; i < N; i++) if (!wet[i] && cost[i] < Infinity && (k < 0 || cost[i] < cost[k] - 1e-9)) k = i
    if (k < 0) break
    wet[k] = true; order.push(k)
    for (const j of NB[k]) if (!wet[j] && eh[j] < level) { const n = cost[k] + enter(j); if (n < cost[j] - 1e-9) { cost[j] = n; parent[j] = k } }
  }
  const flow = new Array(N).fill(0), next = new Array(N).fill(-1)
  for (let q = order.length - 1; q >= 0; q--) { const i = order[q]; flow[i]++; if (parent[i] >= 0) flow[parent[i]] += flow[i] }
  for (const i of order) { const p = parent[i]; if (p >= 0 && (next[p] < 0 || flow[i] > flow[next[p]])) next[p] = i }
  return { wet, parent, next, flow, order, cost, eh }
}
export function inletFor(w, col) {
  let best = -1, bd = 99
  for (let c = 0; c < COLS; c++) { const i = (ROWS - 1) * COLS + c; if (!w.wet[i]) continue; const d = Math.abs(c - col); if (d < bd || (d === bd && w.flow[i] > w.flow[best])) { best = i; bd = d } }
  return best
}

export const townCap = (s, w, i) => HOME_CAP + (NB[i].some(j => s.tiles[j].b?.type === 'kelp' && !w.wet[j]) ? 2 : 0)

// Plays one whole tide on `s`. Returns the water and a list of events for the screen to act out.
export function tide(s, level = levelAt(s, s.t)) {
  const T = s.tiles, w = water(s, level), ev = []
  const say = (beat, kind, d) => ev.push({ beat, kind, ...d })
  const is = (i, type, wetness) => T[i].b?.type === type && w.wet[i] === wetness
  const near = (i, type, wetness) => NB[i].filter(j => is(j, type, wetness))
  const homes = []; for (let i = 0; i < N; i++) if (T[i].b?.type === 'cottage') homes.push(i)
  const floats = i => w.wet[i] && near(i, 'boatyard', false).length > 0
  const livable = i => !w.wet[i] || floats(i)
  const cap = homes.reduce((o, i) => (o[i] = townCap(s, w, i), o), {})
  const townRoom = i => livable(i) ? cap[i] - T[i].b.town : 0
  const seaRoom = i => w.wet[i] && !w.rip[i] ? HOME_CAP - T[i].b.sea : 0
  let gained = 0
  const earn = (i, n, beat) => { if (n > 0) { gained += n; say(beat, 'wood', { i, n }) } }

  // 1. The water arrives, and everyone it doesn't suit looks for somewhere else.
  const moving = []
  for (const i of homes) {
    const b = T[i].b
    if (b.town && !livable(i)) {
      let n = b.town; b.town = 0
      if (near(i, 'chapel', true).length) { const k = Math.min(n, HOME_CAP - b.sea); if (k > 0) { b.sea += k; n -= k; s.stats.turned += k; say('flood', 'turn', { i, n: k }) } }
      if (n) moving.push({ i, n, who: 'town' })
    } else if (b.town > cap[i]) { moving.push({ i, n: b.town - cap[i], who: 'town' }); b.town = cap[i] }
    if (b.sea && !w.wet[i] && !NB[i].some(j => T[j].b?.type === 'pump' && T[j].b.wetLast)) { moving.push({ i, n: b.sea, who: 'sea' }); b.sea = 0 }
  }
  for (let i = 0; i < N; i++) if (T[i].b?.type === 'chapel' && T[i].b.town && w.wet[i]) { moving.push({ i, n: T[i].b.town, who: 'town' }); T[i].b.town = 0 }
  for (const m of moving) {
    const room = m.who === 'town' ? townRoom : seaRoom
    for (let k = 0; k < m.n; k++) {
      let to = homes.filter(j => room(j) > 0).sort((a, b) => dist(a, m.i) - dist(b, m.i) || a - b)[0]
      if (to === undefined && m.who === 'town') { for (let j = 0; j < N; j++) if (is(j, 'chapel', false) && T[j].b.town < 4) { to = j; break } }
      if (to === undefined) { s.stats.lost++; say('flood', 'leave', { i: m.i, who: m.who }) }
      else { T[to].b[m.who]++; say('flood', 'move', { i: m.i, to, who: m.who }) }
    }
  }
  // 2. The flood carries fish inland, and any pearls a drowned lighthouse called back.
  const fed = {}, split = {}, pearlsOut = []
  let ferry = 0; for (let i = 0; i < N; i++) if (is(i, 'boatyard', true)) ferry++
  const feed = (i, k) => { const n = Math.min(townRoom(i), 1 + near(i, 'smoke', false).length); T[i].b.town += n; s.stats.fish++; say('flood', 'feed', { i, n, id: k }) }
  let uid = 0
  const swim = (start, path) => {
    const id = uid++, ride = { beat: 'flood', kind: 'ride', good: 'fish', id, path: path.slice(), end: 'stray' }
    ev.push(ride)
    for (let i = start; ; i = w.next[i]) {
      ride.path.push(i)
      if (is(i, 'net', true) && !split[i]) { split[i] = true; say('flood', 'split', { i, id }); if (w.next[i] >= 0) queue.push([w.next[i], [i]]); else queue.push([i, []]) }
      if (is(i, 'oyster', true) && !fed[i]) { fed[i] = true; ride.end = 'oyster'; ride.to = i; return }
      if (is(i, 'cottage', true) && townRoom(i) > 0) { ride.end = 'home'; ride.to = i; feed(i, id); return }
      const bank = []
      for (const j of NB[i]) {
        if (is(j, 'cottage', false) && townRoom(j) > 0) bank.push([j, -1])
        if (is(j, 'net', false)) for (const k of NB[j]) if (k !== i && is(k, 'cottage', false) && townRoom(k) > 0) bank.push([k, j])
      }
      if (bank.length) { bank.sort((a, b) => a[1] - b[1] || townRoom(b[0]) - townRoom(a[0]) || a[0] - b[0]); const [h, via] = bank[0]; ride.end = 'home'; ride.to = h; ride.via = via; feed(h, id); return }
      if (w.next[i] < 0) break
    }
    if (ferry > 0) { const h = homes.filter(j => townRoom(j) > 0).sort((a, b) => dist(a, ride.path.at(-1)) - dist(b, ride.path.at(-1)))[0]; if (h !== undefined) { ferry--; ride.end = 'home'; ride.to = h; ride.via = -2; feed(h, id); return } }
    s.stats.astray = (s.stats.astray || 0) + 1
  }
  const queue = [], cols = (s.shoals[s.t] || []).slice()
  for (let i = 0; i < N; i++) if (is(i, 'lighthouse', false)) cols.push(i % COLS)
  for (const c of cols) { const r = inletFor(w, c); if (r >= 0) queue.push([r, [-1 - c]]) }
  while (queue.length) { const [a, p] = queue.shift(); swim(a, p) }

  const settle = (i, black, id, beat) => { const n = Math.min(seaRoom(i), black ? 2 : 1); T[i].b.sea += n; s.stats.pearls++; say(beat, 'settle', { i, n, id }) }
  const called = s.returning; s.returning = []
  for (const p of called) {
    const r = inletFor(w, p.col); if (r < 0) { s.returning.push(p); continue }
    const ride = { beat: 'flood', kind: 'ride', good: 'pearl', id: uid++, path: [-1 - p.col], end: 'rest', black: p.black }; ev.push(ride)
    let last = r, done = false
    for (let i = r; i >= 0; i = w.next[i]) {
      last = i; ride.path.push(i)
      if (is(i, 'smoke', true) && !p.black) { p.black = true; ride.blackAt = ride.path.length - 1 }
      if (is(i, 'cottage', true) && seaRoom(i) > 0) { settle(i, p.black, ride.id, 'flood'); ride.end = 'home'; ride.to = i; done = true; break }
    }
    if (!done) pearlsOut.push({ i: last, black: p.black, old: true })
  }
  // 3. High water: the drowned half of the town goes to work, and the dry half carries on.
  for (let i = 0; i < N; i++) {
    const b = T[i].b; if (!b) continue
    if (b.type === 'cottage' && w.rip[i] && b.sea) { const n = s.t === TIDES - 1 ? b.sea : Math.min(2, b.sea); b.sea -= n; s.stats.swept += n; say('high', 'swept', { i, n }) }
    if (b.type === 'oyster') {
      if (w.wet[i]) { pearlsOut.push({ i }); if (fed[i]) pearlsOut.push({ i }) }
      else if (b.wetLast) { const h = near(i, 'cottage', false).filter(j => townRoom(j) > 0)[0]; if (h !== undefined) { say('high', 'hand', { i, to: h }); feed(h, -1); ev.at(-1).beat = 'high' } }
    }
    if (b.type === 'bell') {
      if (!w.wet[i]) earn(i, NB[i].filter(j => T[j].b?.town > 0).length, 'high')
      else if (w.flow[i] >= BELL_AT && !w.calm[i]) { const h = homes.filter(j => seaRoom(j) > 0).sort((a, c) => dist(a, i) - dist(c, i) || a - c)[0]; if (h !== undefined) { T[h].b.sea++; say('high', 'ring', { i, to: h }) } }
    }
    if (b.type === 'mill' && w.wet[i] && !w.calm[i]) earn(i, Math.min(3, Math.floor(w.flow[i] / 4)), 'high')
  }
  // 4. The ebb carries pearls back out to sea.
  const lamp = T.some((t, i) => is(i, 'lighthouse', true))
  pearlsOut.sort((a, b) => w.cost[a.i] - w.cost[b.i])
  for (const p of pearlsOut) {
    const ride = { beat: 'ebb', kind: 'ride', good: 'pearl', id: uid++, path: [p.i], end: 'sea', black: p.black }; ev.push(ride)
    let done = false
    for (let i = w.parent[p.i]; i >= 0; i = w.parent[i]) {
      ride.path.push(i)
      if (is(i, 'smoke', true) && !p.black) { p.black = true; ride.blackAt = ride.path.length - 1 }
      if (is(i, 'cottage', true) && seaRoom(i) > 0) { settle(i, p.black, ride.id, 'ebb'); ride.end = 'home'; ride.to = i; done = true; break }
    }
    if (!done) { const col = ride.path.at(-1) % COLS; ride.path.push(-1 - col); if (lamp) { s.returning.push({ col, black: !!p.black }); ride.end = 'called' } else { s.stats.washed = (s.stats.washed || 0) + 1 } }
  }
  // 5. Low water again. The tide leaves driftwood, and the moon has its say.
  let shift = 0
  for (let i = 0; i < N; i++) { const b = T[i].b; if (!b) continue; if (b.type === 'moon') shift += w.wet[i] ? 1 : -1; b.wetLast = w.wet[i] }
  s.shift = Math.max(-1, Math.min(1, shift))
  const drift = BASE_WOOD + (s.omen === 'timber' ? 2 : 0) - (s.omen === 'fat' ? 1 : 0)
  s.wood += gained + drift
  s.t++; s.free = true
  if (s.t >= TIDES) s.over = true
  return { w, ev, gained, drift, ...count(s) }
}
export function count(s) { let town = 0, sea = 0; for (const t of s.tiles) if (t.b) { town += t.b.town; sea += t.b.sea } return { town, sea } }
export function ending(s) {
  const { town, sea } = count(s), g = s.goal
  if (town >= g.both && sea >= g.both) return 'slack'
  if (town >= g.town) return 'shore'
  if (sea >= g.sea) return 'sea'
  return 'lost'
}
export function endTurn(s) { const r = tide(s); if (!s.over) deal(s); return r }
export { B, OMENS, SHORES, TIDES, COST, N }
