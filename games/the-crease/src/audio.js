// Everything you hear is synthesised here.
let ac, master, music, muted = false, timer, tense = 0, step = 0
const now = () => ac.currentTime
export function wake() {
  if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return
  ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : .7; master.connect(ac.destination)
  const d = ac.createDelay(1), f = ac.createGain(), lp = ac.createBiquadFilter(); d.delayTime.value = .31; f.gain.value = .32; lp.frequency.value = 1800
  music = ac.createGain(); music.gain.value = .34; music.connect(master); music.connect(d); d.connect(lp); lp.connect(f); f.connect(d); f.connect(master)
  timer = setInterval(bar, 420)
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume())
}
export const setMuted = m => { muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : .7, now(), .03) }
export const setTense = v => { tense = v }
function pluck(f, v = .3, d = .9, to = master, at = 0) {
  const t = now() + at
  for (const [k, a, ty] of [[1, 1, 'triangle'], [2.003, .3, 'sine'], [3.01, .12, 'sine']]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d / k); o.connect(g).connect(to); o.start(t); o.stop(t + d) }
}
function noise(d, f, q, v, at = 0, type = 'bandpass') {
  const t = now() + at, b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = v; s.connect(fl).connect(g).connect(master); s.start(t)
}
const D = [0, 2, 3, 5, 7, 9, 10], note = (n, base = 146.8) => base * 2 ** ((D[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7)) / 12)
const ROOT = [0, 0, 3, 3, 4, 4, 0, 6]
let walk = 7
function bar() {
  if (!ac || ac.state !== 'running' || muted) return
  const b = Math.floor(step / 8) % ROOT.length, k = step % 8, r = ROOT[b]
  if (k === 0) pluck(note(r - 7), .3, 2.4, music)
  if (k === 4) pluck(note(r - 3), .18, 1.8, music)
  if (Math.random() < (k % 2 ? .28 : .6)) { walk += Math.floor(Math.random() * 5) - 2; walk = Math.max(4, Math.min(14, walk)); if (k === 0) walk = r + 7; pluck(note(walk), .15, 1.3, music) }
  if (tense > .5 && k % 4 === 0) pluck(55, .3 * tense, .5, music)
  step++
}
const play = f => (...a) => { if (ac && !muted) f(...a) }
export const sfx = {
  thread: play((side, n) => { pluck(note(n, side === 'W' ? 220 : 293.7), .2, .35) }),
  stuck: play(() => noise(.07, 300, 2, .5)),
  click: play(() => noise(.04, 1800, 2, .35)),
  stamp: play(() => { noise(.16, 130, 1, 1.6, 0, 'lowpass'); noise(.05, 1200, 1, .3) }),
  arrive: play(() => { noise(.05, 700, 2, .3); noise(.05, 800, 2, .25, .1) }),
  mend: play(() => { [7, 9, 11, 14].forEach((n, i) => pluck(note(n, 220), .2, .8, master, i * .07)) }),
  brawl: play(() => { for (let i = 0; i < 4; i++) { noise(.12, 2600 + i * 500, 9, .7, i * .09); noise(.1, 160, 1, .8, i * .09, 'lowpass') } }),
  grow: play(n => pluck(note(7 + (n || 0) % 7, 293.7), .13, .4)),
  seen: play(() => { pluck(311, .25, .9); pluck(329.6, .25, .9, master, .04); pluck(155, .25, 1.1) }),
  good: play(() => { pluck(440, .16, .5); pluck(587, .16, .6, master, .08) }),
  bad: play(() => { pluck(233, .2, .6); pluck(196, .2, .8, master, .1) }),
  win: play(() => [0, 4, 7, 9, 11, 14, 16, 18, 21].forEach((n, i) => pluck(note(n, 220), .24, 1.8, master, i * .13))),
  lose: play(() => [7, 5, 4, 2, 0, -3].forEach((n, i) => pluck(note(n, 146), .28, 1.8, master, i * .22))),
}
