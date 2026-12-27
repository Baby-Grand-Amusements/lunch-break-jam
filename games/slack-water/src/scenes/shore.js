import * as Phaser from 'phaser'
import { W, zoom, text, button, panel } from '../ui.js'
import { C } from '../gfx/textures.js'
import * as S from '../sim/sim.js'
import { save, store } from '../save.js'
import { sfx } from '../audio.js'
import { poolFor, OMENS, COLS } from '../sim/data.js'
import { SHORES } from '../sim/map.js'
import { shuffle } from '../sim/rng.js'

const GROUND = [0x6b6758, 0x8a8069, 0xad9a76, 0xcdb888, 0xaeb079, 0x8a9d62, 0x6f8a55]
export class Shore extends Phaser.Scene {
  constructor() { super('Shore') }
  create(kept) {
    zoom(this)
    text(this, W / 2, 50, 'Choose a shore', 46, C.cream, { head: true, ox: .5 })
    const src = { rng: (Date.now() ^ (Math.random() * 1e9)) | 0 }
    const shores = shuffle(src, Object.keys(SHORES)), omens = shuffle(src, Object.keys(OMENS).filter(o => o !== 'calm'))
    if (Math.random() < .5) omens[0] = 'calm'
    const begin = o => { sfx.click(); const state = S.newRun({ ...o, mark: save.mark }); save.run = state; store(); this.scene.start('Game', { state }) }
    const opts = []
    for (let k = 0; k < 3; k++) {
      const o = kept?.opts?.[k] || { seed: (src.rng + k * 7919) | 0, shore: shores[k], omen: omens[k], pool: poolFor(save.runs) }, s = S.newRun({ ...o, mark: save.mark }), x = 82 + k * 382, y = 138
      opts.push(o)
      panel(this, x, y, 352, 412, C.deep, 14)
      const g = this.add.graphics(), q = 35
      s.tiles.forEach((t, i) => { const c = i % COLS, r = Math.floor(i / COLS); g.fillStyle(GROUND[t.h]).fillRect(x + 18 + c * q, y + 18 + r * 28, q, 28); if (t.h < 2) g.fillStyle(C.teal, .55).fillRect(x + 18 + c * q, y + 18 + r * 28, q, 28); if (t.b) this.add.image(x + 18 + c * q + q / 2, y + 31 + r * 28, 'b_' + t.b.type).setScale(.19) })
      g.fillStyle(C.teal).fillRect(x + 18, y + 186, q * COLS, 12)
      text(this, x + 18, y + 208, SHORES[o.shore], 28, C.cream, { head: true })
      text(this, x + 18, y + 246, OMENS[o.omen].name, 19, C.amber, { weight: '700' }); text(this, x + 18, y + 270, OMENS[o.omen].text, 18, C.blue, { wrap: 316 })
      for (let t = 0; t < 12; t++) { const h = s.levels[t] * 5; g.fillStyle(t === 11 ? C.amber : C.teal).fillRect(x + 18 + t * 26.3, y + 348 - h, 22, h) }
      button(this, x + 18, y + 360, 316, 40, `Settle here  (${k + 1})`, () => begin(o), { fill: C.cream, size: 19, head: true })
    }
    this.input.keyboard.on('keydown', e => { const k = +e.key - 1; if (opts[k]) begin(opts[k]); if (e.key === 'Escape') this.scene.start('Title') })
    const label = text(this, W / 2, 588, '', 20, C.cream, { ox: .5 })
    const show = () => { const g = S.goalsFor(save.mark); label.setText(`${save.mark ? 'High-water mark ' + save.mark : 'Gentle spring tide'}:  hold ${g.town} townsfolk or ${g.sea} seafolk when it rises to ${save.mark ? 6 : 5}`) }
    show()
    if (save.markMax) {
      const ch = d => { save.mark = Phaser.Math.Clamp(save.mark + d, 0, save.markMax); store(); sfx.click(); this.scene.restart({ opts }) }
      button(this, W / 2 - 400, 578, 44, 42, '\u2212', () => ch(-1), { size: 26 }); button(this, W / 2 + 356, 578, 44, 42, '+', () => ch(1), { size: 26 })
    }
    button(this, W / 2 - 60, 648, 120, 40, 'Back', () => this.scene.start('Title'), { ghost: true, ink: C.cream })
  }
}
