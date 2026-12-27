// The house as you see it: sprites, light, sound moving through walls. All drawn by LittleJS in WebGL.
import { vec2, Color, drawTile, drawRect, drawRectGradient, drawLine, drawLineList, drawCircle, drawPoly, TileInfo, TextureInfo, textureInfos, ParticleEmitter, setAdditiveBlendMode, cameraShake, PI } from 'littlejsengine'
import { TYPES, TYPE, LODGERS, COLS, ROWS, ROOMS, HOUR } from './data.js'
import * as S from './sim.js'
import * as A from './art.js'
import { pulses, beat } from './audio.js'
const { HX, HY, RW, RH, SHAFT, LOBBY, PX, CELL, roomX, roomY } = A

const V = (x, y) => vec2(x, -y)
const colors = new Map
export const C = (hex, a = 1) => { const k = hex + '|' + (a * 50 | 0); let c = colors.get(k); if (!c) { c = new Color(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), (a * 50 | 0) / 50); colors.set(k, c) } return c }
let sheetTex, sceneTex, skyTex, skyTile, streetTile, roomTex, wallTex, tiles = {}, roomTiles = [], sceneTile, wallTile
export const actors = new Map            // id -> where they are on screen
const lit = Array(ROOMS).fill(0), beatOf = {}, shots = [], pops = []
let car = null, emitters = {}, rainFx = null
export const shaftX = SHAFT.x + SHAFT.w / 2
export const floorY = f => f < 0 ? LOBBY.y + LOBBY.h - 14 : HY + (ROWS - 1 - f) * RH + RH - 14
export const standAt = r => ({ x: roomX(r) + 114, y: roomY(r) + RH - 13 })
export const doorSpot = i => ({ x: HX + 104 + i * 86, y: floorY(-1) })
let now = null                           // the night being drawn, so sound can end at a pillow or a pair of ears
const heart = r => { const l = now && S.at(now, r); return l?.asleep && l.id != 'echo' ? { x: roomX(r) + 56, y: roomY(r) + 78 } : { x: roomX(r) + 112, y: roomY(r) + 66 } }

const tex = c => { const t = new TextureInfo(c, true, false, false); return t }
export function initView() {
  sheetTex = tex(A.buildSheet())
  for (const k in A.sheet) { const q = A.sheet[k]; tiles[k] = new TileInfo(vec2(q.x, q.y), vec2(q.s, q.s), sheetTex) }
}
export const sheetImage = () => sheetTex.image
export function newHouse(s) {
  const k = A.paintSky(s), a = A.paintScene(s), b = A.paintRooms(s), c = A.paintWalls(s)
  if (!sceneTex) {
    const st = A.paintStreet(); streetTile = new TileInfo(vec2(), vec2(st.width, st.height), tex(st)); skyTex = tex(k); skyTile = new TileInfo(vec2(), vec2(k.width, k.height), skyTex); sceneTex = tex(a); roomTex = tex(b); wallTex = tex(c)
    sceneTile = new TileInfo(vec2(), vec2(a.width, a.height), sceneTex); wallTile = new TileInfo(vec2(), vec2(c.width, c.height), wallTex)
    for (let i = 0; i < ROOMS * 2; i++) roomTiles.push(new TileInfo(vec2((i % 4) * RW * PX, (i / 4 | 0) * RH * PX), vec2(RW * PX, RH * PX), roomTex))
  } else { skyTex.updateData(k); sceneTex.updateData(a); roomTex.updateData(b); wallTex.updateData(c) }
  actors.clear(); shots.length = pops.length = 0; lit.fill(0); car = null
}
export const spr = (name, x, y, size = CELL, color, angle = 0, mirror = false, add) => tiles[name] && drawTile(V(x, y), vec2(size), tiles[name], color, angle, mirror, add)
const rect = (x, y, w, h, c) => drawRect(V(x + w / 2, y + h / 2), vec2(w, h), c)
const line = (a, b, w, c) => drawLine(V(a.x, a.y), V(b.x, b.y), w, c)

