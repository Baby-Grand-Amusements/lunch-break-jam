import { dialCover, N, inSquare, TPH } from '../src/sim.js'
for (const hs of [[2],[3],[4],[5],[6],[2,3],[2,3,5]]) {
  const got = []; let n = 0
  for (let i = 0; i < 16; i++) { let best, bv = n
    for (const h of hs) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inSquare(x, y) && !got.some(b => b.x === x && b.y === y)) {
      const v = dialCover([...got, { x, y, h }]).reduce((a, c) => a + c, 0); if (v > bv) { bv = v; best = { x, y, h } } }
    if (!best) { // needs two at once: take the tile covering most single points
      break }
    got.push(best); n = bv }
  console.log('h', hs.join(), 'pieces', got.length, 'hours', (n / TPH).toFixed(1), got.map(b => `${b.x}${b.y}h${b.h}`).join(' '))
}
