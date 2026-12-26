// Everything you see, drawn once in code onto canvases that become the engine's textures.
import { TYPES, TYPE, LODGERS, COLS, ROWS, ROOMS } from './data.js'
export const INK = '#1d1430', PX = 2            // PX: texture pixels per game pixel
export const HX = 44, HY = 112, RW = 172, RH = 128, SHAFT = { x: 740, w: 62 }, LOBBY = { y: 496, h: 148 }
export const roomX = r => HX + (r % COLS) * RW, roomY = r => HY + (ROWS - 1 - (r / COLS | 0)) * RH
export const CELL = 120                          // a lodger's cell, feet at (60, 112)
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w * PX; c.height = h * PX; const g = c.getContext('2d'); g.scale(PX, PX); g.lineCap = g.lineJoin = 'round'; return [c, g] }
const T = Math.PI * 2

// ---- small helpers on a context
const S = g => ({
  g,
  fill(c) { g.fillStyle = c; g.fill(); return this }, line(c = INK, w = 2.4) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); return this },
  el(x, y, rx, ry = rx, a = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, T); return this },
  rr(x, y, w, h, r = 4) { g.beginPath(); g.roundRect(x, y, w, h, r); return this },
  path(p, close = true) { g.beginPath(); p.forEach((q, i) => i ? q.length == 2 ? g.lineTo(...q) : q.length == 4 ? g.quadraticCurveTo(...q) : g.bezierCurveTo(...q) : g.moveTo(...q)); close && g.closePath(); return this },
  both(c, w) { return this.fill(c).line(INK, w) },
})

