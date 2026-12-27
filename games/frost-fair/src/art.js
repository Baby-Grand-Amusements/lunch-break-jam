// All art is drawn here, in code, onto canvases that become Phaser textures. Style: a cheap 1814 fairground print.
export const C = { ink: '#1b2333', paper: '#f1e7d2', paper2: '#e0d1b1', red: '#c4432d', red2: '#8f2c21', gold: '#dc9f33', gold2: '#a8701c', blue: '#2f6d8e', deep: '#10243a', ice: '#dcecf1', ice2: '#a9cfdb', wood: '#8a5a37', wood2: '#5f3a24', grey: '#8b8f99', grey2: '#646a78', plum: '#54406e', green: '#4f7352', skin: '#edc6a0', white: '#ffffff' };
export const hex = c => parseInt(c.slice(1), 16);
export const SW = 100, SH = 140, BASE = 126; // stall canvas, and where the ice is on it

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const wob = a => (rnd() - 0.5) * a;

function pen(ctx) {
  const p = {
    ctx,
    path(pts, close = true, w = 0.9) { ctx.beginPath(); pts.forEach(([x, y], i) => { const a = x + wob(w), b = y + wob(w); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); if (close) ctx.closePath(); },
    poly(pts, fill, lw = 1.8, stroke = C.ink) { p.path(pts); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } return p; },
    line(pts, lw = 1.6, stroke = C.ink) { p.path(pts, false); ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); return p; },
    rect(x, y, w, h, fill, lw = 1.8, st) { return p.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, lw, st); },
    ell(x, y, rx, ry, fill, lw = 1.8, st = C.ink, a0 = 0, a1 = 7) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0, Math.min(a1, a0 + Math.PI * 2)); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = st; ctx.stroke(); } return p; },
    curve(d, fill, lw = 1.8, st = C.ink) { const q = new Path2D(d); if (fill) { ctx.fillStyle = fill; ctx.fill(q); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = st; ctx.stroke(q); } return p; },
    hatch(x, y, w, h, n = 5, st = 'rgba(27,35,51,.35)') { for (let i = 0; i < n; i++) p.line([[x + w * (i + 0.6) / n, y], [x + w * i / n - 1, y + h]], 0.9, st); return p; },
    shadow(rx = 34, ry = 9, x = 50, y = BASE) { ctx.fillStyle = 'rgba(16,36,58,.28)'; ctx.beginPath(); ctx.ellipse(x + 3, y, rx, ry, 0, 0, 7); ctx.fill(); return p; },
  };
  ctx.lineJoin = ctx.lineCap = 'round'; return p;
}
function person(p, x, y, coat, o = {}) { // feet at x,y
  const h = o.h || 1;
  p.line([[x - 2 * h, y - 5 * h], [x - 2.4 * h, y]], 2); p.line([[x + 2 * h, y - 5 * h], [x + 2.4 * h, y]], 2);
  p.poly([[x - 2.6 * h, y - 15 * h], [x + 2.6 * h, y - 15 * h], [x + 5 * h, y - 4 * h], [x - 5 * h, y - 4 * h]], coat, 1.4);
  p.ell(x, y - 18 * h, 3.3 * h, 3.5 * h, C.skin, 1.3);
  if (o.hat === 'top') p.rect(x - 3, y - 27, 6, 7, C.ink, 0).line([[x - 5, y - 20.5], [x + 5, y - 20.5]], 1.8);
  else if (o.hat === 'bonnet') p.ell(x, y - 19.5, 4.3, 3.6, o.hc || C.red, 1.2, C.ink, Math.PI, Math.PI * 2);
  else if (o.hat === 'cap') p.ell(x, y - 20 * h, 3.6 * h, 2.4 * h, o.hc || C.blue, 1.1);
  else if (o.hat === 'shako') p.rect(x - 3.2, y - 29, 6.4, 9, C.ink, 0.5).line([[x + 1, y - 29], [x + 1, y - 33]], 2, C.paper);
  if (o.scarf) p.line([[x - 3, y - 14.5], [x + 3, y - 14.5], [x + 5, y - 10]], 1.8, o.scarf);
}
function tent(p, x, y, w, h, a, b, n = 6) {
  const top = y - h, eave = y - h * 0.45;
  for (let i = 0; i < n; i++) { const l = x - w / 2 + w * i / n, r = l + w / n; p.poly([[l, eave], [r, eave], [r, y], [l, y]], i % 2 ? a : b, 0.7); }
  for (let i = 0; i < n; i++) { const l = x - w / 2 - 4 + (w + 8) * i / n, r = l + (w + 8) / n; p.poly([[x, top], [l, eave], [(l + r) / 2, eave + 5], [r, eave]], i % 2 ? b : a, 0.9); }
  p.line([[x - w / 2 - 4, eave], [x, top], [x + w / 2 + 4, eave]], 2); p.line([[x - w / 2, eave], [x - w / 2, y], [x + w / 2, y], [x + w / 2, eave]], 1.8);
}
const flag = (p, x, y, c, s = 1) => p.line([[x, y], [x, y - 14 * s]], 1.6).poly([[x, y - 14 * s], [x + 11 * s, y - 11 * s], [x, y - 7 * s]], c, 1.2);
function flame(p, x, y, s) { p.curve(`M${x - 7 * s} ${y} C${x - 10 * s} ${y - 9 * s} ${x - 2 * s} ${y - 10 * s} ${x - 2 * s} ${y - 19 * s} C${x + 4 * s} ${y - 14 * s} ${x + 3 * s} ${y - 11 * s} ${x + 5 * s} ${y - 13 * s} C${x + 10 * s} ${y - 6 * s} ${x + 8 * s} ${y} ${x + 5 * s} ${y + 1} Z`, C.red, 1.3).curve(`M${x - 3 * s} ${y} C${x - 5 * s} ${y - 5 * s} ${x} ${y - 7 * s} ${x} ${y - 11 * s} C${x + 5 * s} ${y - 5 * s} ${x + 4 * s} ${y} ${x + 2 * s} ${y} Z`, C.gold, 0); }

