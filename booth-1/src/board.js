// Draws the river: ice you can read by colour, water, cracks, stalls, people, light.
import Phaser from 'phaser';
import { W, H, N, STALLS } from './data.js';
import * as S from './sim.js';
import { C, SW, SH, BASE, canvas } from './art.js';
import { VW, VH, BLEED, cover } from './view.js';
export const BX = 18, BY = 134, TW = 76, TH = 55, BW = W * TW, BH = H * TH;
export const cx = i => BX + (S.X(i) + 0.5) * TW, cy = i => BY + (S.Y(i) + 0.5) * TH;
const wx = x => BX + (x + 0.5) * TW, wy = y => BY + (y + 0.5) * TH;
export const tileAt = (px, py) => { const x = Math.floor((px - BX) / TW), y = Math.floor((py - BY) / TH); return x < 0 || y < 0 || x >= W || y >= H ? -1 : S.idx(x, y); };
const RAMP = [[0, 18, 50, 74], [2, 30, 78, 106], [3.5, 52, 114, 142], [5, 92, 156, 180], [6.5, 142, 194, 211], [8, 190, 223, 233], [10, 236, 246, 249], [12, 255, 255, 255]];
export function iceRGB(v) { let k = 0; while (k < RAMP.length - 2 && v > RAMP[k + 1][0]) k++; const a = RAMP[k], b = RAMP[k + 1], t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * t); }
export const SC = 0.345;
const WIDE = VW + BLEED * 2;
const M = 4; // sub-cells per tile: inner ones show the tile, outer ones blend

