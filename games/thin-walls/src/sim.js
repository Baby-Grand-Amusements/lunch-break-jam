// The rules of the night. Plain data in, plain data out: the state is JSON, so it saves and bots can play it.
import { LODGERS, EVENTS, DAWN_EVENTS, TYPES, COLS, ROWS, ROOMS, HOUR, NIGHT, BASE, FIXTURES } from './data.js'

export const TUNE = {
  temperUp: 1.7, temperDown: .5, temperSoothe: 1.6, moveTemper: 12,
  sleepy: 1.6, sleepySoothe: 2.4, sleepyLost: 4,
  wake: 9, settle: 5,
  bangAt: 50, bangTime: 4, slamTime: 4,
  arrivals: [0, 42, 86, 132, 180, 230, 284, 338], patience: 34,
  napMin: 110, napMore: 60, beds: 9, strikes: 3, cupMax: 3, coffeeTime: 70,
  songNeed: 100, songRate: .7, songPer: .08, songDecay: .35, bangKnock: 9, songLodgers: 4, verses: [4, 6, 8],
  each: [1, 1, 2], // the last verse wants two of every part
}
const TICK = .1

export const colOf = r => r % COLS, rowOf = r => r / COLS | 0
export const roomNo = r => (rowOf(r) + 1) * 100 + colOf(r) + 1

// ---- random, kept in the state so a saved night carries on the same way
export function rnd(s) {
  s.rng = s.rng + 0x6D2B79F5 | 0
  let t = Math.imul(s.rng ^ s.rng >>> 15, 1 | s.rng)
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
  return ((t ^ t >>> 14) >>> 0) / 4294967296
}
const pick = (s, a) => a[rnd(s) * a.length | 0]
const shuffle = (s, a) => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = rnd(s) * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a }

