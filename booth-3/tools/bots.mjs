// Bots that play whole nights. node tools/bots.mjs [nights]
import * as S from '../src/sim.js'
import { LODGERS, TYPES, ROOMS } from '../src/data.js'
const node = typeof process != 'undefined', N = node && +process.argv[2] || 200
const all = [...Array(ROOMS).keys()]
const free = s => { const t = new Set(S.projected(s).values()); return all.filter(r => !t.has(r)) }
let io = S
export const setIO = x => io = x
const idle = s => { } 
const lazy = () => (s, r) => { if (s.door) io.place(s, s.door.ids[r() * 2 | 0], free(s)[r() * free(s).length | 0]) }
const hushScore = (s, id, room) => { const p = S.preview(s, id, room); let v = 0
  // what will still be making noise once people are asleep matters most
  for (const h of p.in) { const settled = h.when == 'asleep' || !LODGERS[h.key] || LODGERS[h.key].asleep && S.get(s, h.key)?.asleep; v += h.op * h.level * (settled ? 3 : 1) }
  for (const o of p.out) v += o.op * o.level * (o.when == 'asleep' ? 3 : 1)
  if (LODGERS[id].needsLike && !p.in.some(h => h.op > 0)) v -= 4
  return v }
const hushBot = () => { let next = 0; return s => {
  if (s.door) { let b = null; for (const id of s.door.ids) for (const r of free(s)) { const v = hushScore(s, id, r) - (id == 'brill' || id == 'corvina' ? 5 : id == 'dot' ? 2 : 0); if (!b || v > b.v) b = { v, id, r } } if (b) io.place(s, b.id, b.r) }
  if (s.t < next || s.trips.length) return; next = s.t + 4
  const late = s.t > 395
  // move whoever is worst off to wherever is best
  const bad = s.lodgers.filter(l => l.room != null && (l.temper > (late ? 8 : 25) && l.net > 0 || S.awakeBecause(s, l) == 'needs' && s.t - l.since > 8)).sort((a, b) => b.temper - a.temper)[0]
  if (bad && s.t < 462) { const now = hushScore(s, bad.id, bad.room); let b = null; for (const r of free(s)) { const v = hushScore(s, bad.id, r); if (!b || v > b.v) b = { v, r } } if (b && b.v > now + 1) { io.place(s, bad.id, b.r); return } }
  const angry = s.lodgers.find(l => l.temper > 72 && S.canServe(s, l.id, 'cocoa')); if (angry) return io.serve(s, angry.id, 'cocoa')
  // the last hour and a half: make sure nobody stirs before six, awake people first
  if (late) {
    const up = s.lodgers.filter(l => l.room != null && !l.asleep && !l.cocoa && !S.awakeBecause(s, l) && l.drowsy < 100 - (480 - s.t) * 1.2).sort((a, b) => a.drowsy - b.drowsy)[0]
    if (s.t > 440 && up) return io.serve(s, up.id, 'cocoa')
    const st = s.lodgers.filter(l => l.asleep && l.stir > 432 && l.stir < 480 && !l.novel && l.id != 'echo').sort((a, b) => b.stir - a.stir)[0]
    if (st && (s.cups > 1 || s.t > 430)) return io.serve(s, st.id, 'cocoa')
  }
} }
const chorusBot = () => { let next = 0; return s => {
  const have = () => s.lodgers.map(l => LODGERS[l.id]).flatMap(L => [L.awake, L.asleep]).filter(Boolean).map(n => n[0])
  const linkScore = (id, r) => { const p = S.preview(s, id, r), L = LODGERS[id]; p.in = p.in.filter(x => x.when == 'now'); const h = have(); let v = 0
    if (!L.awake) v -= 2; else if (!h.includes(L.awake[0])) v += 9
    const conn = new Set([...p.in.filter(x => LODGERS[x.key]).map(x => x.key), ...p.out.filter(o => o.when == 'awake').map(o => o.id)])
    v += conn.size * 3; for (const h of p.in) v += h.op * h.level * .7; for (const o of p.out) v += o.op * .5; return v }
  if (s.door) { let b = null; for (const id of s.door.ids) for (const r of free(s)) { const v = linkScore(id, r); if (!b || v > b.v) b = { v, id, r } } if (b && (b.v > 2 || s.lodgers.length < 5)) io.place(s, b.id, b.r); else io.refuse(s) }
  if (s.t < next) return; next = s.t + 5
  if (s.ready && !s.singing) io.countIn(s)
  if (s.songOn) { const angry = s.lodgers.find(l => l.temper > 60 && S.canServe(s, l.id, 'cocoa')); if (angry) io.serve(s, angry.id, 'cocoa'); if (s.stalled) { const z = s.lodgers.find(l => l.asleep && LODGERS[l.id].awake && !s.groove.includes(l.id) && S.canServe(s, l.id, 'coffee')); if (z) io.serve(s, z.id, 'coffee') } return }
  // try valves
  const sc = () => s.best ? s.best.sc : 0
  for (let i = 0; i < s.pipes.length; i++) { const a = sc(); io.valve(s, i); if (sc() < a + 1) io.valve(s, i) }
  if (s.trips.length) return
  const missing = TYPES.filter(t => !(s.best?.types || []).includes(t))
  for (const t of missing) { const l = s.lodgers.find(l => l.room != null && LODGERS[l.id].awake?.[0] == t && !s.best?.people.includes(l.id)); if (!l) continue
    if (l.asleep && io.serve(s, l.id, 'coffee')) return
    if (!l.asleep) { let b = null; for (const r of free(s)) { const v = linkScore(l.id, r); if (!b || v > b.v) b = { v, r } } if (b && b.v > linkScore(l.id, l.room) + 2) { io.place(s, l.id, b.r); return } } }
  const mad = s.lodgers.filter(l => l.room != null && l.temper > 45 && !s.groove.includes(l.id)).sort((a, b) => b.temper - a.temper)[0]
  if (mad) { if (io.serve(s, mad.id, 'cocoa')) return; let b = null; for (const r of free(s)) { const v = hushScore(s, mad.id, r); if (!b || v > b.v) b = { v, r } } if (b) io.place(s, mad.id, b.r) }
} }
export const BOTS = { idle: () => idle, lazy, hush: hushBot, chorus: chorusBot }
export function play(bot, seed, unl = []) {
  const s = S.newNight(seed, unl); let q = seed * 13; const r = () => { q = (q * 16807 + 11) % 2147483647; return q / 2147483647 }
  const b = BOTS[bot]()
  while (!s.over) { b(s, r); S.step(s, .5) }
  return s
}
const FULL = ['pallet', 'ames', 'echo', 'corvina']
if (node && process.argv[1].endsWith('bots.mjs')) {
  const [, , , bot, u] = process.argv
  if (!bot) { // one process per bot
    const { execFile } = await import('node:child_process')
    const jobs = []
    for (const u of ['base', 'full']) for (const b in BOTS) jobs.push(new Promise(ok => execFile(process.execPath, [process.argv[1], N, b, u], (e, o, er) => ok(o + er))))
    for (const j of jobs) process.stdout.write(await j)
  } else {
    const c = {}, sec = {}; let t = 0, w = 0, strikes = 0, beds = 0, awake = 0, sang = 0, song = 0, bangs = 0, who = {}
    for (let i = 1; i <= N; i++) { const s = play(bot, i, u == 'full' ? FULL : []); c[s.over] = (c[s.over] || 0) + 1; strikes += s.strikes; beds += s.lodgers.length; awake += s.lodgers.filter(l => !l.asleep).length; sang += !!s.sang; song += s.song; bangs += s.bangN || 0
      if (s.over == 'chorus') { t += s.t; w++ } if (s.over == 'dawn') for (const l of s.lodgers) if (!l.asleep) who[l.id] = (who[l.id] || 0) + 1
      for (const f of s.found) sec[f] = (sec[f] || 0) + 1 }
    console.log(u, bot.padEnd(7), JSON.stringify(c), 'storms', (strikes / N).toFixed(2), 'bangs', (bangs / N).toFixed(1), 'beds', (beds / N).toFixed(1), 'awake', (awake / N).toFixed(1), 'sang', sang, 'song', (song / N).toFixed(0), w ? 'chorus at ' + S.clock(t / w) : '', '\n   ', JSON.stringify(sec), JSON.stringify(who))
  }
}