// ---- people. Each is a recipe: skin, clothes, hair, and what they do when they make their noise
const P = {
  brill:   { skin: '#e9b48c', top: '#c94f4f', stripe: '#f0d9b8', legs: '#a23d44', blanket: '#b8484a' },
  oakes:   { skin: '#d99a78', top: '#2f4a78', legs: '#26395e', blanket: '#35588e' },
  vesper:  { skin: '#f0cdb2', top: '#7a5a9a', dress: 1, blanket: '#8a6bab' },
  quill:   { skin: '#8a5a3e', top: '#d98f35', legs: '#5a4630', blanket: '#d08a3a' },
  cogg:    { skin: '#f0c8a4', top: '#e8e2d0', legs: '#6b6f7e', blanket: '#5b8f8a' },
  anselm:  { skin: '#c98d63', top: '#7a5236', dress: 1, blanket: '#8a6142' },
  odile:   { skin: '#5f3c2c', top: '#2e6f63', dress: 1, blanket: '#2e7a6c' },
  tomas:   { skin: '#edbd98', top: '#f2ece0', legs: '#7d8aa3', blanket: '#d9c79a' },
  lull:    { skin: '#f2d3bd', top: '#dfe6f5', dress: 1, blanket: '#9fb3dc' },
  penny:   { skin: '#a36a48', top: '#3f7d4e', legs: '#50392c', blanket: '#4b8f5b' },
  pallet:  { skin: '#e3b595', top: '#5b4a3f', legs: '#3d3340', blanket: '#a5763f' },
  ames:    { skin: '#7b4d36', top: '#f3f0ea', dress: 1, blanket: '#c9d6e0' },
  corvina: { skin: '#f0c3a5', top: '#a3204f', dress: 1, blanket: '#a83058' },
}
function face(s, x, y, mood, dark) {
  const { g } = s, c = dark ? '#160d18' : INK
  g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 1.9
  const eye = (ex) => {
    g.beginPath()
    if (mood == 'sleep' || mood == 'bliss') { g.arc(ex, y - (mood == 'bliss' ? -1.2 : 1.5), 2.8, mood == 'bliss' ? Math.PI : 0, mood == 'bliss' ? T : Math.PI); g.stroke() }
    else { g.ellipse(ex, y, 1.9, 2.4, 0, 0, T); g.fill() }
  }
  eye(x - 5.5); eye(x + 5.5)
  if (mood == 'cross') { g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 9.5, y - 7); g.lineTo(x - 2.8, y - 3.8); g.moveTo(x + 9.5, y - 7); g.lineTo(x + 2.8, y - 3.8); g.stroke() }
  g.lineWidth = 1.9; g.beginPath()
  if (mood == 'cross') { g.arc(x, y + 10.5, 3.6, Math.PI * 1.1, Math.PI * 1.9); g.stroke() }
  else if (mood == 'sing') { g.ellipse(x, y + 7.5, 3, 3.9, 0, 0, T); g.fill() }
  else if (mood == 'sleep') { g.ellipse(x, y + 6.5, 1.8, 1.6, 0, 0, T); g.fill() }
  else { g.arc(x, y + 4.5, 3.6, .15 * Math.PI, .85 * Math.PI); g.stroke() }
  g.globalAlpha *= .28; g.fillStyle = '#ff5a5a'; g.beginPath(); g.ellipse(x - 9, y + 4.5, 2.8, 2, 0, 0, T); g.ellipse(x + 9, y + 4.5, 2.8, 2, 0, 0, T); g.fill(); g.globalAlpha /= .28
}
// hair and hats, around a head centred on (x, y) with radius 15
const HAIR = {
  brill: (s, x, y) => { s.path([[x - 15, y - 3], [x - 15, y - 20, x + 2, y - 18], [x + 17, y - 17, x + 15, y - 2], [x + 8, y - 11, x - 3, y - 10], [x - 11, y - 9, x - 15, y - 3]]).both('#3a2620'); s.path([[x - 8, y + 7], [x - 4, y + 3, x, y + 6], [x + 4, y + 3, x + 8, y + 7], [x + 3, y + 8, x, y + 7.5], [x - 3, y + 8, x - 8, y + 7]]).fill('#3a2620') },
  oakes: (s, x, y) => { s.path([[x - 14, y + 1], [x - 17, y + 20, x, y + 22], [x + 17, y + 20, x + 14, y + 1], [x + 8, y + 7, x, y + 5], [x - 8, y + 7, x - 14, y + 1]]).both('#f0ece2'); s.path([[x - 16, y - 8], [x - 18, y - 23, x, y - 23], [x + 18, y - 23, x + 16, y - 8]]).both('#f4f0e6'); s.rr(x - 17, y - 11, 34, 6, 3).both('#23365c'); s.el(x, y - 15, 3).fill('#e9b949') },
  vesper: (s, x, y) => { s.el(x, y - 18, 8, 7).both('#c9c6d2'); s.path([[x - 15, y + 2], [x - 18, y - 17, x, y - 17], [x + 18, y - 17, x + 15, y + 2], [x + 11, y - 9, x, y - 10], [x - 11, y - 9, x - 15, y + 2]]).both('#c9c6d2'); s.el(x - 5.5, y, 4.6).line(INK, 1.4); s.el(x + 5.5, y, 4.6).line(INK, 1.4) },
  quill: (s, x, y) => { s.path([[x - 14, y + 11], [x - 23, y + 4, x - 18, y - 9], [x - 13, y - 23, x, y - 21], [x + 14, y - 23, x + 18, y - 9], [x + 23, y + 4, x + 14, y + 11], [x + 16, y - 6, x + 6, y - 9], [x - 4, y - 5, x - 12, y - 7], [x - 14, y + 2, x - 14, y + 11]]).both('#2b1a22'); s.rr(x - 10.5, y - 4, 9, 8, 2.5).line('#f0d9a0', 1.6); s.rr(x + 1.5, y - 4, 9, 8, 2.5).line('#f0d9a0', 1.6); s.path([[x + 12, y - 14], [x + 25, y - 25]], false).line('#f2c14a', 3) },
  cogg: (s, x, y) => { for (const [a, b, r] of [[-15, -5, 7], [-13, -14, 8], [-3, -18, 8], [8, -17, 8], [15, -8, 7]]) s.el(x + a, y + b, r).both('#f1f1f4'); s.el(x, y, 14.5).fill('#f0c8a4'); s.rr(x - 13, y - 14, 26, 7, 3.5).both('#7a5a3a', 1.8); s.el(x - 5.5, y - 10.5, 4.6).both('#8fd6d2', 1.8); s.el(x + 5.5, y - 10.5, 4.6).both('#8fd6d2', 1.8) },
  anselm: (s, x, y) => { s.path([[x - 15, y + 3], [x - 19, y - 8, x - 13, y - 12], [x - 9, y - 6, x, y - 7], [x + 9, y - 6, x + 13, y - 12], [x + 19, y - 8, x + 15, y + 3], [x + 13, y - 3, x + 8, y - 4], [x, y - 2, x - 8, y - 4], [x - 13, y - 3, x - 15, y + 3]]).both('#4a3222', 1.8) },
  odile: (s, x, y) => { s.path([[x - 14, y + 20], [x - 25, y, x - 14, y - 14], [x, y - 24, x + 14, y - 14], [x + 25, y, x + 14, y + 20], [x + 11, y + 12, x + 14, y - 3], [x + 4, y - 7, x - 2, y - 13], [x - 6, y - 5, x - 14, y - 3], [x - 11, y + 12, x - 14, y + 20]]).both('#191022') },
  tomas: (s, x, y) => { s.path([[x - 13, y - 9], [x - 13, y - 17], [x - 25, y - 28, x - 9, y - 30], [x, y - 39, x + 9, y - 30], [x + 25, y - 28, x + 13, y - 17], [x + 13, y - 9]]).both('#fffaf0'); s.path([[x - 13, y - 8], [x - 15, y, x - 14, y + 2]], false).line('#c97b3a', 4); s.path([[x + 13, y - 8], [x + 15, y, x + 14, y + 2]], false).line('#c97b3a', 4) },
  lull: (s, x, y) => { s.path([[x - 13, y + 22], [x - 22, y + 2, x - 14, y - 10], [x, y - 20, x + 14, y - 10], [x + 22, y + 2, x + 13, y + 22], [x + 10, y + 6, x + 13, y - 3], [x, y - 11, x - 13, y - 3], [x - 10, y + 6, x - 13, y + 22]]).both('#e4c06a'); s.path([[x - 14, y - 8], [x - 8, y - 23, x + 4, y - 21], [x + 25, y - 21, x + 24, y - 3], [x + 15, y - 14, x + 13, y - 8]]).both('#7d9be0'); s.el(x + 24, y - 1, 4).both('#fff') },
  penny: (s, x, y) => { s.path([[x - 14, y - 3], [x - 17, y + 4, x - 13, y + 7]], false).line('#26180f', 4); s.path([[x + 14, y - 3], [x + 17, y + 4, x + 13, y + 7]], false).line('#26180f', 4); s.path([[x - 13, y + 5], [x - 9, y + 12, x, y + 5.5], [x + 9, y + 12, x + 13, y + 5], [x + 7, y + 4, x, y + 3], [x - 7, y + 4, x - 13, y + 5]]).fill('#26180f') },
  pallet: (s, x, y) => { s.path([[x - 15, y], [x - 19, y - 13, x - 9, y - 12], [x - 12, y - 6, x - 15, y]]).both('#b8b2ac', 1.8); s.path([[x + 15, y], [x + 19, y - 13, x + 9, y - 12], [x + 12, y - 6, x + 15, y]]).both('#b8b2ac', 1.8); s.el(x + 5.5, y, 5.6).line('#e9b949', 1.8); s.path([[x - 6, y + 12], [x, y + 25, x + 6, y + 12]]).both('#b8b2ac', 1.8) },
  ames: (s, x, y) => { s.path([[x - 15, y + 4], [x - 20, y - 16, x, y - 18], [x + 20, y - 16, x + 15, y + 4], [x + 11, y - 7, x, y - 9], [x - 11, y - 7, x - 15, y + 4]]).both('#1e1218'); s.path([[x - 12, y - 14], [x - 9, y - 25], [x + 9, y - 25], [x + 12, y - 14], [x, y - 19, x - 12, y - 14]]).both('#fff'); s.rr(x - 1.6, y - 23.5, 3.2, 7, 1).fill('#d8434e'); s.rr(x - 3.5, y - 21.6, 7, 3.2, 1).fill('#d8434e') },
  corvina: (s, x, y) => { s.el(x, y - 24, 12, 11).both('#5a1f1a'); s.path([[x - 15, y + 4], [x - 21, y - 17, x, y - 19], [x + 21, y - 17, x + 15, y + 4], [x + 11, y - 8, x, y - 11], [x - 11, y - 8, x - 15, y + 4]]).both('#5a1f1a'); s.path([[x + 5, y - 28], [x + 20, y - 45, x + 23, y - 30], [x + 17, y - 24, x + 8, y - 24]]).both('#4fd69a', 1.8); s.el(x - 16, y + 8, 2.6).fill('#ffd451'); s.el(x + 16, y + 8, 2.6).fill('#ffd451') },
}
function arm(s, c, skin, pts) { s.path(pts, false).line(INK, 11); s.path(pts, false).line(c, 6.6); const e = pts[pts.length - 1]; s.el(e[e.length - 2], e[e.length - 1], 4.6).both(skin, 1.8) }
function person(g, id, pose) { // feet at 0,0
  const s = S(g), p = P[id], act = pose == 'act', mood = pose == 'cross' ? 'cross' : act ? (['corvina', 'anselm', 'vesper'].includes(id) ? 'sing' : 'bliss') : 'calm'
  const hy = -59
  // legs or dress
  if (p.dress) s.path([[-13, -42], [13, -42], [17, -20, 19, -3], [0, 3, -19, -3], [-17, -20, -13, -42]]).both(p.top)
  else { s.rr(-11, -22, 9.5, 20, 3).both(p.legs); s.rr(1.5, -22, 9.5, 20, 3).both(p.legs); s.rr(-14, -5, 13, 6, 3).both('#3b2a35'); s.rr(1, -5, 13, 6, 3).both('#3b2a35'); s.path([[-12, -43], [12, -43], [16, -30, 14, -17], [-14, -17], [-16, -30, -12, -43]]).both(p.top) }
  if (p.stripe) for (const x of [-8, 0, 8]) s.path([[x, -42], [x * 1.15, -18]], false).line(p.stripe, 2.2)
  if (id == 'anselm') { s.path([[-15, -25], [0, -21, 15, -25]], false).line('#e8dcc0', 2.6) }
  if (id == 'tomas') s.path([[-8, -39], [8, -39], [11, -12], [-11, -12]]).both('#d8d2c4', 1.6)
  if (id == 'ames') { s.path([[-8, -39], [8, -39], [12, -4], [-12, -4]]).both('#dbe7ef', 1.6) }
  if (id == 'oakes') for (const y of [-37, -30, -23]) { s.el(-4, y, 1.7).fill('#e9b949'); s.el(4, y, 1.7).fill('#e9b949') }
  if (id == 'pallet') { s.path([[-12, -43], [0, -28], [12, -43]], false).line('#e9dcc4', 3); s.path([[-8, -24], [0, -19, 8, -25]], false).line('#e9b949', 1.8) }
  if (id == 'penny') { s.path([[-6, -43], [-6, -18]], false).line('#2c5a37', 2); s.path([[6, -43], [6, -18]], false).line('#2c5a37', 2) }
  if (id == 'vesper') s.path([[-15, -42], [0, -29, 15, -42], [19, -31, 13, -24], [0, -18, -13, -24], [-19, -31, -15, -42]]).both('#d9779a')
  if (id == 'lull') s.path([[-12, -41], [0, -34, 12, -41]], false).line('#9fb3dc', 2.4)
  const c = p.top
  // things held behind the head
  if (act && id == 'odile') { s.path([[17, -8], [24, -78]], false).line(INK, 6); s.path([[17, -8], [24, -78]], false).line('#7a4322', 3); s.path([[8, -8], [2, -22, 11, -28], [6, -38, 14, -46], [24, -50, 29, -42], [32, -34, 26, -27], [36, -18, 28, -7], [18, -1, 8, -8]]).both('#b5652f') }
  // head
  s.rr(-4.5, -47, 9, 8, 3).both(p.skin, 1.8)
  s.el(0, hy, 15).both(p.skin)
  HAIR[id](s, 0, hy)
  face(s, 0, hy + (id == 'oakes' ? -1 : 0), mood, id == 'odile' || id == 'ames')
  if (['quill', 'vesper', 'pallet', 'cogg', 'brill', 'penny'].includes(id)) { /* the face sits under glasses and whiskers */ }
  // arms and props
  if (!act) {
    if (pose == 'cross') { arm(s, c, p.skin, [[-13, -38], [-21, -29], [-9, -27]]); arm(s, c, p.skin, [[13, -38], [21, -29], [9, -25]]) }
    else { arm(s, c, p.skin, [[-13, -38], [-18, -29], [-16, -20]]); arm(s, c, p.skin, [[13, -38], [18, -29], [16, -20]]) }
    return
  }
  switch (id) {
    case 'brill': {
      const tr = (w, k) => { s.path([[4, -51], [46, -57]], false).line(k, w); s.path([[4, -51], [6, -43], [42, -49], [46, -57]], false).line(k, w) }
      tr(6, INK); tr(3, '#f2c14a'); s.path([[40, -56], [55, -70], [58, -44], [42, -53]]).both('#f2c14a')
      arm(s, c, p.skin, [[-12, -37], [-8, -28], [7, -46]]); arm(s, c, p.skin, [[13, -38], [21, -32], [28, -48]]); break }
    case 'vesper': arm(s, '#d9779a', p.skin, [[-13, -36], [-15, -26], [-5, -27]]); arm(s, '#d9779a', p.skin, [[13, -36], [15, -26], [5, -27]]); s.path([[-13, -36], [8, -24]], false).line('#f2e6c8', 2.4); s.path([[13, -36], [-8, -24]], false).line('#f2e6c8', 2.4); s.rr(-7, -25, 14, 15, 3).both('#4fd69a', 1.8); s.path([[7, -14], [20, -4, 27, -5]], false).line('#4fd69a', 2); s.el(30, -5, 6).both('#4fd69a', 1.8); break
    case 'quill': s.rr(-2, -14, 46, 5, 2).both('#8a5a35'); s.path([[2, -9], [2, 0]], false).line(INK, 4); s.path([[40, -9], [40, 0]], false).line(INK, 4); s.path([[9, -14], [12, -28], [34, -28], [37, -14]]).both('#4a5568'); s.rr(14, -43, 18, 16, 1.5).both('#fffaf0', 1.8); s.path([[17, -38], [28, -38]], false).line('#8a8496', 1.5); s.path([[17, -34], [25, -34]], false).line('#8a8496', 1.5); for (let i = 0; i < 4; i++) s.el(15 + i * 5.4, -20, 1.6).fill('#f2e6c8'); arm(s, c, p.skin, [[-12, -37], [-10, -25], [11, -23]]); arm(s, c, p.skin, [[13, -37], [20, -31], [24, -24]]); break
    case 'cogg': arm(s, c, p.skin, [[-13, -38], [-22, -40], [-23, -53]]); arm(s, c, p.skin, [[13, -38], [23, -36], [29, -28]]); s.path([[-23, -53], [-28, -66]], false).line(INK, 6); s.path([[-23, -53], [-28, -66]], false).line('#b9bfca', 3); s.el(-29, -69, 5).both('#b9bfca', 1.8); break
    case 'anselm': arm(s, c, p.skin, [[-13, -37], [-14, -26], [-2, -33]]); arm(s, c, p.skin, [[13, -37], [14, -26], [2, -33]]); break
    case 'odile': arm(s, c, p.skin, [[-12, -37], [-14, -24], [8, -22]]); arm(s, c, p.skin, [[13, -38], [25, -44], [22, -56]]); s.path([[-8, -20], [40, -26]], false).line('#f2e6c8', 2.6); break
    case 'tomas': s.rr(-2, -16, 48, 5, 2).both('#8a5a35'); s.path([[2, -11], [2, 0]], false).line(INK, 4); s.path([[42, -11], [42, 0]], false).line(INK, 4); s.path([[8, -16], [9, -29, 22, -28], [37, -29, 38, -16]]).both('#f3dfb4'); arm(s, c, p.skin, [[-12, -37], [-10, -27], [14, -28]]); arm(s, c, p.skin, [[13, -38], [23, -40], [28, -29]]); break
    case 'lull': arm(s, c, p.skin, [[-12, -37], [4, -34], [22, -40]]); arm(s, c, p.skin, [[13, -38], [22, -34], [32, -38]]); break
    case 'penny': arm(s, c, p.skin, [[-13, -38], [-24, -42], [-28, -50]]); arm(s, c, p.skin, [[13, -38], [23, -28], [28, -16]]); s.el(33, -9, 9.5).both('#3b3f63'); s.el(30, -13, 1.3).fill(INK); s.el(34, -14, 1.3).fill(INK); s.el(33, -10, 1.3).fill(INK); break
    case 'pallet': arm(s, c, p.skin, [[-13, -37], [-12, -25], [-2, -24]]); arm(s, c, p.skin, [[13, -37], [23, -30], [22, -22]]); s.el(11, -21, 11.5).both('#e9b949'); s.el(11, -21, 8.2).fill('#fffaf0'); s.path([[11, -21], [11, -27]], false).line(INK, 1.8); s.path([[11, -21], [15, -19]], false).line(INK, 1.8); s.el(4, -33, 3.6).both('#e9b949', 1.6); s.el(18, -33, 3.6).both('#e9b949', 1.6); break
    case 'ames': arm(s, c, p.skin, [[-13, -38], [-18, -29], [-16, -20]]); arm(s, c, p.skin, [[13, -38], [22, -36], [24, -44]]); s.rr(20, -58, 8, 13, 2).both('#fff1c0', 1.8); s.path([[24, -58], [20, -66, 24, -71], [28, -66, 24, -58]]).fill('#ffb84a'); break
    case 'corvina': arm(s, c, p.skin, [[-13, -38], [-26, -40], [-32, -55]]); arm(s, c, p.skin, [[13, -38], [26, -40], [32, -55]]); break
    case 'oakes': arm(s, c, p.skin, [[-13, -38], [-18, -29], [-16, -20]]); arm(s, c, p.skin, [[13, -38], [18, -36], [11, -49]]); s.path([[5, -50], [16, -50]], false).line('#5a3a22', 3); s.rr(14, -56, 8, 9, 2).both('#7a4a2a', 1.8); break
  }
}
function dog(g, pose) {
  const s = S(g), act = pose == 'act', f = '#d99545', d = '#a9682c'
  s.path([[-24, -20], [-36, -24, -33, -38]], false).line(INK, 9); s.path([[-24, -20], [-36, -24, -33, -38]], false).line(f, 5)
  s.rr(-20, -13, 8, 14, 3).both(d); s.rr(8, -13, 8, 14, 3).both(d)
  s.path([[-25, -20], [-25, -33, -8, -31], [12, -32, 18, -22], [18, -8, 2, -9], [-22, -6, -25, -20]]).both(f)
  s.rr(-13, -12, 8, 14, 3).both(f); s.rr(1, -12, 8, 14, 3).both(f)
  s.el(17, -38, 15, 13.5).both(f); s.el(25, -33, 9, 7).both('#f6e2be', 1.8); s.el(31, -36, 3.6, 2.8).fill(INK)
  s.path([[8, -48], [-2, -46, 0, -28], [8, -26, 11, -38]]).both(d); s.path([[22, -50], [31, -53, 32, -44], [26, -41, 21, -44]]).both(d)
  g.fillStyle = INK; g.beginPath(); g.ellipse(17, -40, 1.9, 2.4, 0, 0, T); g.ellipse(26, -41, 1.9, 2.4, 0, 0, T); g.fill()
  if (pose == 'cross') { s.path([[13, -46], [19, -43]], false).line(INK, 2.2); s.path([[30, -46], [25, -44]], false).line(INK, 2.2) }
  if (act) { s.path([[22, -30], [36, -31], [30, -22, 22, -30]]).both('#c2404a', 1.8) } else s.path([[21, -30], [26, -27, 30, -30]], false).line(INK, 1.8)
  s.path([[7, -27], [12, -23, 19, -25]], false).line('#d8434e', 4)
}
function baby(g, pose) {
  const s = S(g), act = pose == 'act'
  s.path([[-15, -2], [-19, -24, 0, -26], [19, -24, 15, -2], [0, 4, -15, -2]]).both('#f7c6d2'); s.path([[-9, -13], [0, -8, 9, -13]], false).line('#fff', 2.4)
  s.el(0, -35, 16.5, 15.5).both('#f3cdb0'); s.path([[-2, -50], [2, -58, 7, -53], [6, -48, 1, -48]], false).line('#6b4226', 3)
  g.strokeStyle = g.fillStyle = INK; g.lineWidth = 2; g.beginPath()
  if (act) { g.moveTo(-10, -39); g.lineTo(-4, -36); g.lineTo(-10, -34); g.moveTo(10, -39); g.lineTo(4, -36); g.lineTo(10, -34); g.stroke(); s.el(0, -27, 5.5, 5).fill(INK); s.el(0, -25, 3.2, 2.2).fill('#e0606a'); s.path([[-12, -33], [-16, -28, -13, -25], [-10, -28, -12, -33]]).fill('#8fd0ff'); s.path([[12, -33], [16, -28, 13, -25], [10, -28, 12, -33]]).fill('#8fd0ff') }
  else { g.ellipse(-6, -36, 2, 2.5, 0, 0, T); g.ellipse(6, -36, 2, 2.5, 0, 0, T); g.fill(); g.beginPath(); g.arc(0, -31, 3.2, .1 * Math.PI, .9 * Math.PI); g.stroke() }
  s.el(-17, -15, 4.5).both('#f3cdb0', 1.8); s.el(17, act ? -23 : -15, 4.5).both('#f3cdb0', 1.8)
}
function ghost(g, pose) {
  const s = S(g), act = pose == 'act'
  g.globalAlpha = .82
  s.path([[-17, -2], [-21, -34, -17, -56], [-12, -80, 0, -80], [12, -80, 17, -56], [21, -34, 17, -2], [11, -9, 6, -1], [0, -9, -6, -1], [-11, -9, -17, -2]]).fill('#bfe9ee').line('#5fa8b8', 2.2)
  g.globalAlpha = 1; s.el(-6, -58, 3, 4.6).fill('#274a5c'); s.el(6, -58, 3, 4.6).fill('#274a5c')
  s.el(0, -46, act ? 4.6 : 2.2, act ? 6.4 : 1.8).fill('#274a5c')
  if (act) { s.path([[-16, -42], [-28, -48, -25, -60]], false).line('#bfe9ee', 6); s.path([[16, -42], [28, -48, 25, -60]], false).line('#bfe9ee', 6) }
}
function inBed(g, id) { // bed-shaped: pillow at the left, 0,0 is the bottom left of the mattress
  const s = S(g)
  if (id == 'biscuit') { s.el(34, -14, 27, 13).both('#d99545'); s.path([[54, -8], [36, 2, 20, -4]], false).line('#a9682c', 6); s.el(18, -16, 13, 11).both('#d99545'); s.path([[22, -26], [32, -22, 27, -9], [20, -11, 19, -19]]).both('#a9682c'); s.el(8, -12, 2.8).fill(INK); s.path([[11, -19], [14, -17, 17, -19]], false).line(INK, 2); return }
  const p = P[id] || { blanket: '#f7c6d2', skin: '#f3cdb0' }, small = id == 'dot'
  if (small) { s.el(18, -16, 13).both(p.skin); s.path([[16, -28], [21, -35, 25, -29]], false).line('#6b4226', 3); face(s, 18, -16, 'sleep') }
  else { g.save(); g.translate(17, -17); g.rotate(-.12); s.el(0, 0, 14.4).both(p.skin); g.save(); g.scale(.96, .96); HAIR[id](s, 0, 0); g.restore(); face(s, 0, id == 'oakes' ? -1 : 0, 'sleep', id == 'odile' || id == 'ames'); g.restore() }
  const w = small ? 52 : 74
  s.path([[24, -10], [33, -25, 46, -21], [w, -23, w + 3, -4], [w + 3, 5], [25, 5]]).both(p.blanket)
  s.path([[24, -8], [31, -17, 38, -20], [33, -8, 35, 5], [25, 5]]).both('#f6ecd8', 1.8)
  s.path([[50, -19], [52, -8, 50, 3]], false).line('rgba(0,0,0,.18)', 2.4); s.path([[62, -19], [65, -8, 62, 3]], false).line('rgba(0,0,0,.18)', 2.4)
}
function machine(g) {
  const s = S(g)
  s.rr(-17, -30, 34, 30, 4).both('#5b8f8a'); s.rr(-12, -25, 15, 11, 2).both('#ffe9a8', 1.8); s.path([[-8, -17], [-3, -23]], false).line('#c2404a', 1.8)
  s.el(10, -20, 4).both('#e9b949', 1.8); s.el(10, -9, 3).both('#c2404a', 1.8); s.rr(-12, -10, 16, 5, 2).both('#3f6a66', 1.6)
  s.path([[-8, -30], [-8, -38], [6, -38], [6, -30]], false).line(INK, 5); s.path([[-8, -30], [-8, -38], [6, -38], [6, -30]], false).line('#e9b949', 2.4)
}

