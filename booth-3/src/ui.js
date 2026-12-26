// Words, buttons and panels, on the engine's 2D layer above the house.
import { mainContext, vec2, Color, drawTextScreen, mousePosScreen } from 'littlejsengine'
import { TYPES, TYPE, LODGERS, HOUR, NIGHT, SECRETS, FIXTURES, ROOMS } from './data.js'
import * as S from './sim.js'
import * as A from './art.js'
import { C, valvePos, actors, doorSpot } from './view.js'

const DISPLAY = 'Caprasimo', BODY = 'Cabin', K = .925
export const INKY = '#241a33', PANEL = '#2b1f3d', PANEL2 = '#392a50', PALE = '#f7ecd6', SOFT = '#c3b4cf', GOLD = '#ffd451', RED = '#ff7d6b', BLUE = '#a9c4ff', GREEN = '#7fe3b4'
export const sheetCanvas = { c: null }
let g, buttons = []
export const btns = () => buttons
export function begin() { g = mainContext; buttons = [] }
export const text = (s, x, y, size, color = PALE, { align = 'left', font = BODY, style = '500', max } = {}) => drawTextScreen(String(s), vec2(x, y), font == BODY ? size * K : size, C(color), 0, C('#000000'), align, font, style, max)
const title = (s, x, y, size, color = PALE, align = 'left') => text(s, x, y, size, color, { font: DISPLAY, style: '400', align })
const width = (s, size, style = '500', font = BODY) => { g.save(); g.font = `${style} ${font == BODY ? size * K : size}px ${font}`; const w = g.measureText(s).width; g.restore(); return w }
export function wrap(s, x, y, w, size, color = PALE, o = {}) {
  const lh = o.lh || size * 1.18; let ln = '', n = 0
  for (const word of String(s).split(' ')) { const t = ln ? ln + ' ' + word : word; if (width(t, size, o.style) > w && ln) { text(ln, x, y + n++ * lh, size, color, o); ln = word } else ln = t }
  if (ln) text(ln, x, y + n++ * lh, size, color, o)
  return y + n * lh
}
export const box = (x, y, w, h, c, r = 8, line) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 2; g.stroke() } }
const icon = (t, x, y, r, c) => A.icon(g, t, x, y, r, c)
export const over = (x, y, w, h) => { const m = mousePosScreen; return m.x >= x && m.x < x + w && m.y >= y && m.y < y + h }
export function button(id, x, y, w, h, label, { on = true, hot = false, size = 16, tone = PANEL2, ink = PALE, ic } = {}) {
  const o = on && over(x, y, w, h)
  box(x, y + 3, w, h, '#150e20', 8); box(x, y + (o ? 1 : 0), w, h, hot ? GOLD : o ? '#554073' : tone, 8, on ? (hot ? '#fff3c4' : '#6b5490') : '#43345a')
  const c = !on ? '#8a7a9c' : hot ? INKY : ink, yy = y + h / 2 + (o ? 1 : 0)
  if (ic) { const tw = label ? width(label, size, '700') : 0, ix = x + w / 2 - tw / 2 - (label ? 5 : 0); icon(ic, ix, yy, size * .5, c); label && text(label, ix + size * .5 + 6, yy, size, c, { style: '700' }) }
  else text(label, x + w / 2, yy, size, c, { align: 'center', style: '700' })
  if (on) buttons.push({ id, x, y, w, h })
}
const portrait = (id, x, y, size, pose = 'act') => { const q = A.sheet[id + pose]; q && sheetCanvas.c && g.drawImage(sheetCanvas.c, q.x, q.y, q.s, q.s, x, y, size, size) }
const bust = (id, x, y, size) => { // head and shoulders in a round frame
  const q = A.sheet[id + 'stand'], k = id == 'dot' ? .47 : id == 'biscuit' ? .52 : id == 'tomas' || id == 'corvina' ? .24 : .3
  g.save(); g.beginPath(); g.arc(x + size / 2, y + size / 2, size / 2, 0, 7); g.fillStyle = '#5a4476'; g.fill(); g.clip()
  g.drawImage(sheetCanvas.c, q.x + q.s * .24, q.y + q.s * (k - .02), q.s * .52, q.s * .52, x, y, size, size); g.restore()
  g.strokeStyle = '#8f78b3'; g.lineWidth = 2; g.beginPath(); g.arc(x + size / 2, y + size / 2, size / 2, 0, 7); g.stroke()
}
const name = id => LODGERS[id] ? LODGERS[id].short : id
export const sourceName = (s, x) => x.key[0] == 'f' && x.fixture !== undefined || x.by == 'fixture' ? FIXTURES[x.type].toLowerCase() : LODGERS[x.by] ? name(x.by) : S.evInfo({ id: x.by })?.name.toLowerCase() || x.by
const arcs = (x, y, n, c) => { g.strokeStyle = c; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.globalAlpha = i < n ? 1 : .22; g.beginPath(); g.arc(x, y, 4 + i * 4, -.8, .8); g.stroke() } g.globalAlpha = 1 }

function noiseLine(L, x, y, size = 15) { // "awake Tune )))"
  const put = (when, n) => {
    text(when, x, y, size, SOFT); const w = width(when, size) + 13
    if (!n) { text('silent', x + w - 7, y, size, PALE, { style: '700' }); y += size * 1.28; return }
    icon(n[0], x + w, y, size * .42); text(TYPE[n[0]].name, x + w + 11, y, size, TYPE[n[0]].color, { style: '700' }); arcs(x + w + 14 + width(TYPE[n[0]].name, size, '700'), y, n[1], TYPE[n[0]].color); y += size * 1.28
  }
  put('Awake:', L.awake); put('Asleep:', L.asleep); return y
}
function tastes(L, x, y, size = 15, gap = 0) {
  const row = (ic, c, list, none) => { icon(ic, x + 6, y, size * .44, c); let xx = x + 20; if (!list.length) text(none, xx, y, size, SOFT); else if (list.length == 4) text('any noise', xx, y, size, PALE, { style: '700' }); else for (const t of list) { icon(t, xx + 6, y, size * .4); text(TYPE[t].name, xx + 16, y, size, TYPE[t].color, { style: '700' }); xx += 24 + width(TYPE[t].name, size, '700') } y += size * 1.28 + gap }
  row('like', GREEN, L.likes, 'nothing'); row('hate', RED, L.hates, 'nothing'); return y
}
const BAR = (x, y, w, h, k, c, back = '#170f22') => { box(x, y, w, h, back, h / 2); k > .02 && box(x, y, Math.max(h, w * Math.min(1, k)), h, c, h / 2) }

