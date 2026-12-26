// All the art, drawn in code onto canvas textures at 2x.
export const C = { ink: 0x10282e, deep: 0x17444c, teal: 0x2f7f86, foam: 0xdff0e6, cream: 0xf3e7cf, sand: 0xd9c08f, red: 0xe0563b, amber: 0xf0a93b, pearl: 0xf9dfe8, blue: 0x9fd0cf }
export const hex = n => '#' + n.toString(16).padStart(6, '0')
export const TW = 92, TH = 74, HP = 11, S = 2
const GROUND = ['#6b6758', '#8a8069', '#ad9a76', '#cdb888', '#aeb079', '#8a9d62', '#6f8a55']
const SIDE = ['#4a483e', '#625b4b', '#7d6e54', '#97845f', '#7f8156', '#647346', '#50653d']
let seed = 7
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function tex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return
  const t = scene.textures.createCanvas(key, w * S, h * S), g = t.getContext()
  g.scale(S, S); g.lineJoin = g.lineCap = 'round'; draw(g, w, h); t.refresh()
}
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill() }
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const dot = (g, c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill() }
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
const arc = (g, c, w, x, y, r, a, b) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke() }
let flat = false
const shadow = (g, x, y, rx) => flat || dot(g, 'rgba(20,30,28,.28)', x, y, rx, 6)

const fishShape = (g, x, y, k, c = '#f0a93b', d = '#a85d1c') => {
  poly(g, d, x - 5 * k, y, x - 11 * k, y - 5 * k, x - 9.5 * k, y, x - 11 * k, y + 5 * k)
  g.fillStyle = c; g.beginPath(); g.moveTo(x - 7 * k, y); g.quadraticCurveTo(x + 1 * k, y - 8 * k, x + 9 * k, y); g.quadraticCurveTo(x + 1 * k, y + 8 * k, x - 7 * k, y); g.fill()
  dot(g, '#10282e', x + 5 * k, y - 1 * k, 1.1 * k)
}
const pearlShape = (g, x, y, r, dark) => { dot(g, dark ? '#0d1b20' : '#c79aac', x, y, r); dot(g, dark ? '#36525c' : '#f9dfe8', x - r * .12, y - r * .12, r * .82); dot(g, dark ? '#9fd0cf' : '#ffffff', x - r * .32, y - r * .36, r * .26) }
const townie = (g, x, y, k) => { poly(g, '#b8432c', x - 4 * k, y + 7 * k, x - 2.6 * k, y - 1 * k, x + 2.6 * k, y - 1 * k, x + 4 * k, y + 7 * k); dot(g, '#f3d3ac', x, y - 3 * k, 2.8 * k); poly(g, '#10282e', x - 4 * k, y - 4 * k, x + 4 * k, y - 4 * k, x + 2 * k, y - 7.5 * k, x - 2 * k, y - 7.5 * k) }
const selkie = (g, x, y, k) => { g.fillStyle = '#2b7f86'; g.beginPath(); g.moveTo(x - 3 * k, y - 1 * k); g.quadraticCurveTo(x - 4 * k, y + 5 * k, x, y + 6 * k); g.quadraticCurveTo(x + 4 * k, y + 5 * k, x + 3 * k, y - 1 * k); g.fill(); poly(g, '#1a5a62', x, y + 4 * k, x - 5 * k, y + 8.5 * k, x + 5 * k, y + 8.5 * k); dot(g, '#b9e3da', x, y - 3 * k, 2.9 * k); g.fillStyle = '#17444c'; g.beginPath(); g.arc(x, y - 3.8 * k, 3.1 * k, Math.PI, 0); g.fill() }

