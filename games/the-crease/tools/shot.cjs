// node tools/shot.cjs outdir : plays the built game in a headless browser. Needs `npm run preview` running.
const { chromium } = require('playwright'), out = process.argv[2] || '.'
;(async () => {
  const { play } = await import('./bots.mjs')
  const b = await chromium.launch()
  const open = async (w = 1280, h = 720) => { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('ERR', e.message, e.stack?.split('\n')[1])); p.on('console', m => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 300)) }); await p.goto('http://localhost:5222/#test'); await p.waitForSelector('#title.on'); return p }
  const mid = (seed, goal, year) => { let g; play(seed, goal, 200, false, s => { if (s.year <= year) g = JSON.parse(JSON.stringify(s)) }); return g }
  await Promise.all([
    (async () => { // real mouse: drag the blue pin in the coveted row, then seal
      const p = await open(); await p.evaluate(() => game.begin(game.S.newGame(12345, 0))); await p.waitForTimeout(700)
      const from = await p.evaluate(() => { const r = Math.floor(game.s.intent.W.hex / 11), c = game.s.intent.W.hex % 11, t = game.view.scene.meshes.filter(m => m.name === 'pin')[r]; return { r, c, a: game.view.project(t.position), to: game.view.project(t.position.add(new t.position.constructor(1.732 * (c + 1 - game.s.w[r]), 0, 0))) } })
      await p.mouse.move(...from.a); await p.mouse.down(); await p.mouse.move((from.a[0] + from.to[0]) / 2, from.a[1], { steps: 4 }); await p.mouse.move(...from.to, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(600)
      console.log('drag moved red to', await p.evaluate(r => game.s.w[r], from.r), 'wanted', from.c + 1)
      await p.screenshot({ path: out + '/2-drag.png' }); await p.keyboard.press('Space'); await p.waitForTimeout(500); await p.screenshot({ path: out + '/3-seal.png' })
      await p.waitForFunction(() => !game.busy); await p.waitForTimeout(500); await p.screenshot({ path: out + '/4-year2.png' })
      const y = await p.evaluate(() => game.s.year); await p.reload(); await p.waitForSelector('#title.on'); console.log('year', y, 'after reload:', await p.textContent('#title .btn')) })(),
    (async () => { const p = await open(); await p.evaluate(s => { game.meta.taught = true; game.begin(s) }, mid(505, 'crease', 4)); await p.waitForTimeout(900); await p.mouse.move(640, 330); await p.waitForTimeout(200); await p.screenshot({ path: out + '/5-crease.png' }) })(),
    (async () => { const p = await open(1440, 900); await p.evaluate(s => { game.meta.taught = true; game.begin(s) }, mid(303, 'open', 5)); await p.waitForTimeout(900); await p.screenshot({ path: out + '/6-open.png' }); await p.keyboard.press('h'); await p.waitForTimeout(200); await p.screenshot({ path: out + '/7-notes.png' }) })(),
  ])
  await b.close()
})()