// ---- what one lodger is feeling, in words
export function stateLine(s, l) {
  if (l.room == null) return ['On the way in the lift', SOFT]
  if (l.id == 'echo') return l.copy ? [`Repeating a ${TYPE[l.copy].name}`, TYPE[l.copy].color] : ['Nothing to repeat. At rest.', BLUE]
  if (s.groove.includes(l.id)) return [l.asleep ? 'Asleep, and in the Song' : 'Playing in the Song', GOLD]
  const w = l.worst && { by: l.worst.by, type: l.worst.type, key: l.worst.key }
  if (l.asleep) return l.net > 0 ? [`Being woken by ${sourceName(s, w)}`, RED] : l.id == 'quill' && l.novel ? ['Asleep. The book is finished.', BLUE] : [l.stir >= NIGHT ? 'Deep asleep until morning' : `Asleep, stirs about ${S.clock(l.stir)}`, BLUE]
  const y = S.awakeBecause(s, l)
  return y == 'noise' ? [`Annoyed by ${sourceName(s, w)}`, RED] : y == 'coffee' ? [`Wide awake on coffee`, GOLD] : y == 'dough' ? ['Up with the dough until five', GOLD] : y == 'inspired' ? ['Too inspired to sleep', GOLD]
    : y == 'needs' ? ['Awake: nothing they like to hear', '#ffb37a'] : y == 'duty' ? ['Awake until the neighbors settle', '#ffb37a'] : ['Getting sleepy', BLUE]
}
function nameTags(s, app) {
  for (const l of s.lodgers) {
    if (l.room == null) continue
    const x = A.roomX(l.room), y = A.roomY(l.room), L = LODGERS[l.id], hot = app.focus == l.id
    const w = width(L.short, 15, '700') + 14
    box(x + 7, y + 7, w, 19, hot ? PALE : 'rgba(29,20,48,.78)', 5); text(L.short, x + 14, y + 16.5, 15, hot ? INKY : PALE, { style: '700' })
    if (l.id == 'echo') continue
    // sleepy fills toward the moon, temper toward the bolt
    const bx = x + 12 + w, bw = 44
    if (l.asleep) { icon('moon', bx + 6, y + 16, 6.5, BLUE); const woken = l.rest < 66 && l.net > (l.deep ? 1 : 0); if (woken) BAR(bx + 17, y + 13, bw - 10, 6, l.rest / 100, '#ff9a6b'); else if (!(l.novel && l.id == 'quill')) BAR(bx + 17, y + 13, bw - 10, 4, l.stir >= NIGHT ? 1 : (l.stir - s.t) / 170, l.stir >= NIGHT ? '#6f8fe0' : '#5c6fa8') }
    else { BAR(bx, y + 10, bw, 5, l.drowsy / 100, BLUE) }
    if (l.temper > 4) { BAR(bx + (l.asleep ? 17 : 0), y + 18, l.asleep ? bw - 10 : bw, 5, l.temper / 100, l.temper > 50 ? '#ff4d3d' : '#ff9a6b') }
    // why: the noise that is doing it
    if (!s.groove.includes(l.id)) {
      const a = l.asleep ? { x: x + 46, y: y + 60 } : { x: x + 114, y: y + 34 }
      if (l.net > 0 && l.worst) { box(a.x - 19, a.y - 11, 38, 21, '#4a1626', 10, RED); icon('hate', a.x - 8, a.y, 7, RED); icon(l.worst.type, a.x + 8, a.y, 6.5) }
      else if (l.net < 0 && !l.asleep) { const h = l.hears.find(h => h.op > 0); box(a.x - 19, a.y - 11, 38, 21, '#173c33', 10, GREEN); icon('like', a.x - 8, a.y, 6.5, GREEN); h && icon(h.type, a.x + 8, a.y, 6.5) }
      else if (S.awakeBecause(s, l) == 'needs') { box(a.x - 22, a.y - 11, 44, 21, '#46321a', 10, '#ffb37a'); icon('like', a.x - 10, a.y, 6, '#ffb37a'); text('?', a.x + 8, a.y, 16, '#ffb37a', { style: '700', align: 'center' }) }
    }
    if (l.coffee > 0 && !l.asleep) icon('cup', x + 160, y + 17, 7, '#ffcf8a')
  }
}

function topBar(s, app) {
  box(-10, -10, 1300, 60, '#1a1228', 0); g.fillStyle = '#4c3a68'; g.fillRect(0, 49, 1280, 2)
  const [c, ap] = [S.clock(s.t), s.t < 120 ? 'pm' : 'am']; title(c, 20, 25, 27, GOLD); text(ap, 24 + width(c, 27, '400', DISPLAY), 29, 15, SOFT, { style: '700' })
  const x0 = 136, w = 560, X = t => x0 + w * t / NIGHT
  box(x0, 20, w, 12, '#0d0817', 6); box(x0, 20, Math.max(10, w * s.t / NIGHT), 12, '#5b4b86', 6)
  for (let h = 0; h <= 8; h++) { g.fillStyle = '#6d5a8c'; g.fillRect(X(h * HOUR) - .5, 16, 1, 20); text((22 + h) % 12 || 12, X(h * HOUR), 41, 13, '#a897bd', { align: 'center' }) }
  let tip = null
  for (const e of s.events) { const i = S.evInfo(e), a = X(e.start), b = X(e.start + e.dur), on = S.eventOn(s, e), past = s.t > e.start + e.dur; g.globalAlpha = past ? .3 : 1; box(a, 18, b - a, 16, TYPE[i.type].color, 5); icon(i.type, (a + b) / 2, 8.5, 6); g.globalAlpha = 1; if (over(a - 8, 0, b - a + 16, 48)) tip = { e, i, x: (a + b) / 2 } ; if (on) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(a, 18, b - a, 16) } }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(X(s.t), 26, 7, 0, 7); g.fill()
  // what is coming
  const n = s.events.find(e => s.t < e.start + e.dur)
  if (n) { const i = S.evInfo(n), on = S.eventOn(s, n); text(on ? 'Outside now' : `Outside at ${S.clock(n.start)}`, 716, 15, 14, on ? GOLD : SOFT, { style: '700' }); icon(i.type, 722, 34, 6); text(`${i.name}, ${i.where}`, 734, 34, 15, TYPE[i.type].color, { style: '700', max: 190 }) }
  else text('Quiet outside until morning', 716, 25, 15, SOFT)
  button('pause', 934, 8, 96, 32, app.paused ? 'Resume' : 'Pause', { hot: app.paused })
  for (const k of [1, 2, 3]) button('speed' + k, 1038 + (k - 1) * 38, 8, 34, 32, k + 'x', { hot: !app.paused && app.speed == k, size: 15 })
  button('sound', 1158, 8, 46, 32, '', { tone: app.muted ? '#5a2338' : PANEL2 }); speaker(1181, 24, app.muted)
  button('menu', 1212, 8, 56, 32, 'Menu', { size: 15 })
  if (tip) app.tip = { x: tip.x, y: 58, lines: [`${tip.i.name}, ${S.clock(tip.e.start)} to ${S.clock(tip.e.start + tip.e.dur)}`, `A ${TYPE[tip.i.type].name} heard by every room on the ${tip.i.where}.`] }
  if (over(1158, 8, 46, 32)) app.tip = { x: 1180, y: 58, lines: ['Sound (M)'] }
}

