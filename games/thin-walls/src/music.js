// The score. A seed gives one tune in one key; every lodger has a part written for it.
// Time is in sixteenth notes. A loop is 8 bars of 16.
export const BARS = 8, STEPS = 16, LOOP = BARS * STEPS
const MODES = {
  minor:  { scale: [0, 2, 3, 5, 7, 8, 10], prog: [[0, 5, 2, 6], [0, 3, 5, 4], [0, 2, 3, 6], [0, 6, 5, 6]] },
  dorian: { scale: [0, 2, 3, 5, 7, 9, 10], prog: [[0, 3, 0, 6], [0, 6, 3, 0], [0, 2, 3, 6]] },
  major:  { scale: [0, 2, 4, 5, 7, 9, 11], prog: [[0, 5, 3, 4], [0, 4, 5, 3], [0, 2, 3, 4], [0, 5, 1, 4]] },
}
const NAMES = ['C', 'D flat', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B']
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

export function makeSong(seed) {
  const r = rng(seed * 2654435761 | 0), pick = a => a[r() * a.length | 0]
  const mode = pick(['minor', 'minor', 'dorian', 'major']), M = MODES[mode]
  const root = 48 + (r() * 12 | 0), bpm = 92 + (r() * 7 | 0) * 3, base = pick(M.prog)
  // A A' : second half swaps its last chord so the loop turns around
  const chords = [...base, base[0], base[1], base[2], mode == 'major' ? 4 : 6]
  const note = (deg, oct = 0) => { const n = M.scale.length, o = Math.floor(deg / n); return root + 12 * (oct + o) + M.scale[deg - o * n] }
  const triad = c => [c, c + 2, c + 4]
  // melody: a two bar rhythm that repeats, chord tones on strong beats, steps between
  const rhythms = [[0, 6, 8, 14], [0, 3, 6, 8, 12], [0, 4, 6, 12], [0, 2, 4, 8, 11], [0, 8, 10, 12], [0, 6, 12, 14]]
  const ra = pick(rhythms), rb = pick(rhythms), mel = []
  let deg = 4 + (r() * 3 | 0)
  const phrase = []
  for (let b = 0; b < BARS; b++) {
    const hits = b % 2 ? rb : ra
    if (b >= 4 && b < 7 && phrase[b - 4]) { // answer: same shape, fitted to the chord
      for (const n of phrase[b - 4]) mel.push({ ...n, s: n.s + 64, m: note(n.d) })
      continue
    }
    const bar = []
    hits.forEach((h, i) => {
      if (h % 8 == 0) { const t = triad(chords[b]).flatMap(x => [x - 7, x, x + 7]).filter(x => x >= 2 && x <= 10); deg = t.reduce((a, x) => Math.abs(x - deg) + r() * .8 < Math.abs(a - deg) ? x : a, t[0]) }
      else deg = Math.max(2, Math.min(10, deg + pick([-2, -1, -1, 1, 1, 2])))
      const end = i + 1 < hits.length ? hits[i + 1] : 16
      bar.push({ s: b * 16 + h, l: Math.min(6, end - h), m: note(deg), d: deg })
    })
    phrase[b] = bar; mel.push(...bar)
  }
  return { seed, mode, root, bpm, chords, note, triad, mel, key: NAMES[root % 12] + ' ' + (mode == 'major' ? 'major' : 'minor'), scale: M.scale.map(x => (x + root) % 12) }
}

const cache = new Map
// Each part is a list of { s: step, l: length in steps, m: midi note or 0, v: velocity 0-1, i: instrument }
export function part(song, who) {
  const k = song.seed + who
  if (cache.has(k)) return cache.get(k)
  const o = [], { note, chords, mel } = song
  const add = (i, s, l, m, v = 1) => o.push({ i, s: (s + LOOP) % LOOP, l, m, v })
  const bars = f => { for (let b = 0; b < BARS; b++) f(b * 16, chords[b], b) }
  const low = d => { let m = note(d, -1); while (m > 47) m -= 12; while (m < 33) m += 12; return m }
  const mid = d => { let m = note(d); while (m > 66) m -= 12; while (m < 53) m += 12; return m }
  const P = {
    // Tune
    brill: () => mel.forEach(n => add('bone', n.s, n.l, n.m, .9)),
    dot: () => bars((s, c, b) => { add('cry', s, 7, note(c + 4, 1), .8); if (b % 2) add('cry', s + 8, 5, note(c + 2, 1), .7) }),
    lull: () => bars((s, c) => [0, 3, 6, 10, 12].forEach((h, i) => add('flute', s + h, 3, note(c + [4, 2, 7, 4, 2][i], 0) + 12, .7))),
    corvina: () => bars((s, c, b) => { add('sop', s, 10, note(c + [2, 4, 2, 4][b % 4], 1), .8); add('sop', s + 10, 5, note(c + [4, 2, 4, 1][b % 4], 1), .65) }),
    // Rumble
    oakes: () => bars((s, c) => { add('snore', s, 7, low(c), 1); add('puff', s + 9, 4, 0, .5) }),
    odile: () => bars((s, c) => [[0, 5, 0], [6, 2, 4], [8, 4, 0], [12, 4, 2]].forEach(([h, l, d]) => add('cello', s + h, l, low(c + d), .85))),
    penny: () => bars((s, c, b) => { add('roll', s, 10, low(c), .9); if (b % 2) { add('pins', s + 12, 2, 0, .7) } }),
    // Hum
    cogg: () => bars((s, c) => { for (let i = 0; i < 8; i++) add('machine', s + i * 2, 2, mid(song.triad(c)[[0, 1, 2, 1, 0, 2, 1, 2][i]]), i % 4 ? .55 : .8) }),
    anselm: () => bars((s, c) => song.triad(c).forEach(d => add('monk', s, 15, mid(d), .5))),
    vesper: () => bars((s, c) => { add('hmm', s, 6, mid(c + 2) + 12, .7); add('hmm', s + 8, 6, mid(c + 4) + 12, .6) }),
    // Thump
    biscuit: () => bars((s, c, b) => { add('bark', s + 4, 1, 0, .8); add('bark', s + 12, 1, 0, .9); if (b % 4 == 3) add('bark', s + 14, 1, 0, .6) }),
    quill: () => bars((s, c, b) => { [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 13].forEach(h => add('type', s + h, 1, 0, h % 4 ? .5 : .8)); if (b % 2) add('ding', s + 15, 2, note(4, 2), .5) }),
    tomas: () => bars(s => { add('dough', s, 2, 0, 1); add('dough', s + 7, 2, 0, .6); add('dough', s + 8, 2, 0, .9) }),
    pallet: () => bars(s => { for (let i = 0; i < 8; i++) add(i % 2 ? 'tock' : 'tick', s + i * 2, 1, 0, .7) }),
    tomasZ: () => bars((s, c) => add('snore', s + 8, 6, low(c), .5)),
    // the Echo has a ghost of every part
    echo_thump: () => bars(s => { add('dough', s + 3, 2, 0, .5); add('tock', s + 10, 1, 0, .6); add('tock', s + 14, 1, 0, .6) }),
    echo_rumble: () => bars((s, c) => add('ghost', s + 2, 12, low(c) + 12, .8)),
    echo_hum: () => bars((s, c) => { add('ghost', s, 14, mid(c + 2), .5); add('ghost', s, 14, mid(c + 4), .5) }),
    echo_tune: () => mel.forEach(n => add('ghost', n.s + 3, n.l, n.m + 12, .6)),
    // the building and the street
    fx_thump: () => bars(s => { add('drip', s + 2, 1, 0, .8); add('drip', s + 9, 1, 0, .5) }),
    fx_rumble: () => bars((s, c) => add('snore', s + 4, 8, low(c), .4)),
    fx_hum: () => bars((s, c) => { add('machine', s, 14, mid(c), .45); add('machine', s, 14, mid(c + 4), .4) }),
    fx_tune: () => mel.forEach((n, i) => i % 2 || add('box', n.s, 3, n.m + 12, .7)),
    rain: () => bars((s, c) => { add('rain', s, 16, 0, .7); song.triad(c).forEach(d => add('pad', s, 15, mid(d) + 12, .35)) }),
    wires: () => bars((s, c) => { add('pad', s, 15, mid(c + 4) + 12, .6); add('pad', s, 15, mid(c), .5) }),
    hail: () => bars(s => { for (let i = 0; i < 16; i++) if ((i * 7 + s) % 5 < 3) add('tick', s + i, 1, 0, .35 + (i * 13 % 7) / 14) }),
    coal: () => bars(s => { add('dough', s, 3, 0, 1); add('pins', s + 4, 3, 0, .5); add('dough', s + 10, 3, 0, .8) }),
    milk: () => bars(s => { [0, 3, 6, 8, 11, 14].forEach(h => add('tock', s + h, 1, 0, .8)) }),
    cats: () => bars((s, c, b) => { add('cry', s + 2, 6, note(c + 2, 1), .5); if (b % 2) add('cry', s + 9, 6, note(c + 4, 1), .5) }),
    wedding: () => mel.forEach(n => { add('box', n.s, n.l, n.m + 12, .6); add('bone', n.s, n.l, n.m, .4) }),
    birds: () => bars((s, c, b) => [2, 3, 9, 10, 14].forEach((h, i) => (i + b) % 3 && add('flute', s + h, 1, note(c + [4, 7, 4, 2, 7][i], 1), .6))),
    train: () => bars((s, c) => [0, 3, 8, 11].forEach(h => add('chug', s + h, 3, low(c), .8))),
    wind: () => bars((s, c) => { add('snore', s, 15, low(c), .35); add('puff', s, 12, 0, .6) }),
    sweeper: () => bars((s, c) => { add('puff', s, 6, 0, .8); add('puff', s + 8, 6, 0, .8); add('snore', s, 7, low(c), .3) }),
  }
  P[who]?.()
  o.sort((a, b) => a.s - b.s)
  cache.set(k, o)
  return o
}
// Out of the Song a part is ragged: half the notes, and it comes in at its own odd moment.
const hash = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) | 0; return h >>> 0 }
export function loose(song, who) {
  const k = song.seed + who + '~'
  if (cache.has(k)) return cache.get(k)
  const shift = 1 + hash(who) % 3, full = part(song, who)
  const o = full.filter((n, i) => n.i == 'rain' || (hash(who + i) >> 3) % 5 < 3).map(n => ({ ...n, s: (n.s + shift) % LOOP, v: n.v * .8 })).sort((a, b) => a.s - b.s)
  cache.set(k, o)
  return o
}
// which part a noise in the house plays
export function partOf(s, x) {
  if (x.fixture) return 'fx_' + x.type
  if (x.event) return x.by
  if (x.by == 'echo') return 'echo_' + x.type
  if (x.by == 'tomas' && x.type == 'rumble') return 'tomasZ'
  return x.by
}
