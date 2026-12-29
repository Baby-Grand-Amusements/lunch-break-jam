import * as Phaser from 'phaser'
import { W, H, R, zoom, text, button, panel, icon } from '../ui.js'
import { C, TW, TH, S as TS } from '../gfx/textures.js'
import { Board, OX, OY, colX } from '../gfx/board.js'
import * as S from '../sim/sim.js'
import { B, COLS, ROWS, TIDES, COST, SPRING_RIP, UNLOCKS, OMENS } from '../sim/data.js'
import { SHORES } from '../sim/map.js'
import { save, store } from '../save.js'
import { initAudio, sfx, toggleMute } from '../audio.js'
import { scores } from '../scores.js'

const PX = 876, PW = 388, CH = 128
const plural = (n, w) => `${n} ${w}`

// One building card, both jobs always on show. Used in the hand and as the pop-up on the board.
class Card {
  constructor(scene, x, y) {
    this.scene = scene; this.c = scene.add.container(x, y)
    // Drawn piece by piece once, then baked, so a card costs one quad per frame.
    this.rt = scene.add.renderTexture(-4, -4, (PW + 8) * R, (CH + 12) * R).setOrigin(0).setScale(1 / R); this.c.add(this.rt)
    this.bg = scene.make.graphics({}, false); this.parts = scene.make.container({}, false).add(this.bg)
    scene.events.once('shutdown', () => this.parts.destroy(true))
  }
  show(type, o = {}) {
    const id = [type, o.active, o.picked, o.key].join(); if (id === this.id) return; this.id = id
    this.paint(type, o)
    this.parts.setScale(R); this.rt.clear().draw(this.parts, 4 * R, 4 * R).render()
  }
  paint(type, { active = null, picked = false, key = '' }) {
    const s = this.scene, g = this.bg; g.clear(); this.parts.removeBetween(1, undefined, true)
    if (!type) { g.fillStyle(C.deep, .6).fillRoundedRect(0, 0, PW, CH, 12); this.parts.add(text(s, PW / 2, CH / 2, 'Built', 18, 0x5d8288, { ox: .5, oy: .5 })); return }
    const d = B[type]
    g.fillStyle(0x000000, .3).fillRoundedRect(0, 4, PW, CH, 12).fillStyle(C.cream).fillRoundedRect(0, 0, PW, CH, 12)
    if (picked) g.lineStyle(5, C.amber).strokeRoundedRect(-1, -1, PW + 2, CH + 2, 13)
    const add = o => (this.parts.add(o), o)
    add(s.add.image(54, 98, 'b_' + type).setOrigin(.5, 1).setScale(1.02 / TS)); add(text(s, 54, 111, d.name, 17, C.ink, { head: true, ox: .5, oy: .5 }))
    if (key) add(text(s, 11, 6, key, 15, 0x9a8a66, { weight: '700' }))
    ;[['dry', 8, 0xe6cf9c, 'DRY', d.di, d.dry], ['wet', 66, 0x9dcfd0, 'DROWNED', d.wi, d.wet]].forEach(([k, y, col, label, icons, body]) => {
      const a = active && active !== k ? .28 : 1, sg = s.add.graphics().setAlpha(a); add(sg)
      sg.fillStyle(col).fillRoundedRect(108, y, 272, 54, 8); if (active === k) sg.lineStyle(3, C.ink).strokeRoundedRect(108, y, 272, 54, 8)
      add(icon(s, 122, y + 14, k === 'dry' ? 'sun' : 'wave', 17)).setAlpha(a); add(text(s, 134, y + 5, label, 13, C.ink, { weight: '700' })).setAlpha(a)
      icons.forEach((ic, n) => add(icon(s, 123 + n * 20, y + 37, ic, 21)).setAlpha(a))
      add(text(s, 206, y + 27, body, 15, C.ink, { wrap: 172, oy: .5, lead: -3 })).setAlpha(a)
    })
  }
}

