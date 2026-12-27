// Plays a whole run in the real game with real mouse clicks, following a bot's plan. PLAN=shore|sea|both SEED= SHORE= OMEN= OUT=
module.exports = async ({ p, sleep, shot, scene }) => {
  const bot = await import('./bot.mjs'), S = await import('../src/sim/sim.js'), { poolFor } = await import('../src/sim/data.js')
  const e = process.env, plan = e.PLAN || 'shore', out = e.OUT, first = e.SHORE === undefined, at = (e.SHOTS || '').split(',').filter(Boolean).map(Number)
  if (first) { await p.mouse.click(1050, 392) } else {
    const state = S.newRun({ seed: +(e.SEED || 5), shore: e.SHORE, omen: e.OMEN || 'calm', pool: poolFor(+(e.RUNS ?? 2)), mark: +(e.MARK || 0) })
    await p.evaluate(s => SW.scene.getScene('Title').scene.start('Game', { state: s }), state)
  }
  await sleep(700); const t0 = Date.now()
  const tileAt = i => p.evaluate(i => { const g = SW.scene.getScene('Game'), y = g.board.top(i, g.s); return [24 + (i % 9) * 92 + 46, y + 14] }, i)
  for (let t = 0; t < 12; t++) {
    const s = await scene('g => g.s'), sim = S.clone(s), acts = bot.step(sim, plan)
    for (const [kind, slot, i] of acts) {
      if (kind === 'card') await p.mouse.click(1000, 130 + slot * 136); else await p.mouse.click({ wall: 921, dig: 1020, move: 1119 }[kind], 557)
      if (kind === 'move') { const [a, b] = await tileAt(slot); await p.mouse.click(a, b) }
      const [x, y] = await tileAt(i); await p.mouse.move(x, y); if (at.includes(t)) await shot(`${out}-t${t}-aim.png`); await p.mouse.click(x, y); const nb = await scene('g => [g.sel, g.tile, g.note, g.mode]'); if (process.env.DBG) console.log(t, kind, slot, i, JSON.stringify(nb))
      if (kind === 'wall' || kind === 'dig') await p.keyboard.press(kind === 'wall' ? 'w' : 'd')
    }
    await p.mouse.move(700, 712); await sleep(60)
    const real = await scene('g => g.s'); for (const k of ['wood', 'offer']) if (JSON.stringify(real[k]) !== JSON.stringify(sim[k])) console.log('MISMATCH tide', t, k, real[k], sim[k], acts)
    if (at.includes(t)) await shot(`${out}-t${t}-plan.png`)
    await p.keyboard.press(' '); if (at.includes(t)) { await sleep(2300); await shot(`${out}-t${t}-flood.png`) }
    await p.keyboard.press(' '); await p.waitForFunction(() => { const g = SW.scene.getScene('Game'); return g.mode === 'plan' || g.mode === 'over' || g.s.over }, null, { timeout: 30000 })
  }
  await p.waitForFunction(() => SW.scene.getScene('Game').mode === 'over', null, { timeout: 40000 }); await sleep(900); if (out) await shot(`${out}-end.png`)
  const s = await scene('g => g.s'); console.log(plan, e.SHORE || 'first', S.count(s), S.ending(s), JSON.stringify(s.stats), ((Date.now() - t0) / 1000).toFixed(0) + 's')
}
