import Phaser from 'phaser';
import { W, H, N, DAYS, STALLS, WEATHER, NEWS, FAVOURS, WINTERS, RIVERS, DEMANDS, DEMAND_DAYS, GRAND } from './data.js';
import * as S from './sim.js';
import { C, hex } from './art.js';
import { txt, panel, button, bar, F } from './ui.js';
import { setup, cover } from './view.js';
import { save, store } from './save.js';
import { Board, SC, BX, BY, BW, BH, TW, TH, cx, cy, tileAt } from './board.js';
import { Ending } from './ending.js';

const RED = 0xc4432d, AMB = 0xdc9f33, GRN = 0x4f7352, INK = hex(C.ink), WHITE = 0xffffff;
const one = v => (Math.round(v * 10) / 10).toString();
const TOOLS = [
  ['saw', 'Q', 'Saw a hole', '1 hand', 'Cut a tile out of the ice for blocks: 1 for every 4 inches. Cracks run to open water and stop there, so a hole can save a street. Ice beside water holds 1 less.'],
  ['patch', 'W', 'Pack ice', '1 block', '+2 inches, and mends one crack. Works during the day too. Filling open water takes 2 blocks.'],
  ['lay', 'E', 'Raise tower', 'blocks', 'Lay a course of the ice palace. The first course takes 1 block, the second 2, and so on up to 5. One course per tower per day.'],
  ['move', 'A', 'Move', '1 hand', 'Drag a stall somewhere safer. Mornings only. The elephant walks for free.'],
  ['sell', 'S', 'Pack up', 'half back', 'Take a stall down for half its price. Mornings only.'],
  ['rope', 'D', 'Rope off', '1 hand', 'While the fair is open: clear everyone off one tile and shut it for the day.'],
];
const ICONS = { saw: 'i_saw', patch: 'i_patch', lay: 'i_tower', move: 'i_move', sell: 'i_sell', rope: 'i_rope' };

export class Fair extends Phaser.Scene {
  constructor() { super('fair'); }
  init(d) { this.cont = d?.cont; }
  create() {
    setup(this); this.snd = this.game.snd; this.board = new Board(this);
    if (this.cont && save.run) this.s = structuredClone(save.run);
    else { const seed = (Math.random() * 1e9) | 0, rv = save.runs <= 1 ? 'reach' : Phaser.Math.RND.pick(Object.keys(RIVERS)); this.s = S.newGame(seed, rv, save.winter); }
    this.mode = 'morning'; this.tool = null; this.rev = 0; this.hover = -1; this.speed = 1; this.paused = false; this.acc = 0; this.modal = null; this.run_ = null; this.fc = null; this.hint = null; this.dayLight = 0; this.midX = 0;
    this.board.bind(this.s); this.buildUI(); this.bindInput(); this.persist(); this.morning(true);
    this.cameras.main.fadeIn(350, 27, 35, 51); this.ask();
  }
  persist() { save.run = this.s.over ? null : structuredClone(this.s); store(); }

