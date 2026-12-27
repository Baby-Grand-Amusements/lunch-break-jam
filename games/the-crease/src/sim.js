// The rules of The Crease. Pure and deterministic: resolve() is used both for
// the live forecast and for the real year-end, so the forecast never lies.
export const ROWS = 8, COLS = 11, YEARS = 12
const T = globalThis.TUNE || {}
export const GREED = T.greed ?? 1, ALARM = T.alarm ?? 2, FLAG_PATIENCE = T.fc2 ?? 2, FLAG_SIGHT = T.fs ?? 1, FLAG_INK = T.fi ?? 3
export const CALM = 5, MAX = 10
export const SIDES = ['W', 'E']

export const LAND = {
  plain:    { name: 'Open country', worth: 1 },
  woods:    { name: 'Woods', worth: 1 },
  mountain: { name: 'Mountain', worth: 0 },
  mill:     { name: 'Mill', worth: 3 },
  chapel:   { name: 'Chapel', worth: 1 },
  mine:     { name: 'Silver mine', worth: 4 },
  market:   { name: 'Market', worth: 2 },
  fort:     { name: 'Fort', worth: 3 },
  inn:      { name: 'Inn', worth: 1 },
  stones:   { name: 'Old stones', worth: 1 },
}

export const RULERS = {
  ottoline: { name: 'Queen Ottoline', title: 'the Watchful', trait: 'Her surveyor checks two rows a year.' },
  bram:     { name: 'King Bram', title: 'the Proud', trait: 'Loses 1 mood if the other crown’s map shows more worth than his.' },
  pim:      { name: 'Queen Pim', title: 'aged nine', trait: 'Her mood swings from land are doubled, up and down.' },
  halvard:  { name: 'King Halvard', title: 'the Old', trait: 'His surveyor rests every other year. Brawls cost him 1 extra mood.' },
  fenn:     { name: 'Duchess Fenn', title: 'the Merchant', trait: 'Mills, markets and mines are worth 2 more to her.' },
  casimir:  { name: 'King Casimir', title: 'the Hunter', trait: 'Woods are worth 2 to him, and woods no longer hide anything in his surveyor’s row.' },
}

export const TOOLS = {
  blotter:  { name: 'Blotting paper', text: 'Unspent ink carries over, up to 6. You get 1 less ink each year.' },
  invisible:{ name: 'Invisible ink', text: 'Crease land next to woods is hidden too. Woods can hold 3 houses.' },
  deeds:    { name: 'Forged deeds', text: 'Houses add double worth when a crown holds them.' },
  cards:    { name: 'Card table', text: 'Contested land mends in one year, not two. Brawls cost 1 extra mood.' },
  passport: { name: 'Passport stamp', text: 'Common ground touching the Crease counts as 2 citizens.' },
  wax:      { name: 'Sealing wax', text: 'Once, a crown that would march stays its hand at mood 2.' },
  agent:    { name: 'Double agent', text: 'A surveyor who sees nothing files a glowing report: his crown gains 1 mood.' },
  songs:    { name: 'Old songs', text: 'Old stones and graves work as chapels.' },
}

export function rand(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (s, a) => a[Math.floor(rand(s) * a.length)]
function shuffle(s, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

export const id = (r, c) => r * COLS + c
export const rc = i => [Math.floor(i / COLS), i % COLS]
const NB = []
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const o = r % 2, list = [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]]
  NB.push(list.filter(([a, b]) => a >= 0 && a < ROWS && b >= 0 && b < COLS).map(([a, b]) => id(a, b)))
}
export const neighbours = i => NB[i]

// C common, X contested, O the Crease, W / E one crown only
export function statusAt(s, i) {
  if (s.hex[i].common) return 'C'
  const [r, c] = rc(i), w = c < s.w[r], e = c >= s.e[r]
  return w && e ? 'X' : w ? 'W' : e ? 'E' : 'O'
}
export const statuses = s => s.hex.map((_, i) => statusAt(s, i))
export const has = (s, t) => s.tools.includes(t)
export const inkUsed = s => s.w.reduce((n, v, r) => n + Math.abs(v - s.w0[r]) + Math.abs(s.e[r] - s.e0[r]), 0)
export const inkLeft = s => s.ink - inkUsed(s)

