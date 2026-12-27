// Replays a run the bot wrote down (MOVES=file node tools/bot.mjs ...) through the real page with real mouse and keys.
const { chromium } = require('playwright'), fs = require('fs'), dir = process.argv[3] || '.'
;(async () => {
  const m = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), tag = m.kind, t0 = Date.now()
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  p.setDefaultTimeout(15000); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', e => e.type() === 'error' && errs.push(e.text()))
  await p.addInitScript(r => { localStorage['parasol.meta'] ||= JSON.stringify({ runs: r, wins: {}, best: {}, hints: 0 }) }, m.first ? 0 : 9)
  await p.goto('http://localhost:4174/#test'); await p.waitForTimeout(900)
  await p.evaluate(m => game.begin(m.town, m.seed), m)
  for (let d = 1; d <= 8; d++) {
    await p.waitForFunction(d => game.scene === 'plan' && game.st.day === d, d, { timeout: 25000 }); await p.waitForTimeout(700)
    if (process.env.V) console.log('day', d, Math.round((Date.now() - t0) / 1000) + 's')
    for (const [kind, , ...a] of m.moves.filter(q => q[1] === d)) {
      if (kind === 'invite') { const c0 = await p.evaluate(() => game.st.invites || 0); await p.keyboard.press('Escape'); if (await p.$('#top .modal')) await p.keyboard.press('Escape'); await p.click(`[data-inv="${a.join()}"]`); if (await p.evaluate(() => game.st.invites || 0) === c0) errs.push(`day ${d}: invitation ${a} did nothing`); continue }
      const [x, y, h] = kind === 'place' ? [a[1], a[2], 0] : [a[0], a[1], await p.evaluate(([x, y]) => game.st.town.b.find(b => b.x === x && b.y === y).h, a)]
      const at = await p.evaluate(([x, y, h]) => game.view.screen(x + .5, y + .5, h), [x, y, h])
      if (kind === 'place') { await p.keyboard.press(String(a[0] + 1)); await p.mouse.move(at[0], at[1]); for (let i = await p.evaluate(() => window.__r || 0); i !== a[3]; i = (i + 1) % 4) await p.keyboard.press('r'); await p.evaluate(r => { window.__r = r }, a[3]); await p.mouse.wheel(0, 60) }
      else { if (!await p.$('[data-a=raise].sel')) await p.click('[data-a=raise]'); await p.mouse.move(at[0], at[1]) }
      await p.waitForTimeout(120); const n = await p.evaluate(() => JSON.stringify(game.st.town.b.map(b => b.h))); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(60)
      if (n === await p.evaluate(() => JSON.stringify(game.st.town.b.map(b => b.h)))) errs.push(`day ${d}: ${kind} ${a} did nothing`)
    }
    if (d === 6) { await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${tag}-day6.png` }) }
    if (d === 4) { await p.evaluate(() => 0); await p.reload(); await p.waitForTimeout(700); await p.click('[data-m=cont]', { noWaitAfter: true }); await p.evaluate(() => { window.__r = 0 }); await p.waitForTimeout(500) } // close the tab halfway and carry on
    await p.keyboard.press('Escape'); if (await p.$('#top .modal')) await p.keyboard.press('Escape')
    await p.keyboard.press('Enter'); await p.waitForTimeout(150)
    if (d === 8) { await p.keyboard.press('3'); await p.waitForFunction(() => game.view.fin?.t > 5.2, null, { timeout: 25000 }); await p.screenshot({ path: `${dir}/${tag}-finale.png` }) } else await p.keyboard.press('Enter')
    if (d < 8) { await p.waitForSelector('[data-m=dawn]', { timeout: 25000 }); await p.keyboard.press('Enter') }
  }
  await p.waitForSelector('[data-m=again]', { timeout: 15000 }); await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/${tag}-end.png` })
  console.log(JSON.stringify({ expected: m.kind, got: await p.evaluate(() => game.st.result.kind), title: await p.innerText('.sheet h2'), errors: errs, seconds: Math.round((Date.now() - t0) / 1000) }))
  await b.close()
})().catch(e => { console.log('FAILED', e.message); process.exit(1) })