export class Game extends Phaser.Scene {
  constructor() { super('Game') }
  init(d) { this.s = d.state; this.round = scores.start() }
  create() {
    zoom(this); initAudio(this)
    this.speed = 1; this.mode = 'plan'; this.sel = null; this.tile = -1; this.peek = -1; this.undoStack = []; this.note = null; this.chips = []; this.overlay = null
    this.board = new Board(this)
    this.add.rectangle(0, 0, W, 98, C.ink, .92).setOrigin(0).setDepth(100)
    this.add.rectangle(PX - 12, 0, W - PX + 12, H, C.ink).setOrigin(0).setDepth(100)
    this.outline = this.add.graphics().setDepth(82)
    this.shoals = this.add.container(0, 0).setDepth(84)
    const ui = this.ui = this.add.container(0, 0).setDepth(110), add = o => (ui.add(o), o)
    // Almanac: every tide to come, readable from the start.
    this.alm = add(this.add.graphics())
    this.almFish = []
    for (let t = 0; t < TIDES; t++) {
      const x = 24 + t * 45
      this.almFish.push(add(text(this, x + 20, 80, '', 14, C.amber, { ox: .5, weight: '700' })))
      const z = add(this.add.zone(x, 4, 45, 92).setOrigin(0).setInteractive())
      z.on('pointerover', () => { if (this.mode === 'plan') { this.peek = t; this.refresh() } }).on('pointerout', () => { if (this.peek === t) { this.peek = -1; this.refresh() } })
    }
    this.met = add(this.add.graphics())
    add(icon(this, 594, 27, 'town', 28)); add(icon(this, 594, 65, 'sea', 28))
    this.mt = [27, 65].map(y => add(text(this, 612, y - 16, '', 21, C.cream, { weight: '700' })))
    this.md = [27, 65].map(y => add(text(this, 846, y - 16, '', 19, C.amber, { weight: '700', ox: 1 })))
    add(icon(this, PX + 18, 34, 'wood', 32)); this.woodT = add(text(this, PX + 42, 15, '', 30, C.cream, { weight: '700' })); this.woodD = add(text(this, PX + 90, 23, '', 18, C.amber, { weight: '700' }))
    this.muteB = add(button(this, W - 104, 14, 40, 40, '', () => this.mute(), { icon: save.muted ? 'mute' : 'sound', ghost: true }))
    add(button(this, W - 56, 14, 40, 40, '', () => this.pause(), { icon: 'pause', ghost: true }))
    this.cards = [0, 1, 2].map(k => {
      const c = new Card(this, PX, 66 + k * (CH + 8)); add(c.c)
      const z = this.add.zone(0, 0, PW, CH).setOrigin(0).setInteractive({ useHandCursor: true }); c.c.add(z)
      z.on('pointerdown', () => this.choose({ kind: 'card', slot: k }))
      return c
    })
    const y = 484
    this.rrB = add(button(this, PX, y, 190, 40, 'New driftage: 1', () => this.reroll(), { icon: 'wood', size: 17 }))
    this.costT = add(text(this, PX + PW, y + 20, '', 16, C.blue, { ox: 1, oy: .5, align: 'right' }))
    const tool = (k, ic, kind) => { const b = add(button(this, PX + k * 99, y + 50, 91, 46, '', () => this.choose({ kind }), { icon: ic })); b.icon.x = 17; b.icon.setScale(.375); const l = add(text(this, PX + k * 99 + 58, y + 73, '', 16, C.ink, { ox: .5, oy: .5, weight: '700' })); return [b, l] }
    ;[this.wallB, this.wallT] = tool(0, 'wall', 'wall'); [this.digB, this.digT] = tool(1, 'dig', 'dig'); [this.moveB, this.moveT] = tool(2, 'move', 'move')
    this.unB = add(button(this, PX + 297, y + 50, 91, 46, 'Undo', () => this.undo(), { icon: 'undo', size: 17 }))
    this.fore = add(text(this, PX + PW / 2, y + 122, '', 18, C.cream, { ox: .5, oy: .5, align: 'center' }))
    this.goB = add(button(this, PX, 634, PW, 62, 'Let the tide in', () => this.go(), { fill: C.amber, size: 28, head: true }))
    // One line of help or news, always in the same place.
    this.hintG = this.add.graphics().setDepth(90); this.hintT = text(this, OX + 414, 688, '', 20, C.cream, { ox: .5, oy: .5, align: 'center' }).setDepth(91)
    this.pop = new Card(this, 0, 0); this.pop.c.setDepth(120).setVisible(false)

    this.input.on('pointermove', p => { if (!p.wasTouch) this.hover(this.board.pick(p.worldX, p.worldY, this.s)) })
    this.input.on('pointerdown', p => {
      if (this.mode === 'play') { this.speed = 4; return }
      this.unnudge()
      if (this.mode !== 'plan') return
      if (p.rightButtonDown()) { this.choose(null); return }
      const i = this.board.pick(p.worldX, p.worldY, this.s); if (i < 0) return
      if (p.wasTouch && i !== this.tile) this.hover(i); else { this.hover(i); this.act() }
    })
    this.input.mouse?.disableContextMenu()
    this.input.keyboard.on('keydown', e => this.key(e))
    this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT')
    this.board.setState(this.s); this.refresh(); this.dealIn()
  }
  key(e) {
    this.unnudge()
    const k = e.key.toLowerCase()
    if (k === 'm') return this.mute()
    if (this.mode === 'over') { if (k === 'enter' && !e.repeat) this.overlay?.primary(); return }
    if (k === 'escape' || k === 'p') { if (this.mode === 'paused') this.unpause(); else if (this.sel && k === 'escape') this.choose(null); else this.pause(); return }
    if (e.repeat && !k.startsWith('arrow')) return
    if (this.mode === 'play' && k === ' ') { this.speed = 4; return }
    if (this.mode !== 'plan') return
    if ('123'.includes(k)) this.choose({ kind: 'card', slot: +k - 1 })
    else if (k === 'w') this.choose({ kind: 'wall' }); else if (k === 'd') this.choose({ kind: 'dig' }); else if (k === 'v') this.choose({ kind: 'move' })
    else if (k === 'z') this.undo(); else if (k === 'r') this.reroll(); else if (k === ' ') this.go(); else if (k === 'enter') this.act()
    else if (k.startsWith('arrow')) {
      let r = this.tile < 0 ? 3 : Math.floor(this.tile / COLS), c = this.tile < 0 ? 4 : this.tile % COLS
      if (this.tile >= 0) { if (k === 'arrowup') r--; if (k === 'arrowdown') r++; if (k === 'arrowleft') c--; if (k === 'arrowright') c++ }
      this.hover(Phaser.Math.Clamp(r, 0, ROWS - 1) * COLS + Phaser.Math.Clamp(c, 0, COLS - 1))
    }
  }
  mute() { this.muteB.icon.setTexture(toggleMute() ? 'i_mute' : 'i_sound') }
  // Halfway through, the board shows the spring tide unasked. Anything the player does puts it away.
  unnudge() { if (!this.nudge) return; this.nudge = false; this.peek = -1; if (this.mode === 'plan') this.refresh() }
  choose(sel) {
    if (this.mode !== 'plan') return
    this.unnudge()
    if (sel?.kind === 'card' && !this.s.offer[sel.slot]) return
    const same = sel && this.sel && sel.kind === this.sel.kind && sel.slot === this.sel.slot
    this.sel = same ? null : sel; this.note = null; sfx.click(); this.refresh()
  }
  hover(i) { if (i === this.tile) return; this.tile = i; this.note = null; if (this.mode === 'plan') this.refresh() }
  apply(s, i) { const k = this.sel; return k.kind === 'card' ? S.place(s, k.slot, i) : k.kind === 'wall' ? S.wall(s, i) : k.kind === 'move' ? S.move(s, k.from, i) : S.dig(s, i) }
  act() {
    if (this.mode !== 'plan' || this.tile < 0 || !this.sel) return
    if (this.sel.kind === 'move' && this.sel.from === undefined) {
      if (this.s.tiles[this.tile].b) { this.sel.from = this.tile; this.note = null; sfx.click() } else { this.note = 'Pick the building you want to move'; sfx.bad() }
      return this.refresh()
    }
    const next = S.clone(this.s), err = this.apply(next, this.tile)
    if (err) { this.note = err; sfx.bad(); this.refresh(); return }
    this.undoStack.push(this.s); this.s = next
    if (this.sel.kind === 'dig') sfx.dig(); else sfx.place()
    const p = this.board.at(this.tile), em = this.add.particles(p.x, p.y + 14, 'spark', { speed: { min: 30, max: 110 }, angle: { min: 200, max: 340 }, scale: { start: .5, end: 0 }, lifespan: 450, quantity: 12, tint: 0xe8d6ac, emitting: false }).setDepth(85)
    em.explode(12); this.time.delayedCall(600, () => em.destroy())
    if (this.sel.kind === 'card' || this.sel.kind === 'move') this.sel = null
    this.keep(); this.refresh()
  }
  keep() { save.run = this.s; store() }
  undo() { this.unnudge(); if (this.mode !== 'plan' || !this.undoStack.length) return; this.s = this.undoStack.pop(); this.note = null; sfx.click(); this.keep(); this.refresh() }
  reroll() {
    if (this.mode !== 'plan') return
    this.unnudge()
    const next = S.clone(this.s), err = S.reroll(next)
    if (err) { this.note = err; sfx.bad(); return this.refresh() }
    this.s = next; this.undoStack = []; this.sel = null; sfx.place(); this.keep(); this.refresh(); this.dealIn()
  }
  dealIn() { this.cards.forEach((c, k) => { if (!this.s.offer[k]) return; c.c.x = PX + 40; c.c.alpha = .05; this.tweens.add({ targets: c.c, x: PX, alpha: 1, delay: k * 70, duration: 260, ease: 'Back.Out' }) }) }