const ICON = {
  fish: g => fishShape(g, 13, 12, 1), pearl: g => pearlShape(g, 12, 12, 7), black: g => pearlShape(g, 12, 12, 7, true),
  town: g => townie(g, 12, 12, 1.35), sea: g => selkie(g, 12, 11.5, 1.35),
  to: g => { line(g, '#10282e', 2, 5, 12, 17, 12); line(g, '#10282e', 2, 13, 8, 18, 12, 13, 16) },
  home: g => { box(g, '#f7ecd6', 6, 11, 12, 9); poly(g, '#b8432c', 3, 12, 12, 4, 21, 12); box(g, '#10282e', 10.5, 14, 3.5, 6) },
  wood: g => { for (const [y, c] of [[15, '#7a5230'], [9, '#96683d']]) { g.fillStyle = c; g.beginPath(); g.roundRect(3, y - 3, 17, 6, 3); g.fill(); dot(g, '#e0bd8a', 18.5, y, 2.4, 3) } },
  wall: g => { for (const [x, y, w] of [[3, 14, 9], [13, 14, 8], [3, 8, 6], [10, 8, 11]]) { box(g, '#6d726e', x, y, w, 5); box(g, '#9aa09a', x, y, w, 1.6) } },
  wave: g => { for (const y of [9, 15]) { g.strokeStyle = '#2f7f86'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(3, y); g.quadraticCurveTo(7.5, y - 5, 12, y); g.quadraticCurveTo(16.5, y + 5, 21, y); g.stroke() } },
  sun: g => { dot(g, '#e08a2b', 12, 12, 4.6); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(g, '#e08a2b', 2, 12 + Math.cos(a) * 7, 12 + Math.sin(a) * 7, 12 + Math.cos(a) * 9.5, 12 + Math.sin(a) * 9.5) } },
  flow: g => { line(g, '#2f7f86', 2.6, 4, 6, 10, 12, 4, 18); line(g, '#2f7f86', 2.6, 12, 6, 18, 12, 12, 18) },
  rip: g => { arc(g, '#e0563b', 2.6, 12, 12, 7.5, 0.4, 5.2); arc(g, '#e0563b', 2.4, 12, 12, 3, 2, 6.5) },
  calm: g => { line(g, '#2f7f86', 2.4, 4, 8, 20, 8); line(g, '#2f7f86', 2.4, 6, 13, 18, 13); line(g, '#2f7f86', 2.4, 9, 18, 15, 18) },
  up: g => { line(g, '#10282e', 2.6, 12, 19, 12, 6); line(g, '#10282e', 2.6, 6, 11, 12, 5, 18, 11) },
  down: g => { line(g, '#10282e', 2.6, 12, 5, 12, 18); line(g, '#10282e', 2.6, 6, 13, 12, 19, 18, 13) },
  lamp: g => { poly(g, '#f0a93b', 12, 10, 22, 4, 22, 16); poly(g, '#10282e', 7, 20, 9, 6, 13, 6, 15, 20); dot(g, '#f7d27c', 11, 9, 2.4) },
  moon: g => { dot(g, '#51717a', 12, 12, 8); dot(g, '#f3e7cf', 15, 10, 6.4) },
  move: g => { box(g, '#f7ecd6', 3, 12, 9, 8); poly(g, '#b8432c', 1, 13, 7.5, 6, 14, 13); line(g, '#10282e', 2.4, 14, 17, 22, 17); line(g, '#10282e', 2.4, 18.5, 13, 22, 17, 18.5, 21) },
  dig: g => { line(g, '#96683d', 2.6, 18, 4, 11, 12); poly(g, '#6d726e', 8, 9, 14, 15, 8, 21, 3, 20, 2, 15) },
  undo: g => { arc(g, '#10282e', 2.6, 12, 13, 6.5, Math.PI * 1.05, Math.PI * 2.6); poly(g, '#10282e', 2, 9, 11, 7, 6, 15) },
  sound: g => { poly(g, '#f3e7cf', 3, 9, 7, 9, 12, 4, 12, 20, 7, 15, 3, 15); arc(g, '#f3e7cf', 2, 12, 12, 5, -.9, .9); arc(g, '#f3e7cf', 2, 12, 12, 9, -.9, .9) },
  mute: g => { poly(g, '#f3e7cf', 3, 9, 7, 9, 12, 4, 12, 20, 7, 15, 3, 15); line(g, '#e0563b', 2.4, 15, 8, 22, 16); line(g, '#e0563b', 2.4, 22, 8, 15, 16) },
  pause: g => { box(g, '#f3e7cf', 6, 5, 4, 14); box(g, '#f3e7cf', 14, 5, 4, 14) },
}
export const ICONS = Object.keys(ICON)

