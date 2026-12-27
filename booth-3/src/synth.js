// Instruments, made from arithmetic. Each returns samples at RATE, tuned to `m` (0 = no pitch), lasting `sec`.
export const RATE = 32000
const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12)
const make = (sec, f) => { const n = sec * RATE | 0, a = new Float32Array(n); f(a, n); return a }
let ns = 1; const noise = () => { ns = Math.imul(ns, 48271) % 2147483647; return ns / 1073741823.5 - 1 }
// attack / release envelope
const env = (t, sec, a, r) => Math.min(1, t / a) * Math.min(1, Math.max(0, (sec - t) / r))
// additive tone: partial list of [multiple, level]
const tone = (sec, m, partials, { a = .02, r = .08, vib = 0, vibHz = 5, glide = 0, decay = 0, breath = 0 } = {}) => make(sec, (o, n) => {
  let ph = 0, lp = 0; const f0 = hz(m)
  for (let i = 0; i < n; i++) {
    const t = i / RATE, v = 1 + vib * Math.sin(TAU * vibHz * t) * Math.min(1, t * 4), g = 1 + glide * Math.exp(-t * 18)
    ph += f0 * v * g / RATE
    let x = 0; for (const [k, l, d = 0] of partials) if (f0 * k < RATE * .45) x += l * Math.sin(TAU * ph * k) * (d ? Math.exp(-t * d) : 1)
    if (breath) { lp += .2 * (noise() - lp); x += lp * breath }
    o[i] = x * env(t, sec, a, r) * (decay ? Math.exp(-t * decay) : 1)
  }
})
const saw = (n, tilt) => [...Array(n)].map((_, i) => [i + 1, 1 / (i + 1) ** tilt])
// noise through a resonant band
const band = (sec, f, q, { a = .002, decay = 20, r = .02, sweep = 0 } = {}) => make(sec, (o, n) => {
  let lo = 0, bd = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE, g = 2 * Math.sin(Math.PI * Math.min(.24, f * (1 + sweep * Math.exp(-t * 14)) / RATE))
    lo += g * bd; bd += g * (noise() - lo - bd / q)
    o[i] = bd * env(t, sec, a, r) * Math.exp(-t * decay)
  }
})
const drop = (sec, f0, f1, k, decay) => make(sec, (o, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / RATE; p += (f1 + (f0 - f1) * Math.exp(-t * k)) / RATE; o[i] = Math.sin(TAU * p) * env(t, sec, .002, .02) * Math.exp(-t * decay) } })
const mix = (...l) => { const n = Math.max(...l.map(([a, , d = 0]) => a.length + (d * RATE | 0))), o = new Float32Array(n); for (const [a, g, d = 0] of l) { const k = d * RATE | 0; for (let i = 0; i < a.length; i++) o[i + k] += a[i] * g } return o }