// ---- noise icons, drawn as shapes so color is never the only clue
export function icon(g, type, x, y, r, color) {
  const s = S(g); color = color || TYPE[type]?.color
  g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = color; g.lineWidth = r * .3
  if (type == 'thump') { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * T / 16 - T / 4, q = i % 2 ? r * .5 : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) } g.closePath(); g.fill() }
  if (type == 'rumble') for (const k of [-.52, .02, .56]) { g.beginPath(); g.moveTo(-r, k * r + r * .1); g.quadraticCurveTo(-r * .5, k * r - r * .5, 0, k * r + r * .1); g.quadraticCurveTo(r * .5, k * r + r * .6, r, k * r); g.stroke() }
  if (type == 'hum') { g.beginPath(); g.arc(0, 0, r * .28, 0, T); g.fill(); g.lineWidth = r * .24; g.beginPath(); g.arc(0, 0, r * .85, 0, T); g.stroke() }
  if (type == 'tune') { g.beginPath(); g.ellipse(-r * .3, r * .62, r * .44, r * .33, -.35, 0, T); g.fill(); g.lineWidth = r * .22; g.beginPath(); g.moveTo(r * .08, r * .55); g.lineTo(r * .08, -r * .9); g.quadraticCurveTo(r * .2, -r * .35, r * .75, -r * .2); g.stroke() }
  if (type == 'like') { g.beginPath(); g.moveTo(0, r * .85); g.bezierCurveTo(-r * 1.5, -r * .2, -r * .7, -r * 1.15, 0, -r * .35); g.bezierCurveTo(r * .7, -r * 1.15, r * 1.5, -r * .2, 0, r * .85); g.fill() }
  if (type == 'hate') { g.beginPath(); g.moveTo(r * .25, -r); g.lineTo(-r * .65, r * .15); g.lineTo(-r * .05, r * .15); g.lineTo(-r * .3, r); g.lineTo(r * .65, -r * .2); g.lineTo(r * .05, -r * .2); g.closePath(); g.fill() }
  if (type == 'moon') { g.beginPath(); g.arc(0, 0, r * .9, .35, T - 1.05); g.quadraticCurveTo(-r * .3, 0, r * .85, r * .3); g.closePath(); g.fill() }
  if (type == 'cup') { g.beginPath(); g.moveTo(-r * .8, -r * .4); g.lineTo(r * .5, -r * .4); g.quadraticCurveTo(r * .5, r * .8, -r * .15, r * .8); g.quadraticCurveTo(-r * .8, r * .8, -r * .8, -r * .4); g.fill(); g.lineWidth = r * .2; g.beginPath(); g.arc(r * .55, 0, r * .34, -1.4, 1.6); g.stroke() }
  if (type == 'lock') { g.fillRect(-r * .7, -r * .1, r * 1.4, r); g.lineWidth = r * .25; g.beginPath(); g.arc(0, -r * .1, r * .45, Math.PI, T); g.stroke() }
  if (type == 'door') { g.beginPath(); g.roundRect(-r * .6, -r, r * 1.2, r * 2, r * .15); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(r * .3, r * .1, r * .14, 0, T); g.fill() }
  g.restore()
}