export function worth(s, i, side) {
  const h = s.hex[i], k = s.rulers[side]
  let v = LAND[h.land].worth
  if (k === 'fenn' && ['mill', 'market', 'mine'].includes(h.land)) v += 2
  if (k === 'casimir' && h.land === 'woods') v += 1
  if (h.graves) v += 1
  return v + h.houses * (has(s, 'deeds') ? 2 : 1)
}
export function shown(s, side, st = statuses(s)) {
  let v = 0
  for (let i = 0; i < st.length; i++) if (st[i] === side || st[i] === 'X' || st[i] === 'C') v += worth(s, i, side)
  return v
}
const isChapel = (s, i) => s.hex[i].land === 'chapel' || (has(s, 'songs') && (s.hex[i].land === 'stones' || s.hex[i].graves))

// Which rows each surveyor looks at this year, and which are asleep at the inn.
export function inspections(s, st = statuses(s)) {
  const out = []
  for (const side of SIDES) {
    const sv = s.surveyor[side]
    const rows = []
    if (!(s.rulers[side] === 'halvard' && s.year % 2 === 0)) {
      rows.push(sv.row)
      if (s.rulers[side] === 'ottoline') rows.push(nextRow(sv).row)
    }
    const it = s.intent[side]
    if (it.kind === 'census' && !rows.includes(it.row)) rows.push(it.row)
    for (const row of rows) {
      const inn = s.hex.findIndex((h, i) => h.land === 'inn' && rc(i)[0] === row && 'OXC'.includes(st[i]))
      out.push({ side, row, drunk: inn >= 0, inn })
    }
  }
  return out
}
const nextRow = sv => { let d = sv.dir; if (sv.row + d < 0 || sv.row + d >= ROWS) d = -d; return { row: sv.row + d, dir: d } }
export const surveyorNext = (s, side) => nextRow(s.surveyor[side]).row

export function hidden(s, i, st, side) {
  if (NB[i].some(n => isChapel(s, n)) || isChapel(s, i)) return true
  if (s.rulers[side] === 'casimir') return false
  if (s.hex[i].land === 'woods') return true
  return has(s, 'invisible') && NB[i].some(n => s.hex[n].land === 'woods')
}

// How a contested hex will turn out: 'none' | 'wait' | 'mend' | 'brawl', with the reason.
export function quarrel(s, i, st) {
  const h = s.hex[i], [r] = rc(i)
  if (h.land === 'mountain') return { out: 'none', why: 'Nobody fights over bare rock.' }
  if (h.land === 'woods') return { out: 'none', why: 'The patrols never find each other. Both crowns are fooled for good.' }
  const ready = h.heat >= 1 || has(s, 'cards') || h.houses > 0
  if (!ready) return { out: 'wait', why: 'Patrols arrive this year. It’s settled next year.' }
  if (isChapel(s, i) || NB[i].some(n => isChapel(s, n))) return { out: 'mend', why: 'Nobody draws a sword near a chapel.' }
  for (const side of SIDES) if (s.intent[side].kind === 'garrison' && s.intent[side].row === r) return { out: 'brawl', why: 'A garrison is marching through this row.' }
  if (h.land === 'mine') return { out: 'brawl', why: 'Nobody shares silver.' }
  if (NB[i].some(n => s.hex[n].land === 'fort' && st[n] !== 'C' && st[n] !== 'O')) return { out: 'brawl', why: 'The fort next door joins in.' }
  if (s.mood.W < CALM || s.mood.E < CALM) return { out: 'brawl', why: `Both crowns need mood ${CALM} or more to share.` }
  if (NB[i].some(n => s.hex[n].land === 'fort' && st[n] === 'C')) return { out: 'mend', why: 'The shared fort keeps order.' }
  const crowd = NB[i].filter(n => st[n] === 'X' && s.hex[n].land !== 'mountain' && s.hex[n].land !== 'woods').length - NB[i].filter(n => st[n] === 'C').length
  if (crowd >= 2) return { out: 'brawl', why: 'Too many quarrels side by side. Keep them small.' }
  return { out: 'mend', why: h.houses ? 'The villagers sit both patrols down to dinner.' : 'The patrols are playing cards. It becomes common ground.' }
}