// a noise's way through the house, as points
function wayTo(s, x, l) {
  if (x.rooms) { // from outside: it comes in from the edge it touches
    const h = heart(l.room), row = x.rooms.every(r => S.rowOf(r) == S.rowOf(x.rooms[0]))
    return row ? [{ x: h.x, y: S.rowOf(l.room) == 0 ? LOBBY.y + 60 : HY - 24 }, h] : [{ x: S.colOf(l.room) ? h.x : HX - 30, y: S.colOf(l.room) ? HY - 24 : h.y }, h]
  }
  if (l.room == x.room) { const h = heart(l.room), f = s.fixtures.find(f => f.room == l.room); return [{ x: h.x + (f ? 36 : 0), y: h.y + 8 }, h] }
  const p = S.pathTo(x.rc, l.room), pts = [heart(x.room)]
  for (let i = 1; i < p.length; i++) {
    if (p[i].how == 'pipe') { const k = s.pipes.findIndex(q => q.a == p[i].room && q.b == p[i - 1].room || q.b == p[i].room && q.a == p[i - 1].room); let r = A.pipeRoute(s.pipes[k], k); if (s.pipes[k].b == p[i - 1].room) r = [...r].reverse(); pts.push(...r) }
    pts.push(heart(p[i].room))
  }
  if (p.length < 2) pts.push(heart(l.room)) // sweethearts hear each other straight through
  return pts
}
const along = (pts, k) => { let L = 0; const d = pts.slice(1).map((p, i) => { const q = Math.hypot(p.x - pts[i].x, p.y - pts[i].y); L += q; return q }); let t = k * L; for (let i = 0; i < d.length; i++) { if (t <= d[i] || i == d.length - 1) { const f = d[i] ? Math.min(1, t / d[i]) : 0; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f } } t -= d[i] } return pts[0] }
const shift = (pts, type) => { const o = (TYPES.indexOf(type) - 1.5) * 7; return pts.map(p => ({ x: p.x + o * .6, y: p.y + o })) }
export function wayBetween(s, x, l) { return shift(wayTo(s, x, l), x.type) }

export function updateView(s, dt, moving) {
  now = s
  const t = performance.now() / 1000
  // the notes being played make people move and send sound on its way
  while (pulses.length && pulses[0].at <= t) {
    const p = pulses.shift(), x = (s.sources || []).find(q => q.key == p.key)
    if (!x || t - p.at > .5) continue
    if (!beatOf[p.key] || t - beatOf[p.key] > .1) beatOf[p.key] = t
    if (moving && t - (sentAt[p.key] || 0) > .42) {
      sentAt[p.key] = t
      for (const l of s.lodgers) { const h = l.hears?.find(h => h.key == p.key); if (h && l.room != null) shots.push({ key: p.key, to: l.id, type: x.type, op: h.op, pts: wayBetween(s, x, l), k: 0 }) }
    }
  }
  for (const q of shots) q.k += dt / (.28 + .16 * q.pts.length)
  for (let i = shots.length; i--;) if (shots[i].k >= 1) shots.splice(i, 1)
  for (const p of pops) p.t += dt
  for (let i = pops.length; i--;) if (pops[i].t > pops[i].life) pops.splice(i, 1)
  for (let r = 0; r < ROOMS; r++) { const l = S.at(s, r), want = l && !l.asleep && l.id != 'echo' ? 1 : 0; lit[r] += (want - lit[r]) * .08 }
  // lift car and whoever is in it
  const tr = s.trips[0]
  if (car == null) car = floorY(s.liftAt ?? -1)
  for (const l of s.lodgers) {
    let a = actors.get(l.id)
    const T = tr && tr.id == l.id && tr.plan ? tr : null
    if (T) {
      const p = T.plan, from = T.from < 0 ? doorSpot(0) : standAt(T.from), to = standAt(T.to), ya = floorY(S.roomFloor(T.from)), yb = floorY(S.roomFloor(T.to)); let x, y, walk = 0
      if (T.t < p.w1) { x = from.x + (shaftX - from.x) * T.t / p.w1; y = ya; walk = 1 } else if (T.t < p.a) { x = shaftX; y = ya }
      else if (T.t < p.a + p.ride) { x = shaftX; y = ya + (yb - ya) * (T.t - p.a) / p.ride } else { const k = Math.max(0, (T.t - p.a - p.ride - .5) / p.w2); x = shaftX + (to.x - shaftX) * k; y = yb; walk = k > 0 ? 1 : 0 }
      actors.set(l.id, { x, y, walk, away: 1, left: x > (a?.x ?? x) ? 0 : 1 })
      const call = floorY(T.liftFrom ?? -1)
      car = T.t < p.a - .5 ? call + (ya - call) * Math.min(1, T.t / Math.max(.01, p.a - .5)) : T.t < p.a ? ya : T.t < p.a + p.ride ? y : yb
      continue
    }
    const h = l.room != null ? standAt(l.room) : doorSpot(0)
    if (!a || Math.abs(a.y - h.y) > 4 && l.room != null) a = { x: h.x, y: h.y }
    const d = h.x - a.x, stepX = Math.sign(d) * Math.min(Math.abs(d), 130 * dt)
    actors.set(l.id, { x: a.x + stepX, y: h.y, walk: Math.abs(d) > 1 ? 1 : 0, left: d < 0 ? 1 : 0 })
  }
  for (const id of actors.keys()) if (!s.lodgers.some(l => l.id == id)) actors.delete(id)
  // weather and smoke
  const rain = s.events.find(e => S.eventOn(s, e) && (e.id == 'rain' || e.id == 'hail'))
  if (!!rain != !!rainFx) {
    if (rain) rainFx = new ParticleEmitter(V(430, 40), PI, vec2(960, 4), 0, rain.id == 'rain' ? 150 : 70, .04, undefined, C('#a9cdf5', .7), C('#d6e8ff', .6), C('#a9cdf5', .3), C('#a9cdf5', .2), .34, 2.4, 2.4, rain.id == 'rain' ? 6 : 8, 0, 1, 1, 0, .05, .1, .3, false, false, true, 1)
    else { rainFx.destroy(); rainFx = null }
  }
  if (!emitters.smoke) emitters.smoke = new ParticleEmitter(V(HX + 2.5 * RW, 50), 0, 6, 0, 1.5, .3, tiles.puff, C('#8f9ab8', .34), C('#8f9ab8', .24), C('#8f9ab8', 0), C('#8f9ab8', 0), 4, 12, 46, .22, .004, 1, 1, 0, PI, .4, .3, false, false, true, 0)
}
const sentAt = {}
export function clearWeather() { rainFx?.destroy(); rainFx = null }
export const bobOf = key => Math.max(0, 1 - (performance.now() / 1000 - (beatOf[key] || 0)) / .22)
export function pop(room, name, color, life = 1.1, dx = 0) { const h = heart(room); pops.push({ x: h.x + dx, y: h.y - 34, name, color, life, t: 0 }) }
export function burst(room, color, n = 26) {
  const h = heart(room)
  new ParticleEmitter(V(h.x, h.y), 0, 30, .12, n / .12, PI, tiles.dot, C(color), C('#fff6dc'), C(color, 0), C(color, 0), .8, 7, 1, 2.2, 0, .94, 1, -.03, PI, .2, .4, false, false, true, 5)
}
export function shake(k = .2) { cameraShake(k * 8) }

