// Everything in town is built here from boxes, cones and discs. No downloaded art.
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { PIECES } from './pieces.js'
import { VS } from './shade.js'

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
const C = { wall: '#f6efe2', wall2: '#e9dfd0', trim: '#cfc3b4', dark: '#3b3568', wood: '#8a5a3c', win: '#ffd27a', leaf: '#5c9a4c', soil: '#7a5136', stone: '#b9b0a2', stone2: '#a39a8d', gold: '#f2b632', night: '#4a4590', white: '#ffffff', red: '#d8694a', skin: '#e8b088', pale: '#f0f2ff', water: '#5fa9b8' }

export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.cx = 0; this.cz = 0; this.r = 0 }
  spin(rot) { this.r = rot * Math.PI / 2; return this }
  v(x, y, z, nx, ny, nz, col, g) {
    const s = Math.sin(this.r), c = Math.cos(this.r)
    this.p.push(x * c + z * s, y, z * c - x * s); this.n.push(nx * c + nz * s, ny, nz * c - nx * s); this.c.push(col[0], col[1], col[2], g)
    return this.p.length / 3 - 1
  }
  quad(a, b, c, d, n, col, g = 0) {
    const k = [a, b, c, d].map(q => this.v(...q, ...n, col, g))
    // wind to face along n, whatever order the corners came in
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const f = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2]
    if (f < 0) this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); else this.i.push(k[0], k[2], k[1], k[0], k[3], k[2])
  }
  box(x, y, z, w, h, d, col, g = 0) {
    col = typeof col === 'string' ? rgb(col) : col
    const a = x - w / 2, b = x + w / 2, e = y, f = y + h, m = z - d / 2, o = z + d / 2
    this.quad([a, f, m], [b, f, m], [b, f, o], [a, f, o], [0, 1, 0], col, g)
    this.quad([a, e, m], [b, e, m], [b, f, m], [a, f, m], [0, 0, -1], col, g)
    this.quad([a, e, o], [b, e, o], [b, f, o], [a, f, o], [0, 0, 1], col, g)
    this.quad([a, e, m], [a, e, o], [a, f, o], [a, f, m], [-1, 0, 0], col, g)
    this.quad([b, e, m], [b, e, o], [b, f, o], [b, f, m], [1, 0, 0], col, g)
    return this
  }
  // cone, cylinder or dome slice around the y axis at (x, z)
  cone(x, y, z, r0, r1, h, col, seg = 14, alt = null, g = 0) {
    col = rgb(col); const c2 = alt ? rgb(alt) : col
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, m = (a + b) / 2, k = i % 2 ? c2 : col
      const ny = (r0 - r1) / Math.hypot(r0 - r1, h), nh = Math.sqrt(1 - ny * ny), n = [Math.cos(m) * nh, ny, Math.sin(m) * nh]
      const A = [x + Math.cos(a) * r0, y, z + Math.sin(a) * r0], B = [x + Math.cos(b) * r0, y, z + Math.sin(b) * r0]
      const D = [x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1], E = [x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1]
      this.quad(A, B, E, D, n, k, g)
      if (r1 > .001) this.quad([x, y + h, z], D, E, [x, y + h, z], [0, 1, 0], k, g)
    }
    return this
  }
  crescent(x, y, z, r, col, g = 0) {
    col = rgb(col)
    const N = 14, o = [], q = []
    for (let i = 0; i <= N; i++) { const a = -Math.PI * .62 + i / N * Math.PI * 1.24; o.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]) }
    const e0 = o[0], e1 = o[N]
    for (let i = 0; i <= N; i++) { const t = i / N, bz = e0[2] + (e1[2] - e0[2]) * t, bx = e0[0] + Math.sin(t * Math.PI) * r * .72; q.push([bx, y, bz]) }
    for (let i = 0; i < N; i++) this.quad(o[i], o[i + 1], q[i + 1], q[i], [0, 1, 0], col, g)
    return this
  }
  sunmark(x, y, z, r, col) { this.cone(x, y, z, r * .55, r * .55, .015, col, 12); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; this.box(x + Math.cos(a) * r * .85, y, z + Math.sin(a) * r * .85, r * .2, .015, r * .2, col) } return this }
  mesh(name, scene, mat) {
    const m = new Mesh(name, scene), d = new VertexData()
    d.positions = this.p; d.normals = this.n; d.colors = this.c; d.indices = this.i
    if (this.p.length) d.applyToMesh(m)
    m.material = mat; m.hasVertexAlpha = false; m.isPickable = false
    return m
  }
}

