// Drives the built game in a real browser. usage: node tools/shot.cjs <script.cjs>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path')
const root = path.join(__dirname, '../dist'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' }
;(async () => {
  // Served from a subfolder on purpose, since that is how the jam will host it.
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0]).replace('/some/sub/', '/').replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end() } else { r.writeHead(200, { 'content-type': mime[path.extname(f)] || '' }); r.end(d) } }) }).listen(0)
  const url = `http://localhost:${srv.address().port}/some/sub/#test`, b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }), p = await ctx.newPage(), errs = []
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('requestfailed', r => errs.push('request ' + r.url()))
  const G = { p, ctx, url, b, sleep: ms => p.waitForTimeout(ms), shot: n => p.screenshot({ path: n }), scene: f => p.evaluate(`(()=>{const g=SW.scene.getScene('Game');return (${f})(g)})()`) }
  try { await p.goto(url); await p.waitForFunction('window.SW&&SW.scene.isActive("Title")'); await require(path.resolve(process.argv[2]))(G) } finally { console.log('page errors:', errs.length ? errs : 'none'); await b.close(); srv.close() }
})().catch(e => { console.error(e); process.exit(1) })
