// Checks that every building does what its card says, both ways. node --test tools/test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import * as S from '../src/sim/sim.js'
import { poolFor, STARTERS, UNLOCKS, B, GOAL } from '../src/sim/data.js'
import { SHORES } from '../src/sim/map.js'
import { OMENS } from '../src/sim/data.js'
// A canyon one tile wide up column 4 (height 1); everything else is out of reach at 6. Tiles 49, 40, 31, 22, 13, 4.
const lane = (put = {}, o = {}) => {
  const s = S.newRun({ seed: 1, shore: 'stair', pool: poolFor(2) })
  s.tiles = s.tiles.map((_, i) => ({ h: i % 9 === 4 ? 1 : 6, wall: false, b: null }))
  for (const [i, v] of Object.entries(put)) { const [type, x] = [].concat(v); s.tiles[i].b = { type, town: 0, sea: 0, wetLast: false, ...x } }
  s.shoals = Array.from({ length: 12 }, () => o.fish || []); s.levels = Array(12).fill(o.level || 2); s.wood = 0; Object.assign(s, o.state)
  return s
}
const run = s => { const r = S.tide(s); return { ...r, s, at: i => s.tiles[i].b } }

test('cottage: fish feed a dry one, pearls a drowned one', () => {
  assert.equal(run(lane({ 30: 'cottage' }, { fish: [4, 4] })).town, 2)
  assert.equal(run(lane({ 40: 'cottage', 22: 'oyster' })).sea, 1)
})
test('oyster: hands over a fish once after drowning; eats a fish for a second pearl', () => {
  assert.equal(run(lane({ 30: 'cottage', 29: ['oyster', { wetLast: true }] })).town, 1)
  assert.equal(run(lane({ 30: 'cottage', 29: 'oyster' })).town, 0)
  assert.equal(run(lane({ 40: 'cottage', 22: 'oyster' }, { fish: [4] })).sea, 2)
})
test('net: passes fish along when dry, doubles the first when drowned', () => {
  assert.equal(run(lane({ 29: 'cottage', 30: 'net' }, { fish: [4] })).town, 1)
  assert.equal(run(lane({ 21: 'cottage', 40: 'net' }, { fish: [4] })).town, 2)
  assert.equal(run(lane({ 21: 'cottage', 40: 'net' }, { fish: [4, 4] })).town, 3)
})
test('smokehouse: a fish feeds two, a pearl turns black', () => {
  assert.equal(run(lane({ 30: 'cottage', 29: 'smoke' }, { fish: [4] })).town, 2)
  assert.equal(run(lane({ 40: 'cottage', 31: 'smoke', 22: 'oyster' })).sea, 2)
})
test('kelp: room for two more, and no rips beside it', () => {
  assert.equal(run(lane({ 30: ['cottage', { town: 4 }], 29: 'kelp' }, { fish: [4, 4, 4] })).town, 6)
  const wide = p => { const s = lane(p, {}); for (const i of [30, 32, 21, 23, 12, 14]) s.tiles[i].h = 1; return s }
  assert.equal(S.water(wide(), 2).rip[40], true); assert.equal(S.water(wide({ 49: 'kelp' }), 2).rip[40], false)
  assert.equal(run(wide({ 40: ['cottage', { sea: 3 }] })).sea, 1); assert.equal(run(wide({ 40: ['cottage', { sea: 3 }], 49: 'kelp' })).sea, 3)
})
test('spring tide: weaker streams rip, and a rip empties a home unless kelp calms it', () => {
  const last = p => lane(p, { state: { t: 11 } })
  assert.equal(run(lane({ 40: ['cottage', { sea: 4 }] })).sea, 4); assert.equal(run(last({ 40: ['cottage', { sea: 4 }] })).sea, 0)
  assert.equal(run(last({ 40: ['cottage', { sea: 4 }], 31: 'kelp' })).sea, 4); assert.equal(run(last({ 31: ['cottage', { sea: 4 }] })).sea, 4)
})
test('bell: wood from lived-in homes, seafolk from a strong current', () => {
  assert.equal(run(lane({ 0: 'bell', 1: ['cottage', { town: 1 }], 9: 'cottage' })).gained, 1)
  assert.equal(run(lane({ 40: 'bell', 22: 'cottage' })).sea, 1); assert.equal(run(lane({ 31: 'bell', 22: 'cottage' })).sea, 0)
})
test('mill: higher walls, and wood from the current', () => {
  const s = lane({ 41: 'mill' }, { level: 3 }); s.tiles[40].wall = true
  assert.equal(S.water(s, 3).wet[40], false); assert.equal(S.water(s, 4).wet[40], false); s.tiles[41].b = null; assert.equal(S.water(s, 4).wet[40], true)
  assert.equal(run(lane({ 49: 'mill' })).gained, 1)
})
test('boatyard: homes float, and a stray fish finds a home', () => {
  assert.equal(run(lane({ 40: ['cottage', { town: 3 }], 41: 'boatyard' })).town, 3); assert.equal(run(lane({ 40: ['cottage', { town: 3 }] })).town, 0)
  assert.equal(run(lane({ 0: 'cottage', 22: 'boatyard' }, { fish: [4, 4] })).town, 1)
  const both = run(lane({ 40: ['cottage', { town: 3 }], 41: 'boatyard', 22: 'oyster' })); assert.deepEqual([both.town, both.sea], [3, 1])
})
test('lighthouse: one more fish, and pearls that come back', () => {
  assert.equal(run(lane({ 30: 'cottage', 0: 'lighthouse' })).town, 1)
  const { s } = run(lane({ 40: 'oyster', 31: 'lighthouse' })); assert.equal(s.returning.length, 1); assert.equal(s.wood, 1)
  s.tiles[13].b = { type: 'cottage', town: 0, sea: 0 }; assert.equal(run(s).sea, 1)
})
test('chapel: shelter when dry, a change of heart when drowned', () => {
  assert.equal(run(lane({ 40: ['cottage', { town: 5 }], 0: 'chapel' })).town, 4)
  const r = run(lane({ 40: ['cottage', { town: 4 }], 31: 'chapel' })); assert.deepEqual([r.town, r.sea], [0, 4])
})
test('pump: keeps the ground next door dry, then keeps seafolk wet', () => {
  assert.equal(S.water(lane({ 41: 'pump' }), 2).wet[40], false); assert.equal(S.water(lane({ 41: 'pump' }), 3).wet[40], true)
  const lv = { state: { levels: Array(12).fill(1) } }
  assert.equal(run(lane({ 40: ['cottage', { sea: 3 }], 31: ['pump', { wetLast: true }] }, lv)).sea, 3); assert.equal(run(lane({ 40: ['cottage', { sea: 3 }] }, lv)).sea, 0)
})
test('moonstone: pulls the next tide down or up', () => {
  assert.equal(run(lane({ 0: 'moon' })).s.shift, -1); assert.equal(run(lane({ 40: 'moon' })).s.shift, 1)
  const { s } = run(lane({ 0: 'moon' })); assert.equal(S.levelAt(s, 1), 1); assert.equal(S.levelAt(s, 2), 2)
})
test('folk move to the nearest home with room, and leave only if there is none', () => {
  const r = run(lane({ 40: ['cottage', { town: 3 }], 39: ['cottage', { town: 3 }], 0: 'cottage' })); assert.equal(r.town, 6); assert.equal(r.at(39).town, 4)
})
test('moving: everyone comes along, and the next move costs more', () => {
  const s = lane({ 40: ['cottage', { sea: 3 }] }, { state: { wood: 7 } })
  assert.equal(S.move(s, 40, 31), null); assert.equal(s.tiles[31].b.sea, 3); assert.equal(s.tiles[40].b, null); assert.equal(s.wood, 4)
  assert.equal(S.move(s, 31, 22), null); assert.equal(s.wood, 0); assert.match(S.move(s, 22, 13), /5 wood/); assert.match(S.move(s, 0, 1), /no building/)
})
test('the first open shore is gentler, and later marks ask for more', () => {
  const at = mark => S.newRun({ seed: 3, shore: 'bowl', pool: poolFor(1), mark })
  assert.deepEqual([0, 1, 2].map(m => at(m).levels[11]), [5, 6, 6]); assert.ok(Math.max(...at(0).levels.slice(0, 11)) <= 4)
  assert.deepEqual([0, 1, 2].map(m => at(m).goal.town), [16, 16, 18])
})
test('3 endings', () => {
  const e = (town, sea) => S.ending(lane({ 0: ['cottage', { town }], 40: ['cottage', { sea }] }))
  assert.deepEqual([e(16, 0), e(0, 16), e(8, 8), e(15, 7), e(16, 7)], ['shore', 'sea', 'slack', 'lost', 'shore']); assert.equal(GOAL.both, 8)
})
test('random play never breaks the rules, and the forecast always matches the tide', () => {
  const rnd = n => Math.floor(Math.random() * n)
  for (let k = 0; k < 400; k++) {
    let s = S.newRun({ seed: k, shore: Object.keys(SHORES)[k % 5], omen: Object.keys(OMENS)[k % 6], pool: poolFor(k % 3), mark: k % 6 })
    while (!s.over) {
      for (let a = 0; a < 6; a++) [() => S.move(s, rnd(54), rnd(54)), () => S.place(s, rnd(3), rnd(54)), () => S.wall(s, rnd(54)), () => S.dig(s, rnd(54)), () => S.reroll(s)][rnd(5)]()
      const forecast = S.tide(S.clone(s)); s = JSON.parse(JSON.stringify(s)); const real = S.endTurn(s)
      assert.deepEqual([real.town, real.sea, real.ev.length], [forecast.town, forecast.sea, forecast.ev.length]); assert.ok(s.wood >= 0)
      for (const t of s.tiles) if (t.b) { assert.ok(t.b.town >= 0 && t.b.town <= 6 && t.b.sea >= 0 && t.b.sea <= 4); assert.ok(t.h >= 0) }
    }
  }
})
test('all 12 cards have both jobs', () => { assert.equal(STARTERS.concat(...UNLOCKS).length, 12); for (const k of STARTERS.concat(...UNLOCKS)) assert.ok(B[k].dry && B[k].wet && B[k].di && B[k].wi) })