export function citizens(s, st = statuses(s)) {
  let n = 0
  for (let i = 0; i < st.length; i++) {
    if (st[i] === 'O') n += s.hex[i].houses
    else if (st[i] === 'C' && has(s, 'passport') && NB[i].some(k => st[k] === 'O')) n += 2
  }
  return n
}
export const commons = s => s.hex.filter(h => h.common).length

// Does the Crease run unbroken from the top edge to the bottom?
export function splits(s, st = statuses(s)) {
  const seen = new Set(), q = []
  for (let c = 0; c < COLS; c++) if (st[c] === 'O') { q.push(c); seen.add(c) }
  while (q.length) {
    const i = q.pop()
    if (rc(i)[0] === ROWS - 1) return true
    for (const n of NB[i]) if (st[n] === 'O' && !seen.has(n)) { seen.add(n); q.push(n) }
  }
  return false
}

export const SETTLES = ['mill', 'chapel', 'inn', 'market', 'fort', 'mine']
// Was this land already nobody's when the year began?
export const settledIn = (s, i) => { const [r, c] = rc(i); return c >= s.w0[r] && c < s.e0[r] }
export function growth(s, i, st) {
  // Word takes a year to get round, so newly opened land stays empty until the next.
  return settledIn(s, i) ? room(s, i, st) : 0
}
export function room(s, i, st) {
  const h = s.hex[i]
  if (h.land === 'mountain') return 0
  const company = NB[i].filter(n => st[n] === 'O').length
  const mill = h.land === 'mill' || NB[i].some(n => s.hex[n].land === 'mill' && st[n] === 'O')
  // People settle where there is something to settle beside: a landmark, or neighbours.
  const seed = h.houses > 0 || SETTLES.includes(h.land) || NB[i].some(n => st[n] === 'O' && s.hex[n].houses > 0)
  if (!seed) return 0
  const cap = h.land === 'woods' && !has(s, 'invisible') ? 1 : mill ? 3 : Math.max(1, Math.min(3, company))
  const g = h.land === 'fort' ? 3 : mill ? 2 : 1
  return Math.max(0, Math.min(cap, h.houses + g) - h.houses)
}

const clone = s => ({ ...s, w: s.w.slice(), e: s.e.slice(), w0: s.w0.slice(), e0: s.e0.slice(), hex: s.hex.map(h => ({ ...h })), mood: { ...s.mood }, want: { ...s.want }, surveyor: { W: { ...s.surveyor.W }, E: { ...s.surveyor.E } }, intent: { ...s.intent }, tools: s.tools.slice(), log: s.log.slice() })

