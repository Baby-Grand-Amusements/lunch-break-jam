// Does the shadow on screen equal the shadow in the rules? Renders the ground in a lit/unlit test mode from straight above,
// then asks the rule about the same points. Needs `npx vite preview --port 4174` running.
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 900, height: 900 } })
  await p.goto('http://localhost:4174/#test'); await p.waitForTimeout(1500)
  console.log(await p.evaluate(async () => {
    const { view, sim, R } = game, { hit, sunAt, T, N, canBuild } = sim; let seed = 5; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    const inR = (r, x, y) => x >= r[0] && y >= r[1] && x < r[2] && y < r[3]
    view.engine.stopRenderLoop(); view.cam.mode = 1; const o = 4.6; view.cam.orthoLeft = -o; view.cam.orthoRight = o; view.cam.orthoTop = o; view.cam.orthoBottom = -o
    view.mat.debug = 1; view.dusk = 0; view.dial.setEnabled(false); const W = view.engine.getRenderWidth(), H = view.engine.getRenderHeight()
    const cards = ['cottage', 'dim', 'garden', 'tower', 'mirror', 'mirror', 'laundry', 'bakery', 'halfway', 'theatre']
    let n = 0, wrong = 0, edge = 0, litN = 0, frames = 0
    for (let run = 0; run < 8; run++) {
      let st = R.newRun(run * 77 + 1, R.TOWN_ORDER[run % 4])
      for (let i = 0; i < 9; i++) { let x, y; do { x = Math.floor(rnd() * N); y = Math.floor(rnd() * N) } while (!canBuild(st.town, x, y)); st = R.withPiece(st, cards[Math.floor(rnd() * cards.length)], x, y, Math.floor(rnd() * 4)) }
      const day = 1 + run, ev = ['clear', 'cloud', 'wind'][run % 3], r = sim.simulate(st.town, day, ev); st.town.ponds = []
      view.quiet = true; view.town = null; view.light = r.light; view.setTown(st.town); view.setLight(r.light); view.routes([]); view.showPeople([])
      for (let f = 0; f < 9; f++) {
        const k = Math.floor(rnd() * T); view.setTime(k, day); Object.assign(view.want, { beta: .0001, alpha: -Math.PI / 2, x: 0, z: 0, radius: 20 }); view.cam.beta = .0001; view.cam.alpha = -Math.PI / 2; view.cam.target.set(0, 0, 0)
        view.sheetKey = JSON.stringify(r.light.sheets[k]); view.sheetMesh?.dispose(); view.sheetMesh = null
        view.render(.001); const px = await view.engine.readPixels(0, 0, W, H); frames++
        const s = sunAt(day, k / T), L = r.light
        const rule = (x, y) => { let l = !L.cloud[k] && !st.town.b.some(b => hit(x, y, 0, s, b.x, b.y, b.h)); if (L.smoke[k].some(q => inR(q, x, y))) l = false; if (L.beams[k].some(q => inR(q, x, y))) l = true; if (L.sheets[k].some(q => inR(q, x, y))) l = false; return l }
        for (let i = 0; i < 1500; i++) {
          const ix = Math.floor(rnd() * W), iy = Math.floor(rnd() * H), x = ((ix + .5) / W * 2 - 1) * o + 4.5, y = ((iy + .5) / H * 2 - 1) * o + 4.5
          if (x < .02 || y < .02 || x > 8.98 || y > 8.98 /* walls have sills and trim, so skip a sliver beside them */ || st.town.b.some(b => x > b.x - .05 && x < b.x + 1.05 && y > b.y - .05 && y < b.y + 1.05 || /* and the theatre's awning hangs over its front and back step */ (b.type === 'theatre' && Math.abs(x - b.x - .5) < .36 && y > b.y - .12 && y < b.y + 1.12))) continue
          const l = rule(x, y), e = .012; if ([[e, 0], [-e, 0], [0, e], [0, -e]].some(q => rule(x + q[0], y + q[1]) !== l)) { edge++; continue }
          n++; if (l) litN++; if ((px[(iy * W + ix) * 4] > 127) !== l) wrong++
        }
      }
    }
    return { frames, pointsCompared: n, sunlit: litN, skippedOnAnEdge: edge, disagreements: wrong }
  })); await b.close()
})()
