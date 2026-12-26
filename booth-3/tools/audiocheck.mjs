// Nobody can listen here, so measure. Mixes the Song offline the way audio.js does and checks tempo, key, levels.
import { makeSong, part, loose, LOOP, STEPS } from '../src/music.js'
import { render, INST, RATE } from '../src/synth.js'
import { writeFileSync } from 'node:fs'
import { bufferSec, MIX } from '../src/mixspec.js'
const notes = new Map
const buf = (i, l, m, step) => { const k = [i, l, m, step].join(); if (!notes.has(k)) notes.set(k, render(i, bufferSec(i, l, step), m)); return notes.get(k) }
export function mixdown(song, who, tight = true) {
  const step = 60 / song.bpm / 4, n = LOOP * step * RATE | 0, o = new Float32Array(n)
  for (const w of who) for (const e of (tight ? part : loose)(song, w)) {
    const b = buf(e.i, e.l, e.m, step), at = e.s * step * RATE | 0, g = e.v * (tight ? MIX.locked : MIX.loose) * MIX.volume
    for (let i = 0; i < b.length; i++) o[(at + i) % n] += b[i] * g
  }
  return o
}
const db = x => (20 * Math.log10(x + 1e-9)).toFixed(1)
const bands = { full8: ['quill', 'tomas', 'oakes', 'odile', 'cogg', 'anselm', 'brill', 'dot'], four: ['biscuit', 'odile', 'cogg', 'brill'], quietfour: ['pallet', 'penny', 'vesper', 'lull'], everything: ['brill', 'oakes', 'biscuit', 'dot', 'vesper', 'quill', 'cogg', 'anselm', 'odile', 'tomas', 'penny', 'corvina', 'fx_thump', 'rain'] }
let bad = 0
for (let seed = 1; seed <= 6; seed++) {
  const song = makeSong(seed * 11)
  for (const [name, who] of Object.entries(bands)) {
    const o = mixdown(song, who); let p = 0, e = 0; for (const x of o) { p = Math.max(p, Math.abs(x)); e += x * x }
    // tempo: find it from the sound alone. Onset envelope, then the beat rate whose 1x, 2x and 4x lines are strongest
    const hop = 256, on = []; let last = 0
    for (let i = 0; i + hop < o.length; i += hop) { let s = 0; for (let j = 1; j < hop; j++) s += (o[i + j] - o[i + j - 1]) ** 2; s = Math.log(1e-4 + s); on.push(Math.max(0, s - last)); last = s }
    const line = f => { let x = 0, y = 0; on.forEach((v, i) => { const a = 2 * Math.PI * f * i * hop / RATE; x += v * Math.cos(a); y += v * Math.sin(a) }); return Math.hypot(x, y) }
    let found = 0, top = 0; for (let b = 84; b <= 118; b += .5) { const v = line(b / 60) + line(b / 30) + line(b / 15); if (v > top) { top = v; found = b } }
    const off = Math.abs(found - song.bpm) > 1
    // key: energy in scale tones, by Goertzel on 3 octaves
    const chroma = Array(12).fill(0)
    for (let m = 48; m < 84; m++) { const w = 2 * Math.PI * 440 * 2 ** ((m - 69) / 12) / RATE, c = 2 * Math.cos(w); let tot = 0; for (let st = 0; st + 8192 < o.length; st += 16384) { let a = 0, b = 0; for (let i = 0; i < 8192; i++) { const h = .5 - .5 * Math.cos(2 * Math.PI * i / 8192), q = o[st + i] * h + c * a - b; b = a; a = q } tot += a * a + b * b - c * a * b } chroma[m % 12] += tot }
    const inKey = song.scale.reduce((a, x) => a + chroma[x], 0) / chroma.reduce((a, x) => a + x, 0)
    if (p > .98 || inKey < .85 || off) bad++
    if (seed <= 2 || p > .98 || inKey < .85 || off) console.log(`${song.key.padEnd(13)} ${song.bpm}bpm ${name.padEnd(11)} peak ${p.toFixed(2)} rms ${db(Math.sqrt(e / o.length))}dB  measured ${found}bpm  in key ${(inKey * 100).toFixed(0)}%`)
    if (process.argv[2] && seed == 1) { const w = Buffer.alloc(44 + o.length * 2); w.write('RIFF', 0); w.writeUInt32LE(36 + o.length * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(RATE, 24); w.writeUInt32LE(RATE * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(o.length * 2, 40); o.forEach((x, i) => w.writeInt16LE(Math.max(-1, Math.min(1, x)) * 32767 | 0, 44 + i * 2)); writeFileSync(process.argv[2] + '/' + name + '.wav', w) }
  }
}
console.log('levels per part (locked):')
{ const song = makeSong(11), step = 60 / song.bpm / 4; for (const w of ['brill', 'dot', 'lull', 'corvina', 'oakes', 'odile', 'penny', 'tomasZ', 'cogg', 'anselm', 'vesper', 'biscuit', 'quill', 'tomas', 'pallet', 'echo_tune', 'fx_thump', 'fx_hum', 'rain', 'hail', 'train', 'wedding', 'cats', 'birds']) { const o = mixdown(song, [w]); let e = 0, p = 0; for (const x of o) { e += x * x; p = Math.max(p, Math.abs(x)) } process.stdout.write(`${w} ${db(Math.sqrt(e / o.length))}/${p.toFixed(2)}  `) } }
console.log('\n' + (bad ? bad + ' PROBLEMS' : 'all checks pass'))