export function resolve(s0) {
  const s = clone(s0), st = statuses(s0), ev = []
  const mood = { W: [], E: [] }
  const called = i => { const l = s0.hex[i].land; return l === 'plain' ? 'village' : LAND[l].name.toLowerCase() }
  const add = (side, n, why) => { if (n) mood[side].push({ n, why }) }
  const show = { W: shown(s0, 'W', st), E: shown(s0, 'E', st) }

  // 1. The crowns look at their maps.
  for (const side of SIDES) {
    const other = side === 'W' ? 'E' : 'W', k = s.rulers[side], it = s.intent[side]
    const want = s.want[side] + (it.kind === 'parade' ? 3 : 0), diff = show[side] - want
    // With a flag up, each crown half suspects the other, and waits to see.
    let d = diff >= 0 ? 1 : -Math.min(s0.flag ? FLAG_PATIENCE : T.cap ?? 9, Math.ceil(-diff / (T.per ?? 6)))
    if (k === 'pim') d *= 2
    add(side, d, diff >= 0 ? 'has the land it wants' : `${-diff} short of what it wants`)
    if (k === 'bram' && show[other] > show[side]) add(side, -1, 'the other map looks bigger')
    if (it.kind === 'covet') {
      const ok = st[it.hex] === side || 'XC'.includes(st[it.hex])
      add(side, ok ? 2 : -1, ok ? `was given the ${called(it.hex)}` : `was refused the ${called(it.hex)}`)
    }
  }
  let ink = 0, gossip = 0
  s.hex.forEach((h, i) => {
    const [r, c] = rc(i)
    if (h.land === 'stones') {
      if (s.w[r] === c || s.w[r] === c + 1) add('W', 1, 'the line follows the old stones')
      if (s.e[r] === c || s.e[r] === c + 1) add('E', 1, 'the line follows the old stones')
    }
    if (h.land === 'market') {
      if (st[i] === 'X') { add('W', 1, 'trade at the contested market'); add('E', 1, 'trade at the contested market') }
      if (st[i] === 'O') { ink += 1; gossip += 1; ev.push({ t: 'gossip', i }) }
    }
    if (h.land === 'mine' && st[i] === 'O') ink += 2
  })

  // 2. Contested ground.
  const quarrels = st.filter((v, i) => v === 'X' && !['woods', 'mountain'].includes(s0.hex[i].land)).length
  const alarm = Math.max(0, quarrels - ALARM)
  for (const side of SIDES) add(side, -alarm, `${quarrels} quarrels at once`)
  s.hex.forEach((h, i) => {
    if (st[i] !== 'X') { h.heat = 0; return }
    const q = quarrel(s0, i, st)
    ev.push({ t: q.out, i, why: q.why })
    if (q.out === 'wait') h.heat = 1
    if (q.out === 'mend') { h.common = true; h.heat = 0 }
    if (q.out === 'brawl') {
      h.graves = true; h.heat = 1; h.houses = Math.max(0, h.houses - 1)
      const n = has(s, 'cards') ? -2 : -1
      for (const side of SIDES) add(side, n - (s.rulers[side] === 'halvard' ? 1 : 0), 'a brawl on contested land')
    }
  })

  // 3. The surveyors go out.
  const looks = inspections(s0, st)
  let seen = 0
  for (const l of looks) {
    l.seen = []
    if (!l.drunk) for (let c = 0; c < COLS; c++) {
      const i = id(l.row, c)
      if (st[i] !== 'O' || s0.hex[i].land === 'mountain' || hidden(s0, i, st, l.side)) continue
      const n = Math.max(1, s0.hex[i].houses) * (s0.flag ? FLAG_SIGHT : 1)
      seen += n; l.seen.push(i); ev.push({ t: 'seen', i, n, side: l.side })
    }
  }
  if (has(s, 'agent')) for (const side of SIDES) { const mine = looks.filter(l => l.side === side); if (mine.length && mine.every(l => !l.seen.length)) add(side, 1, 'a glowing survey report') }
  const smoke = Math.floor(citizens(s0, st) / (T.smoke ?? 5))
  const susp = seen + gossip + smoke || -1
  s.suspicion = Math.max(0, Math.min(MAX, s.suspicion + susp))

  // 4. People move.
  s.hex.forEach((h, i) => {
    if (st[i] === 'O') { const g = growth(s0, i, st); if (g) { h.houses += g; ev.push({ t: 'grow', i, n: g }) } else if (!settledIn(s0, i) && room(s0, i, st)) ev.push({ t: 'soon', i }) }
    else if ((st[i] === 'W' || st[i] === 'E') && h.houses > 0) { h.houses--; ev.push({ t: 'leave', i }) }
  })

  // 5. Totals.
  for (const side of SIDES) {
    const d = mood[side].reduce((n, m) => n + m.n, 0)
    s.mood[side] = Math.max(0, Math.min(MAX, s.mood[side] + d))
  }
  if (has(s, 'wax') && !s.waxUsed) for (const side of SIDES) if (s.mood[side] === 0) { s.mood[side] = 2; s.waxUsed = true; ev.push({ t: 'wax', side }) }
  const split = splits(s0, st)
  for (const side of SIDES) {
    const mines = s.hex.filter((h, i) => h.land === 'mine' && (st[i] === side || 'XC'.includes(st[i]))).length
    s.want[side] += (split || s.year % s.greedEvery ? 0 : GREED) + (s.year % s.greedEvery ? 0 : mines)
  }
  const st2 = statuses(s)
  const out = { events: ev, mood, show, looks, seen, gossip, smoke, quarrels, alarm, suspicion: susp, split, commons: commons(s), citizens: citizens(s, st2), inkBonus: ink }
  s.ending = null
  // Enough people raise a flag. A flag is a target: they have to last one more year under it.
  const raised = !s0.flag && out.citizens >= s.need.citizens
  out.raised = raised; out.lowered = s0.flag && out.citizens < s.need.citizens
  if (raised) s.capital = capital(s, st2)
  s.flag = raised || (s0.flag && !out.lowered)
  // Disaster beats triumph: a country that's found out on its last night isn't one.
  if (s.mood.W === 0 || s.mood.E === 0) s.ending = 'war'
  else if (s.suspicion >= MAX) s.ending = 'found'
  else if (s0.flag && out.citizens >= s.need.citizens) s.ending = 'crease'
  else if (out.commons >= s.need.commons) s.ending = 'open'
  else if (freeCity(s, st2, out)) s.ending = 'free'
  else if (s.year >= YEARS && !(raised && s.year === YEARS)) s.ending = 'pension'
  out.next = s
  out.saved = has(s, 'blotter') ? Math.min(6, inkLeft(s0)) : 0
  return out
}
// Where the flag stands: the fullest hex, and it stays put while that hex is still in the Crease.
export function capital(s, st = statuses(s)) {
  if (s.flag && s.capital !== undefined && st[s.capital] === 'O') return s.capital
  let best = -1, n = 0
  s.hex.forEach((h, i) => { const v = h.houses + (SETTLES.includes(h.land) ? .5 : 0); if (st[i] === 'O' && h.houses && v > n) { n = v; best = i } })
  return best
}
// What would raise this crown's mood this year, most useful first.
export function wishes(s, side, o, st = statuses(s)) {
  const L = [], it = s.intent[side], short = s.want[side] + (it.kind === 'parade' ? 3 : 0) - o.show[side], shows = i => st[i] === side || 'XC'.includes(st[i])
  if (it.kind === 'covet' && !shows(it.hex)) L.push({ t: 'covet', hex: it.hex })
  if (short > 0) L.push({ t: 'land', n: short })
  s.hex.forEach((h, i) => {
    const [r, c] = rc(i), line = (side === 'W' ? s.w : s.e)[r]
    if (h.land === 'stones' && line !== c && line !== c + 1) L.push({ t: 'stones', hex: i, d: Math.min(Math.abs(line - c), Math.abs(line - c - 1)) })
    if (h.land === 'market' && !'XC'.includes(st[i])) L.push({ t: 'market', hex: i, d: 1 })
  })
  if (o.events.some(e => e.t === 'brawl')) L.push({ t: 'brawl' })
  if (o.alarm) L.push({ t: 'alarm' })
  return L.filter(w => w.d === undefined || w.d <= 3)
}
// Not advertised: common ground on the edge of a half-grown country.
function freeCity(s, st, o) {
  return o.commons >= (T.fc ?? 7) && o.citizens >= (T.fp ?? 14) && st.some((v, i) => v === 'C' && NB[i].filter(n => st[n] === 'O' && s.hex[n].houses > 0).length >= 2)
}