  // Rebuilds everything on screen from the state, plus whatever the player is pointing at.
  refresh() {
    const s = this.s, now = S.count(s)
    let view = s, err = null
    const lifting = this.sel?.kind === 'move' && this.sel.from === undefined
    if (this.sel && !lifting && this.tile >= 0 && this.tile !== this.sel.from) { const c = S.clone(s); err = this.apply(c, this.tile); if (!err) view = c }
    const after = S.clone(view), res = S.tide(after), w = this.w = res.w
    this.board.setState(view)
    let look = res, peekW = null
    if (this.peek >= 0 && this.peek !== s.t) { const f = S.clone(view), level = S.levelAt(s, this.peek); f.t = this.peek; f.returning = []; look = S.tide(f, level); peekW = look.w }
    const lw = look.w
    this.board.forecast(peekW || w)
    // The routes goods will take, drawn before you commit to anything.
    this.board.routes = look.ev.filter(e => e.kind === 'ride').map((e, n) => {
      const off = e.good === 'fish' ? -5 : 6, pts = e.path.map(i => { const p = this.board.at(i, lw); return { x: p.x + off, y: p.y + off * .6 } })
      if (e.via >= 0) pts.push(this.board.at(e.via, lw)); if (e.to >= 0 && e.to !== e.path.at(-1)) pts.push(this.board.at(e.to, lw))
      return { pts, color: e.good === 'fish' ? C.amber : e.black ? C.ink : C.pearl, end: e.to >= 0, width: 3.5 }
    })
    this.chips.forEach(c => c.destroy()); this.chips = []
    if (!peekW) view.tiles.forEach((t, i) => {
      if (!t.b) return
      const a = after.tiles[i].b, p = this.board.at(i, w); let k = 0
      for (const [who, d] of [['town', a.town - t.b.town], ['sea', a.sea - t.b.sea]]) if (d) {
        const x = p.x + 24, y = p.y - 26 + (p.y < 200 ? 24 : -24) * k++, g = panel(this, x - 25, y - 11, 50, 22, d < 0 ? C.red : C.ink, 11).setDepth(95)
        this.chips.push(g, text(this, x - 6, y, (d > 0 ? '+' : '\u2212') + Math.abs(d), 17, C.cream, { ox: .5, oy: .5, weight: '700' }).setDepth(96), icon(this, x + 12, y, who, 18).setDepth(96))
      }
    })
    // Outline the pointed tile and the four "next door" tiles a building would touch.
    const o = this.outline.clear()
    if (this.tile >= 0 && (this.sel || view.tiles[this.tile].b)) {
      const box = (i, c, a, l) => { const y = this.board.top(i, view); o.lineStyle(l, c, a).strokeRoundedRect(OX + (i % COLS) * TW + 3, y + 3, TW - 6, TH - 6, 8) }
      if (view.tiles[this.tile].b) for (const j of S.NB[this.tile]) box(j, C.cream, .55, 2)
      box(this.tile, err ? C.red : C.amber, 1, 4)
      if (this.sel?.from >= 0) box(this.sel.from, C.amber, .6, 3)
    }
    this.drawShoals(view, peekW ? this.peek : s.t, lw)
    // Right-hand panel
    const active = this.sel?.kind === 'card' && this.tile >= 0 && !err ? (w.wet[this.tile] ? 'wet' : 'dry') : null
    this.cards.forEach((c, k) => { const me = this.sel?.kind === 'card' && this.sel.slot === k; c.show(s.offer[k], { picked: me, active: me ? active : null, key: String(k + 1) }) })
    const hb = (!this.sel || lifting) && this.tile >= 0 && s.tiles[this.tile].b
    this.pop.c.setVisible(!!hb)
    if (hb) { const p = this.board.at(this.tile, w), x = Phaser.Math.Clamp(p.x - PW / 2, 10, PX - PW - 20), below = p.y < 330; this.pop.c.setPosition(x, below ? p.y + 52 : p.y - 60 - CH); this.pop.show(hb.type, { active: (peekW || w).wet[this.tile] ? 'wet' : 'dry' }) }
    this.woodT.setText(view.wood); this.woodD.setX(PX + 50 + this.woodT.width).setText(`+${res.gained + res.drift} this tide`)
    this.costT.setText(s.free ? 'First building is free' : `Another building: ${COST.extra} wood`)
    this.wallT.setText(`Wall ${S.wallCost(s)}`); this.digT.setText(`Dig ${S.digCost(s)}`); this.moveT.setText(`Move ${S.moveCost(s)}`)
    this.wallB.set({ active: this.sel?.kind === 'wall', enabled: s.wood >= S.wallCost(s) }); this.digB.set({ active: this.sel?.kind === 'dig', enabled: s.wood >= S.digCost(s) })
    this.moveB.set({ active: this.sel?.kind === 'move', enabled: s.wood >= S.moveCost(s) && s.tiles.some(t => t.b) })
    this.unB.set({ enabled: this.undoStack.length > 0 }); this.rrB.set({ enabled: s.wood >= COST.reroll && s.offer.some(Boolean) }); this.goB.set({ enabled: true })
    const an = S.count(after), last = s.t === TIDES - 1
    this.meters(now, an)
    if (last) { const e = S.ending(after); this.fore.setText(e === 'lost' ? 'The great spring tide. As things stand,\nit won\u2019t be enough.' : 'The great spring tide.\nAs things stand, you\u2019ll make it.').setColor(e === 'lost' ? '#ff9a80' : '#f0a93b') }
    else {
      const lost = after.stats.lost - s.stats.lost, swept = after.stats.swept - s.stats.swept, bits = []
      if (lost) bits.push(`${lost} will have nowhere to live`); if (swept) bits.push(`${swept} swept off by a rip`)
      this.fore.setText(bits.join('\n') || `Tide ${s.t + 1} of 12 rises to ${w.level}`).setColor(bits.length ? '#ff9a80' : '#9fd0cf')
    }
    if (peekW) this.fore.setText(`That tide would leave you with\n${plural(look.town, 'townsfolk')} and ${plural(look.sea, 'seafolk')}`).setColor('#9fd0cf')
    this.almanac()
    this.say(this.note || this.hint(peekW, view), !!this.note)
  }
  meters(now, an) {
    const g = this.met.clear(), s = this.s
    ;[['town', 27, C.red], ['sea', 65, 0x3fa3a8]].forEach(([k, y, col], n) => {
      this.mt[n].setText(`${now[k]} of ${s.goal[k]} ${k === 'town' ? 'townsfolk' : 'seafolk'}`)
      const d = an ? an[k] - now[k] : 0; this.md[n].setText(d ? (d > 0 ? '+' : '\u2212') + Math.abs(d) : '').setColor(d < 0 ? '#ff8a6b' : '#f0a93b')
      g.fillStyle(0x2a4a50).fillRoundedRect(612, y + 10, 234, 7, 3.5); const f = Math.min(1, now[k] / s.goal[k]); if (f > 0) g.fillStyle(col).fillRoundedRect(612, y + 10, Math.max(7, 234 * f), 7, 3.5)
    })
  }
  almanac() {
    const g = this.alm.clear(), s = this.s
    for (let t = 0; t < TIDES; t++) {
      const x = 24 + t * 45, h = S.levelAt(s, t) * 10.5, past = t < s.t, cur = t === s.t, hot = t === this.peek
      if (cur || hot) g.fillStyle(0xffffff, hot ? .16 : .09).fillRoundedRect(x - 2, 3, 44, 93, 6)
      g.fillStyle(past ? 0x2a4a50 : cur ? C.amber : t === TIDES - 1 ? C.red : C.teal).fillRoundedRect(x, 78 - h, 40, h, { tl: 6, tr: 6, bl: 0, br: 0 })
      const n = s.shoals[t].length; this.almFish[t].setText(past ? '' : '\u2022'.repeat(n))
    }
  }
  drawShoals(view, t, w) {
    this.shoals.removeAll(true); 
    const n = {}, cols = (this.s.shoals[t] || []).slice()
    view.tiles.forEach((q, i) => { if (q.b?.type === 'lighthouse' && !w.wet[i]) cols.push(i % COLS) })
    for (const c of cols) { const k = n[c] = (n[c] ?? -1) + 1, f = this.add.image(colX(c) + (k % 2 ? 22 : -4) * (k ? 1 : 0), OY + ROWS * TH + 24 + k * 8, 'i_fish').setScale(.62).setAngle(-90); f.base = f.y; this.shoals.add(f) }
  }
  hint(peekW, view) {
    const s = this.s, t = s.t
    if (this.nudge) return 'Halfway. Six tides from now the spring tide would do this to your town.'
    if (peekW && this.peek === TIDES - 1) return `The spring tide rises to ${peekW.level} and runs hard: streams of ${SPRING_RIP} rip, and empty a home.`
    if (peekW) return `Tide ${this.peek + 1} will rise to ${peekW.level}. This is where it would go if it came in now.`
    if (this.sel?.kind === 'wall') return 'A wall stands 2 higher than the ground. Watch the stream change before you click.'
    if (this.sel?.kind === 'move') return this.sel.from === undefined ? 'Pick a building to move. Everyone inside goes with it.' : 'Now pick where it goes. Each move costs 1 more than the last.'
    if (this.sel?.kind === 'dig') return 'Dig ground 1 lower, or knock down a wall. Water prefers the low way.'
    if (s.first) {
      const placed = !s.free
      if (t === 0) return this.sel ? 'Set it beside an amber line, on ground the blue won\u2019t reach.' : placed ? 'Now let the tide in.' : 'Pick a cottage. The amber lines show where the fish will swim.'
      if (t === 1) return 'Darker, greener ground is higher. Point at a later tide, top left, to see its reach.'
      if (t === 2) return 'Pearls ride the ebb back to sea. A drowned cottage on their way takes in seafolk.'
      if (t === 3) return 'Goods always follow the thickest stream. Walls and digging change which one that is.'
      if (t === 4) return 'A red stream is a rip. Seafolk can\u2019t live in one: split it, block it or calm it.'
      if (t === 6) return 'Building in the wrong place? Move it, with everyone inside. Each move costs 1 more.'
      if (t === 5) return `After the last tide you need ${s.goal.town} townsfolk, or ${s.goal.sea} seafolk. Which will it be?`
      if (t === 7) return 'Folk whose home floods or dries move to the nearest that suits them. Leave them room.'
      if (t === 9) return 'Point at the red bar, top left. The spring tide runs hard, and it\u2019s three tides away.'
    }
    if (t === TIDES - 1 && this.tile < 0) return 'The spring tide. Red streams will empty any drowned home they touch.'
    if (t === 0) return `${SHORES[s.shore]}. ${OMENS[s.omen].text}`
    if (this.tile >= 0 && !this.sel && !view.tiles[this.tile].b) { const f = this.w.flow[this.tile]; return `Height ${view.tiles[this.tile].h}${view.tiles[this.tile].wall ? ' with a wall, so ' + this.w.eh[this.tile] : ''}. ${this.w.wet[this.tile] ? `Drowned this tide, with a current of ${f}${this.w.rip[this.tile] ? ': a rip' : this.w.calm[this.tile] ? ', calmed' : ''}.` : 'Dry this tide.'}` }
    return s.returning.length ? `${plural(s.returning.length, s.returning.length > 1 ? 'pearls' : 'pearl')} will come back in on this tide.` : ''
  }
  say(str, bad) {
    this.hintT.setText(str); this.hintG.clear(); if (!str) return
    const w = this.hintT.width + 36; this.hintG.fillStyle(bad ? 0x8f2f1c : C.ink, .9).fillRoundedRect(OX + 414 - w / 2, 670, w, 36, 18)
  }

