import { C, S, hex } from './gfx/textures.js'
export const W = 1280, H = 720
export const R = Math.min(2, Math.max(1, Math.ceil(Math.min(innerWidth / W, innerHeight / H) * (devicePixelRatio || 1) - .15)))
export const HEAD = 'Alegreya', BODY = 'Cabin'
export const zoom = scene => scene.cameras.main.setOrigin(0).setZoom(R)
export const text = (scene, x, y, str, size = 18, color = C.cream, o = {}) => scene.add.text(x, y, str, { fontFamily: o.head ? HEAD : BODY, fontSize: size + 'px', fontStyle: o.head ? '800' : (o.weight || '500'), color: typeof color === 'number' ? hex(color) : color, resolution: R, wordWrap: o.wrap ? { width: o.wrap } : undefined, lineSpacing: o.lead ?? 0, align: o.align || 'left' }).setOrigin(o.ox ?? 0, o.oy ?? 0)
export const icon = (scene, x, y, k, size = 24) => scene.add.image(x, y, 'i_' + k).setScale(size / 24 / S)
export const panel = (scene, x, y, w, h, fill, r = 10, line, alpha = 1) => { const g = scene.add.graphics(); g.fillStyle(fill, alpha).fillRoundedRect(x, y, w, h, r); if (line) g.lineStyle(2, line, 1).strokeRoundedRect(x, y, w, h, r); return g }

// A button that owns its look: call .set({...}) to restyle, .on is its hit zone.
export function button(scene, x, y, w, h, label, cb, o = {}) {
  const c = scene.add.container(x, y), g = scene.add.graphics(), items = []
  c.add(g)
  const st = { fill: o.fill ?? C.cream, ink: o.ink ?? C.ink, enabled: true, active: false, over: false }
  let t
  if (label) { t = text(scene, w / 2 + (o.icon ? 13 : 0), h / 2 - 1, label, o.size || 18, st.ink, { ox: .5, oy: .5, head: o.head, weight: '700' }); items.push(t) }
  if (o.icon) { const ic = icon(scene, label ? w / 2 - t.width / 2 - 5 : w / 2, h / 2, o.icon, o.isize || 22); items.push(ic); c.icon = ic }
  c.add(items); c.label = t
  const draw = () => { g.clear(); if (o.ghost && !st.over && !st.active) return; if (!o.ghost) g.fillStyle(0x000000, .25).fillRoundedRect(0, 3, w, h, 9); g.fillStyle(st.active ? C.amber : st.fill, o.ghost ? .18 : 1).fillRoundedRect(0, st.over && st.enabled ? -1 : 0, w, h, 9) }
  const z = scene.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true }); c.add(z)
  z.on('pointerover', () => { st.over = true; draw(); o.over?.() }).on('pointerout', () => { st.over = false; draw(); o.out?.() })
  z.on('pointerdown', (p, a, b, e) => { e.stopPropagation(); if (st.enabled) cb() })
  c.set = v => { Object.assign(st, v); c.setAlpha(st.enabled ? 1 : .45); draw(); return c }
  draw(); return c
}