// Commit a year.
export function endYear(s0) {
  const out = resolve(s0), s = out.next
  s.w0 = s.w.slice(); s.e0 = s.e.slice()
  if (s.ending) return out
  s.year++
  s.ink = s.baseInk - (has(s, 'blotter') ? 1 : 0) + out.inkBonus + out.saved + (s.flag ? FLAG_INK : 0)
  for (const side of SIDES) if (!(s.rulers[side] === 'halvard' && s0.year % 2 === 0)) s.surveyor[side] = nextRow(s.surveyor[side])
  if (out.raised) out.corrected = correct(s)
  planIntents(s)
  if ([3, 6, 9].includes(s.year)) s.offer = shuffle(s, Object.keys(TOOLS).filter(t => !has(s, t))).slice(0, 3)
  return out
}
// A flag gets noticed. One crown sends its map back with your fullest row claimed outright.
function fullest(s, st, skip = []) {
  return [...Array(ROWS).keys()].filter(r => !skip.includes(r))
    .map(r => [s.hex.reduce((n, h, i) => n + (rc(i)[0] === r && st[i] === 'O' ? h.houses : 0), 0), r]).sort((a, b) => b[0] - a[0] || a[1] - b[1])
}
function correct(s) {
  const out = []
  const [[, row], [n2, row2]] = fullest(s, statuses(s))
  // The crown that's shorter of land claims the fullest row. The other sends someone to the next.
  const side = s.want.W - shown(s, 'W') >= s.want.E - shown(s, 'E') ? 'W' : 'E', other = side === 'W' ? 'E' : 'W'
  if (side === 'W') s.w[row] = s.e[row]; else s.e[row] = s.w[row]
  out.push({ side, row, claimed: true }, { side: other, row: n2 ? row2 : row })
  s.w0 = s.w.slice(); s.e0 = s.e.slice(); s.claims = out
  return out
}
export function takeTool(s, t) {
  s.tools.push(t); s.offer = null
  if (t === 'blotter') s.ink -= 1
}
export const LEVELS = [
  { name: 'Clerk', text: 'A forgiving first posting. The crowns are patient and slow to want more.', commons: 11, citizens: 14, ink: 6, mood: 6, slack: 3, greedEvery: 2, kind: true },
  { name: 'Surveyor', text: 'The crowns want more land every year, and both goals are further off.', commons: 16, citizens: 14, ink: 6, mood: 6, slack: 1 },
  { name: 'Cartographer', text: 'As Surveyor, with 5 ink a year.', commons: 16, citizens: 12, ink: 5, mood: 6, slack: 1 },
  { name: 'Royal Cartographer', text: 'As Cartographer. Both crowns start sour, with nothing to spare.', commons: 16, citizens: 12, ink: 5, mood: 5, slack: 0 },
]
const rules = l => ({ greedEvery: 1, kind: false, ...LEVELS[l], ...T.level })

