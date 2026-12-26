// How a run closes: the river does something large, then a handbill says what happened.
import { N, W, H, WINTERS, STALLS } from './data.js';
import * as S from './sim.js';
import { txt, panel, button, F } from './ui.js';
import { BX, BY, TW, TH, BW, BH, cx, cy, iceRGB } from './board.js';
import { save, store } from './save.js';
import { VW, VH } from './view.js';
import { C } from './art.js';

export class Ending {
  constructor(sc) { this.sc = sc; this.s = sc.s; this.b = sc.board; }
  play() {
    const { s, sc } = this, how = s.over.how, win = ['fortune', 'winter', 'floe'].includes(how); sc.snd.mode = 'quiet';
    if (win) { save.wins++; save.endings[how] = (save.endings[how] || 0) + 1; const v = { fortune: `day ${s.over.day}`, winter: `${s.over.grand} grandeur`, floe: `${s.over.floe?.stalls} stalls aboard` }[how], old = save.best[how], num = x => parseInt(String(x).replace(/\D/g, '')); if (!old || (how === 'fortune' ? num(v) < num(old) : num(v) > num(old))) save.best[how] = v; if (save.winter === save.unlocked && save.unlocked < WINTERS.length - 1) { save.unlocked++; this.opened = WINTERS[save.unlocked].name; } }
    save.run = null; store();
    const wait = this['do_' + how](); sc.time.delayedCall(wait, () => this.card(how, win));
  }
  do_fortune() { const { sc, b } = this; sc.snd.play('win'); for (let k = 0; k < 16; k++) sc.time.delayedCall(k * 130, () => { b.float(120 + Math.random() * 720, 120 + Math.random() * 60, '+' + (5 + (Math.random() * 20 | 0)), '#ffd75e', 22); sc.snd.play('coin'); }); return 1700; }
  do_sunk() { this.sc.snd.play('lose'); return 1500; }
  breakAll(keep = new Set()) { // the thaw, spreading out from the channel
    const { s, b, sc } = this, order = [...Array(N).keys()].filter(i => !s.water[i] && !keep.has(i)).sort((x, y) => (s.ice[x] - s.ice[y]) + (Math.random() - 0.5) * 2);
    order.forEach((i, k) => sc.time.delayedCall(300 + k * 42, () => { const q = S.stallAt(s, i); if (q) { s.at[i] = 0; delete s.stalls[q.id]; } s.water[i] = 1; s.ice[i] = 0; s.crack[i] = 0; if (q || k % 4 === 0) { b.sink({ i, stall: q?.type, level: q?.level, path: [], swallowed: -1 }); sc.snd.play(q ? 'break' : 'crack'); sc.cameras.main.shake(90, 0.003); } b.refresh(); }));
    return 300 + order.length * 42 + 700;
  }
  do_thaw() { const t = this.breakAll(); this.sc.time.delayedCall(t - 500, () => this.sc.snd.play('lose')); return t; }
  do_winter() {
    const { s, b, sc } = this, p = S.palace(s), o = p.tiles[0]; sc.snd.play('frost'); const v = sc.add.image(BX + BW * 0.79, BY + 330, 'oldwinter').setOrigin(0.5, 1).setScale(0.4, 0.42).setDepth(50).setAlpha(0.97); sc.tweens.add({ targets: v, y: BY + 206, duration: 3000, ease: 'Sine.out' }); sc.tweens.add({ targets: v, scaleY: 0.427, duration: 1900, yoyo: true, repeat: -1, delay: 3000, ease: 'Sine.inOut' }); b.snow.frequency = 12; b.snow.start();
    const d = i => Math.hypot(S.X(i) - S.X(o), S.Y(i) - S.Y(o)); for (let i = 0; i < N; i++) sc.time.delayedCall(400 + d(i) * 170, () => { if (s.water[i] && !s.at[i]) { s.water[i] = 0; b.shards.explode(4, cx(i), cy(i)); } if (!s.water[i]) { s.ice[i] = 9 + Math.random() * 2; s.crack[i] = 0; } b.refresh(); });
    for (let k = 1; k < 4; k++) sc.time.delayedCall(k * 650, () => sc.snd.play('frost')); sc.time.delayedCall(2300, () => sc.snd.play('win')); return 5200;
  }
  do_floe() {
    const { s, b, sc } = this, r = S.region(s, S.bandstand(s).i).tiles, t = this.breakAll(r); const slab = sc.add.graphics().setDepth(4.5);
    for (const i of r) { const [R, G, B] = iceRGB(Math.max(5, s.ice[i])); slab.fillStyle(0x4f8aa3).fillRect(cx(i) - TW / 2, cy(i) - TH / 2 + 6, TW, TH + 2); } for (const i of r) { const [R, G, B] = iceRGB(Math.max(5, s.ice[i])); slab.fillStyle((R << 16) | (G << 8) | B).fillRect(cx(i) - TW / 2, cy(i) - TH / 2, TW + 0.5, TH); }
    sc.time.delayedCall(t - 300, () => { sc.snd.play('win'); const mv = [slab]; for (const i of r) { const q = s.at[i]; if (q) { const v = b.sprites.get(q), g = b.glows.get(q); mv.push(v); if (g) mv.push(g); b.sprites.delete(q); b.glows.delete(q); } } for (const i of r) { s.water[i] = 1; s.at[i] = 0; } b.refresh(); sc.tweens.add({ targets: mv, x: '+=1000', duration: 6500, ease: 'Sine.in' }); sc.tweens.add({ targets: mv, y: '+=5', duration: 700, yoyo: true, repeat: 8, ease: 'Sine.inOut' }); }); return t + 3600;
  }
  card(how, win) {
    const { s, sc } = this, o = s.over, D = 5002, w = WINTERS[s.winter];
    const T = { fortune: ['A Fortune Ashore', `On day ${o.day} the last sledge reached the steps. ${o.shore} gold, dry and counted. Behind you, the band played on, with rather less conviction.`], winter: ['The Winter’s Court', 'At dusk the river began to give. Then something enormous sat down in your palace, looked about, and approved. There was no thaw that year.'], floe: ['The Fair That Sailed', `The river broke, and your corner of it simply left. ${o.floe?.stalls} stalls, one band, and tide enough for France. Nobody aboard had paid for a crossing.`], thaw: ['The Thaw', 'At dusk on the tenth day the river took back its floor, one stall at a time.'], sunk: ['The Bandstand Is Gone', `It went down on day ${o.day}, strongbox first. The band kept time to the end, then swam.`] }[how];
    const tips = []; if (how === 'thaw' || how === 'sunk') { if (how === 'sunk') tips.push(o.gold >= 50 ? `There was ${o.gold} gold in the strongbox. That much weighs ${Math.floor(o.gold / 25)}.` : 'Ice under the bandstand can be packed thicker, or the whole thing moved.'); if (o.shore) tips.push(`You were ${S.goldGoal(s) - o.shore} gold short of a fortune.`); if (o.grand) tips.push(`Your palace reached ${o.grand}. Old Winter wanted ${S.grandGoal(s)}.`); if (how === 'thaw') tips.push(o.floe ? `A slab floated free with ${o.floe.stalls} stalls aboard, and foundered at the first bridge. A fuller fair might have made it.` : 'One loose slab floated off downriver, quite unharmed, carrying a chair and a very calm goose.'); }
    if (this.opened) tips.push(`Unlocked: ${this.opened}.`);
    if (how === 'winter') sc.midX = 278; const m = sc.openModal(520, 400, T[0]); if (how === 'winter' || how === 'floe') m.items[0].setAlpha(0.35); m.add(txt(sc, m.cx, m.y + 62, T[1], 19, { font: F.it, style: 'italic', align: 'center', ox: 0.5, wrap: 450, depth: D }));
    const st = [['Ashore', o.shore], ['Grandeur', o.grand], ['Guests', s.stats.guests], ['Best day', s.stats.best], ['Lost', s.stats.sunk]]; st.forEach(([l, v], i) => { const x = m.x + 58 + i * 101; m.add(txt(sc, x, m.y + 172, String(v), 27, { style: '700', ox: 0.5, depth: D })); m.add(txt(sc, x, m.y + 204, l, 14, { ox: 0.5, depth: D, color: '#5a5140' })); });
    m.add(txt(sc, m.cx, m.y + 236, tips.join('\n'), 15.5, { ox: 0.5, align: 'center', wrap: 460, depth: D, gap: 2 }));
    const again = () => { save.runs++; store(); sc.scene.restart({ cont: false }); }; m.ok = again;
    m.add(button(sc, m.cx - 190, m.y + 330, 186, 50, { label: 'Another fair', fill: '#e9b44c', center: true, size: 21, font: F.head, depth: D, click: again })); m.add(button(sc, m.cx + 4, m.y + 330, 186, 50, { label: 'Title page', center: true, size: 21, font: F.head, depth: D, click: () => sc.scene.start('title') }));
  }
}