// ---- setting up a night
export function newNight(seed, unlocked = []) {
  const s = {
    v: 1, seed, rng: seed * 7919 | 0, t: 0, acc: 0, lodgers: [], door: null, nextArrival: 0, cups: 2, strikes: 0,
    song: 0, songOn: false, singing: false, ready: false, groove: [], near: [], thickH: [], thickV: [], pipes: [], fixtures: [], events: [], bangs: [],
    trips: [], pairs: [], log: [], found: [], over: null, timers: {}, refused: 0, left: [], wokenBy: {}, peak: 0, lastHour: 0,
  }
  const pool = [...BASE, ...unlocked]; s.unl = unlocked
  // thick walls: v = between col c and c+1 on a row, h = between row r and r+1 on a column
  const vs = [], hs = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS - 1; c++) vs.push(r * COLS + c)
  for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS; c++) hs.push(r * COLS + c)
  s.thickV = shuffle(s, vs).slice(0, 2 + (rnd(s) * 2 | 0)); s.thickH = shuffle(s, hs).slice(0, 2)
  // pipes: two rooms that are not already neighbors, no room twice
  const used = new Set
  for (let n = 0; n < 400 && s.pipes.length < 3; n++) {
    const a = rnd(s) * ROOMS | 0, b = rnd(s) * ROOMS | 0, d = Math.abs(colOf(a) - colOf(b)) + Math.abs(rowOf(a) - rowOf(b))
    if (d < 2 || d > 4 || used.has(a) || used.has(b)) continue
    used.add(a); used.add(b); s.pipes.push({ a: Math.min(a, b), b: Math.max(a, b), open: false })
  }
  const ft = shuffle(s, TYPES), fr = shuffle(s, [...Array(ROOMS).keys()])
  s.fixtures = [0, 1].map(i => ({ room: fr[i], type: ft[i] }))
  // what the night has planned
  const ev = shuffle(s, Object.keys(EVENTS)), slots = [95, 215, 315]
  const seen = new Set
  for (const id of ev) {
    if (s.events.length == 3) break
    if (seen.has(EVENTS[id].type)) continue
    seen.add(EVENTS[id].type)
    s.events.push({ id, start: slots[s.events.length] + (rnd(s) * 35 | 0), dur: EVENTS[id].dur })
  }
  const dawn = pick(s, Object.keys(DAWN_EVENTS))
  s.events.push({ id: dawn, start: 412 + (rnd(s) * 14 | 0), dur: DAWN_EVENTS[dawn].dur, dawn: 1 })
  // two people are already in: one who is easy, one who is not
  const first = shuffle(s, pool.filter(id => id != 'echo' && id != 'corvina')).slice(0, 2)
  const spots = shuffle(s, [...Array(ROOMS).keys()].filter(r => !s.fixtures.some(f => f.room == r)))
  s.lodgers = first.map((id, i) => makeLodger(id, spots[i]))
  s.pool = shuffle(s, pool.filter(id => !first.includes(id)))
  s.poolAll = pool
  arrive(s)
  refresh(s)
  return s
}
const makeLodger = (id, room) => ({ id, room, asleep: false, drowsy: 20, rest: 70, temper: 0, banged: false, coffee: 0, since: 0 })
export const evInfo = e => EVENTS[e.id] || DAWN_EVENTS[e.id]
export const eventOn = (s, e) => s.t >= e.start && s.t < e.start + e.dur
export const get = (s, id) => s.lodgers.find(l => l.id == id)
export const at = (s, room) => s.lodgers.find(l => l.room === room)
export const clock = t => { const m = Math.floor(t / HOUR * 60 + 1e-6), h = (22 + (m / 60 | 0)) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')}` }

function log(s, kind, who, o = {}) { s.log.push({ t: s.t, n: (s.logN = (s.logN || 0) + 1), kind, who, ...o }); if (s.log.length > 160) s.log.shift() }
function secret(s, id, who) { if (!s.found.includes(id)) { s.found.push(id); log(s, 'secret', who, { secret: id }) } }

function arrive(s) {
  // the pool turns over: people you sent away can come back later
  const here = new Set(s.lodgers.map(l => l.id))
  const can = s.pool.filter(id => !here.has(id) && !s.left.includes(id))
  if (!can.length) return
  s.pool = [...can.slice(2), ...can.slice(0, 2)]
  if (s.singing) { log(s, 'passed', can[0], { other: can[1] }); return } // nobody takes a room in that racket
  s.door = { ids: can.slice(0, 2), until: s.t + TUNE.patience }
  log(s, 'door', s.door.ids[0], { other: s.door.ids[1] })
  const dog = get(s, 'biscuit')
  if (dog && dog.room != null && s.t > 0 && !s.found.includes('guard') && !dog.guard) {
    if (dog.asleep) { dog.asleep = false; dog.rest = 70; log(s, 'wake', 'biscuit', { by: 'door' }) }
    dog.drowsy = Math.min(dog.drowsy, 30)
  }
}

// ---- how sound travels
export function wallCost(s, a, b) { // neighbors only
  const lo = Math.min(a, b)
  return (Math.abs(a - b) == 1 ? s.thickV : s.thickH).includes(lo) ? 2 : 1
}
export function neighbors(r) {
  const o = [], c = colOf(r), w = rowOf(r)
  if (c > 0) o.push(r - 1); if (c < COLS - 1) o.push(r + 1)
  if (w > 0) o.push(r - COLS); if (w < ROWS - 1) o.push(r + COLS)
  return o
}
// distances from one room to all, with the way back for drawing. how: 'wall' or 'pipe'
export function reach(s, from, { down = false, pipes = s.pipes } = {}) {
  const d = Array(ROOMS).fill(99), prev = Array(ROOMS).fill(null), done = Array(ROOMS).fill(false)
  d[from] = 0
  for (; ;) {
    let r = -1
    for (let i = 0; i < ROOMS; i++) if (!done[i] && d[i] < 99 && (r < 0 || d[i] < d[r])) r = i
    if (r < 0) break
    done[r] = true
    const go = (to, w, how) => { if (d[r] + w < d[to]) { d[to] = d[r] + w; prev[to] = { from: r, how } } }
    for (const p of pipes) if (p.open) { if (p.a == r) go(p.b, 0, 'pipe'); if (p.b == r) go(p.a, 0, 'pipe') }
    for (const n of neighbors(r)) {
      if (down && rowOf(n) != rowOf(r)) { if (n < r) go(n, .5, 'wall'); continue }
      go(n, wallCost(s, r, n), 'wall')
    }
  }
  return { d, prev }
}
export function pathTo(rc, to) {
  const p = [{ room: to }]
  for (let r = to, g = 0; rc.prev[r] && g++ < 20;) { const q = rc.prev[r]; p[0].how = q.how; p.unshift({ room: q.from }); r = q.from }
  return p
}

const inPair = (s, id) => s.pairs.find(p => p.includes(id))
export const partner = (s, id) => { const p = inPair(s, id); return p && (p[0] == id ? p[1] : p[0]) }
export const isTomasUp = s => s.t >= 300 && s.t < 420

// What a lodger is making right now, before echoes
function ownNoise(s, l) {
  const L = LODGERS[l.id], n = l.asleep ? L.asleep : L.awake
  if (!n || l.room == null) return null
  let loud = n[1]
  if (l.coffee > 0 && !l.asleep) loud++
  if (l.boost) loud++
  if (l.duet) loud++
  return { type: n[0], loud: Math.min(loud, 4) }
}
function hearList(s, sources) {
  for (const l of s.lodgers) {
    l.hears = []
    if (l.room == null) continue
    for (const x of sources) {
      if (x.by == l.id) continue
      let level, love = false
      if (x.rooms) level = x.rooms.includes(l.room) ? x.level : 0
      else {
        level = x.loud - x.rc.d[l.room]
        if (x.lodger && partner(s, l.id) == x.by && level < 1) { level = 1; love = true }
      }
      if (level >= .5) l.hears.push({ key: x.key, by: x.by, type: x.type, level: Math.max(1, Math.round(level)), love })
    }
  }
}
// Everything audible, who hears what, and which parts are linked up
export function refresh(s) {
  const src = []
  for (const l of s.lodgers) {
    if (l.id == 'echo') continue
    const n = ownNoise(s, l)
    if (n) src.push({ key: l.id, by: l.id, lodger: true, room: l.room, ...n, rc: reach(s, l.room, { down: LODGERS[l.id].down }) })
  }
  for (const f of s.fixtures) if (!f.fixed) src.push({ key: 'f' + f.room, by: 'fixture', fixture: true, room: f.room, type: f.type, loud: 1, rc: reach(s, f.room) })
  for (const e of s.events) if (eventOn(s, e)) { const i = evInfo(e); src.push({ key: 'e' + e.id, by: e.id, event: true, rooms: i.rooms, type: i.type, level: i.level || 1, loud: i.level || 1 }) }
  for (const b of s.bangs) src.push({ key: 'b' + b.n, by: b.by, bang: true, room: b.room, type: 'thump', loud: b.loud, rc: reach(s, b.room) })
  hearList(s, src)
  // the Echo listens first, then repeats
  const echo = get(s, 'echo')
  if (echo && echo.room != null) {
    const h = [...echo.hears].filter(x => x.key[0] != 'b' || x.by != 'x').sort((a, b) => b.level - a.level || TYPES.indexOf(b.type) - TYPES.indexOf(a.type))[0]
    echo.copy = h ? h.type : null
    echo.asleep = !h
    if (h) {
      src.push({ key: 'echo', by: 'echo', lodger: true, room: echo.room, type: h.type, loud: 2 + (echo.boost ? 1 : 0) + (echo.coffee > 0 ? 1 : 0), rc: reach(s, echo.room) })
      hearList(s, src)
    }
  }
  // feelings first: somebody who is being annoyed plays out of time and cannot join in
  for (const l of s.lodgers) feel(s, l)
  const content = x => !x.lodger || get(s, x.by).net <= 0
  // link the parts: two noises belong together if either maker hears the other
  const parts = src.filter(x => !x.bang && content(x)), link = new Map(parts.map(x => [x.key, x.key]))
  const root = k => { while (link.get(k) != k) k = link.get(k); return k }
  const edges = []
  for (const l of s.lodgers) if (link.has(l.id)) for (const h of l.hears) if (link.has(h.key)) { edges.push([h.key, l.id]); link.set(root(h.key), root(l.id)) }
  const groups = new Map
  for (const x of parts) { const r = root(x.key); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(x) }
  let best = null
  for (const g of groups.values()) {
    const types = new Set(g.map(x => x.type)), people = g.filter(x => x.lodger)
    const sc = people.length ? types.size * 100 + people.length * 5 + g.length : 0
    if (sc && (!best || sc > best.sc)) best = { sc, types: [...types], keys: g.map(x => x.key), people: people.map(x => x.by), edges: edges.filter(e => g.some(x => x.key == e[0])) }
  }
  s.sources = src
  s.best = best
  s.ready = !!best && best.types.length == 4 && best.people.length >= TUNE.songLodgers
  s.songOn = s.singing && s.ready
  s.groove = s.songOn ? best.people : []
  s.near = !s.songOn && best && best.types.length >= 3 ? best.people : []
  for (const l of s.lodgers) {
    l.boost = s.songOn && s.groove.includes(l.id)
    l.duet = l.id == 'odile' && !l.asleep && l.hears.some(h => h.type == 'tune')
  }
  // feelings
  for (const l of s.lodgers) feel(s, l)
}
export function opinion(s, l, h) { // +1 likes, -1 hates, 0 does not mind
  const L = LODGERS[l.id]
  if (L.likes.includes(h.type)) return 1
  if (!L.hates.includes(h.type)) return 0
  if (s.groove.includes(l.id) && s.groove.includes(h.key)) return 0
  if (h.by == 'oakes' && s.found.includes('sea') && h.key == 'oakes') return 0
  if (l.id == 'quill' && l.novel) return 0
  return -1
}
function feel(s, l) {
  let like = 0, hate = 0, worst = null
  for (const h of l.hears || []) {
    h.op = opinion(s, l, h)
    if (h.op > 0) like += h.level
    if (h.op < 0) { hate += h.level; if (!worst || h.level > worst.level) worst = h }
  }
  l.like = like; l.hate = hate; l.net = hate - like; l.worst = worst
}
// Why somebody is not getting sleepy, or null
export function awakeBecause(s, l) {
  const L = LODGERS[l.id]
  if (l.asleep || l.room == null) return null
  if (l.coffee > 0) return 'coffee'
  if (s.groove.includes(l.id)) return 'groove'
  if (l.net > 0) return 'noise'
  if (l.id == 'tomas' && isTomasUp(s)) return 'dough'
  if (l.id == 'quill' && !l.novel && new Set(l.hears.map(h => h.type)).size >= 2) return 'inspired'
  if (L.needsLike && l.like <= 0) return 'needs'
  if (l.id == 'ames' && neighbors(l.room).some(r => { const o = at(s, r); return o && !o.asleep && o.id != 'echo' })) return 'duty'
  if (l.id == 'anselm' && neighbors(l.room).some(r => { const o = at(s, r); return o && o.temper >= 40 })) return 'duty'
  return null
}

// ---- orders
export function projected(s) { // who is where once the lift has done everything asked of it
  const m = new Map(s.lodgers.filter(l => l.room != null).map(l => [l.id, l.room]))
  for (const t of s.trips) m.set(t.id, t.to)
  return m
}
const roomTaken = (s, room) => { for (const [id, r] of projected(s)) if (r == room) return id; return null }
export function canPlace(s, id, room) {
  if (s.over || room == null || room < 0 || room >= ROOMS) return false
  const isNew = s.door && s.door.ids.includes(id)
  if (isNew) return roomTaken(s, room) == null
  const l = get(s, id)
  if (!l || s.trips.some(t => t.id == id)) return false
  if (l.room == null || l.room == room) return false
  const o = roomTaken(s, room)
  return !(o && s.trips.some(t => t.id == o))
}
export function place(s, id, room) {
  if (!canPlace(s, id, room)) return false
  if (s.door && s.door.ids.includes(id)) {
    const other = s.door.ids.find(x => x != id)
    s.lodgers.push(makeLodger(id, null))
    s.trips.push({ id, from: -1, to: room, t: 0, dur: 0 })
    s.door = null
    log(s, 'in', id, { room, other })
  } else {
    const o = roomTaken(s, room), from = get(s, id).room
    s.trips.push({ id, from, to: room, t: 0, dur: 0 })
    if (o) s.trips.push({ id: o, from: room, to: from, t: 0, dur: 0, swap: 1 })
    log(s, 'move', id, { room, other: o })
  }
  refresh(s)
  return true
}
export function refuse(s) { if (!s.door || s.over) return false; log(s, 'refuse', s.door.ids[0], { other: s.door.ids[1] }); s.refused++; s.door = null; return true }
export const verse = s => Math.min(2, s.song / TUNE.songNeed * 3 + 1e-6 | 0)
export const partsNeeded = s => TUNE.verses[verse(s)]
export const partCount = (s, type) => s.best ? s.best.keys.filter(k => s.sources.find(x => x.key == k)?.type == type).length : 0
// which parts this verse is short of
export const partsShort = s => TYPES.filter(t => partCount(s, t) < TUNE.each[verse(s)])
export function countIn(s) { // the Song only starts when the porter says so
  if (s.over) return false
  if (s.singing) { s.singing = false; log(s, 'hushnow', null) }
  else if (!s.ready) return false
  else { s.singing = true; s.broken = 0; log(s, 'song', s.best.people[0]) }
  refresh(s); return true
}
export function valve(s, i) {
  if (s.over || !s.pipes[i]) return false
  s.pipes[i].open = !s.pipes[i].open; s.valves = (s.valves || 0) + 1
  refresh(s); return true
}
export function canServe(s, id, cup) {
  const l = get(s, id)
  if (s.over || !l || l.room == null || s.cups < 1 || id == 'echo') return false
  return cup == 'cocoa' ? !l.asleep || l.stir < NIGHT : l.coffee <= 0 && id != 'dot' && id != 'biscuit'
}
export function serve(s, id, cup) {
  if (!canServe(s, id, cup)) return false
  const l = get(s, id)
  s.cups--
  if (cup == 'cocoa') { l.temper = Math.max(0, l.temper - 35); if (l.asleep) { l.stir = s.t + 300; l.deep = true } else { l.drowsy = Math.min(100, l.drowsy + 60); l.coffee = 0; l.cocoa = 1 } }
  else { l.coffee = TUNE.coffeeTime; l.asleep = false; l.drowsy = 0; l.temper = Math.max(0, l.temper - 10); l.cocoa = 0 }
  log(s, cup, id); refresh(s)
  return true
}

// The lift. One trip at a time.
const LIFT = { walk: .55, floor: 1.0, load: .5 }
export const roomFloor = r => r < 0 ? -1 : rowOf(r)
const walkTime = r => r < 0 ? 1.2 : LIFT.walk * (COLS - colOf(r))
export function tripPlan(from, to, liftAt) {
  const call = Math.abs(liftAt - roomFloor(from)) * LIFT.floor * .6, w1 = walkTime(from)
  const ride = Math.abs(roomFloor(from) - roomFloor(to)) * LIFT.floor, w2 = walkTime(to)
  const a = Math.max(call, w1) + LIFT.load
  return { w1, a, ride, w2, dur: a + ride + LIFT.load + w2 }
}
function stepLift(s, dt) {
  if (s.liftAt == null) s.liftAt = -1
  const tr = s.trips[0]
  if (!tr) return
  const l = get(s, tr.id)
  if (!l) { s.trips.shift(); return }
  if (!tr.dur) {
    const p = tripPlan(tr.from, tr.to, s.liftAt); tr.plan = p; tr.dur = p.dur; tr.t = 0; tr.liftFrom = s.liftAt
    if (l.room != null) { l.asleep = false; l.temper += TUNE.moveTemper; l.drowsy = Math.min(l.drowsy, 40) }
    l.room = null; refresh(s)
  }
  tr.t += dt
  if (tr.t < tr.dur) return
  s.trips.shift(); s.liftAt = roomFloor(tr.to)
  const o = at(s, tr.to)
  l.room = tr.to; l.rest = 70; l.since = s.t; l.banged = l.temper >= TUNE.bangAt
  if (o) { // swap: they set off the moment you turn up
    const t2 = s.trips.find(t => t.id == o.id)
    if (t2) { s.trips = [t2, ...s.trips.filter(t => t != t2)] } else o.room == l.room && s.trips.unshift({ id: o.id, from: o.room, to: tr.from, t: 0, dur: 0 })
    const p = tripPlan(s.trips[0].from, s.trips[0].to, s.liftAt), t = s.trips[0]
    t.plan = p; t.dur = p.dur; t.liftFrom = s.liftAt
    o.asleep = false; o.temper += TUNE.moveTemper; o.drowsy = Math.min(o.drowsy, 40); o.room = null
  }
  log(s, 'settled', l.id, { room: l.room }); refresh(s)
}

function bang(s, l) {
  const w = l.worst
  s.bangs.push({ n: s.bangN = (s.bangN || 0) + 1, room: l.room, by: l.id, loud: 2, until: s.t + TUNE.bangTime })
  log(s, 'bang', l.id, { by: w && w.by, type: w && w.type })
  if (s.songOn && !s.groove.includes(l.id) && !s.groove.includes('pallet')) { s.song = Math.max(0, s.song - TUNE.bangKnock); s.knocked = s.t }
}
function stormOut(s, l) {
  const w = l.worst
  s.bangs.push({ n: s.bangN = (s.bangN || 0) + 1, room: l.room, by: l.id, loud: 3, until: s.t + TUNE.slamTime, slam: 1 })
  log(s, 'storm', l.id, { by: w && w.by, type: w && w.type })
  const p = partner(s, l.id)
  drop(s, l.id); s.strikes++
  if (p && get(s, p)) { log(s, 'storm', p, { by: l.id, love: 1 }); drop(s, p); s.strikes++ }
  refresh(s)
  if (s.strikes >= TUNE.strikes) end(s, 'lost')
}
function drop(s, id) { s.lodgers = s.lodgers.filter(l => l.id != id); s.trips = s.trips.filter(t => t.id != id); s.pairs = s.pairs.filter(p => !p.includes(id)); s.left.push(id) }
function wake(s, l, by, type) { l.asleep = false; l.drowsy = 10; l.rest = 70; l.since = s.t; log(s, 'wake', l.id, { by, type }) }
// Nobody sleeps right through. After a couple of hours they stir, unless there was cocoa in it.
function sleep(s, l) { l.asleep = true; l.rest = 70; l.stir = s.t + (l.cocoa ? 300 : TUNE.napMin + rnd(s) * TUNE.napMore); l.deep = !!l.cocoa; l.cocoa = 0; l.since = s.t; l.temper = Math.max(0, l.temper - 15); l.banged = l.temper >= TUNE.bangAt; log(s, 'sleep', l.id) }

const hold = (s, key, on, dt) => (s.timers[key] = on ? (s.timers[key] || 0) + dt : 0)

function secrets(s, dt) {
  const adults = s.lodgers.filter(l => LODGERS[l.id].adult && !l.asleep && l.room != null && !inPair(s, l.id))
  for (const a of adults) for (const b of adults) if (a.id < b.id) {
    // Mrs. Vesper likes everything, so it takes a real admirer
    const ha = a.hears.find(h => h.key == b.id), hb = b.hears.find(h => h.key == a.id)
    const on = ha && hb && LODGERS[a.id].likes.includes(ha.type) && LODGERS[b.id].likes.includes(hb.type)
    if (hold(s, 'love' + a.id + b.id, on, dt) > 22) { s.pairs.push([a.id, b.id]); secret(s, 'love', a.id); log(s, 'love', a.id, { by: b.id }); a.temper = b.temper = 0; return }
  }
  const dog = get(s, 'biscuit'), dot = get(s, 'dot')
  if (dog && dot && !dog.guard && hold(s, 'guard', dog.room != null && dot.room != null && dog.asleep && dot.asleep && neighbors(dog.room).includes(dot.room), dt) > 15) { dog.guard = 1; secret(s, 'guard', 'biscuit') }
  const oak = get(s, 'oakes')
  if (oak && oak.asleep && hold(s, 'sea', oak.hears.some(h => h.by == 'rain'), dt) > 6) secret(s, 'sea', 'oakes')
  const q = get(s, 'quill')
  if (q && !q.novel && new Set(q.hears?.map(h => h.type)).size == 4) { q.novel = 1; secret(s, 'novel', 'quill'); if (!s.groove.includes('quill')) sleep(s, q) }
  const lull = get(s, 'lull')
  if (dot && !dot.asleep && lull && lull.asleep && dot.hears.some(h => h.key == 'lull')) { secret(s, 'lullaby', 'dot'); sleep(s, dot) }
  const echo = get(s, 'echo'), an = get(s, 'anselm')
  if (echo && an && hold(s, 'rest', an.room != null && echo.room != null && !an.asleep && neighbors(echo.room).includes(an.room), dt) > 55) { secret(s, 'rest', 'echo'); log(s, 'gone', 'echo'); drop(s, 'echo'); s.rested = 1; refresh(s) }
  if (s.songOn && s.best.keys.length >= 9) secret(s, 'encore', s.best.people[0])
}

function onHour(s) {
  s.cups = Math.min(TUNE.cupMax, s.cups + 1)
  log(s, 'hour', null)
  const lull = get(s, 'lull')
  if (lull && lull.asleep && lull.room != null && !s.trips.some(t => t.id == 'lull')) {
    const taken = new Set(projected(s).values())
    const free = [lull.room - 1, lull.room + 1].filter(r => r >= 0 && r < ROOMS && rowOf(r) == rowOf(lull.room) && !taken.has(r))
    if (free.length) { lull.room = pick(s, free); log(s, 'walk', 'lull', { room: lull.room }) }
  }
  const cor = get(s, 'corvina')
  if (cor && !cor.asleep && cor.room != null) {
    let n = 0
    for (const l of s.lodgers) if (l.asleep && l.id != 'echo' && !s.groove.includes(l.id) && l.hears.some(h => h.key == 'corvina')) { wake(s, l, 'corvina', 'tune'); n++ }
    log(s, 'highnote', 'corvina', { count: n })
  }
  if (s.lastHour == 7) {
    const tom = get(s, 'tomas')
    if (tom && tom.room != null) {
      let n = 0
      for (const l of s.lodgers) if (l.id != 'tomas' && l.hears?.some(h => h.key == 'tomas')) { l.temper = 0; l.drowsy = Math.min(100, l.drowsy + 40); n++ }
      tom.drowsy = 60
      if (n) secret(s, 'bread', 'tomas')
    }
  }
}

function tick(s, dt) {
  s.t += dt
  s.bangs = s.bangs.filter(b => b.until > s.t)
  if (s.door && s.t > s.door.until) { log(s, 'gaveup', s.door.ids[0], { other: s.door.ids[1] }); s.door = null }
  const A = TUNE.arrivals
  if (s.nextArrival < A.length - 1 && s.t >= A[s.nextArrival + 1] && !s.door) { s.nextArrival++; arrive(s) }
  stepLift(s, dt)
  if ((s.t / HOUR + 1e-6 | 0) > s.lastHour) { s.lastHour++; if (s.t < NIGHT - 1) onHour(s) }
  const tom = get(s, 'tomas')
  if (tom && tom.asleep && isTomasUp(s) && tom.room != null) { wake(s, tom, 'dough'); tom.drowsy = 0 }
  refresh(s)
  for (const l of [...s.lodgers]) {
    if (l.room == null || l.id == 'echo') continue
    const L = LODGERS[l.id], ng = neighbors(l.room), locked = s.groove.includes(l.id)
    l.coffee = Math.max(0, l.coffee - dt)
    if (ng.some(r => at(s, r)?.id == 'anselm')) l.temper -= 1.4 * dt
    if (locked) { l.temper -= 2 * dt; l.rest = Math.max(l.rest, 40); if (l.asleep) l.stir += dt }
    else if (l.asleep) {
      if (l.novel && l.id == 'quill') { /* finished */ }
      else if (s.t >= l.stir) { wake(s, l, 'stir'); l.drowsy = 35 }
      else if (l.net > (l.deep ? 1 : 0)) { l.rest -= TUNE.wake * l.net * dt; if (l.rest <= 0) { l.temper += 10; wake(s, l, l.worst.by, l.worst.type) } }
      else l.rest = Math.min(100, l.rest + (TUNE.settle - l.net * 3) * dt)
      l.temper -= .6 * dt
    } else {
      const why = awakeBecause(s, l)
      if (l.net > 0) { if (!L.stays) l.temper += TUNE.temperUp * Math.min(l.net, 3) * dt; l.drowsy -= TUNE.sleepyLost * l.net * dt }
      else l.temper -= (TUNE.temperDown + (l.net < 0 ? TUNE.temperSoothe : 0)) * dt
      if (!why) l.drowsy += drowsing(s, l) * dt
      else if (why == 'dough' || why == 'coffee') l.drowsy = Math.min(l.drowsy, 40)
      l.drowsy = Math.max(0, l.drowsy)
      if (l.drowsy >= 100 && !why) sleep(s, l)
      l.drowsy = Math.min(l.drowsy, 100)
    }
    l.temper = Math.max(0, l.temper)
    if (l.temper < TUNE.bangAt - 12) l.banged = false
    if (l.temper >= TUNE.bangAt && !l.banged && !L.stays) { l.banged = true; bang(s, l) }
    if (l.temper >= 100 && !L.stays) { stormOut(s, l); if (s.over) return }
  }
  secrets(s, dt)
  if (s.songOn) {
    const n = s.best.keys.length
    s.broken = 0; s.sang = 1; s.peak = Math.max(s.peak, n)
    s.stalled = n < partsNeeded(s) || partsShort(s).length > 0
    if (!s.stalled) {
      const v = verse(s)
      s.song += (TUNE.songRate + TUNE.songPer * Math.max(0, n - partsNeeded(s))) * (s.groove.includes('corvina') ? 1.5 : 1) * dt
      if (verse(s) > v) log(s, 'verse', null, { n: verse(s) + 1, need: partsNeeded(s) })
    }
    if (s.song >= TUNE.songNeed) return end(s, 'chorus')
  } else {
    s.stalled = false
    if (s.singing && (s.broken = (s.broken || 0) + dt) > 3) { s.singing = false; log(s, 'broke', null) }
    s.song = Math.max(0, s.song - TUNE.songDecay * dt)
  }
  if (s.t >= NIGHT - 1e-6) { s.t = NIGHT; const h = hush(s); end(s, h.ok ? 'hush' : 'dawn') }
}
// how fast somebody with nothing to keep them up gets sleepy, and when that would have them asleep
const drowsing = (s, l) => (TUNE.sleepy + Math.min(3, -l.net) * TUNE.sleepySoothe) * (LODGERS[l.id].fast || 1) * (neighbors(l.room).some(r => at(s, r)?.id == 'ames') ? 2 : 1) * (s.near.includes(l.id) ? .5 : 1)
export const offAt = (s, l) => s.t + (100 - l.drowsy) / drowsing(s, l)
// asleep now, but due to wake by themselves before six
export const stirsBeforeSix = (s, l) => l.asleep && l.stir < NIGHT && l.id != 'echo' && !(l.id == 'quill' && l.novel)
export function hush(s) {
  const n = s.lodgers.length, asleep = s.lodgers.filter(l => l.asleep).length
  return { n, asleep, ok: n >= TUNE.beds && asleep == n }
}
function end(s, how) {
  s.over = how; s.overAt = s.t
  let stars = 0
  if (how == 'hush') stars = 1 + (s.lodgers.length >= TUNE.beds + 1 ? 1 : 0) + (s.strikes == 0 ? 1 : 0)
  if (how == 'chorus') stars = 1 + (s.peak >= 9 ? 1 : 0) + (s.strikes == 0 ? 1 : 0)
  s.stars = stars; log(s, 'end', null, { how })
}
export function step(s, dt) {
  if (s.over) return
  s.acc += dt
  while (s.acc >= TICK - 1e-9 && !s.over) { s.acc -= TICK; tick(s, TICK) }
}

// What would happen if this lodger slept there? Used by the drag preview and by the bots.
export function preview(s, id, room) {
  const c = structuredClone({ ...s, sources: undefined, best: undefined, log: [] })
  let l = c.lodgers.find(x => x.id == id)
  const occ = c.lodgers.find(x => x.room == room && x.id != id)
  if (!l) { l = makeLodger(id, room); c.lodgers.push(l) }
  if (occ) occ.room = l.room ?? null
  for (const t of s.trips) { const o = c.lodgers.find(x => x.id == t.id); if (o && o != l && o.room == null) o.room = t.to } // whoever is in the lift counts as arrived
  l.room = room; l.asleep = false
  const L = LODGERS[id], out = []
  c.groove = []; refresh(c)
  const inn = l.hears.map(h => ({ ...h, op: rawOp(id, h.type), when: 'now' }))
  // and what the neighbors will be making when they nod off, or wake up
  for (const o of c.lodgers) if (o.id != id && o.room != null) {
    const M = LODGERS[o.id], st = o.asleep ? 'awake' : 'asleep', n = M[st], cur = o.asleep ? M.asleep : M.awake
    if (!n || cur && cur[0] == n[0]) continue
    const lv = n[1] - reach(c, o.room, { down: M.down }).d[room]
    if (lv >= .5) inn.push({ key: o.id, by: o.id, type: n[0], level: Math.max(1, Math.round(lv)), op: rawOp(id, n[0]), when: st })
  }
  for (const o of c.lodgers) if (o.id != id && o.room != null) for (const st of ['awake', 'asleep']) {
    if (!L[st]) continue
    const lv = L[st][1] - reach(c, room, { down: L.down }).d[o.room]
    if (lv >= .5) out.push({ id: o.id, room: o.room, when: st, type: L[st][0], level: Math.max(1, Math.round(lv)), op: rawOp(o.id, L[st][0]) })
  }
  return { in: inn, out, swap: occ && occ.id }
}
export const rawOp = (id, type) => LODGERS[id].likes.includes(type) ? 1 : LODGERS[id].hates.includes(type) ? -1 : 0