function planIntents(s) {
  const st = statuses(s)
  if (s.flag) {
    // Everyone has seen the flag. One crown watches the row it has claimed, the other checks the next fullest.
    for (const c of s.claims) s.intent[c.side] = { kind: 'census', row: c.row, flag: true, claimed: !!c.claimed }
    return
  }
  for (const side of SIDES) {
    const prev = s.intent[side]?.kind, x = rand(s)
    let kind = x < .42 ? 'covet' : x < .62 ? 'garrison' : x < .82 ? 'census' : 'parade'
    if (kind === prev && kind !== 'covet') kind = 'covet'
    if (kind === 'covet') {
      const t = s.hex.map((h, i) => i).filter(i => {
        const [r, c] = rc(i), h = s.hex[i]
        if (['plain', 'woods', 'mountain'].includes(h.land) && !h.houses) return false
        if (st[i] === side || 'XC'.includes(st[i])) return false
        const d = side === 'W' ? c + 1 - s.w[r] : s.e[r] - c
        return d <= 3
      })
      if (t.length) { s.intent[side] = { kind, hex: pick(s, t) }; continue }
      kind = 'garrison'
    }
    if (kind === 'parade') s.intent[side] = { kind }
    else {
      const busy = [...Array(ROWS).keys()].filter(r => kind === 'census' ? s.e[r] > s.w[r] : s.w[r] > s.e[r])
      s.intent[side] = { kind, row: busy.length && rand(s) < .6 ? pick(s, busy) : Math.floor(rand(s) * ROWS) }
    }
  }
}

