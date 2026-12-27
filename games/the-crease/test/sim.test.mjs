import test from 'node:test'
import assert from 'node:assert/strict'
import * as S from '../src/sim.js'

const blank = () => {
  const s = S.newGame(5)
  s.hex.forEach(h => Object.assign(h, { land: 'plain', heat: 0, houses: 0, common: false, graves: false }))
  s.rulers = { W: 'pim', E: 'pim' }
  for (const k of ['w', 'e', 'w0', 'e0']) s[k] = Array(S.ROWS).fill(5)
  s.intent = { W: { kind: 'parade' }, E: { kind: 'parade' } }
  s.want = { W: 0, E: 0 }; s.surveyor = { W: { row: 7, dir: -1 }, E: { row: 7, dir: -1 } }
  return s
}
const at = (o, i, ...t) => o.events.some(e => e.i === i && t.includes(e.t))

test('same seed, same map; different seed, different map', () => {
  assert.deepEqual(S.newGame(9), S.newGame(9)); assert.notDeepEqual(S.newGame(9).hex, S.newGame(10).hex)
})
test('the forecast is exactly what happens, and resolving changes nothing', () => {
  for (let k = 1; k < 30; k++) {
    const s = S.newGame(k); S.moveThread(s, 'W', 2, 7); S.moveThread(s, 'E', 4, 8)
    const before = JSON.stringify(s), a = S.resolve(s)
    assert.equal(JSON.stringify(s), before)
    const b = S.endYear(s)
    assert.deepEqual(a.events, b.events); assert.deepEqual(a.next.mood, b.next.mood); assert.equal(a.next.suspicion, b.next.suspicion)
  }
})
test('ink limits a drag and moving back refunds it', () => {
  const s = blank(); S.moveThread(s, 'E', 0, 10); assert.equal(S.inkLeft(s), 1)
  S.moveThread(s, 'W', 0, 1); assert.equal(s.w[0], 4); assert.equal(S.inkLeft(s), 0)
  S.moveThread(s, 'E', 0, 5); assert.equal(S.inkLeft(s), 5)
})
test('a small quarrel waits a year, then mends into common ground', () => {
  const s = blank(), i = S.id(3, 5); S.moveThread(s, 'W', 3, 6)
  let o = S.endYear(s); assert.ok(at(o, i, 'wait'))
  o.next.intent = s.intent; o = S.endYear(o.next); assert.ok(at(o, i, 'mend')); assert.ok(o.next.hex[i].common)
})
test('crowded quarrels brawl, but a chapel calms them', () => {
  const s = blank(); s.w = s.w.map((v, r) => r < 3 ? 6 : v); s.w0 = s.w.slice(); s.hex.forEach(h => { h.heat = 1 })
  const i = S.id(1, 5); assert.ok(at(S.resolve(s), i, 'brawl'))
  s.hex[S.id(1, 6)].land = 'chapel'; assert.ok(at(S.resolve(s), i, 'mend'))
})
test('villages raised in the Crease mend a quarrel straight away', () => {
  const s = blank(), i = S.id(3, 5); s.hex[i].houses = 2; S.moveThread(s, 'W', 3, 6)
  assert.ok(at(S.resolve(s), i, 'mend'))
})
test('people settle at landmarks, then beside each other', () => {
  const s = blank(); s.e[3] = 7; s.hex[S.id(3, 5)].land = 'inn'
  assert.ok(at(S.resolve(s), S.id(3, 5), 'soon')); s.e0[3] = 7
  let o = S.resolve(s); assert.ok(at(o, S.id(3, 5), 'grow')); assert.ok(!at(o, S.id(3, 6), 'grow'))
  o = S.resolve({ ...o.next, year: 2 }); assert.ok(at(o, S.id(3, 6), 'grow'))
})
test('surveyors see the Crease unless it is wooded, by a chapel, or they are at the inn', () => {
  const s = blank(); s.surveyor.W.row = 3; s.e[3] = 6
  assert.equal(S.resolve(s).seen, 1)
  s.hex[S.id(3, 5)].land = 'woods'; assert.equal(S.resolve(s).seen, 0)
  s.hex[S.id(3, 5)].land = 'plain'; s.hex[S.id(2, 5)].land = 'chapel'; assert.equal(S.resolve(s).seen, 0)
  s.hex[S.id(2, 5)].land = 'plain'; s.e[3] = 7; s.hex[S.id(3, 6)].land = 'inn'; assert.equal(S.resolve(s).seen, 0)
})
test('being found out beats winning in the same year', () => {
  const s = blank(); s.e = s.e.map(() => 8); s.hex.forEach(h => { h.houses = 3 })
  assert.equal(S.resolve({ ...s, suspicion: 0 }).next.ending, 'found')
})
test('a run survives being saved and loaded', () => {
  const s = S.newGame(77), t = JSON.parse(JSON.stringify(s)); assert.deepEqual(S.endYear(s), S.endYear(t))
})

test('enough citizens raise a flag; a crown claims the fullest row; the win is lasting another year', () => {
  const s = blank(); s.need.citizens = 6; s.e = s.e.map((v, r) => r < 2 ? 7 : v); s.e0 = s.e.slice()
  s.surveyor.W.row = s.surveyor.E.row = 5
  for (const r of [0, 1]) for (const c of [5, 6]) s.hex[S.id(r, c)].houses = r ? 2 : 3
  const o = S.endYear(s), n = o.next; assert.ok(o.raised); assert.equal(n.ending, null); assert.ok(n.flag)
  assert.equal(n.w[0], n.e[0], 'the fullest row is closed'); assert.ok(n.e[1] > n.w[1], 'the next is left open')
  assert.deepEqual([n.intent.W.row, n.intent.E.row].sort(), [0, 1], 'and both rows are watched')
  const idle = S.resolve(n); assert.ok(idle.lowered, 'doing nothing loses the flag'); assert.equal(idle.next.flag, false)
  const back = { ...n, w: n.w.slice(), e: n.e.slice() }; back.w[0] = 5; back.e[0] = 7
  assert.equal(S.resolve({ ...back, suspicion: 9 }).next.ending, 'found'); n.hex[S.id(0, 4)].land = n.hex[S.id(1, 4)].land = 'chapel'
  assert.equal(S.resolve(back).next.ending, 'crease', 'reopening the row and hiding it wins')
})
test('King Bram starts with the larger map, and Clerks never meet him', () => {
  for (let k = 0; k < 200; k++) {
    const s = S.newGame(k, 1); for (const [a, b] of [['W', 'E'], ['E', 'W']]) if (s.rulers[a] === 'bram') assert.ok(S.shown(s, a) >= S.shown(s, b))
    assert.ok(!Object.values(S.newGame(k, 0).rulers).some(r => ['bram', 'pim'].includes(r)))
  }
})