// name: [pitched, level after normalising, (sec, midi) => samples]
export const INST = {
  bone:    [1, .50, (s, m) => tone(s, m, saw(9, 1.15), { a: .04, r: .07, vib: .006, glide: -.05 })],
  cry:     [1, .36, (s, m) => tone(s, m, [[1, 1], [2, .5], [3, .22], [4, .1]], { a: .05, r: .15, vib: .018, vibHz: 6.5, glide: -.12 })],
  flute:   [1, .32, (s, m) => tone(s, m, [[1, 1], [2, .12], [3, .05]], { a: .05, r: .12, vib: .004, breath: .12 })],
  sop:     [1, .32, (s, m) => tone(s, m, [[1, 1], [2, .45], [3, .3], [4, .08], [5, .05]], { a: .09, r: .16, vib: .012, vibHz: 5.6 })],
  snore:   [1, .62, (s, m) => { const n = tone(s, m, saw(14, .8), { a: .12, r: .2, vib: .01, vibHz: 3 }); let l = 0; for (let i = 0; i < n.length; i++) { const t = i / RATE; const x = n[i] * (.62 + .38 * Math.sin(TAU * 23 * t)); l += .11 * (x - l); n[i] = l } return n }],
  puff:    [0, .12, s => band(s, 900, 1.1, { a: s * .4, r: s * .5, decay: 0 })],
  cello:   [1, .58, (s, m) => { const n = tone(s, m, saw(12, 1.05), { a: .05, r: .1, vib: .005 }); let l = 0; for (let i = 0; i < n.length; i++) { l += .17 * (n[i] - l); n[i] = l } return n }],
  roll:    [1, .58, (s, m) => { const n = tone(s, m, saw(6, 1.3), { a: .08, r: .25 }); let l = 0; for (let i = 0; i < n.length; i++) { const t = i / RATE; l += .05 * (noise() - l); n[i] = n[i] * (.8 + .2 * Math.sin(TAU * 11 * t)) + l * 1.2 * env(t, s, .1, .3) } return n }],
  pins:    [0, .28, () => mix([band(.3, 1500, 9, { decay: 16 }), 1], [band(.3, 2100, 9, { decay: 18 }), .8, .03], [band(.3, 1150, 9, { decay: 14 }), .8, .07])],
  machine: [1, .30, (s, m) => tone(s, m, [[1, 1], [2, .35], [3, .25], [5, .12]], { a: .015, r: .06, decay: 1.2 })],
  monk:    [1, .30, (s, m) => tone(s, m, [[1, 1], [2, .7], [3, .35], [4, .3], [5, .08]], { a: .18, r: .3, vib: .003, vibHz: 4.3 })],
  hmm:     [1, .38, (s, m) => tone(s, m, [[1, 1], [2, .28], [3, .06]], { a: .08, r: .16, vib: .007, glide: -.04, breath: .06 })],
  pad:     [1, .26, (s, m) => tone(s, m, [[1, 1], [1.004, .8], [2, .3]], { a: .35, r: .5 })],
  ghost:   [1, .34, (s, m) => tone(s, m, [[1, 1], [2, .1]], { a: .1, r: .2, vib: .02, vibHz: 4.2, glide: .08 })],
  bark:    [0, .62, () => mix([drop(.16, 620, 230, 26, 15), 1], [band(.12, 900, 2, { decay: 26 }), .55])],
  type:    [0, .52, () => mix([band(.05, 3200, 3, { decay: 90 }), 1], [drop(.05, 420, 180, 60, 70), .5])],
  ding:    [1, .16, (s, m) => tone(.7, m, [[1, 1], [2.76, .4], [5.4, .15]], { a: .002, r: .1, decay: 7 })],
  dough:   [0, .72, () => mix([drop(.24, 150, 52, 28, 13), 1], [band(.1, 420, 1.2, { decay: 40 }), .3])],
  tick:    [0, .50, () => band(.06, 2600, 10, { decay: 60 })],
  tock:    [0, .55, () => band(.08, 1500, 10, { decay: 50 })],
  drip:    [0, .46, () => drop(.12, 700, 1500, -9, 24)],
  box:     [1, .24, (s, m) => tone(.9, m, [[1, 1], [3.01, .3, 9], [6.2, .12, 16]], { a: .002, r: .1, decay: 5 })],
  chug:    [1, .55, (s, m) => { const n = tone(s, m, saw(5, 1.2), { a: .02, r: .1, decay: 5 }), b = band(s, 500, 1, { decay: 14 }); for (let i = 0; i < n.length; i++) n[i] += (b[i] || 0) * .5; return n }],
  rain:    [0, .12, s => make(s, (o, n) => { let l = 0; for (let i = 0; i < n; i++) { const x = noise(); l += .35 * (x - l); o[i] = (l + (noise() > .9975 ? x * 2 : 0)) * env(i / RATE, s, .2, .2) } })],
}
export function render(name, sec, midi) {
  const [, level, f] = INST[name], a = f(sec, midi)
  let p = 1e-9; for (const x of a) p = Math.max(p, Math.abs(x))
  for (let i = 0; i < a.length; i++) a[i] *= level / p
  // never end on a click
  const k = Math.min(a.length, 128); for (let i = 0; i < k; i++) a[a.length - 1 - i] *= i / k
  return a
}
// sounds that are not music
export const SFX = {
  bell:  () => mix([tone(1.1, 81, [[1, 1], [2.4, .5], [4.1, .2]], { a: .002, r: .2, decay: 4 }), .3], [tone(1.1, 77, [[1, 1], [2.4, .5], [4.1, .2]], { a: .002, r: .2, decay: 4 }), .3, .22]),
  lift:  () => tone(.5, 84, [[1, 1], [2, .3]], { a: .002, r: .1, decay: 7 }).map(x => x * .16),
  valve: () => mix([band(.18, 1900, 14, { decay: 22 }), .1], [band(.12, 1200, 12, { decay: 26 }), .12, .09]),
  pour:  () => band(.7, 700, 5, { a: .1, decay: 1.5, r: .3, sweep: .8 }).map(x => x * .1),
  bang:  () => mix([drop(.18, 210, 80, 30, 18), .5], [drop(.18, 210, 80, 30, 18), .5, .16], [drop(.18, 220, 80, 30, 18), .55, .32]),
  slam:  () => mix([drop(.4, 130, 38, 20, 8), .8], [band(.35, 500, .9, { decay: 14 }), .3]),
  pick:  () => drop(.07, 520, 700, 20, 30).map(x => x * .16),
  drop:  () => drop(.1, 420, 260, 30, 26).map(x => x * .24),
  no:    () => mix([drop(.12, 190, 150, 20, 18), .3], [drop(.12, 170, 130, 20, 18), .3, .11]),
  hour:  () => tone(1.8, 60, [[1, 1], [2.02, .5], [3.1, .25], [4.4, .12]], { a: .003, r: .4, decay: 2.2 }).map(x => x * .16),
  find:  () => mix(...[72, 76, 79, 84].map((m, i) => [tone(.5, m, [[1, 1], [3, .2, 8]], { a: .003, r: .1, decay: 6 }), .14, i * .09])),
  love:  () => mix(...[69, 73, 76, 81].map((m, i) => [tone(.9, m, [[1, 1], [2, .2]], { a: .03, r: .3, decay: 3 }), .12, i * .13])),
  count: () => mix(...[0, 1, 2, 3].map(i => [band(.06, i == 3 ? 2400 : 1800, 12, { decay: 60 }), .24, i * .14])),
}