export function newGame(seed, level) {
  const L = rules(level ?? 1)
  const s = { v: 1, seed, level: level ?? 1, need: { commons: L.commons, citizens: L.citizens }, baseInk: L.ink, greedEvery: L.greedEvery, flag: false, rng: seed | 0, year: 1, ink: L.ink, mood: { W: L.mood, E: L.mood }, want: { W: 0, E: 0 }, suspicion: 0, tools: [], intent: {}, log: [], ending: null, offer: null, waxUsed: false }
  // First postings get the gentler rulers.
  const rl = shuffle(s, Object.keys(RULERS).filter(k => !L.kind || !['bram', 'pim'].includes(k))); s.rulers = { W: rl[0], E: rl[1] }
  s.hex = Array.from({ length: ROWS * COLS }, () => ({ land: 'plain', heat: 0, houses: 0, common: false, graves: false }))
  const cells = shuffle(s, s.hex.map((_, i) => i))
  const near = cells.filter(i => { const c = rc(i)[1]; return c >= 2 && c <= 8 })
  const bag = shuffle(s, ['mill', 'mill', 'chapel', 'chapel', 'mine', 'mine', 'market', 'market', 'fort', 'fort', 'inn', 'inn', 'stones', 'stones']).slice(0, 10)
  for (const land of bag) {
    const i = near.find(i => s.hex[i].land === 'plain' && !NB[i].some(n => s.hex[n].land !== 'plain'))
      ?? near.find(i => s.hex[i].land === 'plain')
    s.hex[i].land = land
  }
  const rest = cells.filter(i => s.hex[i].land === 'plain')
  rest.slice(0, 4).forEach(i => { s.hex[i].land = 'mountain' })
  // Woods come in clumps.
  let left = 13
  for (const i of rest.slice(4)) { if (left <= 0) break; for (const n of [i, ...NB[i]]) if (left > 0 && s.hex[n].land === 'plain' && rand(s) < .6) { s.hex[n].land = 'woods'; left-- } }
  // An opening border, fair to both crowns and a little crooked.
  s.w = []; let x = 5 + Math.round(rand(s))
  for (let r = 0; r < ROWS; r++) { x = Math.max(4, Math.min(7, x + Math.floor(rand(s) * 3) - 1)); s.w.push(x) }
  s.e = s.w.slice(); s.w0 = s.w.slice(); s.e0 = s.e.slice()
  // King Bram never starts with the smaller map: he'd sulk about it before you'd done anything.
  const sulks = () => SIDES.some(k => s.rulers[k] === 'bram' && shown(s, k) < shown(s, k === 'W' ? 'E' : 'W'))
  if (sulks()) s.rulers = { W: s.rulers.E, E: s.rulers.W }
  if (sulks()) for (const k of SIDES) if (s.rulers[k] === 'bram') s.rulers[k] = rl[2]
  for (const side of SIDES) s.want[side] = shown(s, side) - L.slack
  const top = Math.floor(rand(s) * 3)
  s.surveyor = { W: { row: top, dir: 1 }, E: { row: ROWS - 1 - Math.floor(rand(s) * 3), dir: -1 } }
  // Year one always opens with a real dilemma: both crowns covet the same place.
  const prizes = s.hex.map((_, i) => i).filter(i => !['plain', 'woods', 'mountain', 'fort', 'mine'].includes(s.hex[i].land))
    .map(i => { const [r, c] = rc(i); return [Math.abs(c + .5 - s.w[r]), i] }).sort((a, b) => a[0] - b[0])
  const prize = prizes[0][1]
  s.intent = { W: { kind: 'covet', hex: prize }, E: { kind: 'covet', hex: prize } }
  return s
}

// Move one thread in one row, as far as the ink allows. Returns true if it moved.
export function moveThread(s, side, row, to) {
  const a = side === 'W' ? s.w : s.e, a0 = side === 'W' ? s.w0 : s.e0, from = a[row]
  to = Math.max(1, Math.min(COLS - 1, to))
  const free = s.ink - (inkUsed(s) - Math.abs(from - a0[row]))
  to = Math.max(a0[row] - free, Math.min(a0[row] + free, to))
  a[row] = to
  return to !== from
}
