// One run: eight dawns, what's on offer, coins, who stays and who packs.
import { PIECES, CARDS, DIRS, LARK_NAMES, PALE_NAMES } from './pieces.js'
import { simulate, canBuild, at, N, LAST, RULE, income, inSquare, dist } from './sim.js'

export const EVENTS = {
  clear: { name: 'Clear', text: 'Nothing but sky.' },
  cloud: { name: 'Cloudbank', text: 'Clouds from noon until two. The whole town is shade.' },
  market: { name: 'Market day', text: 'Each new friendship pays 2 coins.' },
  guild: { name: 'Guild day', text: 'Extra buildings cost 2 coins less.' },
  wind: { name: 'Windy', text: 'Smoke drifts twice as far. Washing stays indoors.' },
}
export const TOWNS = {
  noonstead: { name: 'Noonstead', text: 'A quiet square and an old keep.', start: ['dim', 'cottage', 'cottage', 'garden', 'ruin'], ponds: 3, coins: 3 },
  saltpan: { name: 'Saltpan', text: 'Water everywhere, two old mirrors.', start: ['dim', 'cottage', 'cottage', 'mirror', 'mirror', 'ruin'], ponds: 9, coins: 3 },
  overgable: { name: 'Overgable', text: 'Three keeps. Shade is easy, sun is not.', start: ['dim', 'cottage', 'cottage', 'ruin', 'ruin', 'ruin'], ponds: 2, coins: 4 },
  nettlewick: { name: 'Nettlewick', text: 'Lark country. Just one Pale, who makes parasols.', start: ['parasol', 'cottage', 'cottage', 'cottage', 'garden', 'laundry'], ponds: 3, coins: 5 },
}
const FIRST = ['cottage', 'dim', 'garden', 'tower', 'mirror', 'laundry', 'teahouse', 'mason']
export const UNLOCKS = [['parasol', 'bakery'], ['theatre', 'halfway']] // after your first and second finished runs
export const TOWN_ORDER = ['noonstead', 'overgable', 'saltpan', 'nettlewick']
export const unlockedCards = runs => [...FIRST, ...UNLOCKS.slice(0, runs).flat()]
export const unlockedTowns = runs => TOWN_ORDER.slice(0, Math.min(4, runs + 1))
const WEIGHT = { cottage: 3, dim: 3, garden: 2, tower: 2, mirror: 2, laundry: 2, bakery: 1.6, parasol: 1.6, teahouse: 1.6, mason: 1.6, theatre: 1.6, halfway: 1.6 }