// Buildings, 84 x 84, standing on y = 74.
const windows = (g, c, ...p) => { for (let i = 0; i < p.length; i += 2) { box(g, '#3a3a34', p[i] - 1, p[i + 1] - 1, 8, 9); box(g, c, p[i], p[i + 1], 6, 7) } }
const ART = {
  cottage(g) { shadow(g, 42, 73, 32); box(g, '#5d4a3a', 18, 66, 5, 9); box(g, '#5d4a3a', 61, 66, 5, 9); box(g, '#efe2c6', 16, 42, 52, 26); box(g, '#d6c39c', 50, 42, 18, 26); box(g, '#8f3a28', 56, 16, 8, 14); poly(g, '#c24e34', 10, 44, 24, 20, 62, 20, 74, 44); poly(g, '#a33e29', 62, 20, 74, 44, 50, 44); for (const y of [28, 36]) line(g, '#a8412b', 1.4, 16 + (36 - y) * .5, y, 54, y); box(g, '#3f5a52', 37, 51, 10, 17); windows(g, '#f7cf6d', 23, 50, 55, 50) },
  oyster(g) { shadow(g, 42, 70, 34); line(g, '#5d4a3a', 4, 12, 72, 12, 44); line(g, '#5d4a3a', 4, 72, 72, 72, 44); line(g, '#5d4a3a', 3, 10, 52, 74, 52); for (const [x, y, k] of [[24, 62, 1], [58, 63, 1], [41, 56, 1.35]]) { for (let i = -3; i <= 3; i++) poly(g, i % 2 ? '#8d8796' : '#aaa3b2', x, y + 8 * k, x + i * 4 * k - 2.6 * k, y - 8 * k + Math.abs(i) * 1.8 * k, x + i * 4 * k + 2.6 * k, y - 8 * k + Math.abs(i) * 1.8 * k); dot(g, '#efe3ea', x, y + 7 * k, 10 * k, 4 * k); pearlShape(g, x, y + 5 * k, 3.4 * k) } },
  net(g) { shadow(g, 42, 73, 32); for (const x of [16, 40, 64]) box(g, '#4e4035', x, 26, 5, 49); box(g, '#5f7f86', 14, 18, 57, 20); box(g, '#4c6a71', 14, 32, 57, 6); poly(g, '#33484d', 8, 20, 20, 6, 66, 6, 78, 20); windows(g, '#f7cf6d', 38, 24); g.strokeStyle = '#efe2c6'; g.lineWidth = 1.2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(20 + i * 7.4, 38); g.quadraticCurveTo(24 + i * 6.5, 58, 28 + i * 5, 68 - Math.abs(3 - i) * 2); g.stroke() } for (const y of [45, 53, 61]) { g.beginPath(); g.moveTo(20 + (y - 40) * .2, y - 4); g.quadraticCurveTo(42, y + 6, 65 - (y - 40) * .2, y - 4); g.stroke() } dot(g, '#e0563b', 30, 68, 3); dot(g, '#e0563b', 44, 71, 3); dot(g, '#e0563b', 57, 67, 3) },
  smoke(g) { shadow(g, 42, 73, 28); box(g, '#54453d', 20, 34, 44, 40); for (let x = 25; x < 64; x += 8) line(g, '#3d312b', 1.4, x, 34, x, 74); poly(g, '#2f2a28', 14, 36, 30, 14, 54, 14, 70, 36); box(g, '#2f2a28', 36, 6, 12, 10); box(g, '#211c1a', 32, 48, 20, 26); for (const x of [36, 42, 48]) { line(g, '#a88', 1, x, 48, x, 52); g.save(); g.translate(x, 58); g.rotate(Math.PI / 2); fishShape(g, 0, 0, .55); g.restore() } dot(g, '#e0762b', 42, 72, 8, 3); for (const [x, y, r, a] of [[44, 3, 5, .5], [51, 0, 6, .3]]) dot(g, `rgba(235,235,225,${a})`, x, y, r) },
  kelp(g) { shadow(g, 42, 72, 32); line(g, '#5d4a3a', 4, 13, 74, 13, 26); line(g, '#5d4a3a', 4, 71, 74, 71, 26); line(g, '#5d4a3a', 3, 9, 30, 75, 30); for (let i = 0; i < 7; i++) { const x = 18 + i * 8, c = ['#4d7a45', '#6d9348', '#37603f'][i % 3]; g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 30); g.bezierCurveTo(x - 7, 42, x + 8, 52, x - 1, 66 + (i % 3) * 3); g.stroke(); for (let k = 0; k < 3; k++) dot(g, '#a3b45b', x + (k % 2 ? 4 : -3), 40 + k * 9, 2.4) } },
  bell(g) { shadow(g, 42, 74, 22); poly(g, '#8c918a', 26, 75, 30, 32, 54, 32, 58, 75); poly(g, '#747a74', 46, 32, 54, 32, 58, 75, 47, 75); for (const y of [44, 54, 64]) line(g, '#6a706a', 1.3, 29, y, 56, y); box(g, '#5d4a3a', 28, 12, 4, 21); box(g, '#5d4a3a', 52, 12, 4, 21); poly(g, '#3f5a52', 22, 14, 42, 0, 62, 14); g.fillStyle = '#e0a338'; g.beginPath(); g.moveTo(35, 29); g.quadraticCurveTo(36, 15, 42, 15); g.quadraticCurveTo(48, 15, 49, 29); g.fill(); dot(g, '#8a5a18', 42, 30, 2.6); box(g, '#3a3a34', 38, 62, 9, 13) },
  mill(g) { shadow(g, 40, 73, 32); box(g, '#e4d3ae', 14, 36, 36, 38); poly(g, '#5b6f61', 8, 38, 20, 16, 46, 16, 56, 38); windows(g, '#f7cf6d', 21, 46, 34, 46); box(g, '#3a3a34', 26, 60, 10, 14); arc(g, '#5d4a3a', 4, 60, 56, 17, 0, 7); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; line(g, '#7a5f48', 3, 60, 56, 60 + Math.cos(a) * 20, 56 + Math.sin(a) * 20) } dot(g, '#3a2f28', 60, 56, 4) },
  boatyard(g) { shadow(g, 42, 73, 34); line(g, '#5d4a3a', 4, 14, 74, 14, 20); line(g, '#5d4a3a', 4, 70, 74, 70, 20); poly(g, '#b98b4e', 6, 24, 42, 8, 78, 24, 78, 29, 42, 14, 6, 29); g.fillStyle = '#2f7f86'; g.beginPath(); g.moveTo(14, 48); g.quadraticCurveTo(42, 56, 72, 44); g.quadraticCurveTo(66, 70, 42, 70); g.quadraticCurveTo(20, 70, 14, 48); g.fill(); g.strokeStyle = '#f3e7cf'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(14, 49); g.quadraticCurveTo(42, 57, 72, 45); g.stroke(); line(g, '#1d5a60', 1.5, 20, 61, 64, 60); line(g, '#5d4a3a', 4, 28, 75, 32, 68); line(g, '#5d4a3a', 4, 56, 75, 52, 68) },
  lighthouse(g) { shadow(g, 42, 74, 22); poly(g, '#f3e7cf', 28, 75, 33, 24, 51, 24, 56, 75); poly(g, '#d5c5a2', 46, 24, 51, 24, 56, 75, 48, 75); for (const [y, h] of [[34, 10], [55, 10]]) { const f = v => (75 - v) / 51 * 5; poly(g, '#c24e34', 28 + f(y + h), y + h, 28 + f(y), y, 56 - f(y), y, 56 - f(y + h), y + h) } box(g, '#33484d', 29, 21, 26, 4); box(g, '#f7cf6d', 35, 10, 14, 11); line(g, '#33484d', 1.5, 42, 10, 42, 21); poly(g, '#33484d', 31, 11, 42, 1, 53, 11); box(g, '#3a3a34', 38, 65, 8, 10) },
  chapel(g) { shadow(g, 42, 73, 32); box(g, '#d9d3c0', 28, 42, 42, 32); poly(g, '#4b5a63', 24, 44, 34, 26, 66, 26, 74, 44); box(g, '#e8e2cf', 14, 28, 20, 46); poly(g, '#4b5a63', 11, 30, 24, 2, 37, 30); g.fillStyle = '#2f7f86'; for (const x of [40, 52]) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x, 55); g.arc(x + 4, 55, 4, Math.PI, 0); g.lineTo(x + 8, 64); g.fill() } dot(g, '#f7cf6d', 24, 38, 4); g.fillStyle = '#3a3a34'; g.beginPath(); g.moveTo(19, 74); g.lineTo(19, 62); g.arc(24, 62, 5, Math.PI, 0); g.lineTo(29, 74); g.fill() },
  pump(g) { shadow(g, 42, 73, 32); box(g, '#a65a3c', 14, 38, 38, 36); for (const y of [46, 54, 62]) line(g, '#8a452d', 1.3, 14, y, 52, y); poly(g, '#3b4d52', 10, 40, 14, 30, 52, 30, 56, 40); box(g, '#7e3f2a', 18, 8, 9, 24); box(g, '#3b4d52', 16, 6, 13, 4); g.strokeStyle = '#3b4d52'; g.lineWidth = 8; g.beginPath(); g.moveTo(52, 50); g.lineTo(62, 50); g.quadraticCurveTo(68, 50, 68, 58); g.lineTo(68, 72); g.stroke(); arc(g, '#e0a338', 3, 33, 55, 8, 0, 7); line(g, '#e0a338', 2.4, 25, 55, 41, 55); line(g, '#e0a338', 2.4, 33, 47, 33, 63) },
  moon(g) { shadow(g, 42, 73, 26); poly(g, '#5d6d73', 24, 75, 20, 34, 31, 12, 50, 8, 62, 28, 60, 75); poly(g, '#4a585e', 48, 9, 50, 8, 62, 28, 60, 75, 50, 75); dot(g, '#cfe6df', 40, 36, 12); dot(g, '#5d6d73', 45, 33, 10); for (const [x, y] of [[32, 58], [40, 62], [48, 58]]) dot(g, '#9fd0cf', x, y, 2.2) },
}

