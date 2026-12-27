// Small seeded generator whose whole state is one integer, so a save can resume it exactly.
export function rnd(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const irnd = (s, n) => Math.floor(rnd(s) * n)
export const pick = (s, a) => a[irnd(s, a.length)]
export function shuffle(s, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = irnd(s, i + 1);[a[i], a[j]] = [a[j], a[i]] } return a }
