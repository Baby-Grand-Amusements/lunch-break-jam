// Every sound is synthesised on Phaser's own audio context.
import { save, store } from './save.js'
let ctx, out, noise, timer
const SCALE = [0, 2, 5, 7, 9, 12, 14, 17, 19]
const hz = n => 196 * 2 ** (n / 12)
export function initAudio(scene) {
  if (ctx || !scene.sound.context) return
  ctx = scene.sound.context; out = ctx.createGain(); out.gain.value = save.muted ? 0 : .6; out.connect(ctx.destination)
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const a = noise.getChannelData(0); let b = 0; for (let i = 0; i < a.length; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; a[i] = b * 9 }
  // A quiet bed of sea, and a slow tune that never quite repeats.
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain()
  n.buffer = noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = .05; l.frequency.value = .09; lg.gain.value = .03
  n.connect(f).connect(g).connect(out); l.connect(lg).connect(g.gain); n.start(); l.start()
  let k = 3
  timer = setInterval(() => { if (ctx.state !== 'running' || document.hidden || Math.random() < .35) return; k = Math.max(0, Math.min(8, k + Math.floor(Math.random() * 5) - 2)); tone(hz(SCALE[k] - 12), .035, 2.6, 'triangle'); if (Math.random() < .3) tone(hz(SCALE[Math.max(0, k - 2)] - 24), .04, 3.4, 'sine', .3) }, 900)
}
function tone(f, vol, len, type = 'sine', delay = 0, to) {
  if (!ctx) return
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len)
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .05)
}
function wash(vol, len, from, to) {
  if (!ctx) return
  const t = ctx.currentTime, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  n.buffer = noise; n.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(from, t); f.frequency.linearRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .4); g.gain.linearRampToValueAtTime(0, t + len)
  n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + len)
}
let step = 0, lastAt = 0
const rise = () => { const now = ctx ? ctx.currentTime : 0; step = now - lastAt < 1.2 ? Math.min(8, step + 1) : 0; lastAt = now; return SCALE[step] }
export const sfx = {
  click: () => tone(420, .07, .07, 'triangle'), hover: () => tone(620, .015, .04),
  place: () => { tone(150, .3, .16, 'triangle', 0, 70); wash(.12, .15, 900, 300) },
  dig: () => wash(.35, .22, 500, 1400), bad: () => { tone(160, .1, .12, 'square'); tone(130, .1, .16, 'square', .08) },
  flood: () => wash(.5, 1.9, 250, 1500), ebb: () => wash(.4, 1.5, 1300, 200),
  town: () => { const n = rise(); tone(hz(n + 12), .13, .3, 'triangle'); tone(hz(n + 19), .06, .3, 'triangle', .05) },
  sea: () => { const n = rise(); tone(hz(n + 12), .11, .9); tone(hz(n + 24) * 1.004, .05, .9) },
  wood: () => { tone(330, .1, .08, 'square', 0, 220); tone(247, .08, .1, 'square', .05, 170) },
  bell: () => { for (const [m, v] of [[1, .16], [2.01, .08], [2.76, .06], [5.4, .02]]) tone(262 * m, v, 2.2) },
  lose: () => { tone(hz(5), .1, .4, 'triangle', 0, hz(0)); step = 0 }, turn: () => { tone(hz(7), .1, 1, 'sine', 0, hz(19)); tone(hz(12), .07, 1.2) },
  win: () => [0, 4, 7, 12, 16, 19].forEach((n, i) => tone(hz(n + 5), .13, 1.8, 'triangle', i * .13)), lost: () => [7, 3, 0, -5].forEach((n, i) => tone(hz(n), .1, 1.4, 'triangle', i * .25)),
}
export function toggleMute() { save.muted = !save.muted; store(); if (out) out.gain.value = save.muted ? 0 : .6; return save.muted }