export const DRAW = {
  bandstand(p) {
    p.shadow(44, 11).ell(50, BASE - 3, 41, 10, C.paper2).rect(9, BASE - 9, 82, 7, C.wood).hatch(12, BASE - 9, 76, 6, 14);
    p.ell(50, BASE - 10, 41, 9, '#c89a68');
    for (const x of [30, 70]) p.line([[x, BASE - 16], [x, 70]], 2.5);
    person(p, 41, BASE - 11, C.blue, { hat: 'top' }); person(p, 57, BASE - 11, C.green, { hat: 'top' });
    p.line([[60, BASE - 25], [68, BASE - 30]], 3, C.gold);
    for (const x of [14, 86]) p.line([[x, BASE - 10], [x, 70]], 3);
    p.poly([[50, 34], [6, 70], [28, 75], [50, 77], [72, 75], [94, 70]], C.red, 2).poly([[50, 34], [28, 75], [50, 77]], C.paper, 0.9).poly([[50, 34], [72, 75], [94, 70]], C.paper, 0.9).line([[50, 34], [6, 70], [28, 75], [50, 77], [72, 75], [94, 70], [50, 34]], 2);
    flag(p, 50, 34, C.gold, 1.2);
    p.rect(18, BASE - 11, 19, 12, C.gold, 1.8).line([[18, BASE - 6], [37, BASE - 6]], 1.4).rect(25, BASE - 8, 4, 4, C.ink, 0);
  },
  brazier(p) {
    p.shadow(22, 7).line([[36, BASE], [44, BASE - 20]], 2.6).line([[64, BASE], [56, BASE - 20]], 2.6).line([[50, BASE + 2], [50, BASE - 18]], 2.6);
    flame(p, 50, BASE - 30, 1.7);
    p.poly([[32, BASE - 33], [68, BASE - 33], [61, BASE - 17], [39, BASE - 17]], C.grey2).line([[41, BASE - 33], [44, BASE - 17]], 1.4).line([[50, BASE - 33], [50, BASE - 17]], 1.4).line([[59, BASE - 33], [56, BASE - 17]], 1.4);
    p.line([[31, BASE - 33], [69, BASE - 33]], 3);
  },
  oven(p) {
    p.shadow(38, 10).rect(60, 62, 13, 36, C.red2).rect(57, 58, 19, 7, C.red);
    p.curve(`M14 ${BASE - 2} L14 ${BASE - 26} C16 74 84 74 86 ${BASE - 26} L86 ${BASE - 2} Z`, C.red, 2);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) { const x = 20 + k * 12 + (r % 2) * 5, y = BASE - 9 - r * 8; if (y > 88 + Math.abs(x - 50) * 0.35) p.line([[x, y], [x + 8, y]], 0.9, 'rgba(27,35,51,.45)'); }
    p.curve(`M33 ${BASE - 4} L33 ${BASE - 18} C35 ${BASE - 32} 61 ${BASE - 32} 63 ${BASE - 18} L63 ${BASE - 4} Z`, C.ink, 1.5); flame(p, 48, BASE - 5, 1);
    p.rect(8, BASE - 8, 84, 8, C.paper2);
    for (const x of [16, 74]) { p.ell(x + 3, BASE - 15, 3, 3, C.wood, 1).rect(x, BASE - 12, 6, 6, C.wood, 1); }
  },
  ale(p) {
    p.shadow(42, 10); tent(p, 50, BASE - 1, 74, 70, C.gold, C.paper); flag(p, 50, 56, C.red);
    p.rect(20, BASE - 15, 60, 13, C.wood).hatch(22, BASE - 14, 56, 11, 9);
    for (const x of [28, 42, 56]) p.rect(x, BASE - 23, 6, 8, C.gold, 1.2).ell(x + 3, BASE - 23.5, 3.6, 2, C.white, 1);
    p.ell(74, BASE - 8, 10, 11, C.wood2).ell(74, BASE - 8, 6, 7, C.wood, 1.2);
  },
  fiddler(p) {
    p.shadow(24, 8).rect(34, BASE - 12, 32, 12, C.wood).line([[34, BASE - 6], [66, BASE - 6]], 1);
    p.line([[46, BASE - 13], [45, BASE - 26]], 4).line([[54, BASE - 13], [55, BASE - 26]], 4);
    p.poly([[42, BASE - 52], [58, BASE - 52], [63, BASE - 24], [37, BASE - 24]], C.green);
    p.ell(50, BASE - 60, 7.5, 8, C.skin).rect(43, BASE - 82, 14, 15, C.ink, 0).line([[38, BASE - 67], [62, BASE - 67]], 2.6);
    p.ell(60, BASE - 49, 5, 3.6, C.red).ell(67, BASE - 51, 4, 3, C.red).line([[70, BASE - 52], [84, BASE - 57]], 2.4).line([[56, BASE - 36], [76, BASE - 66]], 1.4).line([[57, BASE - 46], [66, BASE - 39], [62, BASE - 44]], 3, C.green);
    for (const [x, y] of [[22, 62], [80, 48], [30, 42]]) p.ell(x, y, 3.4, 2.7, C.ink, 0).line([[x + 3, y], [x + 3, y - 11], [x + 8, y - 8]], 1.7);
  },
  rink(p) {
    p.ell(50, BASE - 10, 38, 18, '#f7fcfd', 1.6, C.blue).ell(50, BASE - 10, 31, 13, '#e2f2f6', 0.9, C.blue);
    p.curve(`M30 ${BASE - 8} C40 ${BASE - 20} 58 ${BASE} 70 ${BASE - 13}`, null, 1.1, C.blue).curve(`M36 ${BASE - 15} C46 ${BASE - 2} 54 ${BASE - 18} 64 ${BASE - 5}`, null, 1, C.blue);
    const pts = [[12, BASE - 11], [28, BASE - 25], [50, BASE - 29], [72, BASE - 25], [88, BASE - 11]];
    for (const [x, y] of pts) p.line([[x, y], [x, y - 13]], 2);
    p.line(pts.map(([x, y]) => [x, y - 12]), 1.2);
    pts.slice(0, 4).forEach(([x, y], i) => { const [a, b] = pts[i + 1], mx = (x + a) / 2, my = (y + b) / 2 - 11; p.poly([[mx - 4, my], [mx + 4, my], [mx, my + 7]], i % 2 ? C.gold : C.red, 0.9); });
  },
  carver(p) {
    p.shadow(34, 9).rect(46, BASE - 14, 38, 14, C.ice2).line([[59, BASE - 14], [59, BASE]], 1).line([[72, BASE - 14], [72, BASE]], 1);
    p.curve(`M50 ${BASE - 15} C44 ${BASE - 34} 66 ${BASE - 38} 72 ${BASE - 27} C70 ${BASE - 40} 62 ${BASE - 48} 70 ${BASE - 58} C78 ${BASE - 66} 86 ${BASE - 56} 79 ${BASE - 51} C74 ${BASE - 46} 84 ${BASE - 38} 80 ${BASE - 15} Z`, C.ice, 1.9).line([[80, BASE - 55], [88, BASE - 52], [80, BASE - 50]], 2, C.gold2);
    p.curve(`M56 ${BASE - 22} C62 ${BASE - 30} 70 ${BASE - 26} 72 ${BASE - 20}`, null, 1.1, C.blue);
    p.line([[25, BASE], [26, BASE - 14]], 4).line([[34, BASE], [33, BASE - 14]], 4).poly([[22, BASE - 38], [38, BASE - 38], [41, BASE - 11], [19, BASE - 11]], C.blue).poly([[25, BASE - 33], [35, BASE - 33], [37, BASE - 13], [23, BASE - 13]], C.paper, 1);
    p.ell(30, BASE - 45, 6.5, 7, C.skin).ell(30, BASE - 50, 7.5, 4.5, C.red).line([[38, BASE - 33], [48, BASE - 38]], 3.6, C.blue).line([[47, BASE - 45], [50, BASE - 31]], 2.4).rect(43, BASE - 50, 9, 6, C.grey, 1.4);
  },
  hut(p) {
    p.shadow(32, 9).rect(22, BASE - 42, 46, 42, C.wood); for (let i = 1; i < 6; i++) p.line([[22 + i * 7.6, BASE - 41], [22 + i * 7.6, BASE - 1]], 0.9);
    p.rect(37, BASE - 29, 15, 29, C.wood2).poly([[14, BASE - 39], [45, BASE - 66], [76, BASE - 39]], C.paper).hatch(22, BASE - 56, 44, 15, 1).poly([[20, BASE - 44], [45, BASE - 66], [70, BASE - 44], [62, BASE - 48], [54, BASE - 46], [44, BASE - 51], [34, BASE - 46], [27, BASE - 49]], C.white, 1.2);
    p.line([[66, BASE - 26], [92, BASE - 58]], 2).line([[92, BASE - 58], [92, BASE - 18]], 1);
    p.curve(`M86 ${BASE - 12} C88 ${BASE - 20} 96 ${BASE - 20} 97 ${BASE - 12} C96 ${BASE - 6} 88 ${BASE - 6} 86 ${BASE - 12} Z`, C.ice2, 1.4).poly([[91, BASE - 6], [87, BASE], [96, BASE]], C.ice2, 1.2);
  },
  bridge(p) {
    const y = BASE - 28; p.poly([[6, y], [94, y], [98, y + 24], [2, y + 24]], C.wood);
    for (let i = 1; i < 9; i++) p.line([[6 + i * 9.8, y], [2 + i * 10.7, y + 24]], 1.1);
    for (const yy of [y - 11, y + 11]) { for (const x of [5, 35, 65, 95]) p.line([[x, yy + 12], [x, yy]], 2.4); p.curve(`M5 ${yy + 1} Q20 ${yy + 8} 35 ${yy + 1} Q50 ${yy + 8} 65 ${yy + 1} Q80 ${yy + 8} 95 ${yy + 1}`, null, 1.5, C.gold2); }
  },
  press(p) {
    p.shadow(42, 10).rect(16, BASE - 8, 68, 8, C.wood2).rect(24, 52, 10, BASE - 60, C.wood).rect(66, 52, 10, BASE - 60, C.wood).rect(18, 46, 64, 11, C.wood2).rect(22, 72, 56, 8, C.wood);
    p.rect(46, 57, 8, 26, C.grey).line([[46, 63], [54, 60]], 1.2).line([[46, 69], [54, 66]], 1.2).line([[50, 78], [88, 70]], 3).ell(89, 70, 3, 3, C.red);
    p.rect(35, 84, 30, 7, C.ink).rect(32, BASE - 27, 36, 9, C.paper).rect(30, BASE - 18, 40, 10, C.wood);
    p.line([[2, 66], [24, 60]], 1); for (const x of [3, 13]) { p.rect(x, 65 - x * 0.2, 8, 13, C.paper, 1).line([[x + 2, 69], [x + 6, 69]], 0.9).line([[x + 2, 72], [x + 6, 72]], 0.9); }
  },
  elephant(p) {
    p.shadow(42, 10);
    for (const x of [28, 62]) p.rect(x + 5, BASE - 25, 10, 23, C.grey2);
    p.curve(`M16 ${BASE - 40} C12 60 40 56 62 62 C88 64 88 ${BASE - 40} 82 ${BASE - 24} L82 ${BASE} L69 ${BASE} L68 ${BASE - 19} L36 ${BASE - 19} L36 ${BASE} L22 ${BASE} L22 ${BASE - 24} Z`, C.grey, 2);
    p.curve(`M34 60 C46 56 56 58 66 62 L68 ${BASE - 30} C56 ${BASE - 25} 44 ${BASE - 25} 34 ${BASE - 30} Z`, C.red).line([[34, BASE - 35], [51, BASE - 31], [68, BASE - 35]], 2.2, C.gold).ell(51, 78, 7, 7, C.gold, 1.2);
    p.curve(`M30 62 C10 52 2 68 5 84 C5 100 0 108 4 118 L10 117 C9 108 13 104 14 96 C22 98 30 92 32 82 Z`, C.grey, 2).curve(`M22 62 C34 56 42 66 36 82 C32 90 24 88 22 80 Z`, C.grey2, 1.6).ell(13, 74, 1.8, 2.1, C.ink, 0).curve('M12 92 C8 96 4 94 2 90', null, 3, C.paper);
    p.line([[85, 80], [91, 92], [89, 100]], 2); p.poly([[14, 58], [22, 48], [31, 58]], C.gold, 1.4);
  },
  straw(p) {
    p.shadow(36, 9); for (const [x, y] of [[14, BASE - 20], [50, BASE - 20], [32, BASE - 40]]) { p.rect(x, y, 35, 20, C.gold); for (let i = 0; i < 9; i++) p.line([[x + 3 + rnd() * 26, y + 2 + rnd() * 15], [x + 6 + rnd() * 26, y + 3 + rnd() * 14]], 0.9, C.gold2); p.line([[x + 10, y], [x + 10, y + 20]], 1.4).line([[x + 25, y], [x + 25, y + 20]], 1.4); }
  },
  seer(p) {
    p.shadow(36, 10); tent(p, 50, BASE - 1, 60, 74, C.plum, '#6f5a8c', 6); p.poly([[42, BASE - 1], [50, BASE - 32], [58, BASE - 1]], C.ink, 1.4);
    p.ell(50, BASE - 9, 5.5, 5.5, C.ice, 1.3).ell(48.5, BASE - 10.5, 1.6, 1.6, C.white, 0);
    p.curve('M50 32 A9 9 0 1 0 58 45 A7 7 0 1 1 50 32 Z', C.gold, 1.4);
    for (const [x, y] of [[28, 84], [70, 80], [62, 68]]) p.poly([[x, y - 4], [x + 1.4, y - 1], [x + 4, y], [x + 1.4, y + 1], [x, y + 4], [x - 1.4, y + 1], [x - 4, y], [x - 1.4, y - 1]], C.gold, 0);
  },
};
export function tower(p, n) {
  p.shadow(33, 9); const w = [58, 54, 48, 44, 38], hh = 17; let y = BASE;
  for (let k = 0; k < n; k++) {
    const a = w[k], x = 50 - a / 2; y -= hh; p.rect(x, y, a, hh, k % 2 ? '#cfe6ee' : C.ice, 1.7, '#2b5470');
    const m = 3; for (let i = 1; i < m; i++) p.line([[x + a * (i + (k % 2 ? 0.25 : -0.15)) / m, y], [x + a * (i + (k % 2 ? 0.25 : -0.15)) / m, y + hh]], 1, '#5f96ae');
    p.ctx.fillStyle = 'rgba(80,140,170,.25)'; p.ctx.fillRect(x + a * 0.72, y, a * 0.28, hh); p.line([[x + 4, y + 3], [x + a * 0.4, y + 3]], 1.6, C.white);
    if (k === 1 || k === 3) p.curve(`M46 ${y + hh} L46 ${y + 8} Q50 ${y + 1} 54 ${y + 8} L54 ${y + hh} Z`, C.blue, 1.2);
  }
  const a = w[n - 1];
  if (n < 5) for (let i = 0; i < 3; i++) p.rect(50 - a / 2 + i * (a - 11) / 2, y - 7, 11, 7, C.ice, 1.5, '#2b5470');
  else p.poly([[29, y], [50, y - 34], [71, y]], '#b7dbe7', 1.8, '#2b5470').poly([[50, y - 34], [71, y], [54, y]], '#8fc0d2', 0).line([[50, y - 32], [50, y - 40]], 2).poly([[50, y - 41], [60, y - 38], [50, y - 34]], C.blue, 1.1);
}

