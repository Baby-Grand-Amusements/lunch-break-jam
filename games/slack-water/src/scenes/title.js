import * as Phaser from 'phaser'
import { W, H, zoom, text, button, icon } from '../ui.js'
import { C } from '../gfx/textures.js'
import { Board } from '../gfx/board.js'
import * as S from '../sim/sim.js'
import { save, store } from '../save.js'
import { initAudio, sfx, toggleMute } from '../audio.js'
import { poolFor } from '../sim/data.js'

export class Title extends Phaser.Scene {
  constructor() { super('Title') }
  create() {
    zoom(this); initAudio(this)
    // A small finished town behind the menu, with the tide going in and out over it.
    const s = S.newRun({ seed: 2854, shore: 'creeks', pool: poolFor(0) })
    const kinds = ['cottage', 'lighthouse', 'cottage', 'chapel', 'mill', 'bell', 'oyster', 'cottage', 'net', 'boatyard', 'smoke', 'kelp', 'cottage', 'cottage']
    ;[3, 5, 7, 15, 18, 22, 47, 11, 30, 37, 33, 42, 34, 40].forEach((i, k) => { s.tiles[i].b = { type: kinds[k], town: kinds[k] === 'cottage' && i < 27 ? 2 + k % 3 : 0, sea: kinds[k] === 'cottage' && i >= 27 ? 3 : 0 } })
    const b = this.board = new Board(this); b.setState(s)
    const L = [4, 2, 5, 3]; let k = 0
    const cycle = () => { const w = S.water(s, L[k++ % 4]); b.flood(w, .45); this.time.delayedCall(6500, () => { b.ebb(w, .5); this.time.delayedCall(2600, () => { b.streams = null; cycle() }) }) }
    cycle()
    this.add.rectangle(852, 0, W - 852, H, C.ink).setOrigin(0).setDepth(200)
    const x = 890, put = o => o.setDepth(210)
    put(text(this, x - 2, 60, 'Slack\nWater', 92, C.cream, { head: true, lead: -34 }))
    put(text(this, x, 262, 'Build a town on a tidal flat. Every building works twice: once dry, once drowned.', 21, C.blue, { wrap: 340, lead: 2 }))
    let y = 366
    const run = save.run && !save.run.over
    if (run) { put(button(this, x, y, 330, 54, `Back to tide ${save.run.t + 1} of 12`, () => { sfx.click(); this.scene.start('Game', { state: save.run }) }, { fill: C.amber, size: 22, head: true })); y += 64 }
    put(button(this, x, y, 330, 54, save.runs || run ? 'New shore' : 'Start', () => { sfx.click(); this.start() }, { fill: run ? C.cream : C.amber, size: 22, head: true })); y += 78
    if (save.runs) {
      put(text(this, x, y, 'Endings found', 16, C.blue))
      const e = [['shore', 'Hold the shore', 'town'], ['sea', 'Let it in', 'sea'], ['slack', 'Slack water', 'calm']]
      e.forEach(([id, name, ic], n) => { const got = save.endings[id]; if (got) put(icon(this, x + 12, y + 38 + n * 28, ic, 22)); put(text(this, x + 32, y + 26 + n * 28, got ? name : id === 'slack' ? '?  Something else' : name, 19, got ? C.cream : 0x6f8d92)) })
      put(text(this, x + 200, y, 'Most at the end', 16, C.blue)); put(text(this, x + 200, y + 26, `${save.best.town} townsfolk\n${save.best.sea} seafolk`, 19, C.cream, { lead: 5 }))
    }
    const m = put(button(this, W - 56, 16, 40, 40, '', () => m.icon.setTexture(toggleMute() ? 'i_mute' : 'i_sound'), { icon: save.muted ? 'mute' : 'sound', ghost: true }))
    this.input.keyboard.on('keydown-ENTER', () => run ? this.scene.start('Game', { state: save.run }) : this.start())
    this.input.keyboard.on('keydown-M', () => m.icon.setTexture(toggleMute() ? 'i_mute' : 'i_sound'))
  }
  start() {
    // The very first run goes straight to a gentle shore. After that, you pick.
    if (!save.runs) { const state = S.newRun({ seed: 2098, shore: 'creeks', pool: poolFor(0), first: true }); save.run = state; store(); this.scene.start('Game', { state }) }
    else this.scene.start('Shore', {})
  }
  update(_, dt) { this.board.update(dt) }
}