function rand(st) { let t = (st.rng = (st.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (st, a) => a[Math.floor(rand(st) * a.length)]

function nameFor(st, list, used) { const free = list.filter(n => !used.includes(n)); return free.length ? pick(st, free) : pick(st, list) + ' II' }
function addBuilding(st, type, x, y, rot = 0) {
  const p = PIECES[type], b = { id: st.nextId++, type, x, y, h: p.h, rot }
  st.town.b.push(b)
  const made = { l: null, p: [] }
  for (let i = 0; i < (p.lark || 0); i++) { const l = { id: st.nextId++, name: nameFor(st, LARK_NAMES, st.names), home: b.id, dim: 0 }; st.names.push(l.name); st.town.larks.push(l); made.l = l }
  for (let i = 0; i < (p.pale || 0); i++) { const q = { id: st.nextId++, name: nameFor(st, PALE_NAMES, st.names), home: b.id, friends: [], lonely: 0, parasol: type === 'parasol' }; st.names.push(q.name); st.town.pale.push(q); made.p.push(q) }
  if (type === 'halfway') made.p[0].friends.push(made.l.id)
  return b
}

export function newRun(seed, townId = 'noonstead', cards = CARDS) {
  const st = { v: 1, seed, rng: seed | 0, townId, cards, day: 1, coins: TOWNS[townId].coins, builds: 0, nextId: 1, names: [], phase: 'plan', log: [], left: { lark: 0, pale: 0 }, offers: [], events: [], town: null, rerolls: 0 }
  const T0 = TOWNS[townId]
  for (let tries = 0; ; tries++) {
    st.nextId = 1; st.names = []
    st.town = { b: [], ponds: [], larks: [], pale: [], wind: pick(st, [1, 3, 1, 3, 2]) }
    if (T0.ponds > 4) {
      let x = Math.floor(rand(st) * N), y = pick(st, [1, 6])
      for (let i = 0; i < T0.ponds; i++) { const px = i, py = Math.min(8, Math.max(0, y + (rand(st) < .3 ? 1 : 0))); if (!inSquare(px, py) && i !== x) st.town.ponds.push([px, py]) }
    } else for (let i = 0; i < T0.ponds; i++) { const x = Math.floor(rand(st) * N), y = Math.floor(rand(st) * N); if (canBuild(st.town, x, y)) st.town.ponds.push([x, y]) }
    let ok = true
    for (const type of T0.start) {
      let x, y, n = 0
      do { x = Math.floor(rand(st) * N); y = Math.floor(rand(st) * N) } while (++n < 200 && (!canBuild(st.town, x, y) || st.town.b.some(b => Math.abs(b.x - x) + Math.abs(b.y - y) < 2)))
      if (n >= 200) { ok = false; break }
      addBuilding(st, type, x, y, Math.floor(rand(st) * 4))
    }
    if (!ok) continue
    const r = simulate(st.town, 1), f = r.walkers.reduce((n, w) => n + w.calls.length, 0)
    const free = st.town.larks.every(l => r.light.sun.get(l.home) >= RULE.larkSun + 1)
    if ((f >= 1 && f <= 3 && free && r.dark < 6) || tries > 60) break
  }
  const bag = ['cloud', 'market', 'guild', 'wind', 'clear', 'clear', 'cloud', 'market']
  for (let i = bag.length - 1; i; i--) { const j = Math.floor(rand(st) * (i + 1));[bag[i], bag[j]] = [bag[j], bag[i]] }
  st.events = ['clear', ...bag.slice(0, 6), 'clear']
  deal(st)
  return st
}
function deal(st) {
  const pool = st.cards.filter(c => !st.offers.includes(c)), out = []
  while (out.length < 3 && pool.length) {
    let w = pool.reduce((a, c) => a + WEIGHT[c], 0) * rand(st), i = 0
    while ((w -= WEIGHT[pool[i]]) > 0 && i < pool.length - 1) i++
    out.push(pool.splice(i, 1)[0])
  }
  // a town with nobody left to call on can always start again
  if (st.day <= 2 && !out.some(c => PIECES[c].pale || PIECES[c].lark)) out[0] = st.town.pale.length < 3 ? 'dim' : 'cottage'
  st.offers = out
}
export const event = st => st.events[st.day - 1]
export const buildCost = st => st.builds === 0 ? 0 : Math.max(1, 3 * st.builds + 1 - (event(st) === 'guild' ? 2 : 0))
export const DEMOLISH = 2, REROLL = 2, RAISE = 4, MAXH = 6
export const clone = o => JSON.parse(JSON.stringify(o))

export function withPiece(st, type, x, y, rot) {
  const c = clone(st); addBuilding(c, type, x, y, rot); return c
}
export function place(st, i, x, y, rot) {
  const cost = buildCost(st), type = st.offers[i]
  if (!type || cost > st.coins || !canBuild(st.town, x, y)) return null
  st.coins -= cost; st.builds++
  st.offers[i] = null
  return addBuilding(st, type, x, y, rot)
}
// A Lark family has to live within 2 tiles to do the lifting.
export const liftersFor = (st, b) => st.town.larks.filter(l => dist(st.town.b.find(q => q.id === l.home), b) <= 2)
export const canRaise = (st, b) => b.h < MAXH && liftersFor(st, b).length > 0
export function raise(st, id) {
  const b = st.town.b.find(b => b.id === id)
  if (!b || st.coins < RAISE || !canRaise(st, b)) return false
  st.coins -= RAISE; b.h = Math.min(MAXH, b.h + 1)
  return true
}
export function demolish(st, id) {
  if (st.coins < DEMOLISH) return false
  st.coins -= DEMOLISH
  removeHome(st, id)
  st.town.b = st.town.b.filter(b => b.id !== id)
  return true
}
function removeHome(st, id) {
  const gone = st.town.larks.filter(l => l.home === id).map(l => l.id)
  st.town.larks = st.town.larks.filter(l => l.home !== id)
  st.town.pale = st.town.pale.filter(p => p.home !== id)
  for (const p of st.town.pale) p.friends = p.friends.filter(f => !gone.includes(f))
}
export function reroll(st) { if (st.coins < REROLL) return false; st.coins -= REROLL; st.rerolls++; deal(st); return true }
export const today = st => simulate(st.town, st.day, event(st))
export const midsummer = st => simulate(st.town, LAST, 'clear', true)

export function endDay(st, r) {
  const news = []
  st.coins += income(r)
  for (const w of r.walkers) { const p = st.town.pale.find(p => p.id === w.id); p.friends = w.friends; p.parasol = w.parasol; p.lonely = w.lonely }
  for (const l of r.larks) st.town.larks.find(q => q.id === l.id).dim = l.dim
  if (st.day === LAST) { st.phase = 'over'; st.result = verdict(st, r); return news }
  for (const g of r.leaving) {
    if (g.lark) {
      const l = st.town.larks.find(l => l.id === g.lark)
      if (!l) continue
      st.town.larks = st.town.larks.filter(q => q !== l); st.left.lark++
      for (const p of st.town.pale) p.friends = p.friends.filter(f => f !== l.id)
      news.push(g.dial ? `${l.name}'s family left. “The sundial's no use to anyone.”` : `${l.name}'s family left. Too many dim days.`)
    } else {
      const p = st.town.pale.find(p => p.id === g.pale)
      if (!p) continue
      st.town.pale = st.town.pale.filter(q => q !== p); st.left.pale++
      news.push(`${p.name} left. Two days indoors with nobody to see.`)
    }
  }
  if (!st.town.larks.length && !st.town.pale.length) { st.phase = 'over'; st.result = { kind: 'empty', guests: 0, dark: r.dark }; return news }
  st.day++; st.builds = 0
  for (const b of st.town.b) if (b.type === 'mason' && st.town.larks.some(l => l.home === b.id)) {
    const [dx, dy] = DIRS[b.rot], o = at(st.town, b.x + dx, b.y + dy)
    if (o && o.h < 6) { o.h = Math.min(6, o.h + 1); news.push(`The mason added a storey to the ${PIECES[o.type].name}.`) }
  }
  st.offers = []; deal(st)
  return news
}
export function verdict(st, r) {
  const table = r.guests >= RULE.seats * 2, night = r.fullDark && st.town.pale.length >= RULE.nightPale
  return { kind: table && night ? 'eclipse' : table ? 'table' : night ? 'night' : 'none', guests: r.guests, seated: r.seated, dark: r.dark, coins: st.coins, pale: st.town.pale.length, larks: st.town.larks.length }
}
