// The desk, the map, the threads and the toys. Babylon does the rendering, shadows,
// picking maths, instancing, animation loop and particles.
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'
import '@babylonjs/core/Culling/ray'
import '@babylonjs/core/Meshes/instancedMesh'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder'
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { CreateTube } from '@babylonjs/core/Meshes/Builders/tubeBuilder'
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder'
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3, Matrix } from '@babylonjs/core/Maths/math.vector'
import { Viewport } from '@babylonjs/core/Maths/math.viewport'
import { Plane } from '@babylonjs/core/Maths/math.plane'
import * as S from './sim.js'
import { drawIcon } from './icons.js'

const HW = Math.sqrt(3), PITCH = 1.5, { ROWS, COLS } = S
export const hexX = (r, c) => (c + .5 + (r % 2) * .5 - (COLS + .5) / 2) * HW
export const hexZ = r => ((ROWS - 1) / 2 - r) * PITCH
const edgeX = (r, k) => hexX(r, k) - HW / 2
const BW = 23, BD = 14.6, PX = 88          // the map sheet, and texture pixels per unit
const RED = '#b3282d', BLUE = '#27509b'
const hsh = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
const col = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1] }

export function createScene(canvas) {
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false })
  engine.setHardwareScalingLevel(1 / Math.min(2, window.devicePixelRatio || 1))
  const scene = new Scene(engine)
  scene.clearColor = new Color4(.13, .09, .07, 1)
  scene.skipPointerMovePicking = true
  const cam = new ArcRotateCamera('cam', -Math.PI / 2, .5, 30, new Vector3(0, 0, -.35), scene)
  cam.fov = .55
  const hemi = new HemisphericLight('sky', new Vector3(0, 1, .2), scene); hemi.intensity = .72; hemi.groundColor = new Color3(.45, .36, .3)
  const lamp = new DirectionalLight('lamp', new Vector3(.75, -1.5, -.55), scene); lamp.position = new Vector3(-14, 26, 11); lamp.intensity = .85; lamp.diffuse = new Color3(1, .9, .74)
  const shadows = new ShadowGenerator(2048, lamp); shadows.usePercentageCloserFiltering = true; shadows.darkness = .45; shadows.bias = .002; shadows.normalBias = .02

  // ---- materials ----
  const toy = new StandardMaterial('toy', scene); toy.specularColor = new Color3(.08, .08, .08)
  const flat = (name, hex, spec = .1) => { const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = new Color3(spec, spec, spec); return m }

  // ---- desk ----
  const deskTex = new DynamicTexture('desk', { width: 1024, height: 1024 }, scene, true)
  { const g = deskTex.getContext(); g.fillStyle = '#4a2f20'; g.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 2200; i++) { const y = hsh(i) * 1024, a = .03 + hsh(i + .5) * .07; g.strokeStyle = hsh(i * 3) > .5 ? `rgba(20,8,2,${a})` : `rgba(190,120,70,${a})`; g.lineWidth = 1 + hsh(i * 7) * 2; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(340, y + hsh(i * 5) * 16 - 8, 680, y + hsh(i * 9) * 16 - 8, 1024, y); g.stroke() }
    for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(15,6,2,.5)'; g.fillRect(0, k * 256, 1024, 3) }
    deskTex.update() }
  const desk = CreateGround('desk', { width: 60, height: 40 }, scene); desk.position.y = -.22
  const dm = new StandardMaterial('desk', scene); dm.diffuseTexture = deskTex; deskTex.uScale = 2; deskTex.vScale = 1.4; dm.specularColor = new Color3(.12, .1, .08); desk.material = dm; desk.receiveShadows = true; desk.freezeWorldMatrix()

  // ---- the map sheet ----
  const mapTex = new DynamicTexture('map', { width: BW * PX, height: Math.round(BD * PX) }, scene, true); mapTex.anisotropicFilteringLevel = 8
  const sheet = CreateGround('map', { width: BW, height: BD }, scene)
  const mm = new StandardMaterial('map', scene); mm.diffuseTexture = mapTex; mm.specularColor = Color3.Black(); sheet.material = mm; sheet.receiveShadows = true
  const under = CreateBox('under', { width: BW, height: .2, depth: BD }, scene); under.position.y = -.11; under.material = flat('edge', '#c9b48a', 0); shadows.addShadowCaster(under)

  const tx = x => (x + BW / 2) * PX, ty = z => (BD / 2 - z) * PX
  const paper = document.createElement('canvas'); paper.width = BW * PX; paper.height = Math.round(BD * PX)
  function hexPath(g, i, k = 1) {
    const [r, c] = S.rc(i), x = tx(hexX(r, c)), y = ty(hexZ(r)); g.beginPath()
    for (let a = 0; a < 6; a++) { const t = Math.PI / 3 * a + Math.PI / 6; g[a ? 'lineTo' : 'moveTo'](x + Math.cos(t) * PX * k, y + Math.sin(t) * PX * k) }
    g.closePath()
  }
  let place = () => ''
  function paintPaper(s) {
    const g = paper.getContext('2d'), W = paper.width, H = paper.height
    g.fillStyle = '#ecdcb6'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 260; i++) { const x = hsh(i + s.seed) * W, y = hsh(i * 2 + s.seed) * H, r = 30 + hsh(i * 3) * 170, q = g.createRadialGradient(x, y, 0, x, y, r), a = .025 + hsh(i * 4) * .045; q.addColorStop(0, hsh(i * 5) > .45 ? `rgba(150,104,48,${a})` : `rgba(255,250,228,${a * 1.6})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }
    const v = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62); v.addColorStop(0, 'rgba(90,50,10,0)'); v.addColorStop(1, 'rgba(90,50,10,.42)'); g.fillStyle = v; g.fillRect(0, 0, W, H)
    // The folds in the sheet.
    for (const f of [1 / 3, 2 / 3]) { const x = W * f, q = g.createLinearGradient(x - 26, 0, x + 26, 0); q.addColorStop(0, 'rgba(90,55,20,0)'); q.addColorStop(.48, 'rgba(90,55,20,.13)'); q.addColorStop(.52, 'rgba(255,250,230,.35)'); q.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = q; g.fillRect(x - 26, 0, 52, H) }
    g.strokeStyle = 'rgba(70,40,18,.75)'; g.lineWidth = 5; g.strokeRect(26, 26, W - 52, H - 52); g.lineWidth = 1.5; g.strokeRect(37, 37, W - 74, H - 74)
    s.hex.forEach((h, i) => {
      hexPath(g, i, 1); g.fillStyle = h.land === 'woods' ? 'rgba(74,104,52,.26)' : h.land === 'mountain' ? 'rgba(95,80,70,.25)' : `rgba(196,164,96,${.04 + hsh(i) * .1})`; g.fill()
      g.strokeStyle = 'rgba(80,50,20,.28)'; g.lineWidth = 1.6; g.stroke()
      const [r, c] = S.rc(i), x = tx(hexX(r, c)), y = ty(hexZ(r))
      if (h.land === 'plain') { g.strokeStyle = 'rgba(80,60,25,.28)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const a = x + (hsh(i * 9 + k) - .5) * 90, b = y + (hsh(i * 7 + k) - .5) * 80; g.beginPath(); g.moveTo(a - 5, b - 6); g.lineTo(a, b); g.lineTo(a + 5, b - 7); g.stroke() } }
    })
  }
  function paintMap(s, st, view) {
    const g = mapTex.getContext(); g.drawImage(paper, 0, 0)
    if (view.open) st = st.map(v => v === 'C' ? 'C' : 'free')
    const wash = (i, rgb, a) => { hexPath(g, i, .985); g.fillStyle = `rgba(${rgb},${a})`; g.fill(); hexPath(g, i, .93); g.strokeStyle = `rgba(${rgb},${a * .55})`; g.lineWidth = 9; g.stroke() }
    st.forEach((v, i) => {
      if (v === 'W') wash(i, '188,52,48', .4)
      else if (v === 'E') wash(i, '46,92,172', .4)
      else if (v === 'free') wash(i, '92,150,84', .34)
      else if (v === 'X' || v === 'C') {
        g.save(); hexPath(g, i, .985); g.clip()
        const [r, c] = S.rc(i), x = tx(hexX(r, c)), y = ty(hexZ(r))
        for (let k = -9; k < 9; k++) { g.fillStyle = k % 2 ? 'rgba(188,52,48,.55)' : 'rgba(46,92,172,.55)'; g.beginPath(); g.moveTo(x + k * 22 - 90, y + 90); g.lineTo(x + k * 22 - 68, y + 90); g.lineTo(x + k * 22 + 112, y - 90); g.lineTo(x + k * 22 + 90, y - 90); g.fill() }
        g.restore()
        if (v === 'C') { hexPath(g, i, .8); g.fillStyle = 'rgba(246,236,200,.93)'; g.fill(); hexPath(g, i, .9); g.strokeStyle = '#3f7d4d'; g.lineWidth = 12; g.stroke() }
      } else { hexPath(g, i, .985); g.fillStyle = 'rgba(255,226,130,.62)'; g.fill(); hexPath(g, i, .88); g.setLineDash([13, 10]); g.strokeStyle = 'rgba(176,120,10,.9)'; g.lineWidth = 5; g.stroke(); g.setLineDash([]) }
    })
    // Names go on last, inked over the washes so they stay readable.
    g.font = '41px "IM Fell English"'; g.textAlign = 'center'; g.lineJoin = 'round'
    s.hex.forEach((h, i) => { if (!small(h.land)) return; const [r, c] = S.rc(i), x = tx(hexX(r, c)), y = ty(hexZ(r)) + 66; g.strokeStyle = 'rgba(246,234,204,.9)'; g.lineWidth = 10; g.strokeText(place(i), x, y); g.fillStyle = '#2b1609'; g.fillText(place(i), x, y) })
    // Rows being inspected this year, and rows with a garrison.
    for (const l of view.looks) band(g, l.row, l.drunk ? 'rgba(110,90,70,.5)' : l.side === 'W' ? 'rgba(160,20,20,.95)' : 'rgba(20,60,150,.95)', l.side === 'W' ? 5 : -5, [26, 12])
    for (const side of S.SIDES) if (s.intent[side].kind === 'garrison') band(g, s.intent[side].row, side === 'W' ? 'rgba(160,20,20,.8)' : 'rgba(20,60,150,.8)', 0, [4, 9])
    mapTex.update()
  }
  function band(g, r, c, off, dash) {
    const a = tx(edgeX(r, 0)) - 8, b = tx(edgeX(r, COLS)) + 8; g.strokeStyle = c; g.lineWidth = 6; g.setLineDash(dash)
    for (const y of [ty(hexZ(r) + .52), ty(hexZ(r) - .52)]) { g.beginPath(); g.moveTo(a, y + off); g.lineTo(b, y + off); g.stroke() }
    g.setLineDash([])
  }

  // ---- toys: little vertex-coloured models, merged once and instanced ----
  const proto = {}
  function build(name, parts) {
    const ms = parts.map(([kind, o, p, color, rot]) => {
      const m = (kind === 'box' ? CreateBox : kind === 'cyl' ? CreateCylinder : kind === 'tor' ? CreateTorus : CreateSphere)('p', o, scene)
      if (rot) m.rotation.set(...rot)
      m.position.set(...p)
      const n = m.getTotalVertices(), k = col(color), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(k, i * 4)
      m.setVerticesData('color', a); return m
    })
    const m = Mesh.MergeMeshes(ms, true, true); m.name = name; m.convertToFlatShadedMesh(); m.material = toy; m.isVisible = false; proto[name] = m
  }
  const roof = (w, d, h, p, c) => ['cyl', { diameterTop: 0, diameterBottom: Math.SQRT2, height: h, tessellation: 4 }, p, c, [0, Math.PI / 4, 0]]
  const cone = (db, h, p, c, t = 7) => ['cyl', { diameterTop: 0, diameterBottom: db, height: h, tessellation: t }, p, c, t === 4 ? [0, Math.PI / 4, 0] : null]
  const cyl = (d, h, p, c, t = 10, dt = d) => ['cyl', { diameterTop: dt, diameterBottom: d, height: h, tessellation: t }, p, c]
  const box = (w, h, d, p, c, rot) => ['box', { width: w, height: h, depth: d }, p, c, rot]
  const ball = (d, p, c) => ['sph', { diameter: d, segments: 4 }, p, c]
  const gable = (w, h, d, x, y, z, c) => ['cyl', { diameter: 1.155 * w, height: d, tessellation: 3 }, [x, y, z], c, [Math.PI / 2, 0, Math.PI]]
  build('house', [box(.34, .26, .3, [0, .13, 0], '#fbf0d2'), cone(.62, .28, [0, .4, 0], '#d9941f', 4), box(.07, .16, .07, [.1, .46, .06], '#8a5a3a')])
  build('mill', [cyl(.62, .9, [0, .45, .1], '#efe3c6', 9, .4), cone(.52, .3, [0, 1.03, .1], '#7a4a2c', 9), box(.09, 1.15, .04, [0, .85, -.2], '#fff7e2', [0, 0, .5]), box(1.15, .09, .04, [0, .85, -.2], '#fff7e2', [0, 0, .5]), ball(.14, [0, .85, -.22], '#5b3a22')])
  build('chapel', [box(.5, .45, .72, [.12, .22, .05], '#f3ead4'), cone(.86, .34, [.12, .6, .05], '#5d6f7e', 4), box(.28, .85, .28, [-.28, .42, .05], '#f3ead4'), cone(.42, .55, [-.28, 1.1, .05], '#5d6f7e', 4), box(.04, .22, .04, [-.28, 1.45, .05], '#d9b13b'), box(.14, .04, .04, [-.28, 1.46, .05], '#d9b13b')])
  build('mine', [cone(1.15, .75, [.1, .37, .2], '#77706b', 6), box(.36, .38, .1, [0, .19, -.28], '#2b211c'), box(.07, .44, .12, [-.21, .22, -.3], '#8c5f38'), box(.07, .44, .12, [.21, .22, -.3], '#8c5f38'), box(.52, .08, .12, [0, .45, -.3], '#8c5f38'), ball(.2, [.42, .1, -.36], '#dfe6ee'), ball(.15, [.27, .07, -.45], '#dfe6ee')])
  build('market', [box(.62, .3, .34, [-.16, .15, .12], '#9b6a40'), box(.72, .05, .5, [-.16, .56, .1], '#d3603f', [.2, 0, 0]), box(.14, .055, .51, [-.3, .565, .1], '#f8edd3', [.2, 0, 0]), box(.14, .055, .51, [.02, .565, .1], '#f8edd3', [.2, 0, 0]), box(.05, .55, .05, [-.47, .27, -.1], '#6d4529'), box(.05, .55, .05, [.15, .27, -.1], '#6d4529'), cyl(.24, .28, [.38, .14, -.12], '#a9763f'), ball(.18, [.38, .31, -.12], '#5f8f3c')])
  build('fort', [box(.8, .42, .62, [0, .21, .1], '#a29a8e'), ...[[-.4, .4], [.4, .4], [-.4, -.2], [.4, -.2]].flatMap(([x, z]) => [cyl(.3, .7, [x, .35, z], '#b5ada0', 8), cyl(.36, .1, [x, .72, z], '#8d8579', 8)]), box(.22, .26, .04, [0, .13, -.23], '#3a2a1e')])
  build('inn', [box(.72, .42, .5, [0, .21, .1], '#f1dfb8'), cone(1.05, .45, [0, .64, .1], '#8b3a2b', 4), box(.06, .62, .06, [.45, .31, -.2], '#6d4529'), box(.28, .2, .04, [.45, .56, -.24], '#d9b13b'), box(.14, .24, .04, [-.1, .12, -.17], '#5b3a22')])
  build('stones', [box(.17, .62, .13, [-.32, .31, .1], '#8f9290', [0, .3, .06]), box(.17, .74, .13, [.02, .37, .28], '#9da09d', [0, 0, -.04]), box(.17, .56, .13, [.34, .28, .06], '#8f9290', [0, -.4, -.05]), box(.5, .12, .16, [.17, .78, .18], '#a9aca8', [0, .5, .08])])
  build('tree', [cyl(.09, .2, [0, .1, 0], '#6d4529', 5), cone(.46, .42, [0, .36, 0], '#55773d', 6), cone(.34, .36, [0, .58, 0], '#648a47', 6)])
  build('mountain', [cone(1.15, 1.05, [-.12, .52, .1], '#8a8078', 6), cone(.42, .39, [-.12, .87, .1], '#fbf7ee', 6), cone(.8, .62, [.36, .31, -.1], '#978d84', 5), cone(.6, .4, [-.48, .2, -.2], '#7d736b', 5)])
  const soldier = c => [cyl(.2, .34, [0, .17, 0], c, 8, .15), ball(.17, [0, .42, 0], '#f0d2ae'), cyl(.19, .1, [0, .51, 0], c, 8, .12), cyl(.03, .6, [.14, .3, -.02], '#5b3a22', 4)]
  build('solW', soldier(RED)); build('solE', soldier(BLUE))
  const surv = c => [cyl(.34, .5, [0, .25, 0], c, 9, .2), ball(.27, [0, .62, 0], '#f0d2ae'), cyl(.5, .05, [0, .73, 0], '#2f2219', 10), cyl(.26, .2, [0, .82, 0], '#2f2219', 10)]
  build('survW', surv(RED)); build('survE', surv(BLUE))
  build('scope', [cyl(.05, .5, [-.09, .24, 0], '#6d4529', 4), cyl(.05, .5, [.09, .24, .06], '#6d4529', 4), cyl(.05, .5, [.09, .24, -.06], '#6d4529', 4), ['cyl', { diameterTop: .1, diameterBottom: .15, height: .5, tessellation: 8 }, [0, .53, 0], '#d9b13b', [0, 0, Math.PI / 2 + .1]]])
  build('table', [cyl(.5, .05, [0, .27, 0], '#9b6a40', 10), cyl(.09, .26, [0, .13, 0], '#6d4529', 6), cyl(.08, .1, [-.1, .34, .05], '#d9b13b', 6), cyl(.08, .1, [.12, .34, -.04], '#d9b13b', 6)])
  build('graves', [[-.3, 0], [0, -.1], [.28, .04]].map(([x, z]) => box(.13, .22, .06, [x, .11, z], '#7c7a78', [0, x, .08])))
  build('flags', [cyl(.05, 1.15, [0, .57, 0], '#efe3c6', 6), box(.36, .2, .03, [-.2, 1.02, 0], RED), box(.36, .2, .03, [.2, .8, 0], BLUE), ball(.1, [0, 1.17, 0], '#d9b13b')])
  build('pole', [cyl(.075, 2.1, [0, 1.05, 0], '#6d4529', 6), ball(.17, [0, 2.14, 0], '#d9b13b'), cyl(.4, .08, [0, .04, 0], '#8d8579', 8)])
  build('cloth', [box(1.25, .8, .035, [.65, 0, 0], '#ffc21f'), box(1.25, .2, .05, [.65, 0, 0], '#fffaf0'), box(.2, .8, .055, [.42, 0, 0], '#fffaf0')])
  { const m = toy.clone('cloth'); m.emissiveColor = new Color3(.5, .5, .5); proto.cloth.material = m }
  // desk clutter, off the edges of the map
  const prop = (name, parts, x, z, ry = 0, k = 1) => { build(name, parts); const m = proto[name].createInstance(name); m.position.set(x, -.2, z); m.rotation.y = ry; m.scaling.setAll(k); shadows.addShadowCaster(m) }
  prop('inkR', [cyl(1.1, .8, [0, .4, 0], '#5a1216', 12), cyl(.6, .3, [0, .92, 0], '#5a1216', 12), cyl(.7, .12, [0, 1.1, 0], '#d9b13b', 12)], -12.9, -5.4)
  prop('inkB', [cyl(1.1, .8, [0, .4, 0], '#142a57', 12), cyl(.6, .3, [0, .92, 0], '#142a57', 12), cyl(.7, .12, [0, 1.1, 0], '#d9b13b', 12)], 12.9, -5.4)
  prop('ruler', [box(9, .1, .9, [0, .05, 0], '#b98544'), ...[...Array(17)].map((_, i) => box(.04, .11, i % 4 ? .2 : .4, [-4 + i * .5, .055, .3], '#4a2f20'))], -3, 8.6, .05)
  prop('book', [box(3, .5, 4, [0, .25, 0], '#3d5a4a'), box(2.85, .4, 3.9, [.1, .26, 0], '#efe3c6'), box(3, .06, 4, [0, .5, 0], '#3d5a4a')], 13.8, 5.4, -.2)
  prop('lamp', [cyl(2, .2, [0, .1, 0], '#c79a35', 16), cyl(.7, 1.3, [0, .8, 0], '#f6ecd0', 12)], -13.6, 6)

  // ---- threads and pins ----
  const side3 = { W: { x: -.07, z: .27, c: RED }, E: { x: .07, z: -.27, c: BLUE } }
  const vis = { W: Array(ROWS).fill(0), E: Array(ROWS).fill(0) }, tubes = {}, pins = { W: [], E: [] }
  function path(k) {
    const d = side3[k], p = [], v = vis[k], pt = []
    pt.push([v[0] + d.x, hexZ(0) + 1.35])
    for (let r = 0; r < ROWS; r++) pt.push([v[r] + d.x, hexZ(r) + .4], [v[r] + d.x, hexZ(r) - .4])
    pt.push([v[ROWS - 1] + d.x, hexZ(ROWS - 1) - 1.35])
    for (let i = 0; i < pt.length - 1; i++) { const a = pt[i], b = pt[i + 1], n = 6; for (let j = 0; j < n; j++) { const t = j / n, e = t * t * (3 - 2 * t); p.push(new Vector3(a[0] + (b[0] - a[0]) * e, .17 + (i % 2 ? 0 : -.05 * Math.sin(t * Math.PI)), a[1] + (b[1] - a[1]) * t)) } }
    const l = pt.at(-1); p.push(new Vector3(l[0], .17, l[1])); return p
  }
  for (const k of S.SIDES) {
    const m = flat('thread' + k, side3[k].c, .15); m.emissiveColor = Color3.FromHexString(side3[k].c).scale(.22)
    tubes[k] = CreateTube('thread' + k, { path: path(k), radius: .062, tessellation: 7, updatable: true }, scene); tubes[k].material = m; shadows.addShadowCaster(tubes[k])
    const pm = flat('pin' + k, side3[k].c, .7); pm.emissiveColor = Color3.FromHexString(side3[k].c).scale(.18); const brass = flat('brass', '#c9a24a', .5)
    for (let r = 0; r < ROWS; r++) {
      const head = CreateSphere('pin', { diameter: .42, segments: 14 }, scene); head.material = pm
      const stem = CreateCylinder('stem', { diameter: .055, height: .5 }, scene); stem.material = brass; stem.parent = head; stem.position.y = -.3
      shadows.addShadowCaster(head); shadows.addShadowCaster(stem); pins[k].push(head)
    }
  }
  const ring = CreateTorus('ring', { diameter: .66, thickness: .06, tessellation: 24 }, scene); ring.material = flat('ring', '#fff3c4', 0); ring.material.emissiveColor = new Color3(.9, .75, .3); ring.isVisible = false

  const halo = CreateTorus('halo', { diameter: 1.84, thickness: .07, tessellation: 6 }, scene); halo.rotation.y = Math.PI / 6; halo.scaling.y = .3; halo.material = flat('halo', '#3a2008', 0); halo.isVisible = false

  // ---- icons ----
  const iconMat = {}
  function iconMaterial(kind) {
    if (iconMat[kind]) return iconMat[kind]
    const t = new DynamicTexture('i' + kind, 128, scene, true); t.hasAlpha = true; drawIcon(t.getContext(), kind, 128); t.update()
    const m = new StandardMaterial('i' + kind, scene); m.diffuseTexture = t; m.useAlphaFromDiffuseTexture = true; m.disableLighting = true; m.emissiveColor = Color3.White(); m.disableDepthWrite = true; m.backFaceCulling = false
    return iconMat[kind] = m
  }
  let icons = []
  const pool = []
  function icon(kind, x, y, z, size = .74) {
    const p = pool.pop() || CreatePlane('icon', { size: 1 }, scene)
    p.material = iconMaterial(kind); p.position.set(x, y, z); p.scaling.setAll(size); p.billboardMode = Mesh.BILLBOARDMODE_ALL; p.renderingGroupId = 1; p.setEnabled(true); p.base = size; p.y0 = y; icons.push(p); return p
  }

  // ---- keeping the toys in step with the state ----
  const anims = []
  const pop = (m, delay = 0) => { const k = m.scaling.x; m.scaling.setAll(.001); anims.push({ t: -delay, d: .34, f: u => m.scaling.setAll(Math.max(.001, k * (1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2)) ) }) }
  const put = (name, x, z, k = 1, ry = 0) => { const m = proto[name].createInstance(name); m.position.set(x, 0, z); m.scaling.setAll(k); m.rotation.y = ry; shadows.addShadowCaster(m); return m }
  const drop = m => { shadows.removeShadowCaster(m); m.dispose() }
  let landToys = [], hexToys = [], margin = []
  const HOUSE = [[-.42, -.42, .3], [.4, -.45, -.2], [.02, .55, .1]], HOUSE_L = [[-.55, -.4, .3], [.55, -.42, -.2], [.62, .3, .1]]
  const small = l => !['plain', 'woods', 'mountain'].includes(l)
  function setLand(s, names) {
    reset(); place = names; paintPaper(s); landToys.flat().forEach(drop); hexToys.forEach(h => h.list.forEach(drop)); hexToys = s.hex.map(() => ({ key: '', list: [] })); landToys = s.hex.map((h, i) => {
      const [r, c] = S.rc(i), x = hexX(r, c), z = hexZ(r)
      if (h.land === 'woods') return [[-.4, .3], [.05, .5], [.45, .22], [-.05, .05], [-.5, -.25], [.4, -.3]].map(([a, b], n) => put('tree', x + a + (hsh(i * 5 + n) - .5) * .15, z + b, .8 + hsh(i + n) * .45, n))
      if (h.land === 'mountain') return [put('mountain', x, z, 1, hsh(i) * 6)]
      if (small(h.land)) { const m = put(h.land, x, z + .12, .95, (hsh(i) - .5) * .5); return [m] }
      return []
    })
    for (const k of S.SIDES) for (let r = 0; r < ROWS; r++) vis[k][r] = edgeX(r, (k === 'W' ? s.w : s.e)[r])
    dirty = true
  }
  function sync(s, st, animate) {
    s.hex.forEach((h, i) => {
      const fight = st[i] === 'X' && h.land !== 'mountain', key = [h.houses, h.graves, fight ? 1 + Math.min(1, h.heat) : 0, h.common].join()
      const cur = hexToys[i]; if (cur.key === key) return
      const [r, c] = S.rc(i), x = hexX(r, c), z = hexZ(r), old = cur.key.split(',')
      cur.list.forEach(drop); cur.list = []; cur.key = key
      const P = small(h.land) ? HOUSE_L : HOUSE
      const add = (m, fresh, d = 0) => { cur.list.push(m); if (animate && fresh) pop(m, d) }
      for (let n = 0; n < h.houses; n++) add(put('house', x + P[n][0], z + P[n][1], 1, P[n][2]), n >= +old[0], n * .08)
      if (h.graves) add(put('graves', x + .05, z - .62, 1), old[1] !== 'true')
      if (h.common) { add(put('flags', x - .1, z + .45, 1), old[3] !== 'true'); add(put('table', x, z - .3, 1), old[3] !== 'true', .1); add(put('solW', x - .42, z - .28, .9, .5), true, .15); add(put('solE', x + .42, z - .28, .9, -.5), true, .2) }
      else if (fight) { const n = h.heat ? 2 : 1; for (let q = 0; q < n; q++) { add(put('solW', x - .42 - q * .2, z - .25 + q * .33, 1, -.3), true, q * .06); add(put('solE', x + .42 + q * .2, z - .25 + q * .33, 1, .3), true, .04 + q * .06) } }
    })
  }
  // The flag: up the pole when it's raised, and off again if the country falls apart.
  let flag = null
  function setFlag(i, animate) {
    if (flag && flag.i === i) return
    if (flag) { drop(flag.pole); drop(flag.cloth); flag = null }
    if (i < 0) return
    const [r, c] = S.rc(i), x = hexX(r, c) + .1, z = hexZ(r) + .38, pole = put('pole', x, z), cloth = put('cloth', x + .03, z); flag = { i, pole, cloth }
    cloth.position.y = 1.72; cloth.rotation.x = .75
    if (animate) { pop(pole); cloth.position.y = .35; anims.push({ t: -.35, d: 1.1, f: u => { cloth.position.y = .35 + 1.37 * (1 - (1 - u) ** 2) } }) }
  }
  const nap = ms => new Promise(r => setTimeout(r, location.hash === '#test-fast' ? ms * .05 : ms))
  // Let the ending happen on the map first.
  async function celebrate(kind, i, repaint) {
    setIcons([])
    if (kind !== 'crease') {
      repaint()
      for (let r = 0; r < ROWS; r++) { for (const k of S.SIDES) { const p = pins[k][r]; burst(p.position.x, p.position.z, [side3[k].c, '#d9b13b'], 12, 3); p.setEnabled(false) } await nap(150) }
      for (const k of S.SIDES) { const t = tubes[k]; anims.push({ t: 0, d: .8, f: u => { t.position.y = u * 2.5; t.visibility = 1 - u } }) }
      await nap(kind === 'free' ? 700 : 1500)
    }
    if (kind !== 'open' && i >= 0) {
      setFlag(i, kind === 'free'); const [r, c] = S.rc(i); focus = { x: hexX(r, c), z: hexZ(r) - .2, k: .55 }; await nap(900)
      const f = flag; anims.push({ t: 0, d: .7, f: u => { const k = 1 + .55 * Math.sin(u * Math.PI / 2); f.pole.scaling.setAll(k); f.cloth.scaling.setAll(k); f.cloth.position.y = 1.72 * k } })
      for (let q = 0; q < 7; q++) { burst(hexX(r, c) + (hsh(q) - .5) * 6, hexZ(r) + (hsh(q + 9) - .5) * 4, [['#f2b632', '#fff0b8'], ['#b3282d', '#f2b632'], ['#27509b', '#fff0b8']][q % 3], 30, 5); await nap(260) }
    }
    await nap(500)
  }
  function reset() { setFlag(-1); focus = null; for (const k of S.SIDES) { pins[k].forEach(p => p.setEnabled(true)); tubes[k].visibility = 1; tubes[k].position.y = 0 } }
  const markX = side => (side === 'W' ? -1 : 1) * 10.55
  function syncMargin(s, animate) {
    margin.forEach(drop); margin = []
    for (const side of S.SIDES) {
      const d = side === 'W' ? 1 : -1, sv = s.surveyor[side], z = hexZ(sv.row), x = markX(side)
      const m = put('surv' + side, x, z, 1.05), sc = put('scope', x + d * .42, z, 1, side === 'W' ? 0 : Math.PI); margin.push(m, sc)
      const it = s.intent[side]
      if (it.kind === 'garrison') for (let q = 0; q < 3; q++) margin.push(put('sol' + side, x + (q - 1) * .32, hexZ(it.row) + (q % 2 ? .25 : -.1) - (it.row === sv.row ? .45 : 0), 1.1))
      if (it.kind === 'census' && it.row !== sv.row) margin.push(put('surv' + side, x, hexZ(it.row), .85), put('scope', x + d * .4, hexZ(it.row), .85, side === 'W' ? 0 : Math.PI))
      if (animate) margin.forEach(m => m.scaling.x > .01 && pop(m))
    }
  }
  function setIcons(list) { icons.forEach(p => { p.setEnabled(false); pool.push(p) }); icons = []; for (const l of list) { if (l.i !== undefined) { const [r, c] = S.rc(l.i); icon(l.kind, hexX(r, c) + (l.dx || 0), l.y || 1.45, hexZ(r) + .1, l.size) } else icon(l.kind, l.x, l.y, l.z, l.size) } }

  // ---- particles ----
  const dot = new DynamicTexture('dot', 32, scene, false); { const g = dot.getContext(); g.clearRect(0, 0, 32, 32); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill(); dot.update(); dot.hasAlpha = true }
  function burst(x, z, colors, n = 26, power = 3) {
    const p = new ParticleSystem('b', n, scene); p.particleTexture = dot; p.emitter = new Vector3(x, .5, z); p.minEmitBox = p.maxEmitBox = Vector3.Zero()
    const a = Color3.FromHexString(colors[0]), b = Color3.FromHexString(colors[1] || colors[0]); p.color1 = new Color4(a.r, a.g, a.b, 1); p.color2 = new Color4(b.r, b.g, b.b, 1); p.colorDead = new Color4(a.r, a.g, a.b, 0)
    p.blendMode = ParticleSystem.BLENDMODE_STANDARD; p.minSize = .07; p.maxSize = .2; p.minLifeTime = .4; p.maxLifeTime = 1; p.gravity = new Vector3(0, -7, 0); p.direction1 = new Vector3(-1, 1.2, -1); p.direction2 = new Vector3(1, 2.2, 1); p.minEmitPower = power * .5; p.maxEmitPower = power; p.manualEmitCount = n; p.disposeOnStop = false; p.renderingGroupId = 1; p.start(); setTimeout(() => p.dispose(false), 1600)
  }
  const burstAt = (i, colors, n, power) => { const [r, c] = S.rc(i); burst(hexX(r, c), hexZ(r), colors, n, power) }

  // ---- pointer maths ----
  const project = v => { const e = engine, w = e.getRenderWidth(), h = e.getRenderHeight(), k = e.getHardwareScalingLevel(), p = Vector3.Project(v, Matrix.IdentityReadOnly, scene.getTransformMatrix(), new Viewport(0, 0, w, h)); return [p.x * k, p.y * k] }
  function ground(x, y) {
    const ray = scene.createPickingRay(x, y, Matrix.Identity(), cam), d = ray.intersectsPlane(Plane.FromPositionAndNormal(Vector3.Zero(), Vector3.Up())); if (d === null) return null
    return ray.origin.add(ray.direction.scale(d))
  }
  function pinAt(x, y, reach = 30) { let best = null, bd = reach; for (const k of S.SIDES) pins[k].forEach((p, r) => { const [a, b] = project(p.position), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = { side: k, row: r } } }); return best }
  function hexAt(x, y) { const p = ground(x, y); if (!p) return -1; const r = Math.round((ROWS - 1) / 2 - p.z / PITCH); let best = -1, bd = 1; for (let q = r - 1; q <= r + 1; q++) if (q >= 0 && q < ROWS) for (let c = 0; c < COLS; c++) { const d = Math.hypot(hexX(q, c) - p.x, hexZ(q) - p.z); if (d < bd) { bd = d; best = S.id(q, c) } } return best }
  function lineAt(x, y, row) { const p = ground(x, y); return p ? Math.round((p.x - edgeX(row, 0)) / HW) : 0 }

  // ---- loop ----
  let focus = null, zoom = 1, radius = 30
  let dirty = true, goal = null, active = null, shake = 0, mx = 0, my = 0, time = 0, still = false
  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(.05, engine.getDeltaTime() / 1000); time += dt
    if (goal) for (const k of S.SIDES) { let moved = dirty; for (let r = 0; r < ROWS; r++) { const t = edgeX(r, goal[k === 'W' ? 'w' : 'e'][r]), d = t - vis[k][r]; if (Math.abs(d) > .002) { vis[k][r] += d * Math.min(1, dt * 18); moved = true } else vis[k][r] = t } if (moved) CreateTube('', { path: path(k), radius: .062, instance: tubes[k] }) }
    dirty = false
    for (const k of S.SIDES) pins[k].forEach((p, r) => { const on = active && active.side === k && active.row === r, t = on ? 1.35 : 1; p.scaling.setAll(p.scaling.x + (t - p.scaling.x) * Math.min(1, dt * 16)); p.position.set(vis[k][r] + side3[k].x, on ? .68 : .56, hexZ(r) + side3[k].z); if (on) { ring.position.copyFrom(p.position); ring.position.y = .1 } })
    ring.isVisible = !!active
    for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; if (a.t < 0) continue; const u = Math.min(1, a.t / a.d); a.f(u); if (u === 1) anims.splice(i, 1) }
    if (!still) icons.forEach((p, i) => { p.position.y = p.y0 + Math.sin(time * 2.4 + i) * .05 })
    if (flag) { flag.cloth.rotation.y = Math.sin(time * 3.1) * .22; flag.cloth.rotation.z = Math.sin(time * 4.3) * .05 }
    { const u = Math.min(1, dt * 2.6), t = focus || { x: 0, z: -.35, k: 1 }; cam.target.x += (t.x - cam.target.x) * u; cam.target.z += (t.z - cam.target.z) * u; zoom += (t.k - zoom) * u; cam.radius = radius * zoom }
    shake *= .88
    cam.alpha = -Math.PI / 2 - (still ? 0 : mx * .025) + (Math.random() - .5) * shake * .02; cam.beta = .5 + (still ? 0 : my * .018) + (Math.random() - .5) * shake * .02
    lamp.intensity = still ? .85 : .84 + Math.sin(time * 7) * .006 + Math.sin(time * 3.1) * .012
  })
  function fit() { engine.resize(); const a = engine.getRenderWidth() / engine.getRenderHeight(); const w = window.innerWidth; radius = Math.max(29.5, 22.6 / (.565 * a * Math.max(.45, (w - 470) / w))) }
  window.addEventListener('resize', fit); fit()
  // Slow machine? Give up shadow softness first, then a little sharpness.
  let frames = 0, slow = 0, since = performance.now()
  scene.onAfterRenderObservable.add(() => {
    if (++frames < 40) return
    const ms = (performance.now() - since) / frames; frames = 0; since = performance.now()
    if (ms < 32 || ms > 400 || slow > 3) return
    if (slow++ === 0) shadows.filteringQuality = ShadowGenerator.QUALITY_LOW
    else engine.setHardwareScalingLevel(Math.min(1.5, engine.getHardwareScalingLevel() * 1.3))
  })
  if (location.hash === '#test-fast') { engine.setHardwareScalingLevel(3); scene.shadowsEnabled = false; slow = 9 }
  engine.runRenderLoop(() => scene.render())
  scene.executeWhenReady(() => { let n = 0; const o = scene.onAfterRenderObservable.add(() => { if (++n === 3) { scene.onAfterRenderObservable.remove(o); document.querySelector('#boot')?.classList.add('gone') } }) })
  return { engine, scene, setFlag, celebrate, setLand, sync, syncMargin, setIcons, paintMap, burst, burstAt, pinAt, hexAt, lineAt, project, markX,
    setLines: s => { goal = s }, setActive: a => { active = a }, setHover: i => { halo.isVisible = i >= 0; if (i >= 0) { const [r, c] = S.rc(i); halo.position.set(hexX(r, c), .03, hexZ(r)) } }, look: (x, y) => { mx = x; my = y }, shake: n => { shake = n }, still: v => { still = v } }
}