const W = .994
function shell(b, h, wall, band, opts = {}) {
  const H = h * VS
  b.box(0, 0, 0, W, H, W, wall)
  // parapet and roof inset stay below the true roofline by a hair, so the shadow box is the building
  const n = Math.max(1, Math.round(h))
  for (let f = 0; f < n; f++) {
    const y = f * VS
    if (f) b.box(0, y - .012, 0, W + .012, .024, W + .012, band)
    for (const s of [-1, 1]) {
      const list = f === 0 ? [[-.27, 0], [.27, 0]] : [[-.27, 0], [0, 0], [.27, 0]]
      for (const [o] of list) {
        const ww = .13, wh = VS * .36, wy = y + VS * .38
        b.box(o, wy, s * W / 2, ww, wh, .02, C.win, 1); b.box(o, wy - .025, s * (W / 2 + .008), ww + .05, .022, .03, band)
        b.box(s * W / 2, wy, o, .02, wh, ww, C.win, 1)
      }
      if (f === 0) for (const q of [0, 1]) q ? b.box(s * W / 2, 0, 0, .024, VS * .62, .19, opts.door || C.wood) : b.box(0, 0, s * W / 2, .19, VS * .62, .024, opts.door || C.wood)
    }
  }
  return H
}
function roof(b, H, col, rim) {
  b.box(0, H, 0, W - .1, .012, W - .1, col)
  const t = .05, e = W / 2 - t / 2
  b.box(0, H, e, W, .045, t, rim); b.box(0, H, -e, W, .045, t, rim); b.box(e, H, 0, t, .045, W - 2 * t, rim); b.box(-e, H, 0, t, .045, W - 2 * t, rim)
}