  // ---------- layout ----------
  buildUI() {
    // top slip: day, resources, weather
    panel(this, 10, 6, 924, 52, { depth: 1990, plain: true });
    this.tDay = txt(this, 24, 10, '', 23, { font: F.head, depth: 2000 }); this.gTop = this.add.graphics().setDepth(2000);
    const res = (k, x, ic) => { this.add.image(x, 31, ic).setScale(0.52).setDepth(2000); return txt(this, x + 19, 31, '', 21, { style: '700', oy: 0.5, depth: 2000 }); };
    this.tGold = res('gold', 222, 'i_gold'); this.tBlocks = res('blocks', 306, 'i_block'); this.tHands = res('hands', 378, 'i_hand'); this.tGuests = res('guests', 440, 'i_guest');
    this.wi = [this.add.image(520, 31, 'w_clear').setScale(0.55).setDepth(2000), this.add.image(738, 31, 'w_clear').setScale(0.55).setDepth(2000)];
    this.tw = [txt(this, 542, 12, '', 15, { style: '700', depth: 2000 }), txt(this, 760, 12, '', 15, { style: '700', depth: 2000 })]; this.tw2 = [txt(this, 542, 31, '', 13, { depth: 2000 }), txt(this, 760, 31, '', 13, { depth: 2000 })];
    // the two bills
    panel(this, 954, 60, 316, 178, { depth: 1990 }); txt(this, 1110, 68, 'Two Ways to Win', 21, { font: F.head, ox: 0.5, depth: 2000 });
    this.add.image(980, 122, 'i_gold').setScale(0.6).setDepth(2000); this.add.image(980, 184, 'i_winter').setScale(0.6).setDepth(2000); this.gGoal = this.add.graphics().setDepth(2000);
    this.tG1 = txt(this, 1004, 98, '', 16, { style: '700', depth: 2000 }); this.tG1b = txt(this, 1004, 134, '', 13, { depth: 2000, color: '#5a5140' });
    this.tG2 = txt(this, 1004, 158, '', 16, { style: '700', depth: 2000 }); this.tG2b = txt(this, 1004, 195, '', 13, { depth: 2000, color: '#5a5140' });
    // reading panel
    panel(this, 954, 242, 316, 318, { depth: 1990 }); this.pT = txt(this, 972, 253, '', 23, { font: F.head, depth: 2000 }); this.pB = txt(this, 972, 284, '', 16, { wrap: 280, depth: 2000, gap: 1 }); this.gP = this.add.graphics().setDepth(2000); this.pC = txt(this, 972, 0, '', 15, { wrap: 280, depth: 2000, gap: 1 });
    // system buttons
    this.bSpeed = button(this, 1070, 8, 48, 44, { icon: 'i_speed', click: () => this.toggleSpeed(), over: () => this.note('Speed', 'Run the day at double speed. Key: F') });
    this.bPause = button(this, 1122, 8, 48, 44, { icon: 'i_pause', click: () => this.togglePause(), over: () => this.note('Pause', 'Stop the clock. You can still saw, pack ice and rope off while it is stopped. Key: Space') });
    this.bMute = button(this, 1174, 8, 48, 44, { icon: save.mute ? 'i_mute' : 'i_sound', click: () => this.toggleMute() }); button(this, 1224, 8, 46, 44, { icon: 'i_menu', click: () => this.menu() });
    this.tRiver = txt(this, 956, 30, RIVERS[this.s.river].name, 17, { font: F.head, oy: 0.5, wrap: 100, gap: -4, depth: 2000 }).setStroke('#e6eef3', 4);
    // tools
    this.tb = {};
    TOOLS.forEach(([k, key, label, sub, help], i) => { this.tb[k] = button(this, 474 + (i % 3) * 157, 566 + ((i / 3) | 0) * 50, 153, 47, { icon: ICONS[k], label, sub, key, click: () => this.pick(k), over: () => { this.over = k; this.panelText(); }, out: () => { this.over = null; this.panelText(); } }); });
    const act = (k, key, x, icon, fn, help) => { this.tb[k] = button(this, x, 666, 153, 47, { icon, label: ' ', sub: ' ', key, click: fn, over: () => { this.over = k; this.panelText(); }, out: () => { this.over = null; this.panelText(); } }); };
    act('sledge', 'Z', 474, 'i_sledge', () => this.doSledge()); act('hire', 'X', 631, 'i_hire', () => this.doHire()); act('winter', 'C', 788, 'i_winter', () => this.doOffering());
    this.bReroll = button(this, 322, 536, 144, 28, { icon: 'i_dice', label: 'New offers: 2', is: 0.36, size: 13.5, key: 'R', click: () => this.doReroll() });
    this.bGo = button(this, 954, 566, 316, 147, { label: 'Open the fair', sub: 'Space', fill: '#e9b44c', size: 34, font: F.head, center: true, click: () => this.mode === 'day' ? this.togglePause() : this.go() }); this.bGo.lab.y -= 4; this.bGo.sub.y += 14;
    this.gDay = this.add.graphics().setDepth(2003);
    this.cards = [];
    // hint ribbon
    this.rib = panel(this, 200, 66, 560, 40, { depth: 1996, plain: true, fill: '#fff6de' }).setVisible(false); this.tHint = txt(this, 478, 84, '', 16.5, { font: F.it, style: 'italic', ox: 0.5, oy: 0.5, depth: 1997 });
    this.gOver = this.add.graphics().setDepth(1160); this.gPath = this.add.graphics().setDepth(6.5); this.nums = []; this.marks = [];
    for (let i = 0; i < N; i++) { this.nums.push(this.add.image(cx(i) - TW / 2 + 12, cy(i) - TH / 2 + 10, 'num_n0').setScale(0.5).setDepth(1140).setVisible(false)); this.marks.push(this.add.image(cx(i) + TW / 2 - 13, cy(i) - TH / 2 + 12, 'mk_crack').setScale(0.42).setDepth(1165).setVisible(false)); }
    this.ghost = this.add.image(0, 0, 's_ale').setOrigin(0.5, 0.9).setScale(SC).setAlpha(0.75).setDepth(1155).setVisible(false); this.tags = []; for (let i = 0; i < 10; i++) this.tags.push(txt(this, 0, 0, '', 14.5, { style: '700', ox: 0.5, oy: 0.5, depth: 1210 }).setStroke('#fff8e6', 4).setVisible(false));
    this.tToast = txt(this, 0, 0, '', 17, { style: '700', color: '#fff', ox: 0.5, oy: 0.5, depth: 4000 }).setStroke(C.ink, 5).setVisible(false);
  }
  drawCards() {
    this.cards.forEach(c => c.forEach(o => o.kill ? o.kill() : o.destroy())); this.cards = []; const s = this.s;
    s.offer.forEach((t, k) => {
      const x = 10 + k * 153, y = 566; if (!t) { this.cards.push([panel(this, x, y, 150, 147, { depth: 1990, plain: true, fill: '#d8cba9' }), this.add.image(x + 73, y + 62, 'crate').setScale(0.5).setDepth(2001), txt(this, x + 73, y + 98, 'Sold', 21, { font: F.head, ox: 0.5, depth: 2001, color: '#6b5f47' }), txt(this, x + 73, y + 122, s.day < DAYS ? 'New stock at dawn' : 'Sold out for good', 13, { ox: 0.5, depth: 2001, color: '#6b5f47' })]); return; }
      const d = STALLS[t], c = S.cost(s, t), poor = s.gold < c, a = [];
      const b = button(this, x, y, 150, 147, { label: '', key: String(k + 1), click: () => this.pick('card' + k), over: () => { this.over = 'card' + k; this.panelText(); }, out: () => { this.over = null; this.panelText(); } }); b.sel(this.tool === 'card' + k); a.push(b);
      a.push(this.add.image(x + 73, y + 90, 's_' + t).setOrigin(0.5, 0.9).setScale(0.36).setDepth(2002)); a.push(txt(this, x + 73, y + 90, d.name, 15.5, { style: '700', ox: 0.5, depth: 2002 }));
      a.push(this.add.image(x + 26, y + 124, 'i_gold').setScale(0.4).setDepth(2002)); a.push(txt(this, x + 39, y + 114, String(c), 17, { style: '700', color: poor ? '#b3230f' : C.ink, depth: 2002 }));
      a.push(txt(this, x + 136, y + 114, `weighs ${d.w}`, 14, { ox: 1, depth: 2002, color: '#5a5140' })); if (d.fire) a.push(this.add.image(x + 18, y + 18, 'i_fire').setScale(0.42).setDepth(2002));
      if (poor) { b.enable(false); a.slice(1).forEach(o => o.setAlpha(0.55)); } this.cards.push(a);
    });
  }
  // ---------- input ----------
  bindInput() {
    const k = this.input.keyboard;
    this.input.on('pointermove', p => { const t = this.modal || p.worldX > 940 ? -1 : tileAt(p.worldX, p.worldY); if (t !== this.hover) { this.hover = t; this.overlay(); this.panelText(); } });
    this.input.on('pointerdown', p => { if (this.modal || this.mode === 'end') return; if (p.rightButtonDown()) return this.pick(null); const t = tileAt(p.worldX, p.worldY); if (t < 0) return; this.hover = t; this.useTool(t); });
    k.on('keydown', e => {
      if (e.repeat) return; const c = e.key.toLowerCase();
      if (this.modal) { if (c === 'escape' && this.modal.esc) this.modal.esc(); else if ((c === ' ' || c === 'enter') && this.modal.ok) this.modal.ok(); return; }
      if (this.mode === 'end') return;
      const tool = TOOLS.find(t => t[1].toLowerCase() === c); if (tool) return this.pick(tool[0]);
      if ('123'.includes(c) && c) return this.pick('card' + (c - 1));
      ({ z: () => this.doSledge(), x: () => this.doHire(), c: () => this.doOffering(), r: () => this.doReroll(), f: () => this.toggleSpeed(), m: () => this.toggleMute(), escape: () => this.tool ? this.pick(null) : this.menu(), p: () => this.mode === 'day' && this.togglePause(), ' ': () => this.mode === 'day' ? this.togglePause() : this.go(), enter: () => this.mode === 'morning' && this.go() })[c]?.();
    });
    this.game.events.on('blur', this.onBlur, this); this.events.once('shutdown', () => this.game.events.off('blur', this.onBlur, this));
  }
  onBlur() { if (this.mode === 'day' && !this.paused && !this.modal) this.togglePause(); }
  toast(msg, x, y) { if (!msg) return; const p = this.input.activePointer; this.tToast.setText(msg).setPosition(Phaser.Math.Clamp(x ?? p.worldX, 150, 1130), Phaser.Math.Clamp((y ?? p.worldY) - 26, 20, 700)).setAlpha(1).setVisible(true); this.tweens.killTweensOf(this.tToast); this.tweens.add({ targets: this.tToast, alpha: 0, y: '-=16', delay: 1100, duration: 500, onComplete: () => this.tToast.setVisible(false) }); }
  no(msg) { this.snd.play('no'); this.toast(msg); return false; }
  pick(t) {
    if (this.modal || this.mode === 'end' || this.mode === 'dusk') return; const s = this.s, day = this.mode === 'day';
    if (t && t === this.tool) t = null; this.moveFrom = null;
    if (t?.startsWith('card')) { const k = s.offer[+t[4]]; if (!k) return; if (day) return this.no('Stalls go up in the morning'); if (s.gold < S.cost(s, k)) return this.no('Not enough gold'); }
    if (day && (t === 'move' || t === 'sell')) return this.no('Mornings only');
    if (t === 'rope' && !day) return this.no('Only while the fair is open');
    if ((t === 'saw' || t === 'rope') && s.hands < 1) return this.no('No hands left today');
    if (t === 'patch' && s.blocks < 1) return this.no('No ice blocks. Saw some first');
    if (t === 'lay' && s.blocks < 1) return this.no('No ice blocks. Saw some first');
    this.tool = t; if (t) this.snd.play('click'); this.refresh(true);
  }
  changed(saveIt = true) { this.rev++; this.fc = null; this.pv = null; this.board.refresh(); this.refresh(); if (saveIt && this.mode === 'morning') this.persist(); }
  useTool(i) {
    const s = this.s, t = this.tool, day = this.mode === 'day'; if (this.mode === 'dusk') return;
    if (!t) { if (!day && s.at[i] && s.stalls[s.at[i]].type === 'elephant') { this.tool = 'move'; this.moveFrom = i; this.snd.play('trumpet'); this.refresh(); } return; }
    if (t.startsWith('card')) {
      const k = +t[4], type = s.offer[k], why = S.canPlace(s, type, i); if (why) return this.no(why);
      const q = S.buy(s, k, i); if (!q) return this.no('Not enough gold'); this.tool = null; this.did('place'); this.snd.play(type === 'elephant' ? 'trumpet' : 'place'); this.changed(); this.board.pop(q.id); this.board.shards.explode(6, cx(i), cy(i) + 12);
    } else if (t === 'saw') {
      const why = S.canSaw(s, i); if (why) return this.no(why); const n = S.saw(s, i); this.snd.play('saw'); this.board.drops.explode(10, cx(i), cy(i)); this.board.float(cx(i), cy(i) - 10, `+${n} ${n > 1 ? 'blocks' : 'block'}`, '#dff4fb', 17); this.did('saw'); if (!s.hands) this.tool = null; this.changed(); this.loose();
    } else if (t === 'patch') {
      const why = S.canPatch(s, i); if (why) return this.no(why); S.patch(s, i); this.snd.play('block'); this.board.float(cx(i), cy(i) - 10, '+2 in', '#dff4fb', 17); if (!s.blocks) this.tool = null; this.did('patch'); this.changed();
    } else if (t === 'lay') {
      const why = S.canLay(s, i); if (why) return this.no(why); S.lay(s, i); const q = S.stallAt(s, i); this.snd.play('tower', q.level); if (!s.blocks) this.tool = null; this.did('lay'); this.changed(); this.board.pop(q.id); this.favour();
    } else if (t === 'move') {
      if (this.moveFrom == null) { const why = S.canMove(s, i, null); if (why) return this.no(why); this.moveFrom = i; this.snd.play('click'); this.refresh(); }
      else if (i === this.moveFrom) { this.moveFrom = null; this.tool = null; this.refresh(); }
      else { const why = S.canMove(s, this.moveFrom, i); if (why) return this.no(why); S.move(s, this.moveFrom, i); this.moveFrom = null; this.tool = null; this.snd.play('place'); this.changed(); this.board.pop(s.at[i]); }
    } else if (t === 'sell') {
      const q = S.stallAt(s, i); if (!q) return this.no('Nothing there to pack up'); if (q.type === 'bandstand') return this.no('The bandstand stays'); const g = S.pack(s, i); this.snd.play('coin'); this.board.float(cx(i), cy(i), g ? `+${g}` : 'blocks back'); this.changed();
    } else if (t === 'rope') { if (S.rope(s, this.run_, i)) { this.snd.play('place'); this.tool = null; this.refresh(); } }
  }
  loose() { const f = S.floe(this.s); if (f && !this.s.loose) { this.s.loose = true; this.snd.play('groan'); this.toast('The bandstand’s ice is cut free. It bobs a little.', cx(S.bandstand(this.s).i), cy(S.bandstand(this.s).i) - 40); } else if (!f) this.s.loose = false; }
  doSledge() {
    const s = this.s; if (this.modal || !['morning', 'day'].includes(this.mode)) return; const why = S.canSledge(s); if (why) return this.no(why); const b = S.bandstand(s), n = S.sledge(s); this.snd.play('sledge'); this.did('sledge');
    const v = this.add.image(cx(b.i), cy(b.i) + 14, 'sledge').setScale(0.5).setDepth(1000), up = S.Y(b.i) < 3; this.tweens.add({ targets: v, x: v.x + 90, y: up ? BY - 20 : BY + BH + 20, duration: 900, ease: 'Sine.inOut', onComplete: () => { v.destroy(); this.board.float(v.x, v.y, `${n} ashore`, '#ffe08a', 18); this.snd.play('coin'); } });
    this.changed(); if (s.over) this.finish(); else this.favour();
  }
  doHire() { if (this.modal || !['morning', 'day'].includes(this.mode)) return; if (!S.hire(this.s)) return this.no('Not enough gold'); this.snd.play('coin'); this.changed(); }
  doOffering() { if (this.modal || !['morning', 'day'].includes(this.mode)) return; const why = S.canOffer(this.s); if (why) return this.no(why); S.offering(this.s); this.snd.play('frost'); this.toast('Old Winter leans closer. +1 inch tonight.'); this.changed(); }
  doReroll() { if (this.modal || this.mode !== 'morning') return; if (!S.reroll(this.s)) return this.no('Not enough gold'); this.tool = null; this.snd.play('click'); this.changed(); }
  toggleSpeed() { this.speed = this.speed === 1 ? 2 : 1; this.bSpeed.sel(this.speed === 2); this.snd.play('click'); }
  togglePause() { if (this.mode !== 'day') return; this.paused = !this.paused; this.bPause.icon.setTexture(this.paused ? 'i_play' : 'i_pause'); this.bPause.sel(this.paused); this.snd.play('click'); this.refresh(); }
  toggleMute() { save.mute = !save.mute; store(); this.snd.mute(save.mute); this.bMute.icon.setTexture(save.mute ? 'i_mute' : 'i_sound'); }