export function canvas(scene, key, w, h, fn, scale = 2) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, Math.ceil(w * scale), Math.ceil(h * scale)), ctx = t.getContext();
  ctx.scale(scale, scale); fn(pen(ctx), ctx); t.refresh(); return t;
}
export function weatherIcon(p, k, x, y, s = 1) {
  const sun = (c, r) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.line([[x + Math.cos(a) * (r + 2) * s, y + Math.sin(a) * (r + 2) * s], [x + Math.cos(a) * (r + 5) * s, y + Math.sin(a) * (r + 5) * s]], 1.6, C.ink); } p.ell(x, y, r * s, r * s, c, 1.5); };
  const flake = (c, r) => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + 0.5, dx = Math.cos(a) * r * s, dy = Math.sin(a) * r * s; p.line([[x - dx, y - dy], [x + dx, y + dy]], 2, c); for (const q of [1, -1]) { const bx = x + dx * 0.62 * q, by = y + dy * 0.62 * q; p.line([[bx + Math.cos(a + 1) * 3 * q * s, by + Math.sin(a + 1) * 3 * q * s], [bx, by], [bx + Math.cos(a - 1) * 3 * q * s, by + Math.sin(a - 1) * 3 * q * s]], 1.4, c); } } };
  if (k === 'bitter') flake(C.blue, 10); else if (k === 'clear') sun(C.paper, 4.5); else if (k === 'warm') sun(C.gold, 6); else if (k === 'thaw') { sun(C.red, 7); }
  else { p.curve(`M${x - 9 * s} ${y + 3 * s} C${x - 13 * s} ${y - 4 * s} ${x - 5 * s} ${y - 7 * s} ${x - 4 * s} ${y - 5 * s} C${x - 1 * s} ${y - 12 * s} ${x + 8 * s} ${y - 9 * s} ${x + 7 * s} ${y - 3 * s} C${x + 13 * s} ${y - 3 * s} ${x + 12 * s} ${y + 3 * s} ${x + 9 * s} ${y + 3 * s} Z`, k === 'mild' ? C.gold : C.white, 1.5); if (k === 'snow') for (const d of [-6, 0, 6]) p.ell(x + d * s, y + 8 * s, 1.5 * s, 1.5 * s, C.blue, 0); }
}
export const COATS = [C.red, C.blue, C.green, C.gold, C.plum, '#7a4b3a', '#39465e', '#b3677b'];

