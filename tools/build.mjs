// Builds every game and puts the whole site in _site, the same way GitHub Pages gets it.
// node tools/build.mjs           build
// node tools/build.mjs --serve   build, then open http://localhost:5195
import { execSync } from 'node:child_process';
import { cp, readdir, rm, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, '_site');

execSync('npm run build --workspaces', { cwd: root, stdio: 'inherit' });
await rm(out, { recursive: true, force: true });
await cp(join(root, 'site'), out, { recursive: true });
await cp(join(root, 'docs/images'), join(out, 'pictures/share'), { recursive: true });
const games = (await readdir(join(root, 'games'), { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
for (const game of games) await cp(join(root, 'games', game, 'dist'), join(out, game), { recursive: true });
console.log(`Built the jam page and ${games.length} games in _site`);

if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8' };
  createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = normalize(join(out, path));
      if (!file.startsWith(out + sep)) throw new Error('outside the site');
      if ((await stat(file)).isDirectory()) { res.writeHead(301, { location: `${path}/` }).end(); return; }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); }
  }).listen(5195, '127.0.0.1', () => console.log('Lunch Break Jam: http://localhost:5195'));
}
