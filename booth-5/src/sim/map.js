import { COLS, ROWS, TIDES } from './data.js'
import { rnd, irnd, pick } from './rng.js'
// Row 0 is the hill at the back; the last row meets the sea.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const SHORES = {
  creeks: 'Two Creeks', bowl: 'The Basin', spit: 'Long Spit', knoll: 'Seal Knoll', stair: 'The Steps',
}
export function makeHeights(s, kind) {
  const base = [5.1, 4.1, 3, 2.3, 1.5, 0.8]
  const h = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) h.push(base[r] + (rnd(s) - 0.5) * 1.5)
  const at = (r, c, v) => { if (r >= 0 && r < ROWS && c >= 0 && c < COLS) h[r * COLS + c] = v(h[r * COLS + c]) }
  const creek = (c, top) => { for (let r = ROWS - 1; r >= top; r--) { at(r, c, v => Math.min(v, (ROWS - 1 - r) * 0.55)); if (rnd(s) < 0.55) { c = clamp(c + (rnd(s) < 0.5 ? 1 : -1), 0, COLS - 1); at(r, c, v => Math.min(v, (ROWS - 1 - r) * 0.55 + 0.2)) } } }
  if (kind === 'creeks') { creek(1 + irnd(s, 2), 1); creek(6 + irnd(s, 2), 2) }
  if (kind === 'bowl') { const c0 = 3 + irnd(s, 3); for (let r = 2; r < 5; r++) for (let c = c0 - 2; c <= c0 + 2; c++) at(r, c, () => rnd(s) < 0.25 ? 2 : 1); for (let c = 0; c < COLS; c++) at(5, c, () => 2 + irnd(s, 2)); at(5, c0, () => 0); at(5, c0 + (rnd(s) < 0.5 ? 1 : -1), () => 1) }
  if (kind === 'spit') { const gap = rnd(s) < 0.5 ? 1 : 7; for (let c = 0; c < COLS; c++) if (Math.abs(c - gap) > 0) at(4, c, () => 3 + (rnd(s) < 0.3 ? 1 : 0)); at(4, gap, () => 0); at(5, gap, () => 0); for (let c = 0; c < COLS; c++) at(3, c, () => rnd(s) < 0.75 ? 1 : 2) }
  if (kind === 'knoll') { const c = 2 + irnd(s, 5); for (const [dr, dc, v] of [[0, 0, 5], [0, 1, 4], [1, 0, 4], [0, -1, 3], [-1, 0, 3]]) at(3 + dr, c + dc, () => v); creek(c > 4 ? 1 : 7, 1) }
  if (kind === 'stair') { creek(irnd(s, COLS), 0); for (let i = 0; i < 5; i++) at(irnd(s, 4), irnd(s, COLS), v => v + 1) }
  return h.map(v => clamp(Math.round(v), 0, 6))
}
export function makeTides(s, omen) {
  const calm = pick(s, [
    [2, 2, 3, 2, 3, 4, 3, 2, 4, 3, 5, 6], [2, 3, 2, 3, 4, 3, 2, 4, 3, 5, 4, 6], [2, 2, 3, 3, 2, 4, 3, 4, 2, 5, 4, 6], [2, 3, 3, 2, 4, 3, 4, 2, 4, 3, 5, 6],
  ])
  const wild = pick(s, [[2, 4, 2, 3, 1, 4, 2, 5, 1, 4, 2, 6], [2, 1, 4, 2, 4, 1, 3, 5, 2, 5, 2, 6]])
  const levels = omen === 'restless' ? wild : calm
  const shoals = []
  for (let t = 0; t < TIDES; t++) {
    let n = t < 3 ? 2 : t < 8 ? 3 : 4
    if (omen === 'fat') n++
    if (omen === 'timber') n = Math.max(1, n - 1)
    shoals.push(Array.from({ length: n }, () => irnd(s, COLS)).sort((a, b) => a - b))
  }
  return { levels, shoals }
}
