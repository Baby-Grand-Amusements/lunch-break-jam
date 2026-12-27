import * as Phaser from 'phaser'
import { COLS, ROWS } from '../sim/data.js'
import { C, TW, TH, HP, S } from './textures.js'
export const OX = 24, OY = 180
export const colX = c => OX + c * TW + TW / 2
const N = COLS * ROWS

// The tidal flat. It draws whatever state and water it's given and knows nothing about turns.
export class Board {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.level = 0; this.items = []; this.streams = null; this.routes = []
    this.tiles = Array.from({ length: N }, (_, i) => {
      const r = Math.floor(i / COLS), x = OX + (i % COLS) * TW, d = r * 10
      return {
        r, x, ground: scene.add.image(x, 0, 'g00').setOrigin(0).setScale(1 / S).setDepth(d),
        wall: scene.add.image(x, 0, 'wall').setOrigin(0).setScale(1 / S).setDepth(d + 1).setVisible(false),
        b: scene.add.image(x + TW / 2, 0, 'b_cottage').setOrigin(.5, 1).setScale(1 / S).setDepth(d + 5).setVisible(false),
        glow: scene.add.image(x + TW / 2, 0, 'l_cottage').setOrigin(.5, 1).setScale(1 / S).setBlendMode('ADD').setVisible(false),
        water: scene.add.tileSprite(x, 0, TW, TH, 'water').setOrigin(0).setTileScale(.5).setDepth(d + 6).setAlpha(0),
        folk: scene.add.container(x + TW / 2, 0).setDepth(d + 8), key: '',
      }
    })
    this.sea = scene.add.tileSprite(0, OY + ROWS * TH, OX + COLS * TW + 24, 260, 'water').setOrigin(0).setTileScale(.5).setDepth(70).setTint(0x7fb8bb)
    // The tide's front edge, so a forecast flood reads as reaching all the way to the sea.
    this.front = scene.add.tileSprite(OX, OY + ROWS * TH, COLS * TW, 4, 'water').setOrigin(0).setTileScale(.5).setDepth(69).setAlpha(.6).setVisible(false)
    this.foam = scene.add.graphics().setDepth(71)
    this.g = scene.add.graphics().setDepth(80)
  }
  top(i, s = this.s) { const t = s.tiles[i]; return OY + Math.floor(i / COLS) * TH - (t.h + (t.wall ? 2 : 0)) * HP }
  // Centre of a tile's surface: on the water if it's covered, on the ground otherwise.
  at(i, w) {
    if (i < 0) return { x: colX(-1 - i), y: OY + ROWS * TH + 26 }
    const y = w?.wet[i] ? OY + Math.floor(i / COLS) * TH - (w.level - .35) * HP : this.top(i)
    return { x: OX + (i % COLS) * TW + TW / 2, y: y + TH * .5 }
  }
  pick(x, y, s = this.s) {
    if (!this.s || x < OX || x >= OX + COLS * TW) return -1
    const c = Math.floor((x - OX) / TW)
    for (let r = ROWS - 1; r >= 0; r--) { const i = r * COLS + c, t = this.top(i, s); if (y >= t && y < t + TH + (r === ROWS - 1 ? 14 : 0)) return i }
    return -1
  }
  setState(s) {
    this.s = s
    s.tiles.forEach((t, i) => {
      const v = this.tiles[i], y = OY + v.r * TH
      const ahead = s.tiles[i + COLS], drop = t.h - (ahead ? ahead.h : 0)   // only draw as much cliff as shows
      v.ground.setTexture(`g${t.h}${(i * 7) % 3}`).setY(y - t.h * HP).setCrop(0, 0, TW * S, (TH + Math.max(1, drop * HP + 1)) * S)
      v.wall.setVisible(t.wall).setY(y - (t.h + 2) * HP)
      v.b.setVisible(!!t.b); if (t.b) v.b.setTexture('b_' + t.b.type).setY(y - t.h * HP + TH - 3)
      this.dress(i, null); v.folk.setY(y - t.h * HP + TH - 8)
      this.folk(i, t.b?.town || 0, t.b?.sea || 0)
    })
  }
  // A drowned building is drawn above the water with a pale rim, and lit from inside if anyone lives there.
  dress(i, w) {
    const v = this.tiles[i], t = this.s.tiles[i], d = v.r * 10; if (!t.b) { v.glow.setVisible(false); return }
    const wet = !!w?.wet[i], up = v.r === ROWS - 1 ? 72 : d + 17, j = i + COLS, over = wet && j < N && !w.wet[j] ? Math.max(0, (w.eh[j] - t.h) * HP - 3) : 0
    v.b.setTexture((wet ? 'w_' : 'b_') + t.b.type).setDepth(wet ? up : d + 5).setCrop(0, 0, 84 * S, (84 - over) * S)
    v.folk.setDepth(wet ? up + 1.5 : d + 8)
    v.glow.setTexture('l_' + t.b.type).setY(v.b.y).setDepth(wet ? up + 1 : d + 6).setVisible(wet && t.b.type === 'cottage' && v.key !== '0,0').setAlpha(1)
  }
  folk(i, town, sea) {
    const v = this.tiles[i], key = town + ',' + sea
    if (v.key === key) return
    v.key = key; v.folk.removeAll(true); if (v.glow.visible || v.b.texture.key === 'w_cottage') v.glow.setVisible(town + sea > 0)
    const n = town + sea, gap = Math.min(13, 78 / Math.max(1, n))
    for (let k = 0; k < n; k++) v.folk.add(this.scene.add.image((k - (n - 1) / 2) * gap, 0, k < town ? 'p_town' : 'p_sea').setScale(.44))
  }
  // Folk stand on the ground, or bob at the surface where the row in front can't hide them.
  folkY(i, w) { const v = this.tiles[i]; return w?.wet[i] ? this.waterY(v, w.level) + TH - 10 : OY + v.r * TH - this.s.tiles[i].h * HP + TH - 8 }
  waterY(v, level) { return OY + v.r * TH - (level - .35) * HP }
  // Shows where a tide would reach, without wetting anything.
  forecast(w) {
    this.streams = w
    this.front.setVisible(!!w); if (w) { const h = (w.level - .35) * HP; this.front.setY(OY + ROWS * TH - h).setSize(COLS * TW, h) }
    this.tiles.forEach((v, i) => { this.dress(i, w); v.folk.setY(this.folkY(i, w)); this.scene.tweens.killTweensOf(v.water); const on = w?.wet[i]; v.water.setAlpha(on ? Math.min(.72, .36 + (w.level - this.s.tiles[i].h) * .07) : 0); if (on) v.water.setY(this.waterY(v, w.level)) })
  }
  flood(w, speed) {
    this.streams = w
    const last = Math.max(1, ...w.order.map(i => w.cost[i]))
    this.scene.tweens.add({ targets: this.sea, y: OY + ROWS * TH - (w.level - .35) * HP, duration: 1100 / speed, ease: 'Sine.Out' })
    this.tiles.forEach((v, i) => {
      v.water.setAlpha(0); if (!w.wet[i]) return
      this.scene.time.delayedCall((w.cost[i] / last * 950 + 190) / speed, () => this.dress(i, w))
      this.scene.tweens.add({ targets: v.folk, y: this.folkY(i, w), delay: w.cost[i] / last * 950 / speed, duration: 380 / speed })
      const y = this.waterY(v, w.level), deep = w.level - this.s.tiles[i].h
      v.water.setY(y + 12)
      this.scene.tweens.add({ targets: v.water, alpha: Math.min(.8, .52 + deep * .06), y, delay: w.cost[i] / last * 950 / speed, duration: 380 / speed, ease: 'Sine.Out' })
    })
    return 1400 / speed
  }
  ebb(w, speed) {
    this.scene.tweens.add({ targets: this.sea, y: OY + ROWS * TH, duration: 900 / speed, ease: 'Sine.InOut' })
    const last = Math.max(1, ...w.order.map(i => w.cost[i]))
    for (const i of w.order) this.dress(i, null), this.scene.tweens.add({ targets: this.tiles[i].folk, y: this.folkY(i, null), duration: 420 / speed }), this.scene.tweens.add({ targets: this.tiles[i].water, alpha: 0, delay: (1 - w.cost[i] / last) * 500 / speed, duration: 420 / speed })
    return 950 / speed
  }
  update(dt, planning) {
    this.t += dt
    const T = this.t / 1000, g = this.g
    for (const v of this.tiles) if (v.water.alpha > 0) { v.water.tilePositionX = v.x * 1 + T * 7; v.water.tilePositionY = v.r * TH + Math.sin(T * .8) * 4 }
    this.sea.tilePositionX = this.front.tilePositionX = T * 9; this.sea.tilePositionY = Math.sin(T * .7) * 6
    this.foam.clear().lineStyle(3, C.foam, .75).beginPath()
    for (let x = 0; x <= OX + COLS * TW + 24; x += 12) { const y = this.sea.y + Math.sin(x * .045 + T * 1.7) * 2.6 + 1; x ? this.foam.lineTo(x, y) : this.foam.moveTo(x, y) }
    this.foam.strokePath()
    g.clear()
    const w = this.streams
    if (w) for (const i of w.order) {
      const p = w.parent[i], a = p >= 0 ? this.at(p, w) : { x: this.at(i, w).x, y: this.sea.y + 8 }, b = this.at(i, w)
      const main = p < 0 || w.next[p] === i, rip = w.rip[i], f = w.flow[i]
      this.dashes(a, b, rip ? C.red : C.foam, rip ? .95 : main ? .75 : .3, 1.4 + Math.sqrt(f) * 1.25, T * (rip ? 60 : 16 + f * 3))
    }
    for (const r of this.routes) this.route(r, T)
  }
  dashes(a, b, color, alpha, width, off) {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, step = 18, on = 11
    this.g.lineStyle(width, color, alpha)
    for (let d = (off % step) - step; d < len; d += step) { const s = Math.max(0, d), e = Math.min(len, d + on); if (e > s) this.g.lineBetween(a.x + ux * s, a.y + uy * s, a.x + ux * e, a.y + uy * e) }
  }
  route(r, T) {
    const g = this.g, pts = r.pts
    g.lineStyle(r.width || 4, r.color, .9)
    for (let k = 1; k < pts.length; k++) g.lineBetween(pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y)
    const e = pts.at(-1); if (r.end) g.lineStyle(3, r.color, 1).strokeCircle(e.x, e.y, 9 + Math.sin(T * 5) * 1.5); else g.lineBetween(e.x - 5, e.y - 5, e.x + 5, e.y + 5).lineBetween(e.x + 5, e.y - 5, e.x - 5, e.y + 5)
  }
}