export function makeArt(scene) {
  canvas(scene, 'crate', 100, 70, p => { p.shadow(38, 7, 50, 60); p.poly([[16, 26], [84, 26], [78, 14], [24, 14]], C.wood2, 1.8); p.rect(14, 26, 72, 34, C.wood, 1.8); for (const y of [37, 48]) p.line([[14, y], [86, y]], 1.4); for (const x of [20, 80]) p.line([[x, 27], [x, 59]], 3.4, C.wood2); for (let i = 0; i < 9; i++) p.line([[24 + i * 6, 24], [28 + i * 6 + (i % 3) * 2, 13 - (i % 2) * 4]], 1.5, C.gold2); });
  seed = 7;
  for (const k in DRAW) canvas(scene, 's_' + k, SW, SH, p => DRAW[k](p));
  for (let n = 1; n <= 5; n++) canvas(scene, 's_tower' + n, SW, SH, p => tower(p, n));
  COATS.forEach((c, i) => canvas(scene, 'g_town' + i, 20, 36, p => person(p, 10, 34, c, { hat: ['top', 'bonnet', 'cap', 'top'][i % 4], hc: COATS[(i + 3) % 8], scarf: i % 3 === 0 ? C.paper : null })));
  for (let i = 0; i < 3; i++) canvas(scene, 'g_child' + i, 20, 36, p => person(p, 10, 34, COATS[i + 1], { h: 0.72, hat: 'cap', hc: COATS[i] }));
  canvas(scene, 'g_soldier0', 20, 36, p => person(p, 10, 34, '#d2412b', { hat: 'shako' }));
  canvas(scene, 'g_duchess0', 64, 44, p => { p.shadow(26, 5, 32, 40).curve('M6 38 L52 38 C60 38 61 31 57 29', null, 2.4, C.gold2).curve('M10 33 C6 20 12 14 18 20 L22 26 L48 26 C52 20 58 22 56 30 L50 34 Z', C.red, 1.8).line([[14, 30], [50, 30]], 1.6, C.gold); person(p, 32, 30, C.plum, { hat: 'bonnet', hc: C.gold }); p.line([[32, 10], [36, 3]], 2.4, C.white); });
  canvas(scene, 'sledge', 56, 34, p => { p.shadow(22, 4, 28, 31).curve('M4 30 L44 30 C52 30 52 22 48 21', null, 2.4, C.wood2).rect(8, 18, 32, 9, C.wood).ell(17, 14, 7, 6, C.gold, 1.4).ell(30, 14, 7, 6, C.gold, 1.4).ell(23, 9, 7, 6, C.gold, 1.4); });
  // little icons
  const I = 28, ic = (k, f) => canvas(scene, 'i_' + k, I, I, p => f(p));
  ic('gold', p => p.ell(14, 17, 9, 6.5, C.gold2).ell(14, 13, 9, 6.5, C.gold).ell(14, 13, 5, 3.4, null, 1.2));
  ic('block', p => p.poly([[4, 10], [15, 5], [24, 9], [24, 20], [13, 25], [4, 20]], C.ice, 1.6, '#2b5470').line([[4, 10], [13, 14], [24, 9]], 1.3, '#2b5470').line([[13, 14], [13, 25]], 1.3, '#2b5470'));
  ic('hand', p => p.curve('M8 25 L7 15 C5 9 8 8 9 12 L10 14 L10 5 C10 3 13 3 13 5 L13.4 12 L14 4 C14 2 17 2 17 4 L17 12 L18 6 C18 4 21 4 21 7 L21 18 C21 22 19 25 19 25 Z', C.skin, 1.6));
  ic('guest', p => person(p, 14, 27, C.blue, { hat: 'top' }));
  ic('saw', p => { p.poly([[3, 19], [19, 5], [23, 9], [9, 24]], C.ice2, 1.5); for (let i = 0; i < 5; i++) p.line([[6.4 + i * 3.6, 22.6 - i * 3.1], [8.6 + i * 3.4, 24 - i * 3.1]], 1.3); p.ell(22, 6, 4, 4, C.wood); });
  ic('patch', p => p.rect(4, 12, 20, 12, C.ice, 1.6, '#2b5470').poly([[14, 2], [19, 8], [16, 8], [16, 14], [12, 14], [12, 8], [9, 8]], C.blue, 1.2));
  ic('tower', p => { p.rect(8, 9, 12, 16, C.ice, 1.6, '#2b5470').line([[8, 17], [20, 17]], 1.2, '#2b5470'); for (const x of [7, 12.2, 17.4]) p.rect(x, 4, 3.6, 5, C.ice, 1.3, '#2b5470'); });
  ic('move', p => p.poly([[14, 2], [18, 7], [15.5, 7], [15.5, 12.5], [21, 12.5], [21, 10], [26, 14], [21, 18], [21, 15.5], [15.5, 15.5], [15.5, 21], [18, 21], [14, 26], [10, 21], [12.5, 21], [12.5, 15.5], [7, 15.5], [7, 18], [2, 14], [7, 10], [7, 12.5], [12.5, 12.5], [12.5, 7], [10, 7]], C.gold, 1.3));
  ic('sell', p => p.poly([[4, 13], [14, 4], [24, 6], [24, 15], [13, 25]], C.paper2, 1.6).ell(20, 10, 2, 2, C.ink, 0).ell(13, 15, 4, 4, C.gold, 1.2));
  ic('rope', p => p.line([[6, 25], [6, 8]], 3).line([[22, 25], [22, 8]], 3).curve('M6 11 Q14 21 22 11', null, 2.6, C.red).ell(6, 7, 2.6, 2.6, C.gold, 1.2).ell(22, 7, 2.6, 2.6, C.gold, 1.2));
  ic('sledge', p => p.curve('M3 23 L20 23 C26 23 26 16 22 16', null, 2.2, C.wood2).rect(5, 15, 15, 5, C.wood, 1.4).ell(12, 11, 6, 5, C.gold, 1.4));
  ic('hire', p => { person(p, 10, 26, C.green, { hat: 'cap' }); p.line([[21, 9], [21, 19]], 3, C.red).line([[16, 14], [26, 14]], 3, C.red); });
  ic('winter', p => p.poly([[4, 23], [4, 11], [9, 16], [14, 4], [19, 16], [24, 11], [24, 23]], C.ice, 1.7, '#2b5470').line([[4, 20], [24, 20]], 1.3, '#2b5470'));
  ic('fire', p => flame(p, 14, 24, 1.05));
  ic('speed', p => p.poly([[4, 6], [14, 14], [4, 22]], C.ink, 1).poly([[14, 6], [24, 14], [14, 22]], C.ink, 1));
  ic('play', p => p.poly([[8, 5], [22, 14], [8, 23]], C.ink, 1));
  ic('pause', p => p.rect(7, 5, 5, 18, C.ink, 1).rect(16, 5, 5, 18, C.ink, 1));
  ic('sound', p => p.poly([[4, 11], [9, 11], [15, 5], [15, 23], [9, 17], [4, 17]], C.ink, 1).curve('M18 10 Q21 14 18 18', null, 2).curve('M21 7 Q26 14 21 21', null, 2));
  ic('mute', p => p.poly([[4, 11], [9, 11], [15, 5], [15, 23], [9, 17], [4, 17]], C.ink, 1).line([[18, 10], [25, 18]], 2, C.red).line([[25, 10], [18, 18]], 2, C.red));
  ic('menu', p => p.line([[5, 8], [23, 8]], 2.6).line([[5, 14], [23, 14]], 2.6).line([[5, 20], [23, 20]], 2.6));
  ic('dice', p => p.rect(5, 5, 18, 18, C.paper).ell(10, 10, 1.8, 1.8, C.ink, 0).ell(18, 18, 1.8, 1.8, C.ink, 0).ell(14, 14, 1.8, 1.8, C.ink, 0));
  for (const w of ['bitter', 'clear', 'snow', 'mild', 'warm', 'thaw']) canvas(scene, 'w_' + w, 32, 32, p => weatherIcon(p, w, 16, 16, 1));
  // effects
  const glow = (k, c, r = 64) => canvas(scene, k, r * 2, r * 2, (p, x) => { const g = x.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, c + 'ff'); g.addColorStop(0.35, c + '66'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); }, 1);
  glow('glow', '#ffb14a'); glow('coldglow', '#bfe9ff');
  canvas(scene, 'dot', 8, 8, p => p.ell(4, 4, 3.4, 3.4, C.white, 0)); canvas(scene, 'shard', 12, 10, p => p.poly([[1, 8], [5, 1], [11, 6]], C.ice, 1, '#5f96ae'));
  canvas(scene, 'drop', 8, 8, p => p.ell(4, 4, 3, 3, '#7fb6cb', 0));
  // cracks: two severities, four variants each
  for (let v = 0; v < 4; v++) for (let n = 1; n <= 2; n++) canvas(scene, `crack${n}_${v}`, 80, 60, p => {
    const arms = n === 1 ? 2 : 5, a0 = v * 0.8 + 0.3; for (let k = 0; k < arms; k++) { const a = a0 + k * Math.PI * 2 / arms + wob(0.5); let x = 40, y = 30; const pts = [[x, y]]; for (let q = 0; q < 4; q++) { x += Math.cos(a) * 9.6 + wob(8); y += Math.sin(a) * 7 + wob(7); pts.push([x, y]); if (n === 2 && q === 2) p.line([[x, y], [x + Math.cos(a + 1) * 9, y + Math.sin(a + 1) * 7]], 1.4, C.deep); } p.line(pts.map(([x, y]) => [x + 1, y + 1.4]), 1.6, 'rgba(255,255,255,.85)'); p.line(pts, n === 1 ? 1.8 : 2.6, C.deep); }
  });
}
// a paper panel with an inked double border
export function paper(scene, key, w, h, o = {}) {
  return canvas(scene, key, w, h, (p, x) => {
    x.fillStyle = 'rgba(16,24,38,.35)'; x.fillRect(4, 5, w - 5, h - 5); p.rect(1.5, 1.5, w - 6, h - 6, o.fill || C.paper, 2);
    x.save(); x.beginPath(); x.rect(2, 2, w - 7, h - 7); x.clip(); for (let i = 0; i < w * h / 260; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(120,90,40,.10)' : 'rgba(255,255,255,.28)'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1); } x.restore();
    if (!o.plain) p.rect(5.5, 5.5, w - 14, h - 14, null, 0.9);
  });
}
