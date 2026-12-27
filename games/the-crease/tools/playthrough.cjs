// node tools/playthrough.cjs [outdir] : full runs through the real interface, in a headless browser.
// The bots choose the lines; every move is a real mouse drag. Needs `npm run build && npm run preview`.
const { chromium } = require('playwright'), assert = require('assert'), out = process.argv[2] || '.'
;(async () => {
  const { play } = await import('./bots.mjs'), b = await chromium.launch(), errs = []
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 720 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('request', r => { if (!r.url().startsWith('http://localhost') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) errs.push('outside request ' + r.url()) }); await p.goto('http://localhost:5222/#test-fast'); await p.waitForSelector('#title.on'); return p }
  async function win(goal) {
    let seed = 100, years, end
    do { seed += 101; years = []; end = play(seed, goal, 200, false, s => years.push(JSON.parse(JSON.stringify(s)))).ending } while (end !== goal || years.length < 5)
    const p = await open(), t0 = Date.now()
    await p.evaluate(s => { game.meta.taught = true; game.begin(game.S.newGame(s)) }, seed); await p.waitForTimeout(400)
    for (const y of years) {
      if (await p.evaluate(() => !!game.s.offer)) await p.click(`[data-tool=${y.tools.at(-1)}]`)
      for (const k of ['W', 'E']) for (let r = 0; r < 8; r++) {
        const q = await p.evaluate(([k, r, to]) => { const from = game.s[k === 'W' ? 'w' : 'e'][r]; if (from === to) return; const t = game.view.scene.meshes.filter(m => m.name === 'pin')[(k === 'W' ? 0 : 8) + r].position; return [0, to - from].map(n => game.view.project(t.add(new t.constructor(1.732 * n, 0, 0)))) }, [k, r, y[k === 'W' ? 'w' : 'e'][r]])
        if (!q) continue
        await p.mouse.move(...q[0]); await p.mouse.down(); await p.mouse.move(...q[1], { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(30)
      }
      const g = await p.evaluate(() => ({ w: game.s.w, e: game.s.e, year: game.s.year }))
      assert.deepEqual(g, { w: y.w, e: y.e, year: y.year }, `${goal} seed ${seed} year ${y.year}: the drags landed where they were aimed`)
      if (y === years.at(-1)) { await p.mouse.move(640, 700); await p.screenshot({ path: `${out}/${goal}-last-year.png` }) }
      await p.click('[data-do=seal]'); await p.waitForFunction(() => !game.busy, null, { timeout: 15000 })
    }
    await p.waitForSelector('#modal.on h1'); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/${goal}-end.png` })
    console.log(goal, 'seed', seed, 'won in year', years.length, '→', await p.textContent('#modal h1'), '| new posting offered:', await p.locator('[data-do=promote]').count())
  }
  async function odds() {
    const p = await open()
    await p.keyboard.press('m'); await p.click('text=Take the commission'); await p.waitForFunction(() => game.s.year === 1 && !document.querySelector('#title').classList.contains('on'))
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Tab'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200)
    const a = await p.evaluate(() => ({ w: game.s.w, e: game.s.e, left: game.S.inkLeft(game.s) })); assert.ok(a.left < 6, 'keyboard moves a thread')
    await p.reload(); await p.waitForSelector('#title.on'); await p.click('[data-do=resume]')
    assert.deepEqual(await p.evaluate(() => ({ w: game.s.w, e: game.s.e, left: game.S.inkLeft(game.s) })), a, 'unsealed moves survive closing the tab')
    assert.equal(await p.evaluate(() => game.meta.muted), true, 'mute is remembered')
    await p.keyboard.press('p'); assert.equal(await p.textContent('#modal h1'), 'Paused'); await p.keyboard.press('p'); await p.keyboard.press('z')
    assert.equal(await p.evaluate(() => game.S.inkLeft(game.s)), 6)
    // Close the tab in the middle of the year-end show: the year still counts.
    await p.click('[data-do=seal]'); await p.waitForTimeout(150); await p.reload(); await p.waitForSelector('#title.on'); assert.match(await p.textContent('#title .btn'), /year 2/)
    await p.click('[data-do=resume]')
    // Let it all go wrong: seal without touching anything.
    for (let i = 0; i < 12 && !(await p.evaluate(() => game.s.ending)); i++) { if (await p.evaluate(() => !!game.s.offer)) await p.locator('.offer').first().click(); await p.click('[data-do=seal]'); await p.waitForFunction(() => !game.busy, null, { timeout: 15000 }) }
    await p.waitForSelector('#modal.on .btns'); console.log('doing nothing →', await p.textContent('#modal h1'), 'in year', await p.evaluate(() => game.s.year))
    await p.click('#modal [data-do=admire]'); await p.click('#hint [data-do=back]'); await p.waitForTimeout(300); await p.screenshot({ path: out + '/loss.png' }); await p.click('#modal [data-do=same]'); assert.equal(await p.evaluate(() => game.s.year), 1); await p.keyboard.press('p'); await p.click('#modal [data-do=new]'); assert.equal(await p.evaluate(() => game.s.year), 1)
    await p.keyboard.press('p'); await p.click('#modal [data-do=title]'); await p.waitForTimeout(500); await p.screenshot({ path: out + '/title-again.png' })
    console.log('keyboard, saving, mute, pause, put back, restart: fine')
  }
  const all = { open: () => win('open'), crease: () => win('crease'), free: () => win('free'), odds }, only = process.argv[3]
  const r = await Promise.allSettled(Object.keys(all).filter(k => !only || k === only).map(k => all[k]()))
  r.filter(x => x.status === 'rejected').forEach(x => console.log('FAILED', x.reason.message))
  console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no console errors, no outside requests')
  await b.close(); process.exitCode = errs.length || r.some(x => x.status === 'rejected') ? 1 : 0
})()
