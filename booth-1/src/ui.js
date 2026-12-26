import { C, hex, paper } from './art.js';
import { view } from './view.js';
export const F = { head: '"IM Fell English SC"', body: '"Cabin"', it: '"IM Fell English"' };
let n = 0;
export function txt(sc, x, y, s, size = 16, o = {}) {
  const t = sc.add.text(x, y, s, { fontFamily: o.font || F.body, fontSize: size + 'px', fontStyle: o.style || (o.font ? '' : '400'), color: o.color || C.ink, align: o.align || 'left', wordWrap: o.wrap ? { width: o.wrap } : undefined, lineSpacing: o.gap ?? 0 });
  t.setResolution(view.scale).setOrigin(o.ox ?? 0, o.oy ?? 0); if (o.depth != null) t.setDepth(o.depth); return t;
}
export function panel(sc, x, y, w, h, o = {}) { const k = `pp${w}x${h}${o.fill || ''}${o.plain ? 'p' : ''}`; if (!sc.textures.exists(k)) paper(sc, k, w, h, o); return sc.add.image(x, y, k).setOrigin(0).setScale(0.5).setDepth(o.depth ?? 0); }
// A button: paper slip, icon, label, key cap. Returns a handle with set(), enable().
export function button(sc, x, y, w, h, o) {
  const depth = o.depth ?? 2000, bg = panel(sc, x, y, w, h, { plain: true, fill: o.fill, depth }), parts = [bg]; let tx = x + (o.icon ? 36 : 10);
  const icon = o.icon ? sc.add.image(x + (o.label ? 20 : (w - 3) / 2), y + (h - 3) / 2, o.icon).setScale(o.is || 0.42).setDepth(depth + 1) : null; if (icon) parts.push(icon);
  const lab = txt(sc, o.center ? x + (w - 4) / 2 + (o.icon ? 12 : 0) : tx, y + (h - 3) / 2 - (o.sub ? 7 : 0), o.label || '', o.size || 15, { font: o.font, style: o.font ? '' : '700', color: o.color, ox: o.center ? 0.5 : 0, oy: 0.5, depth: depth + 1 }); parts.push(lab);
  const sub = o.sub ? txt(sc, o.center ? x + (w - 4) / 2 + (o.icon ? 12 : 0) : tx, y + h / 2 + 8, o.sub, 12.5, { color: o.color, ox: o.center ? 0.5 : 0, oy: 0.5, depth: depth + 1 }) : null; if (sub) parts.push(sub);
  if (o.key) parts.push(txt(sc, x + w - 11, y + 5, o.key, 10.5, { color: o.color || '#8a7752', ox: 1, depth: depth + 1 }));
  const paint = () => { if (!b.on) bg.setTint(0xb4b0a6); else if (b.lit) bg.setTint(0xffd889); else bg.clearTint(); };
  const b = { bg, lab, sub, icon, parts, on: true, x, y, w, h,
    enable(v) { b.on = v; parts.forEach(p => p !== bg && p.setAlpha(v ? 1 : 0.5)); paint(); return b; },
    sel(v) { b.lit = v; paint(); return b; },
    show(v) { parts.forEach(p => p.setVisible(v)); return b; }, kill() { parts.forEach(p => p.destroy()); } };
  bg.setInteractive({ useHandCursor: true }).on('pointerover', () => { if (b.on) bg.y = y - 1; o.over?.(); }).on('pointerout', () => { bg.y = y; o.out?.(); })
    .on('pointerdown', (p, a, c, e) => { e.stopPropagation(); if (p.rightButtonDown()) return; o.click?.(b); });
  return b;
}
export function bar(g, x, y, w, h, v, col, back = 0xcdbb96) { g.fillStyle(back).fillRect(x, y, w, h); g.fillStyle(col).fillRect(x, y, w * Math.max(0, Math.min(1, v)), h); g.lineStyle(1.5, hex(C.ink)).strokeRect(x, y, w, h); }