export class Board {
  constructor(scene) {
    this.sc = scene; const a = scene.add;
    if (!scene.textures.exists('skin')) this.paintStatic();
    a.rectangle(-2000, -1500, VW + 4000, 1540, 0x8fa9bf).setOrigin(0).setDepth(0); a.rectangle(-2000, 700, VW + 4000, 1500, 0x4a5468).setOrigin(0).setDepth(699);
    for (const [k, y, d] of [['bank_top', 0, 2], ['bank_bot', BY + BH - 6, 700], ['drifts', BY - 20, 0.5]]) for (const f of [-1, 0, 1]) a.image(f * WIDE - BLEED, y, k).setOrigin(0).setScale(0.5).setDepth(d).setFlipX(!!f); // mirrored copies for very wide windows
    a.image(BX - 12, BY - 12, 'edge').setOrigin(0).setScale(0.5).setDepth(3.2);
    if (scene.textures.exists('icemap')) scene.textures.remove('icemap');
    this.map = scene.textures.createCanvas('icemap', W * M, H * M); this.map.setFilter(Phaser.Textures.FilterMode.LINEAR); this.img = this.map.getContext().createImageData(W * M, H * M);
    this.ice = a.image(BX, BY, 'icemap').setOrigin(0).setDisplaySize(BW, BH).setDepth(1);
    this.skin = a.image(BX, BY, 'skin').setOrigin(0).setScale(0.5).setDepth(3).setAlpha(0.75);
    this.gWater = a.graphics().setDepth(4); this.gMark = a.graphics().setDepth(6); this.gBar = a.graphics().setDepth(1150);
    this.cracks = []; this.stairs = []; this.sprites = new Map(); this.guests = new Map(); this.free = []; this.floats = []; this.glows = new Map(); this.ripples = [];
    this.shade = cover(scene, 0x1b2a55, 1, 900).setAlpha(0);
    this.snow = a.particles(0, 0, 'dot', { x: { min: -BLEED, max: VW + BLEED }, y: -10, lifespan: 9000, speedY: { min: 45, max: 90 }, speedX: { min: -10, max: 34 }, scale: { min: 0.12, max: 0.34 }, alpha: { start: 0.9, end: 0.5 }, frequency: 60, quantity: 2, emitting: false }).setDepth(1100);
    this.shards = a.particles(0, 0, 'shard', { lifespan: 700, speed: { min: 60, max: 210 }, angle: { min: 200, max: 340 }, gravityY: 480, rotate: { min: 0, max: 360 }, scale: { start: 0.7, end: 0.3 }, emitting: false }).setDepth(1090);
    this.drops = a.particles(0, 0, 'drop', { lifespan: 600, speed: { min: 50, max: 190 }, angle: { min: 230, max: 310 }, gravityY: 520, scale: { start: 0.8, end: 0.2 }, emitting: false }).setDepth(1091);
    this.embers = a.particles(0, 0, 'dot', { lifespan: 1100, speedY: { min: -50, max: -22 }, speedX: { min: -9, max: 9 }, scale: { start: 0.26, end: 0 }, tint: [0xffb14a, 0xff7a3a], emitting: false }).setDepth(1080);
    this.t = 0;
  }
  paintStatic() {
    const sc = this.sc; let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    canvas(sc, 'skin', BW, BH, (p, x) => {
      for (let i = 0; i < 260; i++) { const a = rnd() * BW, b = rnd() * BH, l = 10 + rnd() * 46, k = (rnd() - 0.5) * 0.7; x.strokeStyle = `rgba(255,255,255,${0.12 + rnd() * 0.3})`; x.lineWidth = 0.6 + rnd() * 1.1; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b + k * l * 0.7, a + l, b + k * l * 0.3); x.stroke(); }
      for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.5})`; x.fillRect(rnd() * BW, rnd() * BH, 1 + rnd() * 2, 1); }
      x.strokeStyle = 'rgba(27,60,90,.20)'; x.lineWidth = 1; for (let i = 1; i < W; i++) { x.beginPath(); x.moveTo(i * TW, 0); x.lineTo(i * TW, BH); x.stroke(); } for (let j = 1; j < H; j++) { x.beginPath(); x.moveTo(0, j * TH); x.lineTo(BW, j * TH); x.stroke(); }
    });
    const house = (p, x, base, w, h, c, roof) => { p.rect(x, base - h, w, h, c, 1.4); p.poly([[x - 3, base - h], [x + w / 2, base - h - w * 0.55], [x + w + 3, base - h]], roof, 1.4); p.poly([[x - 1, base - h - 2], [x + w / 2, base - h - w * 0.55], [x + w + 1, base - h - 2], [x + w * 0.7, base - h - 5], [x + w / 2, base - h - w * 0.2], [x + w * 0.3, base - h - 5]], C.white, 0.8); for (let a = 5; a < w - 6; a += 9) for (let b = 7; b < h - 5; b += 12) p.rect(x + a, base - h + b, 4.5, 6, rnd() < 0.6 ? C.gold : C.ink, 0.8); };
    const L = -5, R = WIDE + 5, X0 = BLEED; // these three run past both edges of the window; X0 is where the table starts
    canvas(sc, 'bank_top', WIDE, 122, (p, x) => {
      const g = x.createLinearGradient(0, 0, 0, 104); g.addColorStop(0, '#8fa9bf'); g.addColorStop(1, '#e8d9c4'); x.fillStyle = g; x.fillRect(0, 0, WIDE, 104);
      for (let a = -10; a < WIDE; ) { const w = 20 + rnd() * 22, h = 18 + rnd() * 22; x.globalAlpha = 0.5; p.rect(a, 98 - h, w, h, '#7c91a8', 0).poly([[a, 98 - h], [a + w / 2, 98 - h - 12], [a + w, 98 - h]], '#7c91a8', 0); x.globalAlpha = 1; a += w; }
      const cs = ['#b9907a', '#a7715a', '#c9ab84', '#8c6f66', '#b98f63']; for (let a = 8; a < WIDE - 40; ) { const w = 30 + rnd() * 24; if (rnd() < 0.8) house(p, a, 102, w, 20 + rnd() * 16, cs[Math.floor(rnd() * 5)], C.red2); a += w + 6 + rnd() * 14; }
      for (const k of [X0 + 941, 150]) p.rect(k - 10, 44, 20, 59, '#a99f92', 1.5).poly([[k - 13, 46], [k, 4], [k + 13, 46]], C.blue, 1.5).ell(k, 59, 5.5, 5.5, C.paper, 1.2).line([[k, 59], [k, 55]], 1.1).line([[k, 59], [k + 3, 60]], 1.1);
      p.rect(L, 100, R - L, 16, '#9a917f', 1.6); for (let i = 0; i < WIDE / 25; i++) p.line([[i * 25 + 6, 102], [i * 25 + 6, 115]], 0.9, 'rgba(27,35,51,.4)'); p.rect(L, 96, R - L, 6, C.white, 1.3);
    });
    canvas(sc, 'drifts', WIDE, BH + 40, (p, x) => { // the river past the last stall: deep snow, nobody's pitch
      x.fillStyle = '#c3d3de'; x.fillRect(0, 0, WIDE, BH + 40); x.fillStyle = '#eef4f7'; x.fillRect(0, 0, WIDE, 20);
      for (let i = 0; i < 120; i++) { const a = rnd() * WIDE, b = 24 + rnd() * BH, l = 40 + rnd() * 130; x.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.4})`; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l * 0.4, b - 8 - rnd() * 9, a + l, b); x.quadraticCurveTo(a + l * 0.5, b + 3, a, b); x.fill(); x.strokeStyle = 'rgba(90,120,145,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l * 0.5, b + 3, a + l, b); x.stroke(); }
      for (const [k, y, c] of [[X0 + 1120, BH - 14, C.red2], [130, 210, C.wood], [WIDE - 170, 150, C.blue]]) { p.poly([[k - 60, y - 16], [k + 66, y - 18], [k + 48, y + 8], [k - 46, y + 8]], c, 1.8).rect(k - 34, y - 32, 36, 15, C.paper2, 1.6).line([[k + 24, y - 17], [k + 24, y - 84]], 2.6).line([[k + 24, y - 80], [k + 62, y - 20]], 1).line([[k + 24, y - 80], [k - 56, y - 18]], 1); p.poly([[k - 74, y + 10], [k - 50, y + 1], [k + 10, y + 5], [k + 54, y + 1], [k + 80, y + 10]], C.white, 0); }
    });
    canvas(sc, 'edge', BW + 24, BH + 24, (p, x) => { // snow swept up round the fair, and stakes at the open ends
      x.fillStyle = '#eef4f7'; const n = 60; for (const [ax, ay, bx, by] of [[9, 9, BW + 15, 9], [BW + 15, 9, BW + 15, BH + 15], [BW + 15, BH + 15, 9, BH + 15], [9, BH + 15, 9, 9]]) for (let k = 0; k <= n; k++) { x.beginPath(); x.ellipse(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, 4 + rnd() * 5, 3 + rnd() * 2.6, 0, 0, 7); x.fill(); }
      for (const e of [6, BW + 18]) { const st = []; for (let k = 0; k <= 7; k++) st.push(14 + k * (BH - 8) / 7); for (let k = 1; k < st.length; k++) p.curve(`M${e} ${st[k - 1] - 9} Q${e + 3} ${st[k] - 30} ${e} ${st[k] - 9}`, null, 1.3, C.wood2); for (const y of st) p.line([[e, y + 4], [e, y - 14]], 3, C.wood2).poly([[e, y - 14], [e + (e < 9 ? 6 : 5), y - 11], [e, y - 8]], C.red, 0.8); }
    });
    canvas(sc, 'bank_bot', WIDE, VH - BY - BH + 10, (p, x) => {
      p.rect(L, 8, R - L, 50, '#6d6a66', 1.8); for (let j = 0; j < 3; j++) for (let i = 0; i < WIDE / 30 + 1; i++) p.rect(i * 30 - (j % 2) * 14, 13 + j * 11, 29, 10, ['#7d7972', '#878279', '#74706a'][Math.floor(rnd() * 3)], 0.8);
      x.fillStyle = '#4a5468'; x.fillRect(0, 46, WIDE, 260); for (let j = 0; j < 16; j++) for (let i = 0; i < WIDE / 22 + 1; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '16,24,42'},${0.03 + rnd() * 0.06})`; x.beginPath(); x.ellipse(i * 22 + (j % 2) * 11, 54 + j * 11, 10, 4.6, 0, 0, 7); x.fill(); }
      const e = []; for (let k = 0; k <= 24; k++) e.push([L + (R - L) * k / 24, 3 + rnd() * 4]); p.poly([...e, [R, 13], [L, 14]], C.white, 1.4);
    });
    canvas(sc, 'stair0', 60, 40, p => { for (let i = 0; i < 4; i++) p.rect(8 + i * 1.5, 4 + i * 8, 44 - i * 3, 8, i % 2 ? '#c9c0ae' : '#ddd5c4', 1.2); });
    canvas(sc, 'stair1', 60, 40, p => { for (let i = 0; i < 4; i++) p.rect(12 - i * 2, 4 + i * 8, 36 + i * 4, 8, i % 2 ? '#c9c0ae' : '#ddd5c4', 1.2); });
    canvas(sc, 'pier', 80, 60, p => p.poly([[8, 30], [22, 8], [58, 8], [72, 30], [58, 52], [22, 52]], 'rgba(120,116,108,.55)', 2).poly([[16, 30], [26, 14], [54, 14], [64, 30], [54, 46], [26, 46]], 'rgba(180,174,160,.55)', 1.2).line([[40, 14], [40, 46]], 1, 'rgba(27,35,51,.5)').line([[16, 30], [64, 30]], 1, 'rgba(27,35,51,.5)'));
    for (const [k, col] of [['n', C.ink], ['r', '#b3230f'], ['w', '#ffffff']]) for (let n = 0; n <= 15; n++) canvas(sc, `num_${k}${n}`, 24, 20, (p, x) => { x.font = '700 15px "Cabin"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3.4; x.strokeStyle = k === 'w' ? 'rgba(16,36,58,.9)' : 'rgba(255,255,255,.85)'; x.strokeText(n, 12, 11); x.fillStyle = col; x.fillText(n, 12, 11); });
    canvas(sc, 'mk_crack', 26, 26, p => p.poly([[13, 1], [25, 23], [1, 23]], C.gold, 1.7).line([[14, 7], [11, 12], [15, 15], [12, 20]], 2));
    canvas(sc, 'mk_sink', 28, 28, p => { p.ell(14, 14, 12, 12, C.red, 1.8); p.line([[8, 8], [20, 20]], 3.2, C.white).line([[20, 8], [8, 20]], 3.2, C.white); });
    canvas(sc, 'oldwinter', 300, 330, (p, x) => {
      p.curve('M20 330 C30 210 70 170 105 158 L195 158 C230 170 270 210 280 330 Z', '#7fb3c9', 2.5, '#2b5470').curve('M60 330 C74 230 92 190 118 170 M240 330 C226 230 208 190 182 170 M150 176 L150 330', null, 1.6, '#2b5470');
      p.curve('M96 92 C70 190 104 250 150 300 C196 250 230 190 204 92 Z', C.white, 2.4, '#2b5470').curve('M112 150 C112 200 130 240 146 270 M188 150 C188 200 170 240 154 270 M150 150 L150 280', null, 1.3, '#8fc0d2');
      p.ell(150, 104, 45, 52, '#cfe6ee', 2.4, '#2b5470').curve('M108 122 C120 110 140 112 150 122 C160 112 180 110 192 122 C186 150 168 140 150 134 C132 140 114 150 108 122 Z', C.white, 1.8, '#2b5470');
      p.line([[118, 88], [138, 94]], 4.5, '#2b5470').line([[182, 88], [162, 94]], 4.5, '#2b5470').ell(130, 102, 4, 4.5, '#10243a', 0).ell(170, 102, 4, 4.5, '#10243a', 0).curve('M150 100 C142 116 146 122 152 121', '#b9dbe7', 1.7, '#2b5470');
      p.poly([[98, 72], [92, 22], [114, 46], [126, 4], [142, 40], [150, -2], [158, 40], [174, 4], [186, 46], [208, 22], [202, 72], [150, 60]], C.ice, 2.4, '#2b5470');
    });
  }
  bind(s) { // attach to a game state
    this.s = s; for (const q of this.stairs) q.destroy(); this.stairs = [];
    for (const [x, side] of s.stairs) this.stairs.push(this.sc.add.image(wx(x), side ? BY + BH + 13 : BY - 17, 'stair' + side).setScale(0.5).setDepth(side ? 705 : 3.5));
    for (let i = 0; i < N; i++) if (s.pier[i]) this.stairs.push(this.sc.add.image(cx(i), cy(i), 'pier').setScale(0.46).setDepth(3.6));
    for (const [k, v] of this.sprites) { v.destroy(); this.sprites.delete(k); } this.clearGuests(); this.refresh();
  }
  refresh() { this.drawIce(); this.drawWater(); this.drawCracks(); this.syncStalls(); }
  drawIce(over) {
    const s = this.s, d = this.img.data, val = (x, y, i) => { if (x < 0 || y < 0 || x >= W || y >= H) return null; const j = S.idx(x, y); return s.water[j] ? null : over ? over(j) : s.ice[j]; };
    for (let i = 0; i < N; i++) {
      const x = S.X(i), y = S.Y(i), me = s.water[i] ? 0.4 : over ? over(i) : s.ice[i];
      for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
        let v = me; const hx = a === 0 ? -1 : a === M - 1 ? 1 : 0, hy = b === 0 ? -1 : b === M - 1 ? 1 : 0;
        if (!s.water[i]) { let sum = me * 2, n = 2; if (hx) { const q = val(x + hx, y); if (q != null) { sum += q; n++; } } if (hy) { const q = val(x, y + hy); if (q != null) { sum += q; n++; } } v = sum / n; }
        const [r, g, bl] = iceRGB(v), o = ((y * M + b) * W * M + x * M + a) * 4; d[o] = r; d[o + 1] = g; d[o + 2] = bl; d[o + 3] = 255;
      }
    }
    this.map.getContext().putImageData(this.img, 0, 0); this.map.refresh();
  }
  drawWater() {
    const s = this.s, g = this.gWater.clear(), w = (x, y) => x >= 0 && y >= 0 && x < W && y < H && s.water[S.idx(x, y)];
    this.ripples.length = 0;
    for (let i = 0; i < N; i++) if (s.water[i]) {
      const x = S.X(i), y = S.Y(i), px = BX + x * TW, py = BY + y * TH, U = w(x, y - 1), D = w(x, y + 1), L = w(x - 1, y), R = w(x + 1, y), rr = 13;
      const rad = { tl: U || L ? 0 : rr, tr: U || R ? 0 : rr, bl: D || L ? 0 : rr, br: D || R ? 0 : rr };
      const l = L ? 0 : 3, r = R ? 0 : 3, u = U ? 0 : 2, dn = D ? 0 : 3;
      g.fillStyle(0xf4fbfd).fillRoundedRect(px + l - (L ? 0 : 2), py + u - (U ? 0 : 2), TW - l - r + (L ? 0 : 2) + (R ? 0 : 2), TH - u - dn + (U ? 0 : 2) + (D ? 0 : 2), rad); // bright rim
      g.fillStyle(0x4f8aa3).fillRoundedRect(px + l, py + u, TW - l - r, TH - u - dn, rad); // cut face of the ice
      g.fillStyle(0x10243a).fillRoundedRect(px + l, py + u + (U ? 0 : 8), TW - l - r, TH - u - dn - (U ? 0 : 8), rad);
      this.ripples.push([px + TW * 0.3, py + TH * 0.45, i], [px + TW * 0.65, py + TH * 0.72, i + 40]);
    }
    if (!this.gRip) this.gRip = this.sc.add.graphics().setDepth(5);
  }
  drawCracks() {
    const s = this.s; for (let i = 0; i < N; i++) { let c = this.cracks[i]; const n = Math.min(2, s.crack[i]); if (!n) { c?.setVisible(false); continue; } if (!c) c = this.cracks[i] = this.sc.add.image(cx(i), cy(i), 'crack1_0').setDepth(5.5); c.setTexture(`crack${n}_${i % 4}`).setScale(0.5 * (n === 2 ? 1.05 : 0.95)).setVisible(true); }
  }
  key(q) { return q.type === 'tower' ? 's_tower' + Math.max(1, q.level) : 's_' + q.type; }
  spot(i, type) { return [cx(i), cy(i) + (type === 'bridge' ? 20 : type === 'rink' ? 25 : 21)]; }
  syncStalls() {
    const s = this.s, seen = new Set();
    for (const q of Object.values(s.stalls)) {
      seen.add(q.id); let v = this.sprites.get(q.id); const [x, y] = this.spot(q.i, q.type);
      if (!v) { v = this.sc.add.image(x, y, this.key(q)).setOrigin(0.5, BASE / SH).setScale(SC); this.sprites.set(q.id, v); v.q = q; }
      if (v.texture.key !== this.key(q)) v.setTexture(this.key(q));
      v.setAlpha(S.shut(s, q) ? 0.55 : 1);
      if (q.type === 'tower') { const k = Math.max(0, Math.min(1, (q.rime || 0) / 2.5)), c = Math.round(255 - k * 70); v.setTint((c << 16) | (Math.round(255 - k * 22) << 8) | 255); }
      if (v.tile !== q.i) { v.tile = q.i; v.setPosition(x, y); } v.setDepth(['bridge', 'rink'].includes(q.type) ? 8 : 100 + y); v.type_ = q.type;
      const fire = STALLS[q.type].fire || q.type === 'tower'; let gl = this.glows.get(q.id);
      if (fire && !gl) { gl = this.sc.add.image(x, y - 14, q.type === 'tower' ? 'coldglow' : 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(950).setScale(1.5, 1.1); this.glows.set(q.id, gl); }
      if (gl) gl.setPosition(x, y - 14);
    }
    for (const [id, v] of this.sprites) if (!seen.has(id)) { v.destroy(); this.sprites.delete(id); this.glows.get(id)?.destroy(); this.glows.delete(id); }
  }
  pop(id) { const v = this.sprites.get(id); if (v) { v.setScale(SC * 1.15, SC * 0.8); this.sc.tweens.add({ targets: v, scaleX: SC, scaleY: SC, duration: 420, ease: 'Back.out' }); } }
  // people
  clearGuests() { for (const v of this.guests.values()) { v.setVisible(false); this.free.push(v); } this.guests.clear(); }
  syncGuests(run, dt) {
    const k = Math.min(1, dt * 0.013), live = new Set();
    for (const g of run.guests) {
      if (g.gone) continue; live.add(g.id); let v = this.guests.get(g.id); const tx = wx(g.x), ty = wy(g.y) + 17;
      if (!v) { v = this.free.pop() || this.sc.add.image(0, 0, 'g_town0').setOrigin(0.5, 0.95); const n = { town: 8, child: 3, soldier: 1, duchess: 1 }[g.kind]; v.setTexture('g_' + g.kind + (g.id % n)).setVisible(true).setScale(0.48).setAlpha(1).setPosition(tx, ty).clearTint(); v.ph = g.id * 1.7; this.guests.set(g.id, v); }
      const dx = tx - v.x; v.x += dx * k; v.y0 = (v.y0 ?? ty) + (ty - (v.y0 ?? ty)) * k; if (Math.abs(v.y0 - ty) > 80) v.y0 = ty;
      const move = g.st !== 'at', sp = move ? 13 : g.merry ? 9 : 4; v.y = v.y0 - (g.kind === 'duchess' ? 0 : Math.abs(Math.sin(this.t * sp * 0.001 * 1.2 + v.ph)) * (move ? 2.6 : g.merry ? 4 : 1));
      v.rotation = g.merry ? Math.sin(this.t * 0.006 + v.ph) * 0.24 : 0; if (Math.abs(dx) > 1) v.setFlipX(dx < 0); v.setDepth(100 + v.y0); if (g.scared) v.setTint(0xffc9b8);
    }
    for (const [id, v] of this.guests) if (!live.has(id)) { v.setVisible(false); v.y0 = undefined; this.free.push(v); this.guests.delete(id); }
  }
  float(x, y, s, color = '#fff3cf', size = 15) {
    let f = this.floats.find(t => !t.visible); if (!f) { if (this.floats.length > 26) return; f = this.sc.add.text(0, 0, '', { fontFamily: '"Cabin"', fontStyle: '700', fontSize: '15px', color: '#fff', stroke: '#1b2333', strokeThickness: 3.5 }).setResolution(1.5).setOrigin(0.5).setDepth(1200); this.floats.push(f); }
    f.setText(s).setColor(color).setFontSize(size).setPosition(x + (Math.random() - 0.5) * 18, y).setVisible(true).setAlpha(1);
    this.sc.tweens.add({ targets: f, y: y - 30, alpha: { from: 1, to: 0 }, duration: 950, ease: 'Quad.out', onComplete: () => f.setVisible(false) });
  }
  // a tile gives way
  sink(e) {
    const x = cx(e.i), y = cy(e.i); this.shards.explode(22, x, y); this.drops.explode(18, x, y);
    if (e.stall && e.stall !== 'rink') { const v = this.sc.add.image(...this.spot(e.i, e.stall), e.stall === 'tower' ? 's_tower' + e.level : 's_' + e.stall).setOrigin(0.5, BASE / SH).setScale(SC).setDepth(100 + y); this.sc.tweens.add({ targets: v, y: v.y + 22, scaleY: 0.05, angle: 14, alpha: 0.2, duration: 850, ease: 'Quad.in', onComplete: () => v.destroy() }); }
    if (e.path.length || e.swallowed >= 0) this.lightning([e.i, ...e.path, ...(e.swallowed >= 0 ? [e.swallowed] : [])]);
  }
  lightning(p) { const g = this.sc.add.graphics().setDepth(7); g.lineStyle(5, 0xffffff, 0.95); this.route(g, p); g.lineStyle(2.4, 0x10243a); this.route(g, p); this.sc.tweens.add({ targets: g, alpha: 0, delay: 500, duration: 700, onComplete: () => g.destroy() }); }
  route(g, p) { for (let k = 1; k < p.length; k++) { const ax = cx(p[k - 1]), ay = cy(p[k - 1]), bx = cx(p[k]), by = cy(p[k]); g.beginPath(); g.moveTo(ax, ay); for (let q = 1; q < 5; q++) { const j = ((p[k] * 13 + q * 7) % 9 - 4) * 1.3; g.lineTo(ax + (bx - ax) * q / 5 + (ay !== by ? j : 0), ay + (by - ay) * q / 5 + (ax !== bx ? j : 0)); } g.lineTo(bx, by); g.strokePath(); } }
  dashed(g, a, b, col) { const n = 7; g.lineStyle(3, col, 0.95); for (let k = 0; k < n; k++) { const f = k / n, t = (k + 0.55) / n; g.lineBetween(cx(a) + (cx(b) - cx(a)) * f, cy(a) + (cy(b) - cy(a)) * f, cx(a) + (cx(b) - cx(a)) * t, cy(a) + (cy(b) - cy(a)) * t); } }
  gauge(i, load, hold, col) { const g = this.gBar, x = cx(i) - 25, y = cy(i) + 23, w = 50, m = Math.max(hold, load, 1); g.fillStyle(0x1b2333).fillRect(x - 1.5, y - 1.5, w + 3, 7); g.fillStyle(0xf1e7d2).fillRect(x, y, w, 4); g.fillStyle(col).fillRect(x, y, w * Math.min(1, load / m), 4); g.fillStyle(0x1b2333).fillRect(x + w * Math.min(1, hold / m) - 1, y - 3, 2.4, 10); }
  tick(dt, light) { // light: 0 morning .. 1 dusk
    this.t += dt; const g = this.gRip?.clear(); if (g) { for (const [x, y, k] of this.ripples) { const a = Math.sin(this.t * 0.0012 + k); g.lineStyle(1.6, 0x6fa9c0, 0.25 + 0.3 * (a + 1) / 2).lineBetween(x - 9 + a * 5, y, x + 7 + a * 5, y); } }
    const dark = 0.05 + Math.max(0, light - 0.35) * 0.72; this.shade.setAlpha(dark);
    for (const [id, gl] of this.glows) { const cold = gl.texture.key === 'coldglow'; gl.setAlpha((cold ? 0.05 : 0.06) + light * (cold ? 0.22 : 0.6) + Math.sin(this.t * 0.011 + id * 3) * (cold ? 0.02 : 0.06)); if (!cold && Math.random() < dt * 0.004) this.embers.emitParticleAt(gl.x, gl.y - 14); }
    for (const v of this.sprites.values()) if (v.type_ === 'fiddler') v.rotation = Math.sin(this.t * 0.008) * 0.06; else if (v.type_ === 'elephant') v.rotation = Math.sin(this.t * 0.0016) * 0.025;
  }
}
