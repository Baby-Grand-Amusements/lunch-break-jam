// All sound is made here with Web Audio: a soft plucked scale that follows the sun, and a few effects.
let ctx, out, on = localStorage.getItem('parasol.sound') !== 'off'
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]
export const soundOn = () => on
export function setSound(v) { on = v; localStorage.setItem('parasol.sound', v ? 'on' : 'off'); if (out) out.gain.setTargetAtTime(v ? .5 : 0, ctx.currentTime, .05) }
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return
  ctx = new A(); out = ctx.createGain(); out.gain.value = on ? .5 : 0
  const comp = ctx.createDynamicsCompressor(), d = ctx.createDelay(1), fb = ctx.createGain(), w = ctx.createGain()
  d.delayTime.value = .31; fb.gain.value = .32; w.gain.value = .22
  out.connect(comp); out.connect(d); d.connect(fb); fb.connect(d); d.connect(w); w.connect(comp); comp.connect(ctx.destination)
}
function pluck(f, v = .12, len = .9, type = 'triangle', at = 0) {
  if (!ctx || !on) return
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter()
  o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.setValueAtTime(f * 6, t); l.frequency.exponentialRampToValueAtTime(f * 1.5, t + len)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len)
  o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05)
}
function thud(v = .3, f = 130) {
  if (!ctx || !on) return
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(45, t + .16); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22)
  o.connect(g); g.connect(out); o.start(t); o.stop(t + .25)
}
const note = (i, base = 220) => base * Math.pow(2, SCALE[((i % 10) + 10) % 10] / 12)
export const sfx = {
  tick: k => pluck(note(Math.floor(k / 18), 330), .035, .25, 'sine'),
  pick: () => pluck(note(4), .08, .3), bad: () => pluck(110, .12, .25, 'sawtooth'),
  build: h => { thud(.35, 90 + 120 / h); for (let i = 0; i < Math.min(5, Math.ceil(h)); i++) pluck(note(i + 1), .07, .5, 'triangle', .05 * i) },
  friend: () => [4, 6, 8].forEach((n, i) => pluck(note(n, 330), .1, .8, 'triangle', i * .07)),
  call: () => pluck(note(5, 330), .06, .5), coin: () => { pluck(1320, .05, .25, 'square'); pluck(1760, .04, .35, 'square', .06) },
  leave: () => [5, 3, 0].forEach((n, i) => pluck(note(n, 165), .11, .9, 'triangle', i * .16)),
  bell: () => { for (let i = 0; i < 3; i++) { pluck(392, .1, 1.6, 'sine', i * .4); pluck(392 * 2.76, .03, .9, 'sine', i * .4) } },
  dawn: () => [0, 2, 4, 7].forEach((n, i) => pluck(note(n, 262), .08, 1.2, 'triangle', i * .12)),
  dusk: () => [7, 4, 2, 0].forEach((n, i) => pluck(note(n, 196), .08, 1.4, 'sine', i * .15)),
  win: () => [0, 2, 4, 5, 7, 9].forEach((n, i) => { pluck(note(n, 262), .12, 1.6, 'triangle', i * .14); pluck(note(n, 131), .09, 1.8, 'sine', i * .14) }),
  music: (step, u) => { const p = [0, 4, 2, 5, 3, 7, 4, 6][step % 8] + (u > .5 ? 1 : 0); if (step % 8 !== 3) pluck(note(p, 196), .045, 1.1); if (step % 8 === 0) pluck(note([0, 3, 1, 4][(step >> 3) % 4], 98), .07, 2, 'sine') },
}
