import Phaser from 'phaser';
import { C, hex, weatherIcon, canvas } from './art.js';
import { txt, panel, button, F } from './ui.js';
import { setup, VW, VH } from './view.js';
import { save, store } from './save.js';
import { WINTERS, RIVERS } from './data.js';
import { Board, cx, cy } from './board.js';
import * as S from './sim.js';

export const ENDINGS = { fortune: 'A Fortune Ashore', winter: 'The Winter’s Court', floe: 'The Fair That Sailed' };
export class Title extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    setup(this); const snd = this.game.snd; if (snd) snd.mode = 'morning';
    const s = S.newGame(42, 'reach', 0); s.gold = 999; s.blocks = 99; // a little fair to look at
    for (const [t, x, y] of [['ale', 1, 5], ['elephant', 2, 2], ['oven', 10, 2], ['fiddler', 1, 3], ['press', 11, 5], ['seer', 0, 1], ['rink', 11, 3], ['carver', 9, 5], ['brazier', 10, 4], ['hut', 2, 6]]) { s.offer[0] = t; S.buy(s, 0, S.idx(x, y)); }
    S.saw(s, S.idx(3, 6)); S.saw(s, S.idx(1, 6));
    for (const [x, y, n] of [[8, 6, 3], [9, 6, 5], [10, 6, 4]]) for (let k = 0; k < n; k++) { s.laid = {}; S.lay(s, S.idx(x, y)); }
    this.board = new Board(this); this.board.bind(s); this.s = s; this.board.snow.start(); this.run_ = S.startDay(s, 5); this.acc = 0; this.ice0 = s.ice.slice();
    this.add.rectangle(0, 0, VW, VH, 0x1b2333, 0.28).setOrigin(0).setDepth(1300);
    this.add.rectangle(948, 0, VW, VH, 0x1b2333, 1).setOrigin(0).setDepth(1300);
    const D = 2000; panel(this, 262, 78, 420, 350, { depth: D });
    txt(this, 470, 100, 'Frost Fair', 74, { font: F.head, ox: 0.5, depth: D + 1 });
    this.add.graphics().setDepth(D + 1).lineStyle(1.5, hex(C.ink)).lineBetween(300, 194, 640, 194).lineBetween(300, 197, 640, 197);
    txt(this, 470, 208, 'The river has frozen. You have ten days\nto build a fair on it, and it has ten days\nto swallow one.', 21, { font: F.it, style: 'italic', align: 'center', ox: 0.5, depth: D + 1 });
    const go = (cont) => { snd?.play('bell'); if (!cont) { save.runs++; store(); } this.scene.start('fair', { cont }); };
    if (save.run) { button(this, 312, 304, 158, 58, { label: 'Carry on', sub: `Day ${save.run.day}, ${RIVERS[save.run.river].name}`, fill: '#e9b44c', size: 20, center: true, font: F.head, depth: D + 1, click: () => go(true) }); button(this, 474, 304, 158, 58, { label: 'New fair', sub: 'Leaves the old one', size: 20, center: true, font: F.head, depth: D + 1, click: () => go(false) }); }
    else button(this, 362, 304, 218, 58, { label: 'Open the fair', fill: '#e9b44c', size: 25, center: true, font: F.head, depth: D + 1, click: () => go(false) });
    const w = () => WINTERS[save.winter]; const lab = txt(this, 470, 374, '', 18, { font: F.head, ox: 0.5, depth: D + 1 }), sub = txt(this, 470, 396, '', 14, { ox: 0.5, depth: D + 1 });
    const show = () => { lab.setText(w().name); sub.setText(`${w().text} ${w().gold} gold, or ${w().grand} grandeur.`); }; show();
    if (save.unlocked > 0) for (const [d, x, s2] of [[-1, 300, '<'], [1, 612, '>']]) button(this, x, 372, 30, 30, { label: s2, center: true, depth: D + 1, click: () => { save.winter = Phaser.Math.Clamp(save.winter + d, 0, save.unlocked); store(); snd?.play('click'); show(); } });
    // side bill: endings found
    panel(this, 962, 78, 304, 350, { depth: D }); txt(this, 1112, 96, 'Endings Found', 26, { font: F.head, ox: 0.5, depth: D + 1 });
    const E = [['fortune', 'i_gold', 'Sledge enough gold ashore before the thaw.'], ['winter', 'i_winter', 'Raise an ice palace grand enough to stop the thaw.'], ['floe', 'i_saw', 'Nobody in town talks about this one.']];
    E.forEach(([k, ic, t], i) => { const y = 146 + i * 86, got = save.endings[k]; this.add.image(996, y + 26, ic).setScale(0.7).setDepth(D + 1).setAlpha(got || k !== 'floe' ? 1 : 0.2); txt(this, 1026, y, k === 'floe' && !got ? '?' : ENDINGS[k], 19, { font: F.head, depth: D + 1 }); txt(this, 1026, y + 23, got ? `Reached ${got} ${got === 1 ? 'time' : 'times'}. Best: ${save.best[k]}` : t, 14.5, { wrap: 218, depth: D + 1, color: got ? C.green : '#5a5140' }); });
    txt(this, 1112, 400, save.runs ? `${save.runs} ${save.runs === 1 ? 'fair' : 'fairs'} opened, ${save.wins} won` : 'Ten days. About ten minutes.', 14, { ox: 0.5, depth: D + 1, color: '#5a5140' });
    button(this, 1216, 14, 48, 40, { icon: save.mute ? 'i_mute' : 'i_sound', is: 0.42, depth: D, click: b => { save.mute = !save.mute; store(); snd?.mute(save.mute); b.icon.setTexture(save.mute ? 'i_mute' : 'i_sound'); } });
    txt(this, 470, 612, 'Drawn and scored in code for the Lunch Break Jam. Typefaces: IM Fell English by Igino Marini, and Cabin by Impallari Type.', 14, { ox: 0.5, depth: D, color: '#cdd6e0' });
    this.input.keyboard.on('keydown-ENTER', () => go(!!save.run)); this.input.keyboard.on('keydown-SPACE', () => go(!!save.run));
  }
  update(t, dt) { this.board.tick(dt, 0.75); this.acc += Math.min(dt, 200); while (this.acc > 100) { this.acc -= 100; if (this.run_.t < 14) S.step(this.s, this.run_, 0.1); else { for (const g of this.run_.guests) { g.visits = 2; g.seen = []; } this.run_.t = 6; } this.s.strain.fill(0); this.s.crack.fill(0); this.s.ice = this.ice0.slice(); this.s.gold = 0; } this.board.syncGuests(this.run_, dt); }
}