function lodger(s, l, a, app) {
  const t = performance.now() / 1000, making = (s.sources || []).find(x => x.key == l.id), locked = s.groove.includes(l.id), bob = making ? bobOf(l.id) : 0
  if (l.asleep && !a.walk && l.id != 'echo') {
    const bx = roomX(l.room) + 16, by = roomY(l.room) + RH - 26 + (Math.sin(t * 1.8 + l.id.length) > .6 ? 0 : .8)
    if (locked) spr('glow', bx + 40, by - 14, 130, C('#ffd451', .5))
    spr(l.id + 'bed', bx - 14 + 60, by - 80 + 60 - bob * 1.6, CELL, C(app.hot == l.id ? '#ffffff' : '#c4ccf0'))
    if (Math.abs(a.x - standAt(l.room).x) > 6) return
    for (let i = 0; i < 2; i++) { const k = (t * .4 + i * .5 + l.id.length * .13) % 1; spr('z', bx + 34 + k * 22, by - 36 - k * 34, 11 + k * 11, C('#dfe8ff', (1 - k) * .9), Math.sin(k * 6) * .25) }
    if (making && l.id == 'oakes') { const k = bob; spr('puff', bx + 34, by - 26, 10 + 26 * (1 - k), C('#dfe8ff', k * .6)) }
    return
  }
  const annoyed = l.net > 0 && !a.away, act = making && !a.away && !a.walk && (bob > .02 || l.id == 'cogg' || locked || Math.sin(t * 2 + l.id.length) > -.5)
  const pose = act ? 'act' : annoyed && l.id != 'echo' && l.id != 'dot' ? 'cross' : 'stand'
  let x = a.x, y = a.y - bob * (locked ? 7 : 4), ang = a.walk ? Math.sin(t * 13) * .06 : locked ? Math.sin(beat() * PI) * .06 : 0
  if (l.id == 'echo') y += Math.sin(t * 2) * 4 - 6
  if (a.walk) y -= Math.abs(Math.sin(t * 13)) * 3
  if (l.temper >= S.TUNE.bangAt && !locked && !a.away) x += Math.sin(t * 50) * Math.min(2.2, (l.temper - 45) / 18)
  if (locked) spr('glow', x, a.y - 44, 150, C('#ffd451', .34 + bob * .3))
  if (a.away) spr('case', x + (a.left ? -20 : 20), a.y - 52, CELL)
  spr(l.id + pose, x, y - 52, CELL, undefined, ang, false, l.temper > 70 && !locked ? C('#ff2a1a', .12 + .1 * Math.sin(t * 9)) : undefined)
}
export function renderHouse(s, app) {
  const t = performance.now() / 1000
  drawTile(V(640, 360), vec2(1280, 720), skyTile)
  if (s.t > 380) { const k = (s.t - 380) / 100; drawRectGradient(V(640, 360), vec2(1280, 720), C('#5a6fb0', k * .2), C('#ffa06b', k * .5)) } // morning comes
  const E = A.STREET, end = s.over == 'hush' || s.over == 'chorus' ? app.endT : 0, sun = s.over == 'hush' ? Math.min(1, end / 4.6) : 0
  if (sun) { // the sun comes up over a sleeping house
    const e = sun * sun * (3 - 2 * sun), y = 470 - 300 * e
    drawRectGradient(V(640, 360), vec2(1280, 720), C('#7fb4dc', e * .85), C('#ffc48a', e * .9))
    setAdditiveBlendMode(true); spr('glow', 1060, y, 620, C('#ffb45e', .5 * e)); setAdditiveBlendMode(false)
    drawCircle(V(1060, y), 92, C('#ffe9ad'))
  }
  if (end) drawTile(V(E.x + E.w / 2, E.y + E.h / 2), vec2(E.w, E.h), streetTile, new Color(1, 1, 1, Math.min(1, end / .5)), 0, false, new Color(sun * .16, sun * .09, sun * .02, 0))
  if (s.over == 'chorus') street(end, t)
  drawTile(V(640, 360), vec2(1280, 720), sceneTile)
  for (let r = 0; r < ROOMS; r++) {
    const x = roomX(r) + RW / 2, y = roomY(r) + RH / 2, sz = vec2(RW, RH)
    drawTile(V(x, y), sz, roomTiles[r]); if (lit[r] > .02) drawTile(V(x, y), sz, roomTiles[r + 12], new Color(1, 1, 1, lit[r]))
  }
  // outside noise washes over the rooms it reaches
  for (const e of s.events) if (S.eventOn(s, e)) { const i = S.evInfo(e); for (const r of i.rooms) rect(roomX(r), roomY(r), RW, RH, C(TYPE[i.type].color, .1 + .05 * Math.sin(t * 5 + r))) }
  // where you may put somebody
  if (app.carry) for (let r = 0; r < ROOMS; r++) if (S.canPlace(s, app.carry, r)) rect(roomX(r), roomY(r), RW, RH, C('#fff2c8', app.over == r ? .26 : S.at(s, r) ? .05 : .12))
  // lift
  line({ x: shaftX, y: HY + 14 }, { x: shaftX, y: car - 88 }, 2.5, C('#7d7090'))
  rect(SHAFT.x + 8, car - 88, SHAFT.w - 16, 92, C('#c99a4a')); rect(SHAFT.x + 12, car - 84, SHAFT.w - 24, 82, C('#6b4a3a')); rect(SHAFT.x + 8, car + 1, SHAFT.w - 16, 5, C('#e9b949'))
  if (sun) for (let r = 0; r < ROOMS; r++) { const x = roomX(r) + 89, y = roomY(r) + 52; rect(x - 12, y - 18, 24, 36, C('#ffd9a0', sun * .8)); line({ x, y: y - 18 }, { x, y: y + 18 }, 2, C('#a98d74', sun)); line({ x: x - 12, y: y + 2 }, { x: x + 12, y: y + 2 }, 2, C('#a98d74', sun)); setAdditiveBlendMode(true); spr('glow', x, y + 10, 190, C('#ffb266', sun * .34)); setAdditiveBlendMode(false) }
  if (!end) links(s, app)
  // everybody
  for (const l of s.lodgers) if (l.id == 'cogg' && l.room != null) spr('machine', roomX(l.room) + 150, roomY(l.room) + RH - 13 - 52 - bobOf('cogg') * 2, CELL)
  if (s.door) s.door.ids.forEach((id, i) => { if (app.carry == id && app.dragging) return; const d = doorSpot(i); spr('case', d.x + 26, d.y - 52, CELL * .9); spr(id + 'stand', d.x, d.y - 52 - Math.abs(Math.sin(t * 2.4 + i * 2)) * 2.5, CELL) })
  for (const l of s.lodgers) { const a = actors.get(l.id); if (a && !(l.room == null && !a.away)) lodger(s, l, a, app) }
  for (const l of s.lodgers) if (l.room == null && !actors.get(l.id)?.away) { const n = s.trips.findIndex(q => q.id == l.id); spr(l.id + 'stand', shaftX - 60 - n * 52, floorY(-1) - 52, CELL) }
  drawTile(V(434, 360), vec2(868, 720), wallTile)
  // people walking pass in front of the walls
  // pipes
  s.pipes.forEach((p, i) => {
    const pts = A.pipeRoute(p, i).map(q => V(q.x, q.y)), hot = app.valve == i
    drawLineList(pts, 11, C(A.INK)); drawLineList(pts, 7, C(p.open ? '#f0b04a' : '#7d6a6a')); drawLineList(pts, 2, C(p.open ? '#ffe9a8' : '#a89494'))
    for (const q of [pts[0], pts[pts.length - 1]]) { drawCircle(q, 19, C(A.INK)); drawCircle(q, 14, C(p.open ? '#f0b04a' : '#7d6a6a')); drawCircle(q, 7, C('#1d1430')) }
    const v = valvePos(p, i); spr('wheel', v.x, v.y, hot ? 44 : 38, C(p.open ? '#ffd451' : hot ? '#ffffff' : '#c9b9b9'), p.open ? t * .5 : 0)
  })
  if (!end) sound(s, app, t)
  if (s.over == 'chorus') for (let i = 0; i < 26; i++) { // the tune gets out of the house
    const k = (end * .22 + i * .381) % 1, up = end - i * .12; if (up < 0) continue
    const x = i % 2 ? HX + 40 + (i * 137) % 700 : E.x + 30 + (i * 89) % 380, ty = TYPES[i % 4]; spr('i_' + ty, x + Math.sin(t * 2 + i) * 14, 560 - k * 520, 20, C(TYPE[ty].color, Math.sin(k * PI) * .9))
  }
  for (const p of pops) { const k = p.t / p.life; spr(p.name, p.x, p.y - 26 * Math.sin(Math.min(1, k * 1.6) * PI / 2), 24 + 10 * Math.sin(Math.min(1, k * 4) * PI), C(p.color, Math.min(1, (1 - k) * 2))) }
  if (app.kb != null) { const [x, y, w, h] = app.kb >= 0 ? [roomX(app.kb), roomY(app.kb), RW, RH] : [doorSpot(-1 - app.kb).x - 38, LOBBY.y + 30, 80, 108]; outline(x + 5, y + 5, w - 10, h - 10, 3, C('#fff6dc', .6 + .4 * Math.sin(t * 6))) }
}
export function outline(x, y, w, h, k, c) { rect(x, y, w, k, c); rect(x, y + h - k, w, k, c); rect(x, y + k, k, h - 2 * k, c); rect(x + w - k, y + k, k, h - 2 * k, c) }
export function valvePos(p, i) { const r = A.pipeRoute(p, i); let best = null; for (let k = 1; k < r.length; k++) { const L = Math.hypot(r[k].x - r[k - 1].x, r[k].y - r[k - 1].y); if (!best || L > best.L) best = { L, x: (r[k].x + r[k - 1].x) / 2, y: (r[k].y + r[k - 1].y) / 2 } } return best }

