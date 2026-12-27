// The band. One beat clock for the whole house; each noise plays its part on it, ragged on its own, tight in the Song.
import { audioContext, audioMasterGain, audioIsRunning, createAudioBuffer, AudioReverb, AudioFilter, AudioCompressor, Sound, setSoundVolume } from 'littlejsengine'
import { makeSong, part, loose, partOf, LOOP } from './music.js'
import { render, INST, SFX, RATE } from './synth.js'
import { MIX, bufferSec } from './mixspec.js'

let song = null, stepDur = .15, pos = 0, last = 0, src = '', scheduled = 0
let bus, voices = new Map, buffers = new Map, wanted = [], buckets = new Map, sfx = {}
export const pulses = []                // { key, at } for the picture to follow
export let muted = false
export function setMuted(m) { muted = m; setSoundVolume(m ? 0 : 1) }

export function initAudio() {
  setSoundVolume(muted ? 0 : 1)
  if (!audioContext) return
  bus = new AudioFilter('lowpass', 16000, .5)
  const room = new AudioReverb(1.4, 3, .16), squash = new AudioCompressor(-9, 10)
  bus.connect(room); room.connect(squash)
  for (const k in SFX) { const s = new Sound(); s.sampleRate = RATE; s.sampleChannels = [SFX[k]()]; s.buildSampleBuffer(); s.output = squash; sfx[k] = s }
}
export const play = (k, vol = 1, pitch = 1) => sfx[k]?.play(undefined, vol, pitch)

const now = () => { const a = audioContext && audioIsRunning(); return [a ? 'audio' : 'wall', a ? audioContext.currentTime : performance.now() / 1000] }
export function newSong(seed) { song = makeSong(seed); stepDur = 60 / song.bpm / 4; pos = 0; scheduled = 0; buckets.clear(); buffers.clear(); wanted = []; return song }
export const getSong = () => song
export const beat = () => pos / 4

const bucket = (who, tight) => {
  const k = who + tight; let b = buckets.get(k)
  if (!b) { b = Array.from({ length: LOOP }, () => []); for (const n of (tight ? part : loose)(song, who)) b[n.s].push(n); buckets.set(k, b) }
  return b
}
// nearby pitches share a recording, two semitones apart at most
const keyOf = n => { const m = n.m ? Math.round(n.m / 2) * 2 : 0; return [n.i, n.l, m] }
export function prepare(who) { if (!song) return; for (const n of part(song, who)) { const k = keyOf(n), id = k.join(); if (!buffers.has(id)) { buffers.set(id, null); wanted.push(k) } } }
function cook() {
  const t = performance.now()
  while (wanted.length && performance.now() - t < 5) { const [i, l, m] = wanted.shift(); if (audioContext) buffers.set([i, l, m].join(), createAudioBuffer([render(i, bufferSec(i, l, stepDur), m)], RATE)) }
}
export const cooking = () => wanted.length

function voice(key) {
  let v = voices.get(key)
  if (!v && audioContext) { const g = audioContext.createGain(), p = audioContext.createStereoPanner(); g.gain.value = 0; g.connect(p); p.connect(bus.input); v = { g, p }; voices.set(key, v) }
  return v
}
// s: the night. opts.focus: a lodger to listen to, everyone else drops back. opts.dim: paused, heard through a door
export function band(s, { focus = null, dim = false, silent = false, panOf } = {}) {
  if (!song) return
  const [clock, t] = now()
  if (clock != src) { src = clock; last = t; scheduled = Math.floor(pos) }
  pos += Math.min(.5, Math.max(0, t - last)) / stepDur; last = t
  cook()
  if (scheduled < pos - 2) scheduled = Math.floor(pos)
  const ahead = pos + .16 / stepDur, live = audioContext && audioIsRunning()
  const active = new Map
  for (const x of s.sources || []) if (!x.bang && !silent) active.set(x.key, x)
  if (live) {
    if (bus.want != dim) { bus.want = dim; bus.setFrequency(dim ? 620 : 16000, .35) }
    for (const [k, v] of voices) {
      const x = active.get(k), locked = x && s.songOn && s.best.keys.includes(k)
      const near = !focus || k == focus || s.lodgers.find(l => l.id == focus)?.hears?.some(h => h.key == k)
      const g = x ? (locked ? MIX.locked : MIX.loose) * MIX.volume * (.76 + .12 * Math.min(3, x.loud || 1)) * (near ? 1 : .3) : 0
      if (v.want != g) { v.want = g; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(g, t, .06) }
      if (x && panOf) { const p = panOf(x); if (v.pan != p) { v.pan = p; v.p.pan.setTargetAtTime(p, t, .1) } }
    }
  }
  while (scheduled < ahead) {
    const st = scheduled++, at = t + (st - pos) * stepDur
    for (const [k, x] of active) {
      const locked = s.songOn && s.best.keys.includes(k), who = partOf(s, x), notes = bucket(who, locked)[st % LOOP]
      if (!notes.length) continue
      pulses.push({ key: k, at: performance.now() / 1000 + Math.max(0, at - t) })
      if (!live) continue
      const v = voice(k)
      for (const n of notes) {
        const kk = keyOf(n), id = kk.join(), b = buffers.get(id)
        if (!b) { if (b === undefined) { buffers.set(id, null); wanted.unshift(kk) } continue }
        const node = audioContext.createBufferSource(), g = audioContext.createGain()
        node.buffer = b; if (n.m) node.playbackRate.value = 2 ** ((n.m - kk[2]) / 12)
        g.gain.value = n.v; node.connect(g); g.connect(v.g); node.start(Math.max(t, at))
      }
    }
  }
  if (pulses.length > 400) pulses.splice(0, pulses.length - 400)
}
// for checking levels in a browser with nobody listening
export function tap() { const an = audioContext.createAnalyser(); an.fftSize = 8192; audioMasterGain.connect(an); return { an, state: audioContext.state } }