  // ---------- hints: one line at a time, only on early runs, only when they matter ----------
  did(k) { if (!save.hints[k]) { save.hints[k] = 1; store(); } }
  hintLine() {
    const s = this.s, h = save.hints; if (this.mode === 'day') { if (this.groaning && (h.groan || 0) < 3) return (this.paused ? 'Paused: the red tile is groaning.' : 'Groaning!') + ' Rope it off, pack ice on it, or sledge gold off the bandstand.'; if (this.paused) return 'Paused. You can still saw, pack ice, rope off and sledge.'; return ''; }
    if (this.mode !== 'morning') return '';
    if (this.tool?.startsWith('card')) return !h.place ? 'White ice is thick. Dark ice is thin. The number is how much weight each tile holds.' : '';
    if (this.tool) return this.tool === 'move' ? (this.moveFrom == null ? 'Which stall?' : 'Move it where?') : '';
    if (s.day < 3 && !h.place) return 'Pick a stall below, then a spot on the ice.';
    if (s.day < 3 && !h.open) return 'Crosses and triangles show what today’s crowd will probably break. Ready? Open the fair.';
    if (s.day >= 2 && s.day < 6 && !h.sledge) return 'Gold weighs down the bandstand, and only counts once a sledge takes it ashore.';
    if (s.day >= 2 && s.day < 6 && !h.saw) return 'Saw a hole for ice blocks. Blocks thicken ice, or build a palace.';
    if (s.day >= 3 && s.day < 7 && !h.lay && s.blocks) return 'Raise a tower and Old Winter may take an interest.';
    if (s.day === 8) return 'Word is out that the ice is going. Guests pay more every day from now on.';
    if (s.day === 10) return 'The last day. Guests pay triple, and at dusk the river takes everything.';
    return '';
  }
  // ---------- reading the ice ----------
  base() { if (!this.fc && this.mode === 'morning') this.fc = S.forecast(this.s, 3); return this.fc; }
  preview() { // what the tool in hand would do on the tile under the pointer
    const i = this.hover, t = this.tool; if (i < 0 || !t || this.mode !== 'morning') return null; const key = `${t}|${i}|${this.rev}|${this.moveFrom}`; if (this.pv?.key === key) return this.pv;
    const c = S.clone(this.s); let ok = false;
    if (t.startsWith('card')) ok = !!S.buy(c, +t[4], i); else if (t === 'saw') ok = S.saw(c, i) > 0; else if (t === 'patch') ok = S.patch(c, i); else if (t === 'lay') ok = S.lay(c, i); else if (t === 'move') ok = this.moveFrom != null && S.move(c, this.moveFrom, i); else if (t === 'sell') ok = S.pack(c, i) >= 0;
    return this.pv = { key, ok, s: c, f: ok ? S.forecast(c, 3) : null };
  }
  fog() { return this.s.news[this.s.day] === 'fog'; }
  overlay() {
    const s = this.s, g = this.gOver.clear(), gb = this.board.gBar.clear(), gp = this.gPath.clear(); this.marks.forEach(m => m.setVisible(false)); this.tags.forEach(t => t.setVisible(false)); this.ghost.setVisible(false); this.nTag = 0;
    if (this.mode === 'dusk' || this.mode === 'end') { this.nums.forEach(n => n.setVisible(false)); return; }
    const morning = this.mode === 'morning', pv = morning ? this.preview() : null, f = pv?.f || this.base(), q = pv?.ok ? pv.s : s, i = this.hover, fog = this.fog();
    for (let k = 0; k < N; k++) {
      const n = this.nums[k]; if (q.water[k]) n.setVisible(false); else { const h = S.holds(q, k); n.setTexture(`num_${h < 4 ? 'w' : 'n'}${Math.max(0, Math.min(15, Math.floor(h)))}`).setVisible(true).setAlpha(this.tool ? 1 : 0.42); }
      if (!morning) continue;
      if (!fog && f && !s.water[k]) { const x = cx(k) - TW / 2, y = cy(k) - TH / 2, sk = f.sink[k], cr = f.crack[k]; if (sk > 0.3) { g.fillStyle(RED, 0.3).fillRect(x + 2, y + 2, TW - 4, TH - 4).lineStyle(2.5, RED, 1).strokeRect(x + 2, y + 2, TW - 4, TH - 4); this.marks[k].setTexture('mk_sink').setVisible(true); } else if (cr > 0.3) { g.fillStyle(AMB, 0.24).fillRect(x + 2, y + 2, TW - 4, TH - 4).lineStyle(2, AMB, 1).strokeRect(x + 2, y + 2, TW - 4, TH - 4); this.marks[k].setTexture('mk_crack').setVisible(true); } }
      if (q.at[k] && !q.water[k] && f) { const h = S.holds(q, k), l = fog ? S.standing(q, k) : f.peak[k]; this.board.gauge(k, l, h, l > h ? RED : l > h - 1 ? AMB : GRN); }
    }
    if (i < 0) return;
    const x = cx(i), y = cy(i), t = this.tool; g.lineStyle(2.5, INK, 0.9).strokeRect(x - TW / 2 + 1, y - TH / 2 + 1, TW - 2, TH - 2);
    if (this.moveFrom != null) g.lineStyle(3, AMB).strokeRect(cx(this.moveFrom) - TW / 2 + 1, cy(this.moveFrom) - TH / 2 + 1, TW - 2, TH - 2);
    const type = t?.startsWith('card') ? s.offer[+t[4]] : t === 'move' && this.moveFrom != null ? S.stallAt(s, this.moveFrom)?.type : null;
    if (type && !s.at[i]) {
      const ok = !S.canPlace(s, type, i); const [gx, gy] = this.board.spot(i, type); this.ghost.setTexture('s_' + type).setOrigin(0.5, 0.9).setPosition(gx, gy).setVisible(true).setTint(ok ? 0xffffff : 0xff8a78); if (ok) this.links(q, type, i);
    } else if (t === 'lay' && (!s.at[i] || S.stallAt(s, i).type === 'tower') && !s.water[i]) { const l = Math.min(5, (S.stallAt(s, i)?.level || 0) + 1); this.ghost.setTexture('s_tower' + l).setPosition(x, y + 21).setVisible(true).clearTint(); }
    else if (t === 'saw' && !S.canSaw(s, i)) { const n = S.sawYield(s, i); this.tag(i, `+${n} ${n > 1 ? 'blocks' : 'block'}`, C.blue); for (const j of S.N4[i]) if (!s.water[j] && !S.edge(s, j)) this.tag(j, '-1', '#b3230f'); }
    if (!q.water[i] && !(t === 'saw')) { // where a crack from here would run
      const risky = !t && (morning || this.run_.load[i] > S.holds(s, i) - 1) || (pv?.f && (pv.f.crack[i] > 0.3 || pv.f.sink[i] > 0)); if (risky) { const { path, swallowed } = S.crackPath(q, i); let a = i; for (const b of path) { this.board.dashed(gp, a, b, RED); a = b; } if (swallowed >= 0) this.board.dashed(gp, a, swallowed, 0x2f6d8e); }
    }
  }
  tag(i, s, color = C.green, dy = 0) { const t = this.tags[this.nTag++]; if (t) t.setText(s).setColor(color).setPosition(cx(i), cy(i) + dy).setVisible(true); }
  links(q, type, i) { // the reactions a stall would have here, written on the ice
    const g = this.gOver, s = q, bad = '#b3230f', line = (j, good) => { g.lineStyle(3, good ? GRN : RED, 0.95).lineBetween(cx(i), cy(i), cx(j), cy(j)); g.fillStyle(good ? GRN : RED).fillCircle(cx(j), cy(j), 4); };
    const D = STALLS[type], say = (j, t, good = true) => { line(j, good); this.tag(j, t, good ? C.green : bad, -4); };
    const near = {}; for (const j of S.N4[i]) { const o = S.stallAt(s, j); if (!o || o.i === i) continue; const T = o.type, O = STALLS[T];
      if (type === 'brazier' && O.price && T !== 'bridge') say(j, '+1 gold'); else if (T === 'brazier' && D.price && type !== 'bridge') say(j, '+1 gold');
      else if (type === 'fiddler' && O.price && O.cap) say(j, '+3 guests'); else if (T === 'fiddler' && D.price && D.cap) say(j, '+3 guests');
      else if (type === 'rink' && T === 'rink') say(j, '+1 each'); else if ((type === 'oven' && T === 'hut') || (type === 'hut' && T === 'oven')) say(j, '+2 gold');
      else if ((type === 'carver' && T === 'tower') || (type === 'straw' && T === 'tower')) say(j, 'shelters'); else if ((type === 'carver' && O.fire) || (T === 'carver' && D.fire)) say(j, 'no carving', false);
      else if ((type === 'straw' && O.fire) || (T === 'straw' && D.fire)) { const b = type === 'straw' ? i : j; S.fires(s, b) >= 2 ? say(j, 'will burn', false) : say(j, 'shields ice'); } }
    if (D.heat) { this.tag(i, `-${D.heat} in`, bad, 24); for (const j of S.N4[i]) if (!s.water[j] && !s.at[j]) this.tag(j, S.strawed(s, j) ? 'shielded' : `-${D.heat / 2} in`, S.strawed(s, j) ? C.green : bad); }
    if (type === 'hut') { const n = S.N8[i].filter(j => s.water[j]).length; this.tag(i, n ? `+${n * 3} a day` : 'no water near', n ? C.green : bad, -32); }
    if (type === 'seer') { let c = s.crack[i]; for (const j of S.N8[i]) c += s.crack[j]; if (c) this.tag(i, `+${Math.min(10, c * 2)} gold`, C.green, -32); }
  }
  note(t, b) { this.pT.setText(t); this.pB.setText(b).setY(284); this.pC.setText(''); this.gP.clear(); }
  panelText() {
    const s = this.s, o = this.over || this.tool, i = this.hover; this.gP.clear(); this.pC.setText('');
    if (this.over || (i < 0 && this.tool)) {
      if (o.startsWith('card')) { const t = s.offer[+o[4]]; if (t) { const d = STALLS[t]; this.note(d.name, d.text); this.facts(t, this.pB.y + this.pB.height + 12); } return; }
      const T = TOOLS.find(t => t[0] === o); if (T) return this.note(T[2], T[4]);
      if (o === 'sledge') return this.note('Sledge ashore', `Take up to ${S.sledgeLoad(s)} gold from the bandstand to the bank. Gold ashore is safe and counts towards your fortune, but you can’t spend it again.`);
      if (o === 'hire') return this.note('Hire a hand', 'One more pair of hands for today. Each one costs 4 more than the last.');
      if (o === 'winter') return this.note('A gift for Old Winter', `Give him ${S.OFFERING} ice blocks. Every tile grows 1 inch more tonight, and the cold keeps a quarter of tomorrow’s guests at home. He needs a palace tower to sit in.`);
    }
    if (i < 0 || this.mode === 'end') return this.idle();
    const pv = this.preview(), q = pv?.ok ? pv.s : s, st = S.stallAt(q, i), f = pv?.f || this.base(), h = S.holds(q, i);
    if (q.water[i]) { this.note(st ? 'Plank Bridge' : 'Open Water', st ? STALLS.bridge.text : 'Cracks that reach it stop here. Ice beside it holds 1 less, and freezes slower. A Fishing Hut would love it.'); if (st) this.pC.setPosition(972, this.pB.y + this.pB.height + 10).setText(`Tolls so far: ${st.earned}`); return; }
    const word = h >= 9 ? 'Solid Ice' : h >= 6.5 ? 'Good Ice' : h >= 4.5 ? 'Thin Ice' : 'Rotten Ice'; this.note(st ? (st.type === 'tower' ? `Tower, ${st.level} ${st.level > 1 ? 'courses' : 'course'}` : STALLS[st.type].name) : word, !st ? '' : st.type === 'tower' ? 'Only towers that touch count together. Rime adds weight every night.' : STALLS[st.type].text);
    let y = st ? this.pB.y + this.pB.height + 10 : 286; const g = this.gP, day = this.mode === 'day', load = day ? this.run_.load[i] : this.fog() ? S.standing(q, i) : f?.peak[i] ?? 0, m = Math.max(12, h, load), over = load > h;
    g.fillStyle(0xcdbb96).fillRect(972, y + 24, 280, 14); g.fillStyle(over ? RED : load > h - 1 ? AMB : GRN).fillRect(972, y + 24, 280 * load / m, 14); g.lineStyle(1.5, INK).strokeRect(972, y + 24, 280, 14); g.fillStyle(INK).fillRect(971 + 280 * h / m, y + 18, 3, 26);
    this.pC.setPosition(972, y); const L = [`${day ? 'Carries' : this.fog() ? 'Stall weighs' : 'Will carry up to'} ${one(load)}, holds ${one(h)}`, '', ''];
    const why = []; if (s.crack[i]) why.push(`${s.crack[i]} of 3 cracks`); if (S.edge(q, i)) why.push('beside water'); if (s.pier[i]) why.push('stone footing +3'); if (s.deep[i]) why.push('fast channel'); if (S.strawed(q, i)) why.push('under straw');
    L.push(`${one(q.ice[i])} inches thick${why.length ? ': ' + why.join(', ') : ''}.`); if (!day && f && !this.fog()) { const d = q.ice[i] - f.ice[i]; if (f.sink[i] > 0.3) L.push('Will probably break today.'); else if (d > 0.15) L.push(`Loses about ${one(d)} in by dusk.`); }
    const { path, swallowed } = S.crackPath(q, i); if (!st || over) L.push(swallowed >= 0 && !path.length ? 'If it breaks, the open water swallows the crack.' : path.length ? `If it breaks, a crack runs ${path.length} ${path.length > 1 ? 'tiles' : 'tile'}${swallowed >= 0 ? ' and dies in the water' : ''}.` : '');
    if (st && st.type === 'tower') { L.push(`Weighs ${one(S.stallWeight(q, st))}${st.rime > 0 ? `, of which rime ${one(st.rime)}` : ''}.`); const sh = S.sheltered(q, i); L.push(`Worth ${GRAND[st.level]} grandeur, or ${GRAND[Math.max(0, st.level - (sh ? 1 : 2))]} after the Thaw.`, sh ? 'Sheltered from warm days.' : 'Not sheltered. Straw or an Ice Carver beside it would save a course.'); } else if (st && STALLS[st.type].price) L.push(`Earned ${st.earned} so far. A guest pays ${S.price(q, st, null)}${st.type === 'press' ? ' or more' : ''}.`);
    if (S.shut(s, st || { type: '' })) L.push('Shut: the ice is cracked or too thin.'); this.pC.setText(L.filter((l, k) => k < 3 || l).join('\n'));
  }
  facts(t, y) { const d = STALLS[t], L = [`Weighs ${d.w}${d.cap ? `, plus up to ${d.cap} guests at half each` : ''}.`]; if (d.price) L.push(`Guests pay ${Math.round(d.price * S.rush(this.s))}.`); if (d.heat) L.push(`Fire: melts ${d.heat} in a day here, ${d.heat / 2} beside it.`); this.pC.setPosition(972, y).setText(L.join('\n')); }
  idle() {
    const s = this.s; if (this.mode === 'end') return this.note('Day ' + s.over.day, RIVERS[s.river].name + ', in ' + WINTERS[s.winter].name.toLowerCase() + '.'); if (this.mode === 'day') return this.note('The Fair Is Open', `Taken today: ${this.run_.taken}\n\nWatch the bars under your stalls. A bar past its mark means the ice is groaning. Three cracks and it goes.`);
    const f = this.base(); if (!f) return; const nw = s.news[s.day], sk = f.sink.filter(v => v > 0.3).length, cr = f.crack.filter(v => v > 0.3).length;
    const fav = s.favours.length ? '\n\nFavours: ' + s.favours.map(k => FAVOURS[k].name).join(', ') + '.' : '';
    const dem = s.demands.length ? '\n\nOld Winter’s terms: ' + s.demands.map(k => DEMANDS[k].name).join(', ') + '.' : '';
    this.note(nw ? NEWS[nw].name : 'Today', (nw ? NEWS[nw].text + '\n\n' : '') + (this.fog() ? '' : `${f.gold < 1 ? 'Nobody will pay a penny. Can the guests reach your stalls from the steps?' : `Likely takings: about ${Math.round(f.gold)} gold.`}\n${sk ? `${sk} ${sk > 1 ? 'tiles' : 'tile'} will probably break.` : cr ? 'Some ice will crack.' : 'The ice should hold.'}${f.lost > 0.3 ? '\nThe bandstand is going to sink!' : ''}`) + fav + dem);
  }
  refresh(cards) {
    const s = this.s, day = this.mode === 'day', w = s.weather[s.day - 1], nx = s.weather[s.day];
    this.tDay.setText(`Day ${s.day}`); this.tGold.setText(s.gold); this.tBlocks.setText(s.blocks); this.tHands.setText(s.hands + (s.freeSledge ? '+' : '')); this.tGuests.setText(day ? this.run_.guests.filter(g => !g.gone).length : S.expectedGuests(s) + ({ school: 12, regiment: 10, duchess: 1 }[s.news[s.day]] || 0));
    const g = this.gTop.clear(); for (let d = 1; d <= DAYS; d++) { const x = 27 + (d - 1) * 16; if (d < s.day) g.fillStyle(INK).fillCircle(x, 46, 4.5); else if (d === s.day) g.fillStyle(RED).fillCircle(x, 46, 6); g.lineStyle(1.4, INK).strokeCircle(x, 46, d === s.day ? 6 : 4.5); }
    g.lineStyle(1, INK, 0.4).lineBetween(198, 14, 198, 48).lineBetween(496, 14, 496, 48).lineBetween(716, 14, 716, 48);
    const nw = s.news[s.day], nn = s.news[s.day + 1], add = Math.max(0, WEATHER[w].night + WINTERS[s.winter].night) + (s.favours.includes('frost') ? 1 : 0) + (s.offered ? 1 : 0);
    this.wi[0].setTexture('w_' + w); this.tw[0].setText(`Today: ${WEATHER[w].name}`); this.tw2[0].setText(s.day === DAYS ? 'The river goes at dusk' : `${add ? `Tonight: +${one(add)} inches` : 'No freeze tonight'}${nw ? '' : ''}`);
    this.wi[1].setVisible(!!nx); if (nx) this.wi[1].setTexture('w_' + nx); this.tw[1].setText(nx ? `Tomorrow: ${WEATHER[nx].name}` : 'No tomorrow'); this.tw2[1].setText(nn ? NEWS[nn].name : nx ? (WEATHER[nx].melt ? 'Ice will thin' : 'No news') : '');
    const p = S.palace(s), af = s.over ? p.grand : S.afterThaw(s).grand, gg = S.goldGoal(s), wg = S.grandGoal(s), fires = S.fireCount(s), G = this.gGoal.clear(); bar(G, 1004, 118, 246, 13, s.shore / gg, AMB); if (s.gold && s.shore < gg) G.fillStyle(AMB, 0.4).fillRect(1004 + 246 * s.shore / gg, 119, 246 * Math.min(1 - s.shore / gg, s.gold / gg), 11); bar(G, 1004, 178, 246, 13, af / wg, 0x6fb0c8); if (p.grand > af && af < wg) G.fillStyle(0x6fb0c8, 0.4).fillRect(1004 + 246 * af / wg, 179, 246 * Math.min(1 - af / wg, (p.grand - af) / wg), 11);
    this.tG1.setText(`Fortune: ${s.shore} of ${gg} ashore`); this.tG1b.setText({ 7: 'From tomorrow, guests pay more each day.', 8: 'Word is out. Guests pay half as much again.', 9: 'Guests pay double today.', 10: 'Guests pay triple today.' }[s.day] || 'Sledge the gold off the ice in time.');
    const next = DEMAND_DAYS.find(d => d > s.day); this.tG2.setText(`Winter’s Court: ${af} of ${wg}`); this.tG2b.setText(s.over ? (p.grand ? `${p.grand} standing at the end.` : "He never came.") : (p.grand ? `${p.grand} standing. The Thaw would leave ${af}.` : 'What the Thaw leaves of an ice palace.') + '\n' + (fires ? `He hates fires: ${fires} lit, so +${fires * S.FIRE_COST}.` : next ? `He calls on day ${next}, and will want more.` : 'He judges it at dusk on day 10.'));
    const T = this.tb, set = (k, on, l, sb) => { T[k].enable(on).sel(this.tool === k); if (l) T[k].lab.setText(l); if (sb) T[k].sub.setText(sb); };
    set('saw', s.hands > 0); set('patch', s.blocks > 0); set('lay', s.blocks > 0); set('move', !day && s.hands > 0); set('sell', !day); set('rope', day && s.hands > 0);
    set('sledge', !S.canSledge(s), `Sledge ${Math.min(s.gold, S.sledgeLoad(s)) || ''}`, s.freeSledge ? 'free today' : '1 hand'); set('hire', s.gold >= S.hireCost(s), 'Hire a hand', `${S.hireCost(s)} gold`); set('winter', !S.canOffer(s), s.offered ? 'Gift given' : 'Winter’s gift', `${S.OFFERING} blocks`);
    this.bReroll.show(!day && this.mode === 'morning').enable(s.gold >= 2); this.bGo.on = !day; day ? this.bGo.bg.setTint(0xcfcfcf) : this.bGo.bg.clearTint(); this.bGo.lab.setText(day ? 'Open till dusk' : this.mode === 'end' ? 'Fair closed' : s.day === DAYS ? 'The last day' : 'Open the fair'); this.bGo.sub.setText(day ? (this.paused ? 'Paused. Space to carry on' : 'Space to pause') : this.mode === 'end' ? '' : 'Space'); if (!day) this.gDay.clear();
    if (!day || cards) this.drawCards(); this.setHint(); this.overlay(); this.panelText();
  }
  setHint() { const h = this.modal ? '' : this.hintLine(); if (h === this.lastHint) return; this.lastHint = h; this.tHint.setText(h); this.rib.setVisible(!!h); if (h) { const w = this.tHint.width + 40; this.rib.setDisplaySize(w, 38).setX(478 - w / 2); } }