function thread(pts, color, w, alpha, op, t) { // hated noise is drawn as a zigzag, the rest smooth
  if (op < 0) { const z = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.round(L / 9)), nx = -(b.y - a.y) / (L || 1), ny = (b.x - a.x) / (L || 1); for (let k = 0; k <= n; k++) { const f = k / n, o = k % 2 ? 4 : -4; z.push(V(a.x + (b.x - a.x) * f + nx * o, a.y + (b.y - a.y) * f + ny * o)) } } drawLineList(z, w + 3, C(A.INK, alpha * .6)); drawLineList(z, w, C(color, alpha)) }
  else { const z = pts.map(p => V(p.x, p.y)); drawLineList(z, w + 3, C(A.INK, alpha * .5)); drawLineList(z, w, C(color, alpha)) }
}
function arrow(pts, color, a) { // which way it is going
  const p = along(pts, .62), q = along(pts, .68), L = Math.hypot(q.x - p.x, q.y - p.y); if (L < 1) return
  const ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, tri = k => [V(p.x + ux * 9 * k, p.y + uy * 9 * k), V(p.x - ux * 6 * k - uy * 8 * k, p.y - uy * 6 * k + ux * 8 * k), V(p.x - ux * 6 * k + uy * 8 * k, p.y - uy * 6 * k - ux * 8 * k)]
  drawPoly(tri(1.35), C(A.INK, a)); drawPoly(tri(.95), C(color, a))
}
// everybody across the way throws a window open and leans out to listen
function street(end, t) {
  A.STREET.windows.forEach((w, i) => {
    const k = Math.min(1, Math.max(0, (end - .35 - (i * 7 % A.STREET.windows.length) * .085) / .3)); if (!k) return
    rect(w.x - 12, w.y - 18, 24, 36, C('#ffdc8c', k)); for (const d of [-1, 1]) rect(w.x + d * (13 + 4 * k) - 4 * k, w.y - 19, 8 * k, 38, C('#8a6f9c'))
    if (i % 5 != 4) { const y = w.y + 9 - 7 * k - Math.abs(Math.sin(beat() * PI / 2 + i)) * 4, x = w.x + Math.sin(beat() * PI / 2 + i) * 1.6; drawCircle(V(x, y + 14), 19, C(['#b8506a', '#3f8f86', '#5a6cb8', '#c98a3a'][i % 4], k)); drawCircle(V(x, y), 13, C(['#f0c3a5', '#c98d63', '#8a5a3c', '#e0a988'][i * 3 % 4], k)); drawCircle(V(x, y - 5), 11, C(['#3a2430', '#d9d3e6', '#6b3f2a'][i % 3], k)); drawCircle(V(x, y + 1), 10, C(['#f0c3a5', '#c98d63', '#8a5a3c', '#e0a988'][i * 3 % 4], k)) }
    rect(w.x - 15, w.y + 18, 30, 5, C('#8d83b5'))
    setAdditiveBlendMode(true); spr('glow', w.x, w.y, 92, C('#ffb84f', .3 * k)); setAdditiveBlendMode(false)
  })
}
// The Song's links: thin gold, behind the people. Point at somebody and only theirs are drawn, in color, by sound()
function links(s, app) {
  if (!(s.songOn || s.ready) || app.focus) return
  const src = new Map((s.sources || []).map(x => [x.key, x]))
  for (const [a, b] of s.best.edges) { const x = src.get(a), l = S.get(s, b); if (x && l?.room != null) thread(wayBetween(s, x, l), '#ffd451', 2, s.songOn ? .3 + .1 * Math.sin(beat() * PI * 2) : .4, 0) }
}
function sound(s, app, t) {
  const f = app.focus, src = new Map((s.sources || []).map(x => [x.key, x]))
  for (const l of s.lodgers) if (l.room != null) for (const h of l.hears || []) {
    const x = src.get(h.key); if (!x) continue
    const mine = f && (l.id == f || h.key == f || h.by == f)
    if (f && !mine) continue
    const linked = s.songOn && s.groove.includes(l.id) && s.best.keys.includes(h.key)
    if (linked && !mine) continue
    const a = mine ? .95 : h.op < 0 ? .5 : h.op > 0 && app.paused ? .32 : h.op > 0 ? .16 : 0
    if (a) { const w = wayBetween(s, x, l); thread(w, TYPE[h.type].color, mine ? 4 : 2.5, a, h.op, t); if (mine || h.op < 0) arrow(w, TYPE[h.type].color, mine ? 1 : .7) }
  }
  setAdditiveBlendMode(true)
  const quiet = s.songOn && !f ? .5 : 1 // so the faces show
  for (const q of shots) { if (f && q.to != f && q.key != f) continue; const p = along(q.pts, q.k), a = quiet * (q.op || q.key == f ? .95 : .4) * Math.min(1, (1 - q.k) * 4); spr('glow', p.x, p.y, 34, C(TYPE[q.type].color, a)) }
  setAdditiveBlendMode(false)
  for (const q of shots) { if (f && q.to != f && q.key != f || !q.op && q.key != f || quiet < 1 && q.op > 0) continue; const p = along(q.pts, q.k); spr('i_' + q.type, p.x, p.y, 17, C(TYPE[q.type].color, Math.min(1, (1 - q.k) * 4))) }
}