  // Acts out one tide. The rules already ran; this only shows what they decided.
  wait(ms) { return new Promise(ok => this.time.delayedCall(Math.max(1, ms / this.speed), ok)) }
  async go() {
    if (this.mode !== 'plan') return
    this.nudge = false
    this.mode = 'play'; this.speed = 1; this.sel = null; this.peek = -1; this.undoStack = []; this.almanac()
    const before = this.s, s = S.clone(before), r = S.endTurn(s), w = r.w
    this.s = s; this.keep()
    this.board.setState(before); this.board.forecast(null); this.board.routes = []; this.outline.clear(); this.chips.forEach(c => c.destroy()); this.chips = []; this.pop.c.setVisible(false)
    this.say('Click, or press Space, to hurry the tide along'); this.goB.set({ enabled: false }); this.unB.set({ enabled: false }); this.rrB.set({ enabled: false }); this.wallB.set({ enabled: false, active: false }); this.digB.set({ enabled: false, active: false }); this.moveB.set({ enabled: false, active: false })
    this.cards.forEach(c => { c.c.alpha = .45 }); this.meters(S.count(before))
    this.fore.setText('')
    const folk = this.folk = before.tiles.map(t => ({ town: t.b?.town || 0, sea: t.b?.sea || 0 })), tot = S.count(before)
    const add = (i, who, n) => { folk[i][who] += n; tot[who] += n; this.board.folk(i, folk[i].town, folk[i].sea); this.meters(tot) }
    let wood = before.wood; const gain = n => { wood += n; this.woodT.setText(wood) }; this.woodD.setText('')
    const beat = b => r.ev.filter(e => e.beat === b), at = i => this.board.at(i, w)
    sfx.flood(); await this.wait(this.board.flood(w, this.speed) * this.speed)
    // Folk who have to move, do.
    const mv = beat('flood').filter(e => ['turn', 'move', 'leave'].includes(e.kind))
    for (const e of mv) {
      if (e.kind === 'turn') { add(e.i, 'town', -e.n); add(e.i, 'sea', e.n); sfx.turn(); this.float(at(e.i), 'They take to the water', C.blue); this.ring(at(e.i), C.blue) }
      if (e.kind === 'move') { add(e.i, e.who, -1); this.fly('i_' + e.who, at(e.i), at(e.to), 420).then(() => add(e.to, e.who, 1)); sfx.click() }
      if (e.kind === 'leave') { add(e.i, e.who, -1); const p = at(e.i); this.fly('i_' + e.who, p, { x: p.x + (Math.random() - .5) * 80, y: p.y - 90 }, 900, 0); this.float(p, e.who === 'town' ? 'No dry room' : 'Left stranded', 0xff9a80); sfx.lose() }
      await this.wait(130)
    }
    if (mv.length) await this.wait(450)
    await this.rides(beat('flood'), at, add, gain)
    for (const e of beat('high')) {
      if (e.kind === 'swept') { add(e.i, 'sea', -e.n); const p = at(e.i); for (let k = 0; k < e.n; k++) this.fly('i_sea', p, { x: p.x + 20 - k * 40, y: OY + ROWS * TH + 60 }, 800, 0, true); this.float(p, 'Swept away', 0xff9a80); this.cameras.main.shake(140, .003); sfx.lose() }
      if (e.kind === 'ring') { sfx.bell(); this.ring(at(e.i), C.amber); this.ring(at(e.i), C.amber, 160); this.fly('i_sea', { x: at(e.to).x, y: OY + ROWS * TH + 40 }, at(e.to), 600).then(() => { add(e.to, 'sea', 1); sfx.sea() }) }
      if (e.kind === 'wood') { gain(e.n); this.float(at(e.i), `+${e.n} wood`, C.cream); sfx.wood(); this.bounce(e.i) }
      if (e.kind === 'hand') { const f = beat('high').find(x => x.kind === 'feed' && x.i === e.to && !x.done); this.fly('i_fish', at(e.i), at(e.to), 350).then(() => { if (f) { add(e.to, 'town', f.n); sfx.town() } }); if (f) f.done = true }
      if (e.kind !== 'feed') await this.wait(420)
    }
    sfx.ebb(); await this.rides(beat('ebb'), at, add, gain)
    if (s.over) return this.finish(before, r)
    this.board.streams = null
    await this.wait(this.board.ebb(w, this.speed) * this.speed)
    if (r.drift) gain(r.drift)
    this.board.setState(s)
    this.mode = 'plan'; this.note = null; this.cards.forEach(c => { c.c.alpha = 1 })
    if (s.t === 6) { this.nudge = true; this.peek = TIDES - 1; this.time.delayedCall(9000, () => this.unnudge()) }
    this.refresh(); this.dealIn()
  }
  async rides(ev, at, add, gain) {
    const splitAt = {}, rides = ev.filter(e => e.kind === 'ride'); let end = 0, n = 0, t0 = this.time.now
    for (const e of rides) {
      const pts = e.path.map(at); if (e.via >= 0) pts.push(at(e.via)); if (e.to >= 0 && e.to !== e.path.at(-1)) pts.push(at(e.to))
      const fromSplit = e.good === 'fish' && e.path[0] >= 0, d = fromSplit ? (splitAt[e.path[0]] ?? 0) + 60 : 170 * n++, leg = 125
      for (const x of ev) if (x.kind === 'split' && x.id === e.id) splitAt[x.i] = d + e.path.indexOf(x.i) * leg
      const arrive = d + (pts.length - 1) * leg; end = Math.max(end, arrive)
      const sp = this.add.image(pts[0].x, pts[0].y, e.good === 'fish' ? 'i_fish' : e.black && e.blackAt === undefined ? 'i_black' : 'i_pearl').setScale(.62).setDepth(88).setVisible(false)
      const run = k => {
        if (k === 1) sp.setVisible(true)
        if (e.blackAt === k - 1) { sp.setTexture('i_black'); this.ring(pts[k - 1], C.ink) }
        if (k >= pts.length) return done()
        if (e.good === 'fish') { const a = Phaser.Math.RadToDeg(Math.atan2(pts[k].y - pts[k - 1].y, pts[k].x - pts[k - 1].x)); sp.setAngle(a) }
        this.tweens.add({ targets: sp, x: pts[k].x, y: pts[k].y, duration: leg / this.speed, onComplete: () => run(k + 1) })
      }
      const done = () => {
        sp.destroy(); const p = pts.at(-1), hit = ev.find(x => (x.kind === 'feed' || x.kind === 'settle') && x.id === e.id)
        if (hit) { add(hit.i, hit.kind === 'feed' ? 'town' : 'sea', hit.n); hit.kind === 'feed' ? sfx.town() : sfx.sea(); this.bounce(hit.i); this.burst(p, hit.kind === 'feed' ? C.amber : C.pearl) }
        else if (e.end === 'oyster') { this.bounce(e.to); this.burst(p, C.pearl); sfx.click() }
        else if (e.end === 'called') this.ring({ x: p.x, y: p.y }, C.amber)
        else if (e.end === 'stray') this.fly('i_fish', p, { x: p.x, y: p.y + 40 }, 500, 0)
        else if (e.end === 'sea') { gain(1); this.float(p, '+1 wood', C.cream); sfx.wood() }
      }
      if (e.path.length === 1 && pts.length === 1) { this.time.delayedCall(d / this.speed, done) } else this.time.delayedCall(Math.max(1, d / this.speed), () => run(1))
    }
    if (rides.length) await this.wait(end + 420)
  }
  fly(key, a, b, ms, alpha = 1, spin) { return new Promise(ok => { const o = this.add.image(a.x, a.y, key).setScale(.6).setDepth(89); this.tweens.add({ targets: o, x: b.x, y: b.y, alpha, angle: spin ? 540 : 0, duration: ms / this.speed, ease: 'Sine.InOut', onComplete: () => { o.destroy(); ok() } }) }) }
  float(p, str, col) { const t = text(this, p.x, p.y - 22, str, 18, col, { ox: .5, oy: 1, weight: '700' }).setDepth(97).setStroke('#10282e', 5); this.tweens.add({ targets: t, y: t.y - 32, alpha: { from: 1, to: 0 }, ease: 'Cubic.In', duration: 1300 / Math.min(2, this.speed), onComplete: () => t.destroy() }) }
  ring(p, col, delay = 0) { const c = this.add.circle(p.x, p.y, 12).setStrokeStyle(4, col).setDepth(87); this.tweens.add({ targets: c, scale: 5, alpha: 0, delay, duration: 700 / this.speed, onComplete: () => c.destroy() }) }
  bounce(i) { const b = this.board.tiles[i]?.b; if (!b) return; this.tweens.killTweensOf(b); b.setScale(1 / TS); this.tweens.add({ targets: b, scaleY: 1.14 / TS, scaleX: .94 / TS, duration: 90, yoyo: true, onComplete: () => b.setScale(1 / TS) }) }
  burst(p, tint) { const e = this.add.particles(p.x, p.y, 'spark', { speed: { min: 40, max: 130 }, scale: { start: .55, end: 0 }, lifespan: 420, tint, emitting: false }).setDepth(88); e.explode(9); this.time.delayedCall(600, () => e.destroy()) }