export function buildPiece(type, h, rot = 0, opt = {}) {
  const b = new Build(), t = PIECES[type].tint, R = .014
  if (type === 'garden') {
    const H = h * VS, moon = opt.moon
    if (h > 1) shell(b, h, C.wall2, C.leaf); else b.box(0, 0, 0, W, H, W, C.stone)
    b.box(0, H - .03, 0, W - .12, .04, W - .12, C.soil)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = -.33 + i * .22, z = -.33 + j * .22, k = (i * 3 + j * 5) % 3
      b.cone(x, H, z, .085, .02, .09 + k * .025, moon ? '#4d7a86' : C.leaf, 6)
      b.cone(x, H + .08 + k * .025, z, .04, .015, .035, moon ? '#e6e9ff' : ['#f2b632', '#e5674e', '#fff2d0'][k], 6, null, moon ? .8 : 0)
    }
    return b
  }
  if (type === 'ruin') {
    const H = shell(b, h, C.stone, C.stone2, { door: '#5b5348' }); roof(b, H, C.stone2, C.stone)
    for (const x of [-.4, 0, .4]) for (const z of [-.4, .4]) { b.box(x, H, z, .16, .1, .14, C.stone); b.box(z, H, x, .14, .1, .16, C.stone) }
    b.cone(.15, H + R, -.1, .12, .02, .09, C.leaf, 7); return b
  }
  if (type === 'tower') {
    const H = shell(b, h, C.wall, t); roof(b, H, t, C.wall)
    for (const x of [-.26, .26]) for (const z of [-.26, .26]) b.box(x, H, z, .07, .26, .07, C.wall)
    b.cone(0, H + .06, 0, .16, .07, .17, C.gold, 12); b.cone(0, H + .26, 0, .4, .02, .24, t, 12); return b
  }
  if (type === 'mirror') {
    const H = shell(b, h, '#dfe9ea', t); roof(b, H, t, C.wall)
    b.spin(rot)
    b.box(0, H, -.1, .09, .16, .09, C.wood)
    // a tilted bright plate facing "ahead" (+z), and an arrow on the roof
    const y0 = H + .1, y1 = H + .46, w = .3
    b.quad([-w, y0, .1], [w, y0, .1], [w, y1, -.16], [-w, y1, -.16], [0, .58, .81], [1, .98, .82], 0)
    b.quad([-w, y0, .1], [w, y0, .1], [w, y1, -.16], [-w, y1, -.16], [0, -.58, -.81], rgb('#a5dbe2'), 0)
    arrow(b, H + R, C.gold); return b
  }
  const lark = PIECES[type].lark, pale = PIECES[type].pale
  const wall = type === 'theatre' ? '#5a4fa3' : pale && !lark ? '#cfd0ea' : C.wall
  const H = shell(b, h, wall, t, { door: pale && !lark ? C.dark : C.wood })
  roof(b, H, type === 'halfway' ? C.gold : type === 'theatre' ? '#372f74' : t, wall)
  if (type === 'cottage') {
    b.sunmark(-.12, H + R, -.08, .25, '#fff6d6'); b.box(.28, H, .26, .13, .16, .13, C.red)
    for (let i = 0; i < 3; i++) b.cone(.3, H + R, -.3 + i * .2, .07, .02, .1, C.leaf, 6)
  } else if (type === 'dim') {
    b.crescent(-.06, H + .03, 0, .27, C.pale, .5); b.box(.3, H, .3, .11, .2, .11, C.dark)
  } else if (type === 'laundry') {
    b.spin(rot); arrow(b, H + R, '#fff6d6')
    b.box(-.38, H, .38, .04, .3, .04, C.wood); b.box(.38, H, .38, .04, .3, .04, C.wood); b.box(0, H + .27, .38, .78, .02, .02, C.wood)
    for (let i = 0; i < 4; i++) b.box(-.27 + i * .18, H + .1, .38, .13, .17, .012, ['#ffffff', '#ffd27a', '#ffffff', '#a9d6e0'][i])
    b.cone(-.26, H, -.28, .13, .16, .1, C.wood, 10)
  } else if (type === 'bakery') {
    b.box(.22, H, .2, .24, .34, .24, C.red); b.box(.22, H + .34, .2, .28, .03, .28, C.wall)
    for (let i = 0; i < 3; i++) b.box(-.24 + i * .13, H, -.22 + i * .06, .1, .08, .28, '#e9b56b')
  } else if (type === 'parasol') {
    b.box(0, H, 0, .035, .34, .035, C.wood); b.cone(0, H + .2, 0, .42, .02, .2, '#b86fc4', 12, '#fff2f8')
  } else if (type === 'teahouse') {
    b.cone(-.12, H, -.05, .26, .26, .07, C.wood, 12); b.cone(-.12, H + .07, -.05, .1, .07, .12, C.wall, 10); b.box(-.01, H + .12, -.05, .08, .025, .03, C.wall)
    b.cone(.28, H, .22, .07, .07, .05, C.gold, 8); b.cone(.24, H, -.28, .07, .07, .05, C.gold, 8)
  } else if (type === 'mason') {
    b.spin(rot); arrow(b, H + R, '#fff6d6')
    b.box(-.3, H, -.2, .06, .5, .06, C.wood); b.box(-.3, H + .46, .12, .05, .05, .72, C.wood); b.box(-.3, H + .24, .44, .012, .22, .012, C.dark); b.box(-.3, H + .16, .44, .13, .1, .13, C.stone)
    b.box(.28, H, -.28, .2, .1, .14, C.stone2); b.box(.3, H + .1, -.28, .14, .09, .13, C.stone)
  } else if (type === 'theatre') {
    b.crescent(-.05, H + .03, .02, .24, C.gold, .6); for (const [x, z] of [[.24, .12], [.18, -.2], [-.28, .28]]) b.cone(x, H + R, z, .05, .05, .015, '#fff2d0', 5, null, .8)
    b.box(0, VS * .7, -W / 2 - .05, .7, .05, .12, C.gold); b.box(0, VS * .7, W / 2 + .05, .7, .05, .12, C.gold)
  } else if (type === 'halfway') {
    b.box(.24, H + .008, 0, W / 2 - .05, .012, W - .1, C.night); b.sunmark(-.23, H + R, 0, .18, '#fff6d6'); b.crescent(.2, H + .04, 0, .18, C.pale, .5)
  }
  return b
}
function arrow(b, y, col) {
  col = rgb(col)
  b.quad([-.05, y, -.32], [.05, y, -.32], [.05, y, .12], [-.05, y, .12], [0, 1, 0], col)
  b.quad([-.15, y, .12], [.15, y, .12], [0, y, .33], [0, y, .33], [0, 1, 0], col)
}

