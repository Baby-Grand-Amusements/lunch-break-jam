import Phaser from 'phaser';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/cabin/400.css';
import '@fontsource/cabin/700.css';
import { makeArt } from './art.js';
import { Sound } from './audio.js';
import { save } from './save.js';
import { VW, VH, view } from './view.js';
import { Title } from './title.js';
import { Fair } from './fair.js';

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  async create() {
    await Promise.all(['400 20px "IM Fell English SC"', 'italic 400 20px "IM Fell English"', '400 20px "Cabin"', '700 20px "Cabin"'].map(f => document.fonts.load(f).catch(() => 0)));
    makeArt(this); this.game.snd = new Sound(this.sound.context, save.mute); this.scene.start('title');
  }
}
window.frostfair = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: VW * view.scale, height: VH * view.scale, backgroundColor: '#1b2333',
  scale: { mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH }, render: { antialias: true, roundPixels: false }, scene: [Boot, Title, Fair],
});
