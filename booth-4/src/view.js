import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { Vector3, Matrix } from '@babylonjs/core/Maths/math.vector'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import '@babylonjs/core/Culling/ray'
import { TownMaterial, VS } from './shade.js'
import { Build, buildPiece, buildGround, buildDial, buildPerson, buildSheets, buildSupper, buildLanterns, buildHandLamp, seatX, TABLE } from './models.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { sunAt, T, N, G, S, CELLS, tickOf, LAST } from './sim.js'
import { DIRS } from './pieces.js'

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
export const world = (x, y, h = 0) => new Vector3(x - 4.5, h * VS, y - 4.5)
const cellPos = c => [((c % G) + .5) / S, (((c / G) | 0) + .5) / S]

// where a planned walk has got to at tick k; null means indoors
export function posOn(legs, k) {
  for (const l of legs) {
    const p = l.pts, a = p[0][0], b = p[p.length - 1][0]
    if (k < a) return null
    if (k <= b && (k < b || !l.to)) {
      for (let i = 1; i < p.length; i++) if (k <= p[i][0]) {
        const t = (k - p[i - 1][0]) / (p[i][0] - p[i - 1][0]), A = cellPos(p[i - 1][1]), B = cellPos(p[i][1])
        return { x: lerp(A[0], B[0], t), y: lerp(A[1], B[1], t), dx: B[0] - A[0], dy: B[1] - A[1], moving: p[i - 1][1] !== p[i][1] }
      }
      const c = cellPos(p[0][1]); return { x: c[0], y: c[1], dx: 0, dy: 0, moving: false }
    }
  }
  return null
}