function speaker(x, y, off) {
  g.fillStyle = g.strokeStyle = off ? RED : PALE; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10, y - 3.5); g.lineTo(x - 5, y - 3.5); g.lineTo(x + 1, y - 8.5); g.lineTo(x + 1, y + 8.5); g.lineTo(x - 5, y + 3.5); g.lineTo(x - 10, y + 3.5); g.fill()
  g.beginPath(); if (off) { g.moveTo(x + 5, y - 4); g.lineTo(x + 12, y + 4); g.moveTo(x + 12, y - 4); g.lineTo(x + 5, y + 4) } else { g.arc(x + 1, y, 6, -.8, .8); g.moveTo(x + 8.5, y - 7); g.arc(x + 1, y, 10.5, -.75, .75) } g.stroke()
}
const PX = 880, PW = 388
function doorPanel(s, app, y, h) {
  title('At the door', PX + 14, y + 20, 19, GOLD)
  const left = Math.max(0, s.door.until - s.t); BAR(PX + 134, y + 17, 110, 7, left / S.TUNE.patience, left < 9 ? RED : GOLD)
  button('refuse', PX + PW - 124, y + 6, 114, 27, 'Send both away', { size: 14 })
  s.door.ids.forEach((id, i) => {
    const L = LODGERS[id], w = (PW - 30) / 2, x = PX + 10 + i * (w + 10), hot = app.carry == id || app.focus == id
    box(x, y + 40, w, h - 50, hot ? '#4d3a6b' : PANEL2, 8, hot ? GOLD : '#584573'); buttons.push({ id: 'take:' + id, x, y: y + 40, w, h: h - 50, person: id })
    bust(id, x + 8, y + 48, 44); text(L.name, x + 59, y + 60, 16, PALE, { style: '700', max: w - 64 }); text(L.job, x + 59, y + 79, 14, SOFT, { max: w - 64 })
    let yy = noiseLine(L, x + 10, y + 108, 14.5); yy = tastes(L, x + 10, yy + 2, 14.5); wrap(L.habit, x + 10, yy + 4, w - 18, 14, '#e6d8ee', { lh: 15.5 })
  })
}
function lodgerPanel(s, app, id, y) {
  const L = LODGERS[id], l = S.get(s, id)
  bust(id, PX + 12, y + 12, 58); title(L.name, PX + 82, y + 26, 20); text(L.job, PX + 82, y + 47, 15, SOFT)
  if (l) { const [t, c] = stateLine(s, l); text(t, PX + 82, y + 65, 15, c, { style: '700', max: PW - 92 }) }
  noiseLine(L, PX + 14, y + 92); tastes(L, PX + 200, y + 92)
  let yy = wrap(L.habit, PX + 14, y + 134, PW - 28, 14.5, '#e6d8ee', { lh: 16 })
  if (!l) return
  g.fillStyle = '#4c3a68'; g.fillRect(PX + 14, yy - 2, PW - 28, 1); yy += 11
  const p = S.partner(s, id); if (p) { icon('like', PX + 21, yy, 6, '#ff8fb0'); text(`Sweethearts with ${name(p)}`, PX + 34, yy, 14.5, '#ff8fb0', { style: '700' }); yy += 18 }
  if (l.room != null) {
    const list = [...l.hears].sort((a, b) => Math.abs(b.op) - Math.abs(a.op) || b.level - a.level).slice(0, 3)
    if (!list.length) text('Hears nothing at all.', PX + 14, yy, 14.5, SOFT)
    for (const h of list) { const x = s.sources.find(q => q.key == h.key); if (!x) continue; icon(h.type, PX + 21, yy, 6); const t = `Hears ${sourceName(s, x)}`; text(t, PX + 34, yy, 14.5, TYPE[h.type].color, { style: '700' }); text(h.op > 0 ? 'likes it' : h.op < 0 ? 'hates it' : 'does not mind', PX + 44 + width(t, 14.5, '700'), yy, 14.5, h.op > 0 ? GREEN : h.op < 0 ? RED : SOFT); yy += 17 }
  }
  if (id != 'echo') {
    button('cocoa:' + id, PX + 176, y + 237, 98, 28, 'Cocoa', { on: S.canServe(s, id, 'cocoa'), size: 15, ic: 'cup' }); button('coffee:' + id, PX + 280, y + 237, 98, 28, 'Coffee', { on: S.canServe(s, id, 'coffee'), size: 15, ic: 'cup' })
    text(`${s.cups} cup${s.cups == 1 ? '' : 's'} left`, PX + 14, y + 252, 15, s.cups ? PALE : RED, { style: '700' })
    if (over(PX + 176, y + 237, 98, 28)) app.tip = { x: PX + 220, y: y + 276, lines: S.get(s, id).asleep ? ['Deeper sleep: no stirring for five hours. (Q)'] : ['Much sleepier, calmer, and a deep sleep after. (Q)'] }
    if (over(PX + 280, y + 237, 98, 28)) app.tip = { x: PX + 300, y: y + 276, lines: ['Wide awake and one louder for about an hour. (E)'] }
  }
}
function previewPanel(s, app, y) {
  const id = app.carry, L = LODGERS[id], p = app.preview
  bust(id, PX + 12, y + 12, 44); title(`${L.short} in ${S.roomNo(app.over)}?`, PX + 68, y + 25, 20, GOLD); text(p.swap ? `Swaps with ${name(p.swap)}. Moving wakes them both.` : S.get(s, id) ? 'Moving wakes people and costs a little patience.' : 'An empty room.', PX + 68, y + 47, 14.5, SOFT, { max: PW - 78 })
  let yy = y + 78; text(`${L.short} would hear`, PX + 14, yy, 15, SOFT, { style: '700' }); yy += 19
  const row = (type, t, op, extra) => { icon(type, PX + 22, yy, 6.5); text(t, PX + 36, yy, 15, TYPE[type].color, { style: '700' }); const w = width(t, 15, '700'); icon(op > 0 ? 'like' : op < 0 ? 'hate' : 'dot', PX + 50 + w, yy, 6.5, op > 0 ? GREEN : RED); text((op > 0 ? 'likes it' : op < 0 ? 'hates it' : 'does not mind') + (extra || ''), PX + 61 + w, yy, 15, op > 0 ? GREEN : op < 0 ? RED : SOFT); yy += 18 }
  const inn = [...p.in].sort((a, b) => a.op - b.op).slice(0, 4)
  if (!inn.length) { text('Nothing right now.', PX + 22, yy, 15, PALE); yy += 18 }
  for (const h of inn) row(h.type, sourceName(s, h), h.op, h.when == 'asleep' ? ', once asleep' : h.when == 'awake' ? ', if awake' : '')
  yy += 8; text(`Who would hear ${L.short}`, PX + 14, yy, 15, SOFT, { style: '700' }); yy += 19
  const out = [...p.out].sort((a, b) => a.op - b.op); let n = 0
  if (!out.length) text(L.awake || L.asleep ? 'Nobody.' : `Nobody. ${L.short} makes no noise.`, PX + 22, yy, 15, PALE)
  for (const o of out) { if (yy > y + 262) { text(`and ${out.length - n} more`, PX + 22, yy - 2, 14, SOFT); break } row(o.type, name(o.id), o.op, L.awake && L.asleep && L.awake[0] == L.asleep[0] ? '' : o.when == 'asleep' ? ', once asleep' : ''); n++; if (n > 5) break }
}
// Why a part of the Song is missing, in one line
export function partHelp(s, type) {
  const b = s.best, inn = b && b.types.includes(type)
  if (inn) { const ks = b.keys.map(k => s.sources.find(x => x.key == k)).filter(x => x?.type == type); return { ok: 1, who: ks, text: ks.map(x => { const n = sourceName(s, x); return n[0].toUpperCase() + n.slice(1) }).join(', ') } }
  const mk = s.sources.filter(x => x.type == type && !x.bang)
  const sore = mk.find(x => x.lodger && S.get(s, x.by).net > 0); if (sore) return { who: [sore], text: `${name(sore.by)} is too annoyed to join in` }
  if (mk.length) { const n = sourceName(s, mk[0]); return { who: [mk[0]], text: `${n[0].toUpperCase() + n.slice(1)} is out of earshot` } }
  for (const l of s.lodgers) { const L = LODGERS[l.id]; if (l.asleep && L.awake?.[0] == type) return { text: `${L.short} would, if awake` }; if (!l.asleep && L.asleep?.[0] == type) return { text: `${L.short} will, once asleep` } }
  const d = s.door?.ids.find(id => [LODGERS[id].awake, LODGERS[id].asleep].some(n => n?.[0] == type)); if (d) return { text: `${name(d)}, at the door, could` }
  return { text: 'Nobody here makes one' }
}
// ... and where a second one could come from
function secondHelp(s, type, inn) {
  const has = new Set(inn.map(x => x.key))
  for (const l of s.lodgers) { const L = LODGERS[l.id]; if (has.has(l.id) || l.room == null) continue
    if (l.asleep && L.awake?.[0] == type) return `${L.short} would, if awake`
    if ((l.asleep ? L.asleep : L.awake)?.[0] == type) return l.net > 0 ? `${L.short} is too annoyed` : `${L.short} is out of earshot` }
  const f = s.sources.find(x => x.type == type && !x.lodger && !x.bang && !has.has(x.key)); if (f) return `${sourceName(s, f)} is out of earshot`
  const e = s.events.find(e => e.start > s.t && S.evInfo(e).type == type); if (e) return `${S.evInfo(e).name.toLowerCase()} at ${S.clock(e.start)}`
  return 'nobody else here makes one'
}
const tick = (x, y, c) => { g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 4.5); g.lineTo(x + 11, y - 5); g.stroke() }
function songPanel(s, app, y, h) {
  box(PX, y, PW, h, PANEL, 10, s.songOn ? GOLD : '#584573')
  title('The Chorus', PX + 14, y + 19, 18, GOLD); const n = s.best ? s.best.keys.length : 0, need = S.partsNeeded(s), short = S.partsShort(s), v3 = s.singing && S.verse(s) == 2
  text(s.singing ? (s.stalled ? short.length ? `Holding: needs another ${short.map(t => TYPE[t].part).join(', ')}` : `Holding: verse ${S.verse(s) + 1} needs ${need} parts, you have ${n}` : `Verse ${S.verse(s) + 1} of 3, ${n} parts`) : s.ready ? 'All four linked. Now, or wait?' : 'Link one of each, in earshot', PX + PW - 12, y + 20, 14.5, s.singing && s.stalled ? '#ffb37a' : s.ready ? GOLD : SOFT, { align: 'right', style: '700' })
  TYPES.forEach((t, i) => {
    const p = partHelp(s, t), yy = y + 47 + i * 23
    box(PX + 10, yy - 11, PW - 20, 21, p.ok ? '#4d4030' : '#221832', 6); icon(t, PX + 23, yy, 7, p.ok ? TYPE[t].color : '#6f5f86'); text(TYPE[t].part, PX + 38, yy, 15, p.ok ? TYPE[t].color : '#a897bd', { style: '700' })
    const two = S.partCount(s, t) > 1, more = v3 && p.ok && !two; text(more ? `${p.text}. Another: ${secondHelp(s, t, p.who)}` : p.text, PX + 96, yy, 14.5, more ? '#ffb37a' : p.ok ? PALE : '#b9aac8', { max: PW - 148, style: p.ok ? '700' : '500' }); if (p.ok) { tick(PX + PW - 43, yy, GOLD); tick(PX + PW - 27, yy, two ? GOLD : more ? '#ffb37a55' : '#6f5f66') }
  })
  const by = y + h - 33, bw = 234; box(PX + 10, by, bw, 13, '#0d0817', 6); if (s.song > .5) box(PX + 10, by, Math.max(12, bw * s.song / 100), 13, s.songOn ? GOLD : '#a58b3a', 6)
  for (let i = 0; i < 3; i++) { if (i) { g.fillStyle = PALE; g.fillRect(PX + 10 + bw * i / 3 - 1, by - 2, 2, 17) } text(i == 2 ? 'two of each' : `${S.TUNE.verses[i]} parts`, PX + 10 + bw * (i + .5) / 3, by + 22, 13.5, S.verse(s) == i && s.singing ? GOLD : '#a897bd', { align: 'center', style: '700' }) }
  const pulse = s.ready && !s.singing
  button('count', PX + PW - 134, y + h - 38, 124, 30, s.singing ? 'Stop the Song' : 'Count them in', { on: s.singing || s.ready, hot: pulse && Math.sin(performance.now() / 160) > -.4, size: 15 })
  if (over(PX, y, PW, 30)) app.tip = { x: PX + 180, y: y + 32, lines: ['Four kinds of noise, at least four lodgers, all in earshot of each other', 'and none of them annoyed. The last verse needs two of every kind.', 'Singing makes them all one louder, and nobody new takes a room meanwhile.'] }
}
const stirs = s => s.lodgers.filter(l => S.stirsBeforeSix(s, l)).length
function hushPanel(s, app, y, h) {
  box(PX, y, PW, h, PANEL, 10, '#584573'); title('Hush', PX + 14, y + 19, 18, BLUE); const q = S.hush(s), B = S.TUNE.beds
  text(q.n < B ? `${B - q.n} more bed${B - q.n > 1 ? 's' : ''} to fill. ${q.asleep} asleep.` : q.ok ? stirs(s) ? `All asleep, but ${stirs(s)} will stir before six` : 'All asleep. Hold it until six.' : `Beds filled. ${q.n - q.asleep} still awake.`, PX + PW - 12, y + 20, 14.5, q.ok ? BLUE : SOFT, { align: 'right', style: '700' })
  const n = Math.max(B, q.n), list = [...s.lodgers].sort((a, b) => b.asleep - a.asleep)
  for (let i = 0; i < 10; i++) { const x = PX + 28 + i * 36.5, l = list[i]; if (i >= n && !l) { continue } g.globalAlpha = l ? 1 : .35; box(x - 14, y + 33, 28, 24, l ? l.asleep ? '#2c4170' : '#6b4a2c' : '#170f22', 6); if (l) l.asleep ? (icon('moon', x, y + 45, 7.5, BLUE), l.stir < NIGHT && !l.novel && s.t > 270 && (g.fillStyle = '#ffb37a', g.beginPath(), g.arc(x + 9, y + 38, 5, 0, 7), g.fill())) : (g.fillStyle = '#ffcf6b', g.beginPath(), g.arc(x, y + 45, 6, 0, 7), g.fill()); g.globalAlpha = 1 }
}
function footer(s, app) {
  const y = 650
  box(PX, y, PW, 62, PANEL, 10, '#584573')
  text('Walked out', PX + 14, y + 19, 15, SOFT, { style: '700' }); for (let i = 0; i < 3; i++) icon('door', PX + 24 + i * 22, y + 42, 8.5, i < s.strikes ? '#ff4d3d' : '#4c3a68')
  text(s.strikes == 2 ? 'One more ends the night' : 'Three ends the night', PX + 96, y + 42, 14, s.strikes == 2 ? RED : '#a897bd')
  text('Cups', PX + 258, y + 19, 15, SOFT, { style: '700' }); for (let i = 0; i < 3; i++) icon('cup', PX + 268 + i * 25, y + 42, 9, i < s.cups ? '#ffcf8a' : '#4c3a68')
  if (over(PX + 250, y, 130, 62)) app.tip = { x: 1150, y: 592, lines: ['Pick a lodger to pour cocoa or coffee.', 'You get one more every hour, up to three.'] }
}
const LOGS = {
  wake: (e, n, b) => e.by == 'stir' ? [`${n} stirred and woke up`, SOFT] : e.by == 'door' ? [`${n} heard the front door and woke up`, RED] : e.by == 'dough' ? [`${n} is up to make bread`, GOLD] : e.by == 'corvina' ? [`Corvina hit the high note and woke ${n}`, RED] : [`${b} woke ${n}`, RED],
  sleep: (e, n) => [`${n} fell asleep`, BLUE], bang: (e, n, b) => [`${n} banged on the wall at ${b || 'everybody'}`, '#ff9a6b'],
  storm: (e, n, b) => [e.love ? `${n} left with ${b}` : `${n} stormed out because of ${b || 'the racket'}`, RED],
  in: (e, n) => [`${n} took room ${S.roomNo(e.room)}`, PALE], walk: (e, n) => [`${n} sleepwalked into ${S.roomNo(e.room)}`, BLUE],
  passed: (e, n) => [`${e.other ? `${n} and ${name(e.other)}` : n} heard the singing and walked on`, '#ffb37a'],
  gaveup: (e, n) => [`${n} and ${name(e.other)} gave up waiting`, SOFT], refuse: (e, n) => [`You sent ${n} and ${name(e.other)} away`, SOFT],
  love: (e, n, b) => [`${n} and ${b} are sweethearts`, '#ff8fb0'], secret: e => [`Secret found: ${SECRETS[e.secret].name}`, GOLD], song: () => ['You counted them in. The Song is on!', GOLD],
  broke: () => ['The Song fell apart', RED], hushnow: () => ['You stopped the Song', SOFT], verse: e => [e.n == 3 ? 'Last verse. It needs two of every part' : `Verse ${e.n}. It needs ${e.need} parts now`, GOLD], highnote: (e, n) => [e.count ? `${n} hit the high note` : `${n} hit the high note. Nobody minded`, GOLD],
  cocoa: (e, n) => [`Cocoa for ${n}`, '#ffcf8a'], coffee: (e, n) => [`Coffee for ${n}`, '#ffcf8a'], gone: (e, n) => ['The Echo faded away, content', BLUE],
}
const byName = (s, e) => !e.by ? '' : LODGERS[e.by] ? name(e.by) : e.by == 'fixture' ? 'the ' + FIXTURES[e.type].toLowerCase() : 'the ' + (S.evInfo({ id: e.by })?.name || e.by).toLowerCase()
export const logText = (s, e) => LOGS[e.kind]?.(e, e.who && name(e.who), byName(s, e))
function ledger(s, app) {
  const all = s.log.filter(e => LOGS[e.kind]).slice(-3); let y = 664
  all.forEach((e, i) => {
    const [t, c] = logText(s, e), last = i == all.length - 1, yy = y + i * 20; g.globalAlpha = last ? 1 : .72
    if (over(HX0, yy - 10, 560, 20)) { app.logFocus = e.who; g.globalAlpha = 1 }
    text(S.clock(e.t), HX0 + 38, yy, 14.5, '#a897bd', { align: 'right' }); text(t, HX0 + 50, yy, 16, c, { style: last ? '700' : '500' }); g.globalAlpha = 1
  })
}
const HX0 = 44
export function coachBox(str, step) { // the hint strip in the front hall
  if (!str) return
  const w = 404, x = 322, n = Math.ceil(width(str, 16, '500') / (w - 40)), h = n * 19 + 20
  box(x, 506, w, h, '#fff3d6', 10, GOLD); wrap(str, x + 18, 526, w - 34, 16, INKY, { lh: 19 })
}
function tipBox(t) {
  const w = Math.max(...t.lines.map(l => width(l, 15, '500'))) + 24, h = t.lines.length * 18 + 14, x = Math.min(1272 - w, Math.max(8, t.x - w / 2)), y = Math.min(714 - h, t.y)
  box(x, y, w, h, '#fff3d6', 7, '#150e20'); t.lines.forEach((l, i) => text(l, x + 12, y + 16 + i * 18, 15, INKY))
}
// From four o'clock: who will not make it to six as things stand, and why, on the room itself
export function lateSign(s, l) {
  if (s.t < 360 || s.over || s.songOn || l.room == null || l.id == 'echo') return null
  if (l.asleep) return S.stirsBeforeSix(s, l) ? ['moon', `Stirs at ${S.clock(l.stir)}`, '#ffb37a'] : null
  const y = S.awakeBecause(s, l)
  if (y == 'dough') return ['door', 'Baking until 5:00', GOLD]
  if (y == 'coffee') return ['cup', `Coffee until ${S.clock(s.t + l.coffee)}`, GOLD]
  if (y) return [{ noise: 'hate', needs: 'like', inspired: 'thump', duty: 'like' }[y], { noise: `Kept up by ${{ thump: 'a Thump', rumble: 'a Rumble', hum: 'a Hum', tune: 'a Tune' }[l.worst?.type] || 'noise'}`, needs: 'Needs a noise they like', inspired: 'Hears two kinds: inspired', duty: 'Waits for the neighbors' }[y], RED]
  const at = S.offAt(s, l); return at < NIGHT ? ['moon', `Asleep by ${S.clock(at)}`, BLUE] : ['cup', 'Too late without cocoa', '#ffb37a']
}
function lateSigns(s, app) {
  for (const l of s.lodgers) {
    const q = lateSign(s, l); if (!q || app.carry) continue
    const [ic, t, c] = q, w = Math.min(A.RW - 12, width(t, 14, '700') + 32), x = A.roomX(l.room) + (A.RW - w) / 2, y = A.roomY(l.room) + A.RH - 24, soon = l.asleep && l.stir - s.t < 20
    box(x, y, w, 20, soon && Math.sin(performance.now() / 130) > 0 ? '#6b3a1a' : '#1d1430', 10, c); icon(ic, x + 13, y + 10, 6, c); text(t, x + 24, y + 10.5, 14, c, { style: '700', max: w - 30 })
  }
}
// What the rest of the night has in store, soonest first
function comingUp(s) {
  const o = [], here = s.lodgers.filter(l => l.room != null && l.id != 'echo'), nx = S.TUNE.arrivals[s.nextArrival + 1]
  if (nx) o.push([nx, 'door', s.singing ? 'Two more, if the singing stops' : 'Two more at the door', GOLD])
  for (const e of s.events) if (e.start > s.t) {
    const i = S.evInfo(e), who = here.filter(l => i.rooms.includes(l.room) && LODGERS[l.id].hates.includes(i.type)).map(l => name(l.id))
    o.push([e.start, i.type, `${i.name}, ${i.where}`, TYPE[i.type].color, who.length ? `${who.length > 2 ? `${who.slice(0, 2).join(', ')} and ${who.length - 2} more` : who.join(' and ')} would hate it there` : null])
  }
  const t = S.get(s, 'tomas'); if (t) { if (s.t < 300) o.push([300, 'thump', 'Tomas gets up to bake', PALE]); else if (s.t < 420) o.push([420, 'like', 'Tomas is done baking', PALE]) }
  const l = here.filter(l => S.stirsBeforeSix(s, l)).sort((a, b) => a.stir - b.stir)[0]; if (l) o.push([l.stir, 'moon', `${name(l.id)} stirs`, BLUE])
  o.push([NIGHT, 'moon', 'Morning', SOFT])
  return o.sort((a, b) => a[0] - b[0])
}
function deskPanel(s, y) {
  title('Coming up', PX + 14, y + 22, 19); if (s.trips.length) text('The lift is busy', PX + PW - 14, y + 22, 14.5, SOFT, { align: 'right' })
  let yy = y + 50
  for (const [t, ic, what, c, sub] of comingUp(s)) {
    if (yy + (sub ? 17 : 0) > y + 226) break
    text(S.clock(t), PX + 52, yy, 15, SOFT, { align: 'right', style: '700' }); icon(ic, PX + 70, yy, 6.5, c); text(what, PX + 84, yy, 15.5, c, { style: '700', max: PW - 96 })
    if (sub) { yy += 17; text(sub, PX + 84, yy, 14, '#ffb37a', { max: PW - 96 }) } yy += 24
  }
  g.fillStyle = '#4c3a68'; g.fillRect(PX + 14, y + 238, PW - 28, 1); TYPES.forEach((t, i) => { icon(t, PX + 24 + i * 92, y + 257, 7); text(TYPE[t].name, PX + 37 + i * 92, y + 257, 15, TYPE[t].color, { style: '700' }) })
}
// The last few seconds of a night that went right, before the card
export const SCENE = { hush: 6.4, chorus: 6.8 }
export function sceneCaption(s, app) {
  const a = Math.min(1, Math.max(0, app.endT - 1.2)); if (!a) return
  g.globalAlpha = a; box(340, 656, 600, 48, 'rgba(29,20,48,.88)', 14, s.over == 'hush' ? BLUE : GOLD); g.globalAlpha = 1
  if (a > .6) title(s.over == 'hush' ? "Six o'clock, and not a creature stirring" : 'The whole street is listening', 640, 681, 23, s.over == 'hush' ? BLUE : GOLD, 'center')
}
export function night(s, app) {
  nameTags(s, app); lateSigns(s, app)
  if (app.carry && app.preview) for (const o of app.preview.out) { const x = A.roomX(o.room) + 112, y = A.roomY(o.room) + 62; if (o.op) { box(x - 15, y - 15, 30, 30, o.op > 0 ? '#173c33' : '#4a1626', 15, o.op > 0 ? GREEN : RED); icon(o.op > 0 ? 'like' : 'hate', x, y, 9, o.op > 0 ? GREEN : RED) } }
  if (app.nope) { const x = A.roomX(app.nope.room) + 86, y = A.roomY(app.nope.room) + 60; box(x - 42, y - 14, 84, 28, '#4a1626', 14, RED); text('Taken', x, y, 16, RED, { align: 'center', style: '700' }) }
  s.pipes.forEach((p, i) => { const v = valvePos(p, i); buttons.push({ id: 'valve' + i, x: v.x - 20, y: v.y - 20, w: 40, h: 40, valve: i }) })
  if (s.door) s.door.ids.forEach((id, i) => { const d = doorSpot(i); if (app.carry == id && app.dragging) return; const w = width(name(id), 15, '700') + 14; box(d.x - w / 2, LOBBY_Y + 6, w, 19, app.focus == id ? PALE : 'rgba(29,20,48,.8)', 5); text(name(id), d.x, LOBBY_Y + 15.5, 15, app.focus == id ? INKY : PALE, { align: 'center', style: '700' }) })
  topBar(s, app); ledger(s, app)
  const y = 58, h = 276; box(PX, y, PW, h, PANEL, 10, '#584573')
  const look = app.focus && (S.get(s, app.focus) || s.door?.ids.includes(app.focus)) ? app.focus : null
  if (app.carry && app.over != null && !app.preview && app.over != S.get(s, app.carry)?.room && !s.trips.some(q => q.id == app.carry)) { title(`${S.roomNo(app.over)} is taken`, PX + 14, y + 24, 20, RED); wrap(s.door?.ids.includes(app.carry) ? 'Somebody new needs an empty room. Once they are in, you can swap them with anyone.' : 'Somebody is already on their way there.', PX + 14, y + 54, PW - 28, 16, PALE) }
  else if (app.carry && app.preview) previewPanel(s, app, y)
  else if (look && !(s.door?.ids.includes(look))) lodgerPanel(s, app, look, y)
  else if (s.door) doorPanel(s, app, y, h)
  else deskPanel(s, y)
  songPanel(s, app, 340, 184); hushPanel(s, app, 530, 66)
  // colour key and warnings live between the goals and the footer
  box(PX, 602, PW, 42, '#221832', 10, '#453459'); const w = warning(s); text(w[0], PX + PW / 2, 623, 15.5, w[1], { align: 'center', style: '700', max: PW - 20 })
  footer(s, app)
  if (over(PX, 530, PW, 66)) app.tip = { x: PX + 190, y: 484, lines: ['Moon: asleep. Sun: awake. An orange dot means they will stir before six,', 'unless somebody pours them cocoa. From four, the rooms say when.'] }
  if (app.paused && !s.over && !app.modal) { box(HX0 + 252, 66, 184, 34, GOLD, 17); text(s.t < .2 ? 'Ready when you are' : 'Paused: plan away', HX0 + 344, 83, 16, INKY, { align: 'center', style: '700' }) }
}
const LOBBY_Y = A.LOBBY.y
function warning(s) {
  if (s.over) return ['The night is over', SOFT]
  const l = [...s.lodgers].filter(l => l.room != null && l.net > 0 && !l.asleep && !LODGERS[l.id].stays).sort((a, b) => b.temper - a.temper)[0]
  if (l && l.temper > 75) return [`${name(l.id)} is about to walk out!`, RED]
  if (s.songOn && !s.stalled) return ['The whole house is humming', GOLD]
  if (l && l.temper > 45) return [`${name(l.id)} is losing patience with ${sourceName(s, l.worst)}`, '#ffb37a']
  const w = s.lodgers.find(l => S.awakeBecause(s, l) == 'needs'); if (w) return [`${name(w.id)} needs something they like to hear`, '#ffb37a']
  return [s.lodgers.every(l => l.asleep) && s.lodgers.length ? 'Not a creature stirring' : 'Nobody is close to leaving', SOFT]
}
export function finish(app) { if (app.tip) tipBox(app.tip); if (app.carry && app.dragging) { const m = mousePosScreen; portrait(app.carry, m.x - 60, m.y - 76, 120, 'stand') } }

