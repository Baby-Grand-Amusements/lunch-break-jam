import * as Phaser from 'phaser'
import '@fontsource/alegreya/latin-800.css'
import '@fontsource/cabin/latin-500.css'
import '@fontsource/cabin/latin-700.css'
import { W, H, R } from './ui.js'
import { Title } from './scenes/title.js'
import { Shore } from './scenes/shore.js'
import { Game } from './scenes/game.js'
import { makeTextures } from './gfx/textures.js'

class Boot extends Phaser.Scene {
  constructor() { super('Boot') }
  create() {
    makeTextures(this)
    const go = () => this.scene.start('Title')
    Promise.all(['800 20px Alegreya', '500 20px Cabin', '700 20px Cabin'].map(f => document.fonts.load(f))).then(go, go)
  }
}
const game = new Phaser.Game({
  type: Phaser.AUTO, width: W * R, height: H * R, backgroundColor: '#10282e', parent: 'game', dom: { createContainer: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, render: { antialias: true, roundPixels: false },
  fps: { min: 5 }, scene: [Boot, Title, Shore, Game],
})
if (import.meta.env.DEV || location.hash === '#test') window.SW = game