// ---- the sprite sheet
const POSES = ['stand', 'act', 'cross', 'bed']
export const sheet = {}
export function buildSheet() {
  const ids = Object.keys(LODGERS), n = ids.length, cols = 16, rows = Math.ceil((n * 4 + 24) / cols), [c, g] = canvas(cols * CELL, rows * CELL)
  let k = 0
  const cell = (name, f, ox = 60, oy = 112) => { const x = k % cols * CELL, y = (k / cols | 0) * CELL; k++; sheet[name] = { x: x * PX, y: y * PX, s: CELL * PX }; g.save(); g.beginPath(); g.rect(x, y, CELL, CELL); g.clip(); g.translate(x + ox, y + oy); f(g); g.restore() }
  for (const id of ids) for (const pose of POSES) cell(id + pose, g => {
    if (id == 'echo') { if (pose == 'bed') g.globalAlpha = .5; return ghost(g, pose) }
    if (pose == 'bed') return inBed(g, id)
    id == 'biscuit' ? dog(g, pose) : id == 'dot' ? baby(g, pose) : person(g, id, pose)
  }, pose == 'bed' && id != 'echo' ? 14 : 60, pose == 'bed' && id != 'echo' ? 80 : 112)
  cell('machine', machine)
  for (const t of [...TYPES, 'like', 'hate']) cell('i_' + t, g => icon(g, t, 0, 0, 44, '#fff'), 60, 60)
  cell('glow', g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 58); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-60, -60, 120, 120) }, 60, 60)
  cell('dot', g => S(g).el(0, 0, 50).fill('#fff'), 60, 60)
  cell('ring', g => S(g).el(0, 0, 48).line('#fff', 9), 60, 60)
  cell('z', g => { g.fillStyle = '#fff'; g.font = '700 96px "Caprasimo"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('z', 0, 0) }, 60, 60)
  cell('case', g => { const s = S(g); s.path([[-6, -20], [-6, -27], [6, -27], [6, -20]], false).line(INK, 3); s.rr(-15, -21, 30, 21, 3).both('#8a5a35'); s.path([[-8, -21], [-8, 0]], false).line('#e9b949', 3); s.path([[8, -21], [8, 0]], false).line('#e9b949', 3) })
  cell('wheel', g => { const s = S(g); s.el(0, 0, 44).line(INK, 22); s.el(0, 0, 44).line('#fff', 12); for (let i = 0; i < 3; i++) { const a = i * T / 6; s.path([[Math.cos(a) * 42, Math.sin(a) * 42], [-Math.cos(a) * 42, -Math.sin(a) * 42]], false).line(INK, 18); } for (let i = 0; i < 3; i++) { const a = i * T / 6; s.path([[Math.cos(a) * 42, Math.sin(a) * 42], [-Math.cos(a) * 42, -Math.sin(a) * 42]], false).line('#fff', 9); } s.el(0, 0, 13).both('#fff', 5) }, 60, 60)
  cell('puff', g => { g.globalAlpha = .9; const s = S(g); s.el(-14, 6, 26).fill('#fff'); s.el(16, 2, 30).fill('#fff'); s.el(0, -16, 24).fill('#fff') }, 60, 60)
  return c
}

// ---- the rooms. Twelve of them, lamp on and lamp off
const PAPER = ['#b5563f', '#c98f3c', '#4f8178', '#7c5c94', '#a84f68', '#5d7f4f', '#46739a', '#b87548', '#8f5a4a', '#3f7f8c', '#a68a3e', '#6a669e']
const mixc = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('') }
function drawRoom(g, r, paper, pat, fixture, lit) {
  const s = S(g), dim = c => lit ? c : mixc(c, '#141a3a', .66), W = RW, H = RH, fl = H - 14
  g.fillStyle = dim(paper); g.fillRect(0, 0, W, H)
  g.save(); g.globalAlpha = lit ? .22 : .14; g.fillStyle = g.strokeStyle = '#fff2d0'; g.lineWidth = 2
  for (let y = 8; y < fl - 20; y += 16) for (let x = 6 + (pat % 2 && (y / 16 | 0) % 2 ? 8 : 0); x < W; x += 16) {
    g.beginPath()
    if (pat % 4 == 0) { g.moveTo(x, y - 8); g.lineTo(x, y + 8); g.stroke() }
    if (pat % 4 == 1) { g.arc(x, y, 2, 0, T); g.fill() }
    if (pat % 4 == 2) { g.moveTo(x - 4, y + 3); g.lineTo(x, y - 3); g.lineTo(x + 4, y + 3); g.stroke() }
    if (pat % 4 == 3) { g.moveTo(x, y - 4); g.lineTo(x + 3, y); g.lineTo(x, y + 4); g.lineTo(x - 3, y); g.closePath(); g.fill() }
  }
  g.restore()
  // wainscot and floor
  g.fillStyle = dim(mixc(paper, '#2a1626', .42)); g.fillRect(0, fl - 26, W, 26); g.fillStyle = dim(mixc(paper, '#fff0d0', .3)); g.fillRect(0, fl - 28, W, 3)
  g.fillStyle = dim('#8a5a3a'); g.fillRect(0, fl, W, 14); g.fillStyle = dim('#a87348'); g.fillRect(0, fl, W, 3)
  g.strokeStyle = dim('#5e3b28'); g.lineWidth = 1.5; for (let x = 18; x < W; x += 34) { g.beginPath(); g.moveTo(x, fl + 4); g.lineTo(x, H); g.stroke() }
  // rug
  s.el(112, fl + 4, 44, 5).fill(dim(mixc(paper, '#f6e2be', .55)))
  // window with the night outside
  s.rr(73, 30, 32, 44, 15).fill(dim('#f0dcb8')); s.rr(76.5, 33.5, 25, 37, 12).fill('#22365f'); g.fillStyle = '#e8efff'; for (const [x, y] of [[82, 45], [95, 41], [91, 54]]) g.fillRect(x, y, 1.6, 1.6)
  s.path([[89, 34], [89, 70]], false).line(dim('#f0dcb8'), 2); s.path([[77, 54], [101, 54]], false).line(dim('#f0dcb8'), 2)
  s.path([[70, 28], [78, 48, 70, 74], [66, 74], [66, 28]]).fill(dim(mixc(paper, '#f7d7a0', .5))); s.path([[108, 28], [100, 48, 108, 74], [112, 74], [112, 28]]).fill(dim(mixc(paper, '#f7d7a0', .5)))
  // bed
  s.rr(6, fl - 44, 8, 45, 3).both(dim('#6b4028'), 2); s.rr(88, fl - 26, 7, 27, 3).both(dim('#6b4028'), 2)
  s.rr(12, fl - 14, 78, 9, 2).both(dim('#7d4c30'), 2); s.rr(12, fl - 23, 78, 12, 4).both(dim('#efe6d4'), 2); s.rr(14, fl - 30, 24, 12, 5).both(dim('#fffaf0'), 2)
  // ceiling lamp
  s.path([[134, 0], [134, 17]], false).line(dim('#3a2430'), 2); s.path([[123, 29], [128, 16], [140, 16], [145, 29]]).both(lit ? '#ffe3a0' : dim('#d9b878'), 2)
  // picture
  if (r % 3) { s.rr(20, 38, 26, 20, 2).both(dim('#e9b949'), 1.8); s.rr(23, 41, 20, 14, 1).fill(dim(['#7fa9c9', '#d98f6a', '#8fb58a'][r % 3])); s.path([[23, 55], [30, 47], [35, 51], [39, 46], [43, 55]]).fill(dim('#4a4a62')) }
  else { s.el(33, 47, 11).both(dim('#e9b949'), 1.8); s.el(33, 47, 7.5).fill(dim('#cfe0ea')) }
  // the thing in this room that makes a noise of its own
  if (fixture) {
    const c = TYPE[fixture].color
    g.save(); g.shadowColor = c; g.shadowBlur = lit ? 14 : 22
    if (fixture == 'thump') { s.rr(144, fl - 38, 24, 9, 3).both('#e8eef2', 2); s.path([[156, fl - 29], [156, fl]], false).line(INK, 4); s.path([[149, fl - 47], [157, fl - 52, 158, fl - 42]], false).line('#c9a24a', 4); s.path([[158, fl - 38], [155, fl - 32, 158, fl - 31], [161, fl - 32, 158, fl - 38]]).fill('#8fd0ff') }
    if (fixture == 'rumble') { s.path([[162, 0], [162, fl - 6]], false).line(INK, 12); s.path([[162, 0], [162, fl - 6]], false).line('#b5652f', 8); s.rr(154, 48, 16, 8, 2).both('#d98a4a', 2); s.el(162, 72, 7).both('#ffe9a8', 2) }
    if (fixture == 'hum') { s.path([[157, fl], [157, fl - 40]], false).line(INK, 4); s.path([[145, fl - 38], [150, fl - 58], [164, fl - 58], [169, fl - 38]]).both('#c8ffe2', 2); s.rr(149, fl - 4, 16, 5, 2).both('#4a4a62', 2) }
    if (fixture == 'tune') { s.rr(141, 46, 27, 22, 3).both('#8a4a35', 2); s.el(154, 57, 7).both('#ffd451', 2); for (let i = 0; i < 6; i++) s.el(154 + Math.cos(i) * 4, 57 + Math.sin(i) * 4, 1).fill(INK); s.path([[168, 55], [174, 55], [174, 50]], false).line('#c9a24a', 2.6) }
    g.restore()
  }
  if (lit) { const q = g.createRadialGradient(134, 30, 4, 118, 60, 120); q.addColorStop(0, 'rgba(255,224,150,.55)'); q.addColorStop(.5, 'rgba(255,200,120,.14)'); q.addColorStop(1, 'rgba(40,10,50,.34)'); g.fillStyle = q; g.fillRect(0, 0, W, H) }
  else { const q = g.createLinearGradient(80, 30, 40, H); q.addColorStop(0, 'rgba(140,170,255,.24)'); q.addColorStop(1, 'rgba(140,170,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(77, 36); g.lineTo(101, 36); g.lineTo(76, fl + 6); g.lineTo(20, fl + 6); g.fill() }
}
let roomsC, sceneC, skyC
export function paintRooms(s) {
  if (!roomsC) roomsC = canvas(RW * 4, RH * 6)
  const [c, g] = roomsC
  for (let r = 0; r < ROOMS; r++) for (const lit of [0, 1]) {
    g.save(); g.translate((r % 4) * RW, ((r / 4 | 0) + lit * 3) * RH); g.beginPath(); g.rect(0, 0, RW, RH); g.clip()
    const k = (r * 5 + s.seed) % 12
    drawRoom(g, r, PAPER[k], (r * 7 + s.seed) % 4, s.fixtures.find(f => f.room == r)?.type, lit); g.restore()
  }
  return c
}
// The sky on its own, so morning can come up behind the house
export function paintSky(s) {
  if (!skyC) skyC = canvas(1280, 720)
  const [c, g] = skyC, q = S(g)
  const sky = g.createLinearGradient(0, 0, 0, 720); sky.addColorStop(0, '#0d1b33'); sky.addColorStop(.6, '#1d3557'); sky.addColorStop(1, '#33506e'); g.fillStyle = sky; g.fillRect(0, 0, 1280, 720)
  let h = s.seed * 97 + 5; const r = () => (h = (h * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 130; i++) { g.globalAlpha = .2 + r() * .7; q.el(r() * 1280, 50 + r() * 340, .6 + r() * 1.1).fill('#fff6dc') } g.globalAlpha = 1
  q.el(838, 112, 21).fill('#fdf1cf'); q.el(846, 106, 18).fill('#152845')
  // rooftops behind
  for (const [layer, col, base] of [[0, '#1a2f4e', 560], [1, '#142440', 610]]) for (let x = -20; x < 1280;) { const w = 46 + r() * 70, t = base - 90 - r() * (170 - layer * 60); g.fillStyle = col; g.fillRect(x, t, w, 400); if (r() > .5) { g.beginPath(); g.moveTo(x - 4, t); g.lineTo(x + w / 2, t - 24); g.lineTo(x + w + 4, t); g.fill() } g.fillStyle = '#f7c86a'; for (let i = 0; i < 5; i++) if (r() > .72) { g.globalAlpha = .6; g.fillRect(x + 8 + r() * (w - 18), t + 14 + r() * 130, 5, 7); g.globalAlpha = 1 } x += w }
  return c
}
// The rest of the street. Its windows only light up at the very end
export const STREET = { x: 846, y: 150, w: 434, h: 496, windows: [] }
for (const [hx, w, top, cols] of [[8, 128, 116, 3], [142, 144, 46, 3], [292, 136, 150, 3]]) for (let y = top + 34; y < 420; y += 62) for (let i = 0; i < cols; i++) STREET.windows.push({ x: STREET.x + hx + w * (i + .5) / cols, y: STREET.y + y + 20 })
let streetC
export function paintStreet() {
  if (streetC) return streetC[0]
  streetC = canvas(STREET.w, STREET.h); const [c, g] = streetC, q = S(g)
  for (const [x, w, top, col, roof] of [[8, 128, 116, '#3a3560', '#2b2748'], [142, 144, 46, '#4a3558', '#33243f'], [292, 136, 150, '#2f4460', '#223149']]) {
    q.rr(x + w * .68, top - 34, 18, 40, 2).both(roof, 2.6); q.path([[x - 6, top + 2], [x + w / 2, top - 40], [x + w + 6, top + 2]]).both(roof, 3)
    g.fillStyle = INK; g.fillRect(x - 1.5, top, w + 3, 500); g.fillStyle = col; g.fillRect(x + 1.5, top + 1.5, w - 3, 500)
    g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = top + 14, n = 0; y < 490; y += 16, n++) for (let i = x + 8 + n % 2 * 12; i < x + w - 16; i += 30) g.fillRect(i, y, 13, 5)
    q.rr(x + w / 2 - 14, 440, 28, 60, 4).both(roof, 2.6)
  }
  for (const k of STREET.windows) { const x = k.x - STREET.x, y = k.y - STREET.y; q.rr(x - 13, y - 19, 26, 38, 3).both('#1b2947', 2.6); q.path([[x, y - 18], [x, y + 18]], false).line('#5b5a86', 1.6); q.path([[x - 12, y], [x + 12, y]], false).line('#5b5a86', 1.6); q.rr(x - 17, y + 19, 34, 5, 1).both('#6d6590', 2) }
  return c
}
// Street, roof, front hall, lift shaft and all the walls
export function paintScene(s) {
  if (!sceneC) sceneC = canvas(1280, 720)
  const [c, g] = sceneC, q = S(g); g.clearRect(0, 0, 1280, 720)
  // pavement
  g.fillStyle = '#2b2942'; g.fillRect(0, 644, 1280, 76); g.fillStyle = '#4a4664'; g.fillRect(0, 644, 1280, 5)
  // body of the house
  const x0 = HX - 12, x1 = SHAFT.x + SHAFT.w + 12, brick = '#4a2f45'
  g.fillStyle = brick; g.fillRect(x0, HY - 8, x1 - x0, 644 - HY + 8)
  // roof
  q.path([[x0 - 16, HY - 6], [x0 + 38, 60], [x1 - 38, 60], [x1 + 16, HY - 6]]).both('#38405f', 3)
  g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 2; for (let y = 70; y < HY; y += 11) for (let x = x0 - 20 + (y / 11 | 0) % 2 * 10; x < x1 + 20; x += 20) { g.beginPath(); g.arc(x, y, 10, 0, Math.PI); g.stroke() } g.restore()
  q.rr(HX + 2.5 * RW - 17, 52, 34, 40, 2).both('#6b3f4a', 3); q.rr(HX + 2.5 * RW - 21, 50, 42, 8, 2).both('#7d4c56', 3)
  q.rr(x0 - 18, HY - 9, x1 - x0 + 36, 9, 3).both('#5f7097', 2.6)
  // sign
  // front hall
  const L = LOBBY, lx = HX, lw = SHAFT.x - HX - 8
  const hall = g.createLinearGradient(0, L.y, 0, L.y + L.h); hall.addColorStop(0, '#7a4a3c'); hall.addColorStop(1, '#9a6246'); g.fillStyle = hall; g.fillRect(lx, L.y + 6, lw, L.h - 6)
  g.fillStyle = '#5a3338'; g.fillRect(lx, L.y + 92, lw, 56); g.fillStyle = '#d9a860'; g.fillRect(lx, L.y + 90, lw, 3)
  for (let x = lx + 14; x < lx + lw - 20; x += 40) q.rr(x, L.y + 100, 30, 26, 2).line('rgba(255,220,170,.18)', 2)
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#e9dcc4' : '#3d2f45'; g.fillRect(lx + i * lw / 24, L.y + L.h - 14, lw / 24, 14) }
  // front door, open to the street
  q.rr(lx - 14, L.y + 24, 66, L.h - 36, 6).both('#2a1c30', 3); const dg = g.createLinearGradient(0, L.y + 30, 0, L.y + L.h); dg.addColorStop(0, '#22406a'); dg.addColorStop(1, '#40587a'); q.rr(lx - 8, L.y + 30, 54, L.h - 44, 4).fill(dg)
  q.path([[lx + 46, L.y + 28], [lx + 66, L.y + 38], [lx + 66, L.y + L.h - 8], [lx + 46, L.y + L.h - 15]]).both('#2e6f63', 2.6); q.el(lx + 61, L.y + 92, 2.8).fill('#e9b949')
  // porter's desk and key rack
  const dx = lx + 440
  q.rr(dx - 4, L.y + 22, 120, 52, 4).both('#4a2c30', 2.6); for (let i = 0; i < 12; i++) { const kx = dx + 9 + (i % 6) * 18, ky = L.y + 34 + (i / 6 | 0) * 21; q.el(kx, ky, 3).line('#e9b949', 1.8); q.path([[kx, ky + 3], [kx, ky + 11], [kx + 3, ky + 11]], false).line('#e9b949', 1.8) }
  q.rr(dx - 24, L.y + 98, 160, 38, 4).both('#6b3b2c', 3); q.rr(dx - 30, L.y + 92, 172, 9, 3).both('#8f5438', 3); q.path([[dx + 86, L.y + 92], [dx + 86, L.y + 85, dx + 95, L.y + 85], [dx + 104, L.y + 85, dx + 104, L.y + 92]]).both('#e9b949', 2)
  q.rr(dx - 14, L.y + 84, 32, 8, 1).both('#f2e6c8', 2)
  // you, the porter
  g.save(); g.translate(dx + 52, L.y + 122); q.rr(-14, -44, 28, 20, 5).both('#23435f'); q.el(0, -56, 13).both('#c98d63'); q.rr(-13, -73, 26, 10, 3).both('#c2404a'); q.rr(-15, -65, 30, 4, 2).both('#8f2c38', 1.8); face(q, 0, -54, 'calm'); g.restore()
  q.rr(dx - 24, L.y + 98, 160, 38, 4).both('#6b3b2c', 3); q.rr(dx - 30, L.y + 92, 172, 9, 3).both('#8f5438', 3)
  q.path([[dx + 86, L.y + 92], [dx + 86, L.y + 85, dx + 95, L.y + 85], [dx + 104, L.y + 85, dx + 104, L.y + 92]]).both('#e9b949', 2); q.rr(dx - 14, L.y + 84, 32, 8, 1).both('#f2e6c8', 2)
  // lift shaft
  g.fillStyle = '#231a30'; g.fillRect(SHAFT.x, HY, SHAFT.w, L.y + L.h - HY); g.strokeStyle = '#4a3c58'; g.lineWidth = 3; for (const x of [8, SHAFT.w - 8]) { g.beginPath(); g.moveTo(SHAFT.x + x, HY); g.lineTo(SHAFT.x + x, L.y + L.h); g.stroke() }
  q.el(SHAFT.x + SHAFT.w / 2, HY + 10, 9).line('#7d7090', 3)
  // glow of the hall lamp
  const gl = g.createRadialGradient(lx + 330, L.y + 40, 4, lx + 330, L.y + 60, 330); gl.addColorStop(0, 'rgba(255,214,140,.36)'); gl.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gl; g.fillRect(lx, L.y, lw, L.h)
  return c
}
// walls are drawn over the rooms, on the text layer's canvas once per frame would be slow, so they get a sheet too
let wallsC
export function paintWalls(s) {
  if (!wallsC) wallsC = canvas(868, 720)
  const [c, g] = wallsC, q = S(g); g.clearRect(0, 0, 868, 720)
  const w = 8, col = '#4a2f45', hi = '#73506a'
  for (let r = 0; r <= ROWS; r++) { g.fillStyle = col; g.fillRect(HX - 12, HY + r * RH - w / 2, SHAFT.x - HX + 12, w); g.fillStyle = hi; g.fillRect(HX - 4, HY + r * RH - w / 2, SHAFT.x - HX + 4, 2) }
  for (let k = 0; k <= COLS; k++) { g.fillStyle = col; g.fillRect(HX + k * RW - w / 2, HY, w, ROWS * RH) }
  g.fillStyle = col; g.fillRect(HX - 12, HY - 8, 12, 536); g.fillRect(SHAFT.x - 8, HY, 8, 536); g.fillRect(SHAFT.x + SHAFT.w, HY - 4, 12, 538)
  // doorways in the side walls, so people can walk through
  const brick = (x, y, bw, bh, vert) => { q.rr(x, y, bw, bh, 3).both('#b0563f', 2.4); g.save(); g.clip(); g.strokeStyle = '#f2c9a0'; g.lineWidth = 1.4; g.globalAlpha = .75
    if (vert) for (let yy = y + 8, i = 0; yy < y + bh; yy += 8, i++) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + bw, yy); g.moveTo(x + (i % 2 ? bw * .3 : bw * .7), yy - 8); g.lineTo(x + (i % 2 ? bw * .3 : bw * .7), yy); g.stroke() }
    else for (let xx = x + 14, i = 0; xx < x + bw; xx += 14, i++) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + bh / 2); g.moveTo(xx - 7, y + bh / 2); g.lineTo(xx - 7, y + bh); g.stroke() }
    if (!vert) { g.beginPath(); g.moveTo(x, y + bh / 2); g.lineTo(x + bw, y + bh / 2); g.stroke() } g.restore() }
  for (const lo of s.thickV) brick(roomX(lo) + RW - 9, roomY(lo) + 5, 18, RH - 10, true)
  for (const lo of s.thickH) brick(roomX(lo) + 6, roomY(lo) - 8, RW - 12, 16, false)
  return c
}
// Pipes run along the walls. Each gets its own bend so two never share a line.
export function pipeRoute(p, i) {
  const x = r => roomX(r) + RW - 9 - i * 9, a = { x: x(p.a), y: roomY(p.a) + 36 + i * 9 }, b = { x: x(p.b), y: roomY(p.b) + 36 + i * 9 }
  if (a.x == b.x) return [a, b]
  // sideways runs hide in the floor above the lower room, clear of names
  const y = roomY(p.a)
  return p.b - p.a < COLS && (p.a / COLS | 0) == (p.b / COLS | 0) ? [a, { x: a.x, y }, { x: b.x, y }, b] : [a, { x: a.x, y }, { x: b.x, y }, b]
}