// ---- screens over the house
const veil = a => { g.fillStyle = `rgba(16,9,28,${a})`; g.fillRect(0, 0, 1280, 720) }
export function titleScreen(app) {
  box(PX - 24, -10, 440, 740, '#231733', 0); g.fillStyle = '#4c3a68'; g.fillRect(PX - 24, 0, 3, 720)
  title('Thin Walls', PX + 6, 96, 62, GOLD)
  wrap('One night at the desk of a noisy boarding house. Decide who sleeps where. Every noise is a part in a tune.', PX + 8, 156, PW - 30, 18, PALE, { lh: 23 })
  let y = 246; const p = app.profile
  if (app.canContinue) { button('continue', PX + 6, y, 360, 46, `Back to your night, ${S.clock(app.savedT)}`, { hot: true, size: 19 }); y += 58 }
  button('new', PX + 6, y, 360, 46, p.nights ? 'Open a new house' : 'Start the night', { hot: !app.canContinue, size: 19 }); y += 58
  button('book', PX + 6, y, 176, 40, 'Guest book', { size: 17 }); button('help', PX + 190, y, 176, 40, 'House rules', { size: 17 }); y += 62
  box(PX + 6, y, 360, 118, PANEL, 10, '#584573'); icon('moon', PX + 30, y + 30, 10, BLUE); wrap('Hush: nine beds filled and everyone asleep at six.', PX + 52, y + 23, 300, 16.5, PALE, { lh: 19 }); icon('tune', PX + 30, y + 86, 10, GOLD); wrap('The Chorus: link their noises until the whole house sings.', PX + 52, y + 78, 300, 16.5, PALE, { lh: 19 })
  y += 142; if (p.nights) text(`${p.nights} night${p.nights > 1 ? 's' : ''} worked. Hush ${p.hush || 0}, Chorus ${p.chorus || 0}, secrets ${p.secrets.length} of ${Object.keys(SECRETS).length}.`, PX + 8, y, 15.5, SOFT)
  button('sound', PX + 6, 664, 130, 34, app.muted ? 'Sound is off' : 'Sound is on', { size: 15 }); text('Best with sound, fine without.', PX + 148, 682, 15, SOFT)
}
export function helpScreen(app) {
  veil(.72); box(150, 60, 980, 600, PANEL, 16, GOLD); title('House rules', 184, 100, 30, GOLD); button('close', 1006, 80, 96, 36, 'Close')
  const cols = [
    [['Noise', 'Two arcs reach next door. Three reach two rooms away. Brick walls count double. An open pipe carries sound for free.'], ['Likes and hates', 'A noise they like cancels one they hate. Left with too much of the hated kind, people wake, bang on the wall, then walk out.'], ['Tracing it', 'Point at anyone to see and hear only their noises. Zigzag lines are hated, smooth lines are liked.'], ['Pausing', 'Space stops the clock. Everything still works while it is stopped.']],
    [['Hush', 'Fill nine beds and have everyone asleep at six. Snoring is fine. People stir after about two hours of sleep, so watch who is due. Cocoa carries them to morning.'], ['The Chorus', 'Link a Thump, a Rumble, a Hum and a Tune, with at least four lodgers, none of them annoyed. Count them in. Verse two needs six parts, verse three two of every kind. Taps, lamps and weather count. Nobody new takes a room while they sing.'], ['Keys', 'Space pause. 1 2 3 speed. Arrows and Enter pick up and put down. Q cocoa, E coffee. Z X V valves. C count in. M sound. R start over.']]]
  box(184, 508, 912, 124, '#221832', 12); const EX = { thump: 'Barks, typing, bread, walls being banged', rumble: 'Snoring, cellos, skittles, trains', hum: 'Chants, machines, knitters, rain', tune: 'Trombones, babies, sleep-singing, cats' }
  TYPES.forEach((t, i) => { const x = 204 + i * 226; icon(t, x + 12, 538, 12); title(TYPE[t].name, x + 34, 538, 19, TYPE[t].color); text(`${TYPE[t].part} in the Song`, x, 566, 15, PALE, { style: '700' }); wrap(EX[t], x, 588, 200, 15, SOFT, { lh: 17 }) })
  cols.forEach((c, i) => { let y = 152; for (const [h, t] of c) { title(h, 184 + i * 466, y, 19, PALE); y = wrap(t, 184 + i * 466, y + 26, 440, 17, '#e6d8ee', { lh: 21 }) + 22 } })
}
export function bookScreen(app) {
  veil(.72); box(110, 50, 1060, 620, PANEL, 16, GOLD); title('Guest book', 144, 90, 30, GOLD); button('close', 1046, 70, 96, 36, 'Close'); const p = app.profile
  const ids = Object.keys(LODGERS); ids.forEach((id, i) => { const L = LODGERS[id], open = !L.unlock || p.unlocked.includes(id), x = 144 + (i % 8) * 126, y = 122 + (i / 8 | 0) * 112; box(x, y, 116, 102, open ? PANEL2 : '#1d1329', 8); if (open) { bust(id, x + 30, y + 8, 56); text(L.short, x + 58, y + 78, 15.5, PALE, { align: 'center', style: '700' }) } else { icon('lock', x + 58, y + 34, 13, '#6f5f86'); wrap(L.unlock, x + 12, y + 68, 96, 14, SOFT, { lh: 15 }) } })
  title('Secrets of the house', 144, 366, 21); Object.entries(SECRETS).forEach(([k, q], i) => { const got = p.secrets.includes(k), x = 144 + (i % 2) * 508, y = 390 + (i / 2 | 0) * 66; box(x, y, 494, 58, got ? '#4d4030' : '#1d1329', 8); text(got ? q.name : 'Not found yet', x + 14, y + 16, 16, got ? GOLD : '#8a7a9c', { style: '700' }); wrap(got ? q.text : q.hint, x + 14, y + 34, 470, 14.5, got ? PALE : SOFT, { lh: 15 }) })
}
export function menuScreen(app) {
  veil(.66); box(470, 170, 340, 350, PANEL, 16, GOLD); title('Paused', 640, 212, 28, GOLD, 'center')
  ;[['close', 'Back to the night'], ['restart', 'Start this house over'], ['new', 'Open a new house'], ['help', 'House rules'], ['title', 'Save and leave']].forEach(([id, t], i) => button(id, 500, 244 + i * 52, 280, 42, t, { size: 17, hot: !i }))
}
export function endScreen(s, app) {
  const t = app.endT - (SCENE[s.over] || 0), scene = SCENE[s.over]; veil(Math.min(scene ? .45 : .74, t * .6)); if (t < (scene ? .3 : .9)) return
  const win = s.over == 'hush' || s.over == 'chorus', col = s.over == 'hush' ? BLUE : s.over == 'chorus' ? GOLD : SOFT
  box(300, 84, 680, 552, PANEL, 18, col)
  title({ hush: 'Hush', chorus: 'The Chorus', dawn: 'An ordinary night', lost: 'Three out the door' }[s.over], 640, 134, 42, col, 'center')
  const awake = s.lodgers.filter(l => !l.asleep).map(l => name(l.id)), join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]
  const why = { hush: `Six o'clock, ${s.lodgers.length} beds, and not one open eye. You did that.`, chorus: `At ${S.clock(s.t)} the whole street threw open its windows to listen. ${s.peak} parts at its height.`,
    dawn: s.lodgers.length < S.TUNE.beds ? `Six o'clock, and only ${s.lodgers.length} of ${S.TUNE.beds} beds filled.${awake.length ? ` ${join(awake)} still awake.` : ' At least they slept.'}` : `Six o'clock, and ${join(awake)} ${awake.length > 1 ? 'were' : 'was'} still awake.${awake.length < 3 ? ' So close.' : ''}`,
    lost: `${join(s.log.filter(e => e.kind == 'storm').map(e => name(e.who)))} walked out by ${S.clock(s.t)}. The landlady would like a word.` }[s.over]
  wrap(why, 640, 180, 560, 19, PALE, { align: 'center', lh: 24 })
  if (win) for (let i = 0; i < 3; i++) star(560 + i * 80, 268, 28, i < s.stars ? GOLD : '#4c3a68')
  if (win) { const third = s.over == 'hush' ? 'ten beds' : 'nine parts at once'; text(`One star for winning, one for ${third}, one if nobody walked out`, 640, 312, 15, SOFT, { align: 'center' }) }
  let y = win ? 344 : 252; const news = []
  for (const k of app.fresh.unlocked) news.push(['door', `${LODGERS[k].name} can now turn up at your door`, GREEN])
  for (const k of app.fresh.secrets) news.push(['lock', `Secret found: ${SECRETS[k].name}`, GOLD])
  const two = news.length > 5, w = two ? 296 : 560 // all of them, in two columns when there are many
  news.forEach(([ic, t, c], i) => { const x = two ? 338 + i % 2 * 308 : 360; box(x, y - 13, w, 28, PANEL2, 8); icon(ic, x + 18, y + 1, 7, c); text(t, x + 34, y + 1, two ? 15 : 16.5, c, { style: '700', max: w - 42 }); if (!two || i % 2 || i == news.length - 1) y += 34 })
  if (!news.length || !win) { const ev = s.log.filter(e => ['storm', 'bang', 'wake', 'love', 'song'].includes(e.kind)).slice(-Math.max(3, 6 - news.length)); y += 6; text('How it went', 640, y, 15, SOFT, { align: 'center', style: '700' }); y += 24; for (const e of ev) { if (y > 512) break; const [t, c] = logText(s, e); text(`${S.clock(e.t)}  ${t}`, 640, y, 16, c, { align: 'center' }); y += 22 } }
  button('new', 340, 548, 190, 48, 'New house', { hot: true, size: 18 }); button('restart', 545, 548, 190, 48, 'Same house again', { size: 17 }); button('book', 750, 548, 190, 48, 'Guest book', { size: 17 })
  text(app.toNext || '', 640, 617, 15, SOFT, { align: 'center' })
}
function star(x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath(); g.fill() }