// Where the light shows, for drowned homes and for the last evening.
const LIGHTS = { cottage: [26, 53, 58, 53], net: [41, 27], smoke: [42, 66], bell: [42, 24], mill: [24, 49, 37, 49], lighthouse: [42, 15], chapel: [24, 38, 44, 58, 56, 58], pump: [33, 55], boatyard: [42, 34], moon: [40, 36], oyster: [41, 60], kelp: [42, 48] }
// Stamps a pale rim round a drawing, so it reads against water of any depth.
function rimmed(g, w, h, rim, r, draw, wash) {
  const make = () => { const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const k = c.getContext('2d'); k.scale(S, S); k.lineJoin = k.lineCap = 'round'; return [c, k] }
  const [a, ak] = make(), [b, bk] = make(); draw(ak); bk.drawImage(a, 0, 0, w, h); bk.globalCompositeOperation = 'source-in'; box(bk, rim, 0, 0, w, h)
  for (let i = 0; i < 12; i++) g.drawImage(b, Math.cos(i * Math.PI / 6) * r, Math.sin(i * Math.PI / 6) * r, w, h)
  if (wash) { ak.globalCompositeOperation = 'source-atop'; box(ak, wash, 0, 0, w, h) }
  g.drawImage(a, 0, 0, w, h)
}
export function makeTextures(scene) {
  for (let h = 0; h <= 6; h++) for (let v = 0; v < 3; v++) tex(scene, `g${h}${v}`, TW, TH + 90, g => {
    box(g, SIDE[h], 0, TH - 1, TW, 91); box(g, 'rgba(0,0,0,.12)', 0, TH, TW, 3)
    for (let y = TH + HP; y < TH + 90; y += HP) line(g, 'rgba(0,0,0,.13)', 1, 0, y + R() * 2, TW, y + R() * 2)
    box(g, GROUND[h], 0, 0, TW, TH); box(g, 'rgba(255,248,220,.22)', 0, 0, TW, 1.5); box(g, 'rgba(30,30,20,.10)', TW - 1, 0, 1, TH)
    for (let k = 0; k < 16; k++) dot(g, R() < .5 ? 'rgba(255,245,215,.16)' : 'rgba(40,40,25,.13)', R() * TW, R() * TH, .8 + R() * 1.8, .7 + R())
    if (h <= 1) for (let k = 0; k < 4; k++) { const x = 8 + R() * 60, y = 10 + R() * 54; g.strokeStyle = 'rgba(35,45,42,.25)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 5, x + 18, y); g.stroke() }
    if (h === 4) for (let k = 0; k < 4; k++) { const x = 10 + R() * 70, y = 14 + R() * 54; for (const d of [-3, 0, 3]) line(g, '#7f8a4e', 1.4, x, y, x + d, y - 7) }
    if (h >= 5) for (let k = 0; k < 6; k++) { const x = 6 + R() * 78, y = 10 + R() * 58; line(g, h === 5 ? '#708550' : '#587346', 1.6, x, y, x - 2, y - 5); line(g, h === 5 ? '#708550' : '#587346', 1.6, x, y, x + 2, y - 5); if (R() < .3) dot(g, '#f3e7cf', x + 5, y - 2, 1.6) }
  })
  tex(scene, 'wall', TW, TH + 40, g => {
    const top = TH, H = 24; box(g, '#565c59', 0, top, TW, H + 6)
    for (let r = 0; r < 3; r++) for (let x = r % 2 ? -10 : 0; x < TW; x += 22) { box(g, ['#7b827d', '#6c736e', '#747b76'][(x + r + 30) % 3], x + 1, top + 1 + r * 9, 20, 7.5) }
    box(g, '#9ba29a', 0, 0, TW, TH); for (let y = 0; y < 5; y++) for (let x = y % 2 ? -12 : 0; x < TW; x += 24) { g.fillStyle = ['#a9b0a7', '#939a92', '#a1a89f'][(x / 12 + y + 9) % 3 | 0]; g.beginPath(); g.roundRect(x + 1, y * 14.8 + 1, 22, 12.8, 3); g.fill() }
  })
  tex(scene, 'water', 184, 148, g => { box(g, '#1d8d9e', 0, 0, 184, 148); for (let k = 0; k < 26; k++) { const x = R() * 184, y = R() * 148, w = 10 + R() * 22; for (const dx of [-184, 0, 184]) { g.strokeStyle = `rgba(215,245,238,${.10 + R() * .2})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + w / 2 + dx, y - 5, x + w + dx, y); g.stroke() } } })
  for (const [k, f] of Object.entries(ART)) {
    tex(scene, 'b_' + k, 84, 84, f)
    flat = true; tex(scene, 'w_' + k, 84, 84, g => rimmed(g, 84, 84, '#c9f7ee', 1.7, f, 'rgba(16,110,135,.34)')); flat = false
    tex(scene, 'l_' + k, 84, 84, g => { const l = LIGHTS[k]; for (let i = 0; i < l.length; i += 2) { const q = g.createRadialGradient(l[i], l[i + 1], 0, l[i], l[i + 1], 19); q.addColorStop(0, 'rgba(255,214,120,.8)'); q.addColorStop(.3, 'rgba(255,180,80,.3)'); q.addColorStop(1, 'rgba(255,180,70,0)'); g.fillStyle = q; g.fillRect(0, 0, 84, 84) } })
  }
  tex(scene, 'p_town', 28, 28, g => rimmed(g, 28, 28, '#fff3d6', 1.5, k => townie(k, 14, 14, 1.35)))
  tex(scene, 'p_sea', 28, 28, g => rimmed(g, 28, 28, '#eafff8', 1.7, k => { k.save(); k.translate(0, .5); selkie(k, 14, 13, 1.35); k.restore() }, 'rgba(120,255,225,.30)'))
  for (const [k, f] of Object.entries(ICON)) tex(scene, 'i_' + k, 24, 24, f)
  tex(scene, 'spark', 12, 12, g => { for (let r = 6; r > 0; r--) dot(g, `rgba(255,255,255,${.12 + (6 - r) * .1})`, 6, 6, r) })
  tex(scene, 'pip', 10, 10, g => dot(g, '#fff', 5, 5, 4.4))
}