export function buildGround(town) {
  const b = new Build(), pond = new Set(town.ponds.map(p => p[1] * 9 + p[0]))
  const cream = rgb('#f1e2c4'), square = rgb('#ecd3b4')
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    const X = x - 4.5, Z = y - 4.5, sq = Math.abs(x - 4) < 2 && Math.abs(y - 4) < 2
    if (pond.has(y * 9 + x)) {
      const wy = -.09
      b.quad([X, wy, Z], [X + 1, wy, Z], [X + 1, wy, Z + 1], [X, wy, Z + 1], [0, 1, 0], rgb(C.water))
      const side = (cx, cy, a, c, n) => { if (!pond.has(cy * 9 + cx) || cx < 0 || cx > 8) b.quad([a[0], wy, a[1]], [c[0], wy, c[1]], [c[0], 0, c[1]], [a[0], 0, a[1]], n, rgb(C.stone)) }
      side(x - 1, y, [X, Z], [X, Z + 1], [1, 0, 0]); side(x + 1, y, [X + 1, Z], [X + 1, Z + 1], [-1, 0, 0])
      side(x, y - 1, [X, Z], [X + 1, Z], [0, 0, 1]); side(x, y + 1, [X, Z + 1], [X + 1, Z + 1], [0, 0, -1])
      for (let i = 0; i < 2; i++) b.cone(X + .3 + i * .4, wy + .005, Z + .35 + i * .3, .1, .1, .012, C.leaf, 8)
    } else b.quad([X, 0, Z], [X + 1, 0, Z], [X + 1, 0, Z + 1], [X, 0, Z + 1], [0, 1, 0], sq ? square : cream)
  }
  // the hill: a low rim, then terraces falling away
  const ring = (r0, y0, r1, y1, col) => {
    const q = rgb(col), n = [[0, -1], [0, 1], [-1, 0], [1, 0]]
    for (const [x, z] of n) {
      const px = z, pz = x // along the edge
      const A = [x * r0 - px * r0, y0, z * r0 - pz * r0], B = [x * r0 + px * r0, y0, z * r0 + pz * r0]
      const D = [x * r1 + px * r1, y1, z * r1 + pz * r1], E = [x * r1 - px * r1, y1, z * r1 - pz * r1]
      const flat = Math.abs(y0 - y1) < 1e-6
      b.quad(A, B, D, E, flat ? [0, 1, 0] : [x, .15, z], q)
    }
  }
  ring(4.5, 0, 4.62, 0, C.stone); ring(4.62, 0, 4.62, -.35, C.stone2); ring(4.62, -.35, 5.6, -.35, '#a9b56f')
  ring(5.6, -.35, 5.6, -.8, '#8f9c62'); ring(5.6, -.8, 7, -.8, '#93a765'); ring(7, -.8, 7, -1.4, '#7f8f5c'); ring(7, -1.4, 30, -1.4, '#8fa271')
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.283, tier = rnd(), r = tier < .35 ? 5.15 : tier < .7 ? 6.35 : 7.6 + rnd() * 4, m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
    const x = Math.cos(a) / m * r, z = Math.sin(a) / m * r, y = tier < .35 ? -.35 : tier < .7 ? -.8 : -1.4, k = .7 + rnd() * .6
    if (rnd() < .5) b.cone(x, y, z, .13 * k, .01, .6 * k, '#5f8a55', 7); else { b.cone(x, y, z, .16 * k, .2 * k, .12 * k, '#86a45a', 7); b.cone(x, y + .12 * k, z, .2 * k, .04, .16 * k, '#9ab566', 7) }
  }
  return b
}
export function buildDial() {
  const b = new Build()
  b.cone(0, 0, 0, .46, .46, .025, '#fdf4df', 24); b.cone(0, .025, 0, .36, .36, .006, '#e8cfa4', 24)
  for (let i = 0; i < 12; i++) { const a = Math.PI + i / 11 * Math.PI; b.box(Math.cos(a) * .41, .025, Math.sin(a) * .41, .035, .008, .035, C.dark) }
  // the gnomon
  b.quad([-.012, .03, .2], [-.012, .03, -.16], [-.012, .3, .2], [-.012, .3, .2], [-1, 0, 0], rgb('#c98a2b')); b.quad([.012, .03, .2], [.012, .03, -.16], [.012, .3, .2], [.012, .3, .2], [1, 0, 0], rgb('#c98a2b'))
  b.box(0, .03, .19, .03, .27, .03, '#c98a2b')
  return b
}
export function buildPerson(kind, seed = 0, up = false) {
  const b = new Build()
  if (kind === 'lark') {
    b.cone(0, 0, 0, .1, .045, .2, ['#ef7d4f', '#f2b632', '#e5674e', '#f59a5b'][seed % 4], 9); b.cone(0, .19, 0, .05, .055, .07, C.skin, 9); b.cone(0, .255, 0, .115, .105, .012, '#fbe39a', 11); b.cone(0, .265, 0, .06, .045, .045, '#fbe39a', 9)
  } else {
    b.cone(0, 0, 0, .1, .04, .22, ['#4a4590', '#5b4aa8', '#3f4f9a', '#6a4794'][seed % 4], 9); b.cone(0, .21, 0, .05, .055, .07, '#eef0ff', 9); b.cone(0, .26, 0, .07, .01, .09, '#332d66', 9)
    if (up) { b.box(.09, .1, 0, .012, .34, .012, C.wood); b.cone(.06, .38, 0, .2, .01, .11, '#b86fc4', 10, '#fff2f8') }
  }
  return b
}
export function buildSheets(rects, town) {
  const b = new Build(), cols = ['#ffffff', '#fff1cf', '#ffffff', '#d5ecf2', '#ffe1e4']
  for (const r of rects) {
    const w = r[2] - r[0], d = r[3] - r[1], x0 = r[0] - 4.5, z0 = r[1] - 4.5, along = w >= d, L = along ? w : d, n = Math.round(L * 5)
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n * L, sag = .06 * Math.sin((t % 1) * Math.PI), y = VS * .86 - sag
      along ? b.box(x0 + t, y, z0 + .5, L / n * .86, .014, .88, cols[i % 5]) : b.box(x0 + .5, y, z0 + t, .88, .014, L / n * .86, cols[i % 5])
    }
    for (const o of [.1, .9]) along ? b.box(x0 + L / 2, VS * .87, z0 + o, L, .012, .012, C.wood) : b.box(x0 + o, VS * .87, z0 + L / 2, .012, .012, L, C.wood)
  }
  return b
}
export const TABLE = { z: -1.02, step: .4 }
export const seatX = (i, n) => (i - (n - 1) / 2) * TABLE.step
export function buildSupper(n = 7) {
  const b = new Build(), L = n * TABLE.step + .1, z = TABLE.z
  b.box(0, .13, z, L, .025, .3, '#fff8ea'); b.box(0, .105, z, L + .02, .03, .32, '#e8d6b8')
  for (const s of [-1, 1]) b.box(s * (L / 2 - .12), 0, z, .06, .11, .22, C.wood)
  for (let i = 0; i < n; i++) {
    const x = seatX(i, n)
    for (const s of [-1, 1]) { b.cone(x, .155, z + s * .09, .055, .062, .012, s > 0 ? '#ffd27a' : '#c9cdf5', 10); b.cone(x, 0, z + s * .27, .07, .07, .07, C.wood, 8) }
    if (i < n - 1) { b.cone(x + .2, .155, z, .016, .012, .08, '#fff8ea', 6); b.cone(x + .2, .235, z, .016, .002, .04, '#ffe08a', 6, null, 1) }
  }
  return b
}
export function buildLanterns() {
  const b = new Build(), cols = ['#ffd27a', '#ffb45e', '#ffe6a8', '#f7a6c4', '#c9cdf5']
  for (const x of [-1.46, 1.46]) for (const z of [-1.46, 1.46]) b.box(x, 0, z, .04, .95, .04, C.wood)
  const run = (x0, z0, x1, z1) => { const at = t => [x0 + (x1 - x0) * t, .95 - Math.sin(t * Math.PI) * .2, z0 + (z1 - z0) * t], N = 40
    for (let i = 0; i < N; i++) { const [x, y, z] = at((i + .5) / N); b.box(x, y, z, x0 === x1 ? .01 : 2.92 / N, .014, x0 === x1 ? 2.92 / N : .01, C.dark) }
    for (let i = 1; i < 9; i += 2) { const [x, y, z] = at(i / 9), c = cols[(i >> 1) % 5]; b.cone(x, y - .1, z, .035, .05, .05, c, 8, null, 1); b.cone(x, y - .05, z, .05, .03, .045, c, 8, null, 1) } }
  run(-1.46, -1.46, 1.46, -1.46); run(-1.46, 1.46, 1.46, 1.46); run(-1.46, -1.46, -1.46, 1.46); run(1.46, -1.46, 1.46, 1.46)
  return b
}
export function buildHandLamp() { const b = new Build(); b.box(0, .2, 0, .012, .2, .012, C.wood); b.cone(0, .33, 0, .03, .045, .04, '#ffe08a', 8, null, 1); b.cone(0, .37, 0, .045, .015, .035, '#ffb45e', 8, null, 1); return b }