  // ---------- the day ----------
  morning(first) {
    const s = this.s; this.mode = 'morning'; this.tool = null; this.fc = null; this.pv = null; this.snd.mode = 'morning'; this.snd.layers.tower = S.palace(s).grand > 0; this.snd.compose(s.seed % 97 + s.day * 13);
    this.weather(); this.board.refresh(); this.refresh(); this.persist(); if (s.day === 9) this.did('late');
  }
  weather() { const w = this.s.weather[this.s.day - 1]; const n = { snow: 45, bitter: 110 }[w]; if (n) { this.board.snow.frequency = n; this.board.snow.start(); } else this.board.snow.stop(); }
  go() {
    if (this.mode !== 'morning' || this.modal) return; const s = this.s; this.persist(); this.tool = null; this.did('open'); this.mode = 'day'; this.paused = false; this.bPause.sel(false).icon.setTexture('i_pause'); this.acc = 0; this.groaning = false;
    this.run_ = S.startDay(s); this.snd.play('bell'); this.snd.mode = 'day'; this.snd.layers.fiddler = Object.values(s.stalls).some(q => q.type === 'fiddler'); this.snd.layers.fires = S.fireCount(s) > 0; this.refresh();
  }
  handle(ev) {
    for (const e of ev) {
      if (e.e === 'gold') { this.board.float(cx(e.i), cy(e.i) - 24, '+' + e.n, e.n >= 10 ? '#ffd75e' : '#fff3cf', e.n >= 10 ? 19 : 15); this.snd.play('coin'); }
      else if (e.e === 'crack') { this.snd.play('crack'); this.board.shards.explode(7, cx(e.i), cy(e.i)); this.cameras.main.shake(110, 0.0016); this.dirty = true; }
      else if (e.e === 'break') { this.snd.play('break'); this.cameras.main.shake(320, 0.006); this.board.sink(e); this.dirty = true; if (e.stall && e.stall !== 'bandstand') this.toast(e.stall === 'tower' ? 'A tower is gone' : `The ${STALLS[e.stall].name} is gone`, cx(e.i), cy(e.i) - 20); }
      else if (e.e === 'escape') this.narrow(e);
      else if (e.e === 'splash') { this.snd.play('splash'); this.board.drops.explode(9, BX + (e.x + 0.5) * TW, BY + (e.y + 0.5) * TH); }
    }
  }
  update(t, dt) {
    dt = Math.min(dt, 120); const s = this.s, r = this.run_; this.dayLight += ((this.mode === 'day' ? Math.min(1, r.t / r.len) : this.mode === 'dusk' ? 1 : this.mode === 'end' ? 0.8 : 0.08) - this.dayLight) * Math.min(1, dt * 0.004); this.board.tick(dt, this.dayLight);
    if (this.mode !== 'day') return;
    if (!this.paused && !this.modal) {
      this.acc += dt / 1000 * this.speed; const ev = []; while (this.acc >= S.DT && !s.over) { this.acc -= S.DT; S.step(s, r, S.DT, ev); } if (ev.length) this.handle(ev); if (s.over) { this.board.refresh(); return this.finish(); }
      this.tick_ = (this.tick_ || 0) + dt; if (this.dirty || this.tick_ > 220) { this.tick_ = 0; this.board.refresh(); this.dirty = false; this.tGold.setText(s.gold); this.tGuests.setText(r.guests.filter(g => !g.gone).length); if (this.hover >= 0 && !this.over) this.panelText(); else if (!this.over && !this.tool) this.idle(); this.refreshLight(); }
      if (s.over) return this.finish(); if (S.dayDone(r)) return this.dusk();
    }
    this.board.syncGuests(r, dt * this.speed); this.danger();
  }
  refreshLight() { // cheap version of refresh() for while the clock runs
    const s = this.s, set = (k, on) => { if (this.tb[k].on !== on) this.tb[k].enable(on); }; set('sledge', !S.canSledge(s)); set('hire', s.gold >= S.hireCost(s)); this.tb.sledge.lab.setText(`Sledge ${Math.min(s.gold, S.sledgeLoad(s)) || ''}`);
    for (let k = 0; k < N; k++) { const n = this.nums[k]; if (s.water[k]) n.setVisible(false); else { const h = S.holds(s, k); n.setTexture(`num_${h < 4 ? 'w' : 'n'}${Math.max(0, Math.min(15, Math.floor(h)))}`); } } this.setHint();
  }
  dayBar() { const r = this.run_, v = Math.min(1, r.t / r.len), g = this.gDay.clear(); bar(g, 984, 596, 252, 9, v, AMB, 0xf1e7d2); g.fillStyle(v > 0.85 ? RED : AMB).fillCircle(984 + 252 * v, 600.5, 9).lineStyle(2, INK).strokeCircle(984 + 252 * v, 600.5, 9); }
  danger() {
    this.dayBar();
    const s = this.s, r = this.run_, g = this.gOver.clear(), pulse = 0.5 + 0.5 * Math.sin(this.time.now * 0.014); this.board.gBar.clear(); let any = false;
    for (let i = 0; i < N; i++) {
      if (r.roped.has(i)) { g.lineStyle(3, RED).strokeRect(cx(i) - TW / 2 + 4, cy(i) - TH / 2 + 4, TW - 8, TH - 8); g.lineStyle(2, WHITE).strokeRect(cx(i) - TW / 2 + 8, cy(i) - TH / 2 + 8, TW - 16, TH - 16); }
      if (s.water[i]) continue; const h = S.holds(s, i), l = r.load[i], bad = l > h; if (s.at[i]) this.board.gauge(i, l, h, bad ? RED : l > h - 1 ? AMB : GRN);
      if (bad || s.strain[i] > 0.15) { const x = cx(i), y = cy(i), v = Math.min(1, s.strain[i]); g.fillStyle(RED, 0.12 + 0.25 * pulse * (bad ? 1 : 0.3)).fillRect(x - TW / 2 + 2, y - TH / 2 + 2, TW - 4, TH - 4); g.lineStyle(5, INK, 0.85).beginPath().arc(x + 24, y - 14, 8, 0, Math.PI * 2).strokePath(); g.lineStyle(3.4, s.crack[i] >= 2 ? RED : AMB).beginPath().arc(x + 24, y - 14, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * v).strokePath(); const sp = this.board.sprites.get(s.at[i]); if (sp && bad) sp.x = cx(i) + Math.sin(this.time.now * 0.05) * 1.3; if (bad && s.at[i]) { any = true; this.snd.play('groan'); } }
    }
    if (any && !this.groaning) { this.groaning = true; save.hints.groan = (save.hints.groan || 0) + 1; store(); if (save.hints.groan === 1) this.togglePause(); else this.setHint(); } if (any !== this.groaning) { this.groaning = any; this.setHint(); }
    const i = this.hover; if (i >= 0) g.lineStyle(2.5, INK, 0.9).strokeRect(cx(i) - TW / 2 + 1, cy(i) - TH / 2 + 1, TW - 2, TH - 2);
  }
  dusk() {
    const s = this.s, day = s.day, took = this.run_.taken; this.mode = 'dusk'; this.tool = null; this.gDay.clear(); this.board.clearGuests(); this.gOver.clear(); this.board.gBar.clear(); this.snd.mode = 'quiet'; this.snd.play('dusk'); const rep = S.endDay(s); s.stats.best = Math.max(s.stats.best, took); this.board.refresh(); this.overlay();
    if (s.over) return this.finish(); this.persist();
    const L = [`Taken: ${took} gold`]; if (rep.fish) L.push(`Fish landed: ${rep.fish} gold`); if (rep.blocks) L.push(`Carved: ${rep.blocks} ice ${rep.blocks > 1 ? 'blocks' : 'block'}`); if (rep.melted.length) L.push(`${rep.melted.length} ${rep.melted.length > 1 ? 'towers' : 'tower'} lost a course to the warm`); if (rep.burnt.length) L.push('The straw caught fire'); L.push(rep.night ? `The ice grew ${one(rep.night)} inches overnight` : 'No freeze. The ice did not mend'); if (rep.floe) L.push('The bandstand’s ice drifts an inch downstream, and back');
    const m = this.openModal(400, 150 + L.length * 24, `Dusk, Day ${day}`); L.forEach((l, k) => m.add(txt(this, m.cx, m.y + 58 + k * 24, l, 17, { ox: 0.5, depth: 5002 }))); const done = () => { this.closeModal(); S.checkFavour(s); S.checkDemand(s); this.morning(); this.ask(); };
    m.add(button(this, m.cx - 100, m.y + m.h - 72, 200, 50, { label: `Day ${s.day}`, fill: '#e9b44c', size: 22, font: F.head, center: true, depth: 5002, click: done })); m.ok = done;
  }
  favour() { if (this.s.favourOffer || !S.checkFavour(this.s)) return; if (this.mode === 'dusk') return; this.persist(); this.favourModal(); }
  favourModal() {
    if (this.modal) return; const s = this.s, o = s.favourOffer; if (!o) return; this.snd.play(o.side === 'town' ? 'bell' : 'frost'); const m = this.openModal(620, 270, o.side === 'town' ? 'The Town Takes Notice' : 'Old Winter Takes Notice');
    m.add(txt(this, m.cx, m.y + 50, 'Choose one. It lasts the whole fair.', 16, { ox: 0.5, depth: 5002 }));
    o.picks.forEach((k, i) => { const d = FAVOURS[k], x = m.x + 22 + i * 290; m.add(button(this, x, m.y + 84, 284, 150, { label: '', fill: o.side === 'town' ? '#f3d79a' : '#d3e8ef', depth: 5002, click: () => { S.takeFavour(s, k); this.snd.play('win'); this.closeModal(); this.changed(false); if (this.mode === 'morning') this.persist(); this.ask(); } })); m.add(txt(this, x + 140, m.y + 100, d.name, 23, { font: F.head, ox: 0.5, depth: 5004 })); m.add(txt(this, x + 140, m.y + 136, d.text, 16.5, { ox: 0.5, align: 'center', wrap: 240, depth: 5004 })); });
  }
  ask() { if (this.s.favourOffer) this.favourModal(); else if (this.s.demandOffer) this.demandModal(); } // whatever is waiting for an answer, one at a time
  demandModal() {
    if (this.modal) return; const s = this.s, n = s.demands.length, goal = S.grandGoal(s) + S.STEP; this.snd.play('frost');
    const m = this.openModal(620, 304, ['Old Winter Moves In', 'Old Winter Is Restless', 'Old Winter’s Last Word'][n]);
    m.add(txt(this, m.cx, m.y + 52, [`He likes what you have built, so he expects more of it. The goal rises by ${S.STEP}, to ${goal}.`, `He has been measuring the ballroom. The goal rises by ${S.STEP}, to ${goal}.`, `His trunks are packed, or possibly unpacked. The goal rises by ${S.STEP}, to ${goal}.`][n] + '\nHe also wants one of these. You choose which.', 16, { ox: 0.5, align: 'center', depth: 5002, gap: 2 }));
    s.demandOffer.forEach((k, i) => {
      const d = DEMANDS[k], x = m.x + 22 + i * 290; m.add(button(this, x, m.y + 112, 284, 160, { label: '', fill: '#d3e8ef', depth: 5002, click: () => {
        const t = S.takeDemand(s, k); this.closeModal(); this.snd.play(t.length ? 'break' : 'frost'); for (const j of t) { this.board.shards.explode(14, cx(j), cy(j)); if (k === 'moat') this.board.drops.explode(12, cx(j), cy(j)); this.board.float(cx(j), cy(j) - 16, k === 'moat' ? 'open water' : '-1 course', '#dff4fb', 17); }
        if (t.length) this.cameras.main.shake(180, 0.003); this.changed(); this.ask(); } }));
      m.add(txt(this, x + 140, m.y + 128, d.name, 23, { font: F.head, ox: 0.5, depth: 5004 })); m.add(txt(this, x + 140, m.y + 164, d.text + (k === 'court' ? ` That makes ${goal + S.COURT}.` : ''), 16.5, { ox: 0.5, align: 'center', wrap: 240, depth: 5004 }));
    });
  }
  narrow(e) { // the one escape: stop the clock, let it be seen, then explain
    const v = this.board.sprites.get(this.s.at[e.to]); this.paused = true; this.bPause.sel(true).icon.setTexture('i_play');
    if (v) { const [x, y] = this.board.spot(e.to, 'bandstand'); v.tile = e.to; this.tweens.add({ targets: v, x, duration: 800, ease: 'Quad.inOut' }); this.tweens.add({ targets: v, y: { from: v.y, to: y }, duration: 800, ease: 'Back.in' }); }
    this.board.float(cx(e.i), cy(e.i) - 12, `-${e.lost} gold`, '#ffb3a3', 22);
    const show = () => {
      if (this.modal) return this.time.delayedCall(300, show); if (this.mode !== 'day' && this.mode !== 'morning') return; this.refresh();
      const m = this.openModal(480, 270, 'That Was Close'), back = () => { this.closeModal(); this.refresh(); };
      m.add(txt(this, m.cx, m.y + 58, `The ice went. The band picked up its stand and ran, still playing.${e.lost ? ` Half the strongbox went down: ${e.lost} gold.` : ''}`, 18.5, { font: F.it, style: 'italic', align: 'center', ox: 0.5, wrap: 420, depth: 5002 }));
      m.add(txt(this, m.cx, m.y + 138, 'They will not manage that twice. If it breaks under them again, the fair is over. The clock is stopped.', 16, { align: 'center', ox: 0.5, wrap: 410, depth: 5002 }));
      m.add(button(this, m.cx - 100, m.y + 200, 200, 48, { label: 'Back to the ice', fill: '#e9b44c', center: true, size: 18, depth: 5002, click: back })); m.ok = m.esc = back;
    }; this.time.delayedCall(1000, show);
  }
  openModal(w, h, title) {
    const mid = this.midX || 478, m = { x: mid - w / 2, y: Math.max(20, 320 - h / 2), w, h, cx: mid, items: [], add(o) { m.items.push(o); return o; } }; m.add(cover(this, 0x10182a, 0.5, 5000).setInteractive().on('pointerdown', (p, a, b, e) => e.stopPropagation())); m.add(panel(this, m.x, m.y, w, h, { depth: 5001 })); m.add(txt(this, m.cx, m.y + 16, title, 28, { font: F.head, ox: 0.5, depth: 5002 })); this.modal = m; this.setHint(); return m;
  }
  closeModal() { this.modal?.items.forEach(o => o.kill ? o.kill() : o.destroy()); this.modal = null; this.setHint(); }
  menu() {
    if (this.modal || this.mode === 'end') return; const m = this.openModal(600, 430, 'Paused'), D = 5002; const back = () => this.closeModal(); m.esc = m.ok = back;
    m.add(txt(this, m.x + 26, m.y + 62, 'A tile holds 1 weight for every inch of ice. Each crack takes 1 off, and so does open water beside it.\nToo much weight and it cracks. Three cracks and it breaks.\nA break sends a crack along the weakest ice beside it, up to 4 tiles, until it meets open water.\nCold nights thicken ice, up to 10, and close cracks. Only packed ice goes to 12. Fires, crowds and warm days thin it.\nStalls react to the four tiles beside them. Fishing Huts and the Soothsayer look at all eight.\nGold in the bandstand weighs 1 for every 25.\n\nThe fair saves itself every morning. Close the tab whenever you like.', 16, { wrap: 546, depth: D, gap: 3 }));
    m.add(button(this, m.x + 24, m.y + 356, 178, 48, { label: 'Back to the ice', fill: '#e9b44c', center: true, size: 17, depth: D, click: back })); m.add(button(this, m.x + 208, m.y + 356, 178, 48, { label: 'Start again', center: true, size: 17, depth: D, click: () => { save.run = null; save.runs++; store(); this.scene.restart({ cont: false }); } })); m.add(button(this, m.x + 392, m.y + 356, 178, 48, { label: 'Title page', center: true, size: 17, depth: D, click: () => this.scene.start('title') }));
  }
  finish() { if (this.mode === 'end') return; this.closeModal(); this.mode = 'end'; this.tool = null; this.board.gBar.clear(); this.overlay(); this.gPath.clear(); this.refresh(); this.persist(); new Ending(this).play(); }
}
