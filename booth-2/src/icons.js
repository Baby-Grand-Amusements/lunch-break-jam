// Hand-drawn icons, shared by the 3D billboards and the HUD.
const INK = '#2f1c10'
const G = {
  mend: ['#dff0cf', g => { g.fillStyle = '#d9941f'; g.lineWidth = 5; for (const [x, k] of [[-20, 1], [20, -1]]) { g.save(); g.translate(x, 4); g.rotate(k * .25); g.fillRect(-13, -18, 26, 38); g.strokeRect(-13, -18, 26, 38); g.strokeRect(k > 0 ? -25 : 13, -8, 12, 18); g.fillStyle = '#fff'; g.fillRect(-15, -26, 30, 10); g.strokeRect(-15, -26, 30, 10); g.fillStyle = '#d9941f'; g.restore() } }],
  brawl: ['#f6c4b4', g => { g.lineCap = 'round'; for (const k of [1, -1]) { g.save(); g.scale(k, 1); g.lineWidth = 12; g.strokeStyle = INK; l(g, -26, 28, 24, -28); g.lineWidth = 5; g.strokeStyle = '#eef2f5'; l(g, -14, 15, 24, -28); g.strokeStyle = '#8c5f38'; g.lineWidth = 7; l(g, -26, 28, -18, 19); g.strokeStyle = INK; g.lineWidth = 6; l(g, -26, 8, -8, 25); g.restore() } }],
  wait: ['#f3e6c3', g => { g.lineWidth = 6; g.fillStyle = '#e8b64a'; g.beginPath(); g.moveTo(-18, -26); g.lineTo(18, -26); g.lineTo(-18, 26); g.lineTo(18, 26); g.closePath(); g.fill(); g.stroke(); l(g, -24, -28, 24, -28); l(g, -24, 28, 24, 28) }],
  seen: ['#ffd9a8', g => { g.fillStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(0, -36, 34, 0); g.quadraticCurveTo(0, 36, -34, 0); g.fill(); g.stroke(); g.fillStyle = '#c2352b'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill() }],
  hidden: ['#dfe6cf', g => { g.lineWidth = 6; g.beginPath(); g.moveTo(-32, -6); g.quadraticCurveTo(0, 28, 32, -6); g.stroke(); for (const [a, b, c, d] of [[-22, 6, -30, 18], [0, 12, 0, 26], [22, 6, 30, 18]]) l(g, a, b, c, d) }],
  grow: ['#fff0b8', g => { house(g, 0, 4, 1) }],
  soon: ['#f3e6c3', g => { g.lineWidth = 7; l(g, 0, -30, 0, 34); g.lineWidth = 5; g.fillStyle = '#d9941f'; g.beginPath(); g.moveTo(-26, -24); g.lineTo(18, -24); g.lineTo(32, -11); g.lineTo(18, 2); g.lineTo(-26, 2); g.closePath(); g.fill(); g.stroke() }],
  covetW: ['#e9a39a', g => crown(g, '#b3282d')],
  covetE: ['#a9c0e6', g => crown(g, '#27509b')],
  gossip: ['#e9d3f0', g => { g.fillStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, -6, 33, 23, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-14, 13); g.lineTo(-22, 32); g.lineTo(2, 17); g.fill(); g.stroke(); g.fillStyle = INK; for (const x of [-14, 0, 14]) { g.beginPath(); g.arc(x, -6, 4.5, 0, 7); g.fill() } }],
  drunk: ['#e8dcc0', g => { g.fillStyle = '#d9941f'; g.lineWidth = 6; g.fillRect(-18, -14, 32, 42); g.strokeRect(-18, -14, 32, 42); g.strokeRect(14, -4, 14, 20); g.fillStyle = '#fff'; g.beginPath(); g.arc(-10, -18, 11, 0, 7); g.arc(6, -20, 12, 0, 7); g.fill(); g.stroke() }],
  garrison: ['#d8d2c8', g => { g.lineWidth = 6; g.fillStyle = '#8c8c94'; g.beginPath(); g.moveTo(-26, -26); g.lineTo(26, -26); g.quadraticCurveTo(28, 14, 0, 32); g.quadraticCurveTo(-28, 14, -26, -26); g.fill(); g.stroke(); l(g, 0, -24, 0, 28); l(g, -24, -4, 24, -4) }],
  parade: ['#f7e2a0', g => { g.lineWidth = 6; g.fillStyle = '#d9b13b'; g.beginPath(); g.moveTo(-30, -8); g.lineTo(6, -22); g.lineTo(6, 14); g.lineTo(-30, 4); g.fill(); g.stroke(); l(g, 16, -12, 30, -20); l(g, 18, -4, 34, -4); l(g, 16, 4, 30, 12) }],
}
function l(g, a, b, c, d) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() }
function house(g, x, y) { g.lineWidth = 6; g.fillStyle = '#fbf0d2'; g.fillRect(x - 20, y - 4, 40, 28); g.strokeRect(x - 20, y - 4, 40, 28); g.fillStyle = '#d9941f'; g.beginPath(); g.moveTo(x - 30, y - 4); g.lineTo(x, y - 32); g.lineTo(x + 30, y - 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.fillRect(x - 5, y + 8, 10, 16) }
function crown(g, c) { g.lineWidth = 6; g.fillStyle = c; g.beginPath(); g.moveTo(-30, 22); g.lineTo(-32, -18); g.lineTo(-13, 0); g.lineTo(0, -28); g.lineTo(13, 0); g.lineTo(32, -18); g.lineTo(30, 22); g.closePath(); g.fill(); g.stroke() }
export function drawIcon(g, kind, size) {
  const [bg, f] = G[kind]; g.clearRect(0, 0, size, size); g.save(); g.translate(size / 2, size / 2); g.scale(size / 128, size / 128)
  g.strokeStyle = INK; g.lineJoin = 'round'; g.fillStyle = bg; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.stroke(); g.scale(.98, .98); f(g); g.restore()
}
const cache = {}
export function iconURL(kind) { if (cache[kind]) return cache[kind]; const c = document.createElement('canvas'); c.width = c.height = 64; drawIcon(c.getContext('2d'), kind, 64); return cache[kind] = c.toDataURL() }