export class View {
  constructor(canvas) {
    this.engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance' }, false)
    this.engine.setHardwareScalingLevel(1 / Math.min(1.5, window.devicePixelRatio || 1))
    const s = this.scene = new Scene(this.engine)
    s.clearColor = new Color4(.8, .8, .9, 1); s.skipPointerMovePicking = true; s.autoClear = true
    this.cam = new ArcRotateCamera('cam', -Math.PI / 2, .6, 24, new Vector3(0, 0, -.6), s)
    this.cam.fov = .46; this.cam.minZ = 4; this.cam.maxZ = 80; this.cam.inputs.clear()
    this.home = { alpha: -Math.PI / 2, beta: .6, radius: 24, z: -.62 }; this.want = { ...this.home, x: 0 }
    this.mat = new TownMaterial(s)
    this.meshes = new Map(); this.people = new Map(); this.grow = new Map()
    this.dial = buildDial().mesh('dial', s, this.mat.ground)
    this.fin = null; this.seats = 0; this.bottom = 160
    this.k = tickOf(9); this.day = 1; this.light = null; this.town = null; this.ghost = null; this.dusk = 0
    this.puffs()
    this.slow = 0
    this.fit(); window.addEventListener('resize', () => { this.engine.resize(); this.fit(this.town, this.bottom, !this.fin && !this.free) })
  }
  // Pull back just far enough that the front row clears the cards and every rooftop clears the sun's arc.
  fit(town = this.town, bottom = this.bottom, move = true) {
    this.bottom = bottom
    const W = window.innerWidth, H = window.innerHeight, th = Math.tan(this.cam.fov / 2), be = this.home.beta, arc = Math.min(620, W - 520) / 2, sb = Math.sin(be), cb = Math.cos(be)
    const px = (x, y, z, rad, tz) => { const dy = y - rad * cb, dz = z - tz + rad * sb, d = -dy * cb + dz * sb; return [W / 2 + x / (d * th) * H / 2, H / 2 - (dy * sb + dz * cb) / (d * th) * H / 2] }
    const tops = (town?.b || []).map(b => [b.x - 4, b.h * VS + .42, b.y - 4]); tops.push([-4.5, 0, 4.5], [0, .2, 4.5])
    let R = 14, tz = 0
    for (; R < 60; R += .25) {
      let lo = -9, hi = 9; for (let i = 0; i < 24; i++) { tz = (lo + hi) / 2; px(0, -.25, -4.62, R, tz)[1] > H - bottom ? hi = tz : lo = tz }
      if (px(-4.62, 0, -4.62, R, tz)[0] < (bottom > 100 ? 236 : 60)) continue
      if (tops.every(([x, y, z]) => { const [a, b] = px(x, y, z, R, tz), o = Math.abs(a - W / 2); return b > (o > arc + 24 ? 16 : o > arc * .6 ? 100 : bottom > 100 ? 94 : 80) })) break
    }
    this.home.radius = R; this.home.z = tz
    if (move) { this.want.radius = R; this.want.z = tz; this.want.x = 0 }
  }
  puffs() {
    const t = new DynamicTexture('puff', 64, this.scene, false), c = t.getContext(), g = c.createRadialGradient(32, 32, 2, 32, 32, 30)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.6, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); t.update(); t.hasAlpha = true
    this.puffTex = t; this.smokers = []
    const p = this.burst = new ParticleSystem('burst', 200, this.scene); p.particleTexture = t; p.emitter = new Vector3(); p.manualEmitCount = 0
    p.minLifeTime = .5; p.maxLifeTime = 1; p.minSize = .05; p.maxSize = .14; p.gravity = new Vector3(0, -2.4, 0); p.minEmitPower = .8; p.maxEmitPower = 1.8
    p.direction1 = new Vector3(-.7, 1.6, -.7); p.direction2 = new Vector3(.7, 2.2, .7); p.minEmitBox = p.maxEmitBox = Vector3.Zero(); p.start()
  }
  pop(x, y, h, col, n = 14) { const p = this.burst; p.emitter = world(x, y, h); p.color1 = p.color2 = new Color4(...col, 1); p.colorDead = new Color4(...col, 0); p.manualEmitCount = n }

  // ---- town ----
  setTown(town, ghost = null) {
    const newTown = this.town?.ponds !== town.ponds
    this.town = town
    if (newTown) { this.ground?.dispose(); this.ground = buildGround(town).mesh('ground', this.scene, this.mat.ground); for (const m of this.meshes.values()) m.mesh.dispose(); this.meshes.clear() }
    const seen = new Set()
    for (const b of town.b) {
      const moon = b.type === 'garden' && this.light && this.light.sun.get(b.id) <= 3
      const key = `${b.type},${b.h},${b.rot},${moon},${b.id === ghost}`
      seen.add(b.id)
      const old = this.meshes.get(b.id)
      if (!old || old.key !== key) {
        const m = buildPiece(b.type, b.h, b.rot, { moon }).mesh('b' + b.id, this.scene, b.id === ghost ? this.mat.ghost : this.mat.building)
        m.isPickable = true; m.metadata = { id: b.id }
        if (old) old.mesh.dispose(); else if (b.id !== ghost && !newTown && !this.quiet) this.grow.set(b.id, 0)
        this.meshes.set(b.id, { mesh: m, key })
      }
      const mm = this.meshes.get(b.id).mesh, w = world(b.x + .5, b.y + .5)
      mm.position.copyFrom(w)
    }
    for (const [id, m] of this.meshes) if (!seen.has(id)) { m.mesh.dispose(); this.meshes.delete(id) }
  }
  setLight(light) {
    this.light = light; this.sheetKey = null
    this.smokers.forEach(p => p.dispose()); this.smokers = []
    const [wx, wy] = DIRS[this.town.wind]
    for (const b of this.town.b) if (b.type === 'bakery' && this.town.larks.some(l => l.home === b.id)) {
      const n = light.ev === 'wind' ? 6 : 3, p = new ParticleSystem('smoke' + b.id, 60 * n, this.scene)
      p.particleTexture = this.puffTex; p.emitter = world(b.x + .72, b.y + .7, b.h + .7); p.emitRate = 0
      p.minLifeTime = 2.6; p.maxLifeTime = 3.4; p.minSize = .22; p.maxSize = .6; const v = n / 3.2
      p.direction1 = new Vector3(wx * v - .06, .05, wy * v - .06); p.direction2 = new Vector3(wx * v + .06, .12, wy * v + .06); p.minEmitPower = p.maxEmitPower = 1; p.gravity = Vector3.Zero()
      p.minEmitBox = p.maxEmitBox = Vector3.Zero()
      p.color1 = new Color4(1, .97, .95, .34); p.color2 = new Color4(.85, .84, .92, .3); p.colorDead = new Color4(.9, .9, 1, 0); p.blendMode = ParticleSystem.BLENDMODE_STANDARD
      p.start(); this.smokers.push(p)
    }
  }
  // ---- people ----
  person(key, kind, seed) {
    let p = this.people.get(key)
    if (!p) {
      p = { a: buildPerson(kind, seed).mesh(key, this.scene, this.mat.person) }
      if (kind === 'pale') p.b = buildPerson(kind, seed, true).mesh(key + 'u', this.scene, this.mat.person)
      this.people.set(key, p)
    }
    p.used = true; return p
  }
  showPeople(list) {
    for (const p of this.people.values()) p.used = false
    for (const q of list) {
      const p = this.person(q.key, q.kind, q.seed), w = world(q.x, q.y), up = !!(q.up && p.b)
      p.a.setEnabled(!up); p.b?.setEnabled(up)
      const m = up ? p.b : p.a
      w.y = q.moving ? Math.abs(Math.sin(this.k * 1.7 + q.seed)) * .035 : 0
      m.position.copyFrom(w); m.scaling.setAll((q.scale || 1.12) * 1.25); if (q.dx || q.dy) m.rotation.y = Math.atan2(q.dx, q.dy)
    }
    for (const p of this.people.values()) if (!p.used) { p.a.setEnabled(false); p.b?.setEnabled(false) }
  }
  routes(list) {
    this.routeMesh?.dispose(); this.routeMesh = null
    if (!list?.length) return
    const b = new Build()
    for (const r of list) {
      const pts = []; let last = -1
      for (const [, c] of r.pts) if (c !== last) { pts.push(cellPos(c)); last = c }
      pts.forEach(([x, y], i) => { const e = i === pts.length - 1; b.cone(x - 4.5 + r.off, .012, y - 4.5 + r.off, e ? .1 : .055, e ? .1 : .055, .012, r.col, 8, null, 1) })
    }
    this.routeMesh = b.mesh('routes', this.scene, this.mat.person)
    this.routeMesh.material = this.flat()
  }
  flat() { return this.mat.building }

  // ---- midsummer evening ----
  // Guests take their chairs face to face, or the Pale walk their lanterns round the dark dial.
  finale({ pairs, seats, ring, alone }) {
    this.endFinale(); this.showPeople([]); const s = this.scene, n = Math.max(seats, pairs.length), F = this.fin = { t: 0, meshes: [], guests: [], ring: [], pairs, n, table: !ring || pairs.length >= seats }
    const root = F.root = new TransformNode('evening', s), add = m => { m.parent = root; F.meshes.push(m); return m }
    add(buildLanterns().mesh('lanterns', s, this.mat.building))
    const who = (kind, seed, x, z, face) => { const m = add(buildPerson(kind, seed).mesh('guest', s, this.mat.building)); m.position.set(x, .02, z); m.rotation.y = face; m.scaling.setAll(1.15); return m }
    if (F.table) {
      add(buildSupper(n).mesh('supper', s, this.mat.building))
      pairs.forEach(([p, l], i) => { const x = seatX(i, n); F.guests.push({ i, a: who('pale', p, x, TABLE.z - .3, 0), b: who('lark', l, x, TABLE.z + .3, Math.PI), x }) })
      if (!ring) alone.slice(0, 6).forEach((p, i) => who('pale', p, -1.1 + i * .44, .95 + (i % 2) * .2, Math.PI))
    }
    if (ring) { const list = ring.slice(0, 12); F.r = F.table ? .74 : 1.02; list.forEach((p, i) => { const m = who('pale', p, 0, 0, 0), l = add(buildHandLamp().mesh('lamp', s, this.mat.building)); F.ring.push({ m, l, a: i / list.length * Math.PI * 2 }) }) }
    const p = this.flies = new ParticleSystem('flies', 60, s); p.particleTexture = this.puffTex; p.emitter = new Vector3(0, .1, 0); p.emitRate = 14; p.minLifeTime = 2; p.maxLifeTime = 4.5; p.minSize = .025; p.maxSize = .06
    p.minEmitBox = new Vector3(-2.4, 0, -2.4); p.maxEmitBox = new Vector3(2.4, .6, 2.4); p.direction1 = new Vector3(-.15, .12, -.15); p.direction2 = new Vector3(.15, .4, .15); p.minEmitPower = .5; p.maxEmitPower = 1; p.gravity = Vector3.Zero()
    p.color1 = new Color4(1, .86, .45, .9); p.color2 = new Color4(1, .7, .4, .8); p.colorDead = new Color4(1, .8, .4, 0); p.start()
    // turn the whole supper to the most open side, and look down more steeply if every side is walled in
    const tz = F.table && !ring ? TABLE.z : F.table ? -.45 : 0, rad = F.table && ring ? 8.6 : 7.4, hs = new Map(this.town.b.map(b => [b.y * 9 + b.x, b.h * VS]))
    const hide = (tx, tz, al, be) => { let c = 0; for (const o of [-1.4, -1, -.6, -.2, .2, .6, 1, 1.4]) for (let t = 0; t < rad; t += .1) { const out = .32 + Math.sin(be) * t, x = tx + Math.cos(al) * out - Math.sin(al) * o, z = tz + Math.sin(al) * out + Math.cos(al) * o; if (Math.abs(x) < 4.5 && Math.abs(z) < 4.5 && (hs.get(Math.floor(z + 4.5) * 9 + Math.floor(x + 4.5)) || 0) > Math.cos(be) * t + .12) { c += 3; break } } return c }
    let best = null
    for (const q of [0, 1, -1, 2]) for (const o of [0, .25, -.25]) for (const be of [.98, .8, .62]) { const f = q * Math.PI / 2, x = tz * Math.sin(f), z = tz * Math.cos(f), al = -Math.PI / 2 - f + o, c = hide(x, z, al, be) + Math.abs(o) * 2 + Math.abs(q) + (.98 - be) * 8; if (!best || c < best.c) best = { c, f, x, z, al, be } }
    root.rotation.y = F.turn = best.f; F.alpha = best.al; F.want = { x: best.x, z: best.z }; Object.assign(this.want, { alpha: best.al, beta: best.be, radius: rad, x: best.x, z: best.z })
  }
  // a place at the supper, wherever it was turned to
  seat(x, y, z) { const c = Math.cos(this.fin.turn), s = Math.sin(this.fin.turn); return [x * c + z * s, y, z * c - x * s] }
  // make room for the card on the left
  aside() { if (!this.fin) return; const a = this.fin.alpha, o = 1.15; this.want.x = this.fin.want.x + Math.sin(a) * o; this.want.z = this.fin.want.z - Math.cos(a) * o }
  endFinale() { if (!this.fin) return; this.fin.meshes.forEach(m => m.dispose()); this.fin.root.dispose(); this.flies.stop(); const f = this.flies; setTimeout(() => f.dispose(false), 5000); this.fin = null; this.mat.setLamps([]) }
  playFinale(dt) {
    const F = this.fin; if (!F) return
    F.t += dt; const t = F.t, on = clamp((t - .6) / 1.2), fl = i => on * (1 + .09 * Math.sin(t * 7 + i * 2.1) + .05 * Math.sin(t * 13 + i))
    const L = []
    if (F.table) { const w = F.n * TABLE.step; for (const o of [-.38, 0, .38]) L.push([o * w, .42, TABLE.z, .95 * fl(L.length)]) }
    if (F.ring.length) for (let i = 0; i < 3; i++) { const a = t * .22 + i * 2.094; L.push([Math.cos(a) * .8, .45, Math.sin(a) * .8, .9 * fl(i + 3)]) } else L.push([0, .8, .9, .55 * fl(4)])
    this.mat.setLamps(L.map(q => [...this.seat(q[0], q[1], q[2]), q[3]]))
    F.guests.forEach(g => { const q = clamp((t - 1.6 - g.i * .45) / .5), e = 1 - (1 - q) * (1 - q); for (const [m, s] of [[g.a, -1], [g.b, 1]]) { m.setEnabled(q > 0); m.position.z = TABLE.z + s * (.3 + (1 - e) * .5); m.position.y = .02 + Math.abs(Math.sin(q * Math.PI * 2)) * .04 + (q >= 1 ? Math.max(0, Math.sin(t * 2.2 + g.i * 1.7 + s)) * .012 : 0); m.rotation.z = q >= 1 ? Math.sin(t * 1.6 + g.i * 2 + s) * .06 : 0 } })
    F.ring.forEach((g, i) => { const a = g.a + t * .22, x = Math.cos(a) * F.r, z = Math.sin(a) * F.r; g.m.position.set(x, Math.abs(Math.sin(t * 3 + i)) * .02, z); g.m.rotation.y = -a; g.l.position.set(x + Math.cos(a) * .12, 0, z + Math.sin(a) * .12) })
    this.want.alpha = F.alpha + Math.sin(t * .12) * .16
  }
  // ---- sky and frame ----
  setTime(k, day) { this.k = k; this.day = day }
  render(dt) {
    const v = this.mat.v, t = clamp(this.k / T), s = sunAt(this.day, t), up = Math.sin(Math.PI * t), n = clamp(this.dusk)
    const kk = clamp(Math.round(this.k), 0, T), L = this.light, cloud = L && L.cloud[kk]
    v.sun.set(s.dx, s.dy, s.tan * VS / VS, cloud || n > .55 ? 0 : 1)
    const warm = mix([1, .60, .34], [.72, .63, .43], clamp(up * 1.5)), sky = mix([.44, .40, .62], [.40, .44, .68], up)
    const sc = mix(warm, [0, 0, 0], clamp(n * 1.8)), sk = mix(cloud ? [.60, .60, .72] : sky, [.17, .18, .40], n)
    v.sunCol.set(sc[0], sc[1], sc[2], 1); v.skyCol.set(sk[0], sk[1], sk[2], 1)
    const bg = mix(mix([.86, .72, .66], [.66, .76, .86], up), [.12, .12, .30], n)
    this.scene.clearColor.set(sk[0] * 1.25, sk[1] * 1.25, sk[2] * 1.25, 1)
    this.mat.glow = lerp(.34, 1, n)
    if (L && this.lightOn !== false) this.mat.setRects(n > .5 ? [] : L.beams[kk], L.sheets[kk], n > .5 ? [] : L.smoke[kk]); else this.mat.setRects([], [], [])
    const sk2 = L ? JSON.stringify(L.sheets[kk]) : ''
    if (sk2 !== this.sheetKey) { this.sheetKey = sk2; this.sheetMesh?.dispose(); this.sheetMesh = L && L.sheets[kk].length ? buildSheets(L.sheets[kk]).mesh('sheets', this.scene, this.mat.building) : null }
    for (const p of this.smokers) p.emitRate = L && L.smoke[kk].length && n < .3 ? 34 : 0
    // buildings rise out of the ground when placed; their shadows rise with them
    const hs = this.town ? this.town.b.map(b => {
      const g = this.grow.get(b.id)
      if (g === undefined) return b
      const q = Math.min(1, g + dt * 3.2), e = 1 - Math.pow(1 - q, 3) * Math.cos(q * 5)
      q >= 1 ? this.grow.delete(b.id) : this.grow.set(b.id, q)
      const m = this.meshes.get(b.id)?.mesh; if (m) m.scaling.y = q >= 1 ? 1 : Math.max(.02, e)
      return { x: b.x, y: b.y, h: b.h * (q >= 1 ? 1 : Math.max(.02, e)) }
    }) : []
    this.playFinale(dt); this.mat.setHeights(hs); this.mat.apply()
    const c = this.cam, w = this.want, f = 1 - Math.exp(-dt * (this.fin ? 1.9 : 5))
    c.alpha = lerp(c.alpha, w.alpha, f); c.beta = lerp(c.beta, w.beta, f); c.radius = lerp(c.radius, w.radius, f)
    c.target.x = lerp(c.target.x, w.x, f); c.target.z = lerp(c.target.z, w.z, f)
    this.scene.render()
    // drop shadow-edge smoothing, then resolution, on machines that struggle
    if (dt > .034 && dt < .5) this.slow += dt; else this.slow = Math.max(0, this.slow - dt)
    if (this.slow > 2.5) { this.slow = -4; if (this.mat.samples > 1) this.mat.samples = 1; else if (this.engine.getHardwareScalingLevel() < 1.6) { this.engine.setHardwareScalingLevel(this.engine.getHardwareScalingLevel() * 1.3); this.engine.resize() } }
  }
  camReset() { Object.assign(this.want, this.home, { x: 0 }) }
  topDown(on) { this.want.beta = on ? .02 : this.home.beta }
  turn(dx, dy) { this.want.alpha = clamp(this.want.alpha - dx * .005, -Math.PI / 2 - .7, -Math.PI / 2 + .7); this.want.beta = clamp(this.want.beta - dy * .004, .02, 1.05) }
  zoom(x, z, r) { this.want.x = x; this.want.z = z; this.want.radius = r }

  // ---- mouse ----
  tileAt(px, py) {
    const r = this.scene.createPickingRay(px, py, Matrix.Identity(), this.cam)
    if (r.direction.y >= 0) return null
    const t = -r.origin.y / r.direction.y, x = Math.floor(r.origin.x + r.direction.x * t + 4.5), y = Math.floor(r.origin.z + r.direction.z * t + 4.5)
    return x >= 0 && y >= 0 && x < N && y < N ? [x, y] : null
  }
  buildingAt(px, py) { const h = this.scene.pick(px, py, m => m.isPickable && !!m.metadata); return h?.hit ? h.pickedMesh.metadata.id : null }
  spot(x, y, z) { return this.screen(x + 4.5, z + 4.5, y / VS) }
  screen(x, y, h) {
    const e = this.engine, l = e.getHardwareScalingLevel(), vp = this.cam.viewport.toGlobal(e.getRenderWidth(), e.getRenderHeight())
    const p = Vector3.Project(world(x, y, h), Matrix.Identity(), this.scene.getTransformMatrix(), vp)
    return [p.x * l, p.y * l]
  }
}
