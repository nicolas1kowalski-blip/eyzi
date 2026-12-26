// node plan3d.js <plan> … : filme en 3D, image par image (25/s), dans clips/<plan>/0001.jpg
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'); const P = 30000 + Math.floor(Math.random() * 9000), A = path.join(__dirname, '../anim');
const PLANS = {
  accroche: ['ourson.bin', 810, 1440, [['ecouter', 1], ['timide', 4.6]]],
  triste: ['ourson.bin', 810, 1440, [['ecouter', 0.8], ['console', 4.4]]],
  chanson: ['filou.bin', 810, 1440, [['ecouter', 0.6], ['chanson', 4.4]]],
  histoire: ['ourson.bin', 810, 1440, [['histoire', 4.6, 1.2]]],
  surf: ['filou.bin', 810, 1440, [['surf', 4.4, 2.2]]],
  lapin: ['lapin.bin', 810, 1440, [['coucou', 3.2], ['bisou', 3.4], ['danse', 2.4]]],
  fetes: ['ourson.bin', 810, 1440, [['noel', 5.3, 3.5]]],
  fin1: ['filou.bin', 560, 760, [['coucou', 3.2], ['danse', 4.5]]], fin2: ['lapin.bin', 560, 760, [['saute', 2.6], ['coucou', 5]]], fin3: ['ourson.bin', 560, 760, [['danse', 4], ['coucou', 3.6]]],
};
http.createServer((rq, r) => { const u = decodeURIComponent(rq.url.split('?')[0]), x = u.startsWith('/doudou/') ? '/home/user/eyzi/site' + u : u.startsWith('/f/') ? path.join(A, '../doudous-3d', u.slice(3)) : path.join(A, u); if (!fs.existsSync(x)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' }[path.extname(x)] || 'application/octet-stream' }); r.end(fs.readFileSync(x)); }).listen(P);
(async () => { for (const n of process.argv.slice(2)) {
  const [bin, W, H, gestes] = PLANS[n], d = path.join(__dirname, 'clips-v', n); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.log('ERREUR', e.message));
  await p.goto(`http://localhost:${P}/page.html?f=${bin}&q=0.85&face=1`); await p.waitForFunction(() => window.pret, null, { timeout: 90000 }); await p.evaluate(() => window.D._avancer(1.5, false)); const t0 = Date.now(); let k = 0;
  for (const [g, s, saut] of gestes) { await p.evaluate(([g, s, saut]) => { const D = window.D; if (g === 'ecouter') D.ecouter(20); else { D.faire(g); if (g === 'histoire' || g === 'console' || g === 'timide') D.parler(s + (saut || 0) - 0.6); } if (saut) D._avancer(saut, false); }, [g, s, saut]); const N = Math.round(s * 25); for (let i = 0; i < N; i += 5) { const l = await p.evaluate((n) => { const o = [], c = document.querySelector('canvas'); for (let i = 0; i < n; i++) { window.D._film(1 / 25); o.push(c.toDataURL('image/jpeg', 0.93).split(',')[1]); } return o; }, Math.min(5, N - i)); for (const x of l) fs.writeFileSync(path.join(d, String(++k).padStart(4, '0') + '.jpg'), Buffer.from(x, 'base64')); } }
  console.log(n, k, 'images', Math.round((Date.now() - t0) / 1000), 's'); await b.close(); } process.exit(); })().catch((e) => { console.log('ARRÊT', e.message.slice(0, 300)); process.exit(1); });