  dim() { const c = this.add.container(0, 0).setDepth(300); const r = this.add.rectangle(0, 0, W, H, 0x081a1f, .72).setOrigin(0).setInteractive(); r.on('pointerdown', (p, a, b, e) => e.stopPropagation()); c.add(r); return c }
  pause() {
    if (this.mode === 'over' || this.mode === 'paused') return
    this.was = this.mode; this.mode = 'paused'; this.time.paused = true; this.tweens.pauseAll()
    const c = this.overlay = this.dim(), x = W / 2 - 170; c.add(panel(this, x - 40, 130, 420, 460, C.deep, 18)); c.add(text(this, W / 2, 158, 'Paused', 44, C.cream, { head: true, ox: .5 }))
    const b = (y, l, f, o) => c.add(button(this, x, y, 340, 50, l, () => { sfx.click(); f() }, { size: 21, head: true, ...o }))
    b(236, 'Keep going', () => this.unpause(), { fill: C.amber })
    b(300, 'Start this shore again', () => this.again()); b(364, 'Save and leave', () => this.leave('Title'))
    c.add(text(this, W / 2, 440, '1 2 3 pick a building     W wall     D dig     V move\nZ undo     R new driftage     Space tide\nArrows and Enter place     M sound', 18, C.blue, { ox: .5, align: 'center', lead: 6 }))
    c.add(text(this, W / 2, 546, 'Your run is saved after every move.', 17, 0x7fa6aa, { ox: .5 }))
  }
  unpause() { this.overlay.destroy(); this.overlay = null; this.mode = this.was; this.time.paused = false; this.tweens.resumeAll(); if (this.mode === 'plan') this.refresh() }
  leave(scene, data) { this.time.paused = false; this.tweens.resumeAll(); this.scene.start(scene, data) }
  again() { const { seed, shore, omen, pool, mark, first } = this.s, state = S.newRun({ seed, shore, omen, pool, mark, first }); save.run = state; store(); this.leave('Game', { state }) }
  // What the spring tide did, in words and in marks on the board.
  postmortem(before, r) {
    const s = this.s, w = r.w, gone = r.ev.filter(e => e.kind === 'leave' && e.who === 'town'), swept = r.ev.filter(e => e.kind === 'swept'), n = S.count(s), marks = []
    if (gone.length && gone.length >= swept.reduce((a, e) => a + e.n, 0)) {
      // Follow the water back to the sea from each emptied home. The highest ground on the way is where it got in.
      let low = 9
      for (const h of new Set(gone.map(e => e.i))) { let top = h; for (let i = h; i >= 0; i = w.parent[i]) if (w.eh[i] >= w.eh[top]) top = i; if (!marks.some(m => m.i === top)) marks.push({ i: top, label: top === h ? `Only ${w.eh[top]} high` : `In over ${w.eh[top]}` }); low = Math.min(low, w.eh[top]) }
      return { marks: marks.slice(0, 3), text: `The spring tide rose to ${w.level} and drove out ${gone.length} townsfolk with no dry home left to go to. It got in where the town is marked, over ground only ${low} high.` }
    }
    if (swept.length) { const k = swept.reduce((a, e) => a + e.n, 0); return { marks: swept.map(e => ({ i: e.i, label: `Rip: ${w.flow[e.i]}` })).slice(0, 4), text: `The spring tide ran hard and its rips swept away ${k} seafolk. They lived where the town is marked, in streams of ${SPRING_RIP} or more.` } }
    const sea = n.sea / s.goal.sea > n.town / s.goal.town, short = sea ? s.goal.sea - n.sea : s.goal.town - n.town
    return { marks, text: `The spring tide took nobody, but you were ${short} ${sea ? 'seafolk' : 'townsfolk'} short. ${s.stats.astray || 0} fish got past you along the way${s.stats.washed ? `, and ${s.stats.washed} pearls washed out to sea` : ''}.` }
  }
  async finish(before, r) {
    const s = this.s, n = S.count(s), e = S.ending(s), won = e !== 'lost', fresh = save.runs < UNLOCKS.length ? UNLOCKS[save.runs] : null, newEnd = won && !save.endings[e], w = r.w
    save.runs++; if (won) { save.endings[e] = (save.endings[e] || 0) + 1; if (!s.first && s.mark >= save.markMax) save.markMax = save.mark = Math.min(5, s.mark + 1) }
    save.best.town = Math.max(save.best.town, n.town); save.best.sea = Math.max(save.best.sea, n.sea); save.run = null; store()
    this.round.finish(n.sea > n.town ? { sea: n.sea, town: n.town } : n)   // the board opens on the first one
    const T = {
      shore: ['You held the shore', 'The spring tide breaks on your walls and turns back. Behind them, every lamp is lit.'],
      sea: ['You let it in', 'The spring tide closes over the rooftops, and down in the streets somebody opens a door.'],
      slack: ['Slack water', 'For one still minute the sea is neither coming nor going. The dry folk and the drowned folk sit on the same step.'],
      lost: ['The tide took it', n.town + n.sea ? 'A few lamps are still lit. It isn\u2019t a town any more, but it could be again.' : 'By nightfall there is only water.'],
    }[e]
    // Night falls with the tide still high. Everything but the town gets out of the way.
    const b = this.board, post = won ? null : this.postmortem(before, r); if (won) b.streams = null
    this.speed = 1; this.say(''); this.fore.setText('')
    const sky = this.add.rectangle(0, 0, PX - 12, 98, C.ink).setOrigin(0).setDepth(130).setAlpha(0), side = this.add.rectangle(PX - 12, 0, W - PX + 12, H, C.ink).setOrigin(0).setDepth(130).setAlpha(0)
    const night = this.add.rectangle(0, 98, PX - 12, H - 98, 0x071a30).setOrigin(0).setDepth(90).setAlpha(0)
    this.tweens.add({ targets: [sky, side], alpha: 1, duration: 900 }); this.tweens.add({ targets: night, alpha: won ? .58 : .5, duration: 1500 })
    await this.wait(1300)
    // Lamps, house by house: from the hill down for the dry, from the sea up for the drowned.
    const lived = [], rest = []
    s.tiles.forEach((t, i) => { if (t.b) (t.b.town + t.b.sea ? lived : rest).push(i) })
    lived.sort((a, c) => (w.wet[a] - w.wet[c]) || (w.wet[a] ? w.cost[a] - w.cost[c] : a - c))
    const lamp = (i, quiet) => {
      const v = b.tiles[i], t = s.tiles[i].b, wet = w.wet[i], p = b.at(i, w), a = quiet ? .5 : 1
      v.glow.setTexture('l_' + t.type).setY(v.b.y).setDepth(93).setVisible(true).setAlpha(0).setScale(1 / TS); v.folk.setDepth(94)
      this.tweens.add({ targets: v.glow, alpha: a, duration: 350 / this.speed, onComplete: () => this.tweens.add({ targets: v.glow, alpha: a * .78, duration: 900 + (i * 137) % 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' }) })
      if (quiet) return
      const halo = this.add.image(p.x, p.y, 'spark').setTint(wet ? 0x7ff5dc : 0xffc56b).setBlendMode('ADD').setDepth(92).setScale(0).setAlpha(wet ? .26 : .3); this.tweens.add({ targets: halo, scale: wet ? 10 : 8, duration: 700 / this.speed, ease: 'Sine.Out' })
      if (wet) { sfx.sea(); this.add.particles(p.x, p.y, 'spark', { x: { min: -30, max: 30 }, y: { min: -8, max: 16 }, speedY: { min: -34, max: -14 }, speedX: { min: -6, max: 6 }, scale: { start: .34, end: .08 }, alpha: { start: .9, end: 0 }, lifespan: 2400, frequency: 420, tint: [0xbffff0, 0xffe9a8] }).setDepth(93) } else sfx.town()
    }
    for (const i of lived) { lamp(i); await this.wait(Math.max(260, 520 - lived.length * 20)) }
    for (const i of rest) if (won) { lamp(i, true); await this.wait(70) }
    // Seafolk out for an evening swim.
    if (n.sea) for (let k = 0; k < Math.min(5, Math.ceil(n.sea / 3)); k++) { const y = 420 + k * 42, q = this.add.image(k % 2 ? 840 : 40, y, 'p_sea').setScale(.6).setDepth(94).setAngle(k % 2 ? -70 : 70); this.tweens.add({ targets: q, x: k % 2 ? 40 : 840, duration: 9000 + k * 1700, delay: k * 500, yoyo: true, repeat: -1, ease: 'Sine.InOut', onYoyo: () => q.setAngle(-q.angle), onRepeat: () => q.setAngle(-q.angle) }); this.tweens.add({ targets: q, y: y - 14, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.InOut' }) }
    if (post) for (const m of post.marks) {
      const p = b.at(m.i, w), c = this.add.circle(p.x, p.y, 26).setStrokeStyle(4, C.red).setDepth(96); this.tweens.add({ targets: c, scale: 1.25, duration: 600, yoyo: true, repeat: -1 })
      const l = text(this, p.x, p.y + 34, m.label, 17, C.cream, { ox: .5, weight: '700' }).setDepth(97), g = panel(this, p.x - l.width / 2 - 10, p.y + 32, l.width + 20, 25, C.red, 12).setDepth(96.5)
      ;[c, l, g].forEach(o => o.setAlpha(0)); this.tweens.add({ targets: [c, l, g], alpha: 1, duration: 300 }); await this.wait(350)
    }
    won ? sfx.win() : sfx.lost()
    const mid = (PX - 12) / 2, h = text(this, mid, 20, T[0], 58, won ? C.amber : C.cream, { head: true, ox: .5 }).setDepth(131).setAlpha(0), l = text(this, mid, 676, T[1], 22, C.cream, { ox: .5, oy: .5, align: 'center', wrap: 700, lead: 3 }).setDepth(97).setAlpha(0).setStroke('#071a30', 6)
    this.tweens.add({ targets: h, alpha: 1, duration: 700 }); this.tweens.add({ targets: l, alpha: 1, delay: 500, duration: 900 })
    await this.wait(won ? 3400 : 1800)
    // The card takes the side panel's place, so the town stays in view.
    this.mode = 'over'
    const c = this.overlay = this.add.container(60, 0).setDepth(300).setAlpha(0), cx = PX + PW / 2; this.tweens.add({ targets: c, alpha: 1, x: 0, duration: 450, ease: 'Sine.Out' })
    c.add(panel(this, PX, 24, PW, 672, C.deep, 18))
    ;[['town', n.town, s.goal.town, 'townsfolk'], ['sea', n.sea, s.goal.sea, 'seafolk']].forEach(([k, v, g, lab], j) => { const x = PX + 48 + j * 184; c.add(icon(this, x, 82, k, 46)); c.add(text(this, x + 32, 44, String(v), 48, C.cream, { weight: '700' })); c.add(text(this, x + 32, 100, `${lab}, of ${g}`, 17, C.blue)) })
    const q = s.stats, facts = post ? post.text : [q.turned && `${q.turned} townsfolk took to the water`, q.swept && `${q.swept} swept off by rips`, q.lost && `${q.lost} left for want of a home`, `${q.fish} fish landed, ${q.pearls} pearls taken in`].filter(Boolean).join('\n')
    c.add(text(this, cx, 180, facts, 18, C.cream, { ox: .5, oy: .5, align: 'center', wrap: 344, lead: 3 }))
    if (fresh) { c.add(text(this, cx, 242, 'Now washing ashore', 18, C.amber, { ox: .5, weight: '700' })); fresh.forEach((f, j) => { const x = PX + 48 + j * 180; c.add(this.add.image(x, 314, 'b_' + f).setOrigin(.5, 1).setScale(.6 / TS)); c.add(text(this, x + 28, 287, B[f].name, 21, C.cream, { head: true, oy: .5 })) }) }
    else c.add(text(this, cx, 274, newEnd ? 'A new ending. It\u2019s on the title page.' : save.endings.slack ? `Most ever: ${save.best.town} townsfolk, ${save.best.sea} seafolk` : 'There is another way to end this, somewhere between the two.', 19, C.blue, { ox: .5, oy: .5, wrap: 330, align: 'center' }))
    const sp = document.createElement('score-panel'); sp.setAttribute('rows', 3); sp.setAttribute('compact', '')
    c.add(this.add.dom(PX + 24, 322, sp, { opacity: 0 }).setOrigin(0))   // Phaser places it a frame late. Unseen until then
    const go = () => this.leave('Shore', {})
    c.add(button(this, PX + 24, 618, 130, 54, 'New shore', go, { fill: C.amber, size: 22, head: true })); c.add(button(this, PX + 166, 618, 198, 54, 'Same shore again', () => this.again(), { size: 22, head: true }))
    c.primary = go
  }
  update(_, dt) {
    if (this.mode === 'paused') return
    this.board.update(dt)
    this.shoals.setVisible(this.mode === 'plan'); this.shoals.each(f => { f.y = f.base + Math.sin(this.board.t / 380 + f.x) * 3 })
  }
}
