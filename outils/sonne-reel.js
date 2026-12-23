// La sonnerie pour de vrai : vrai Chrome, vrai service de notifications de Google, vrai eyzi.fr. Le proche accepte, ferme sa
// page, l'enfant appelle, et l'on regarde si la notification arrive. node outils/sonne-reel.js <secret>
const { chromium } = require('playwright-core'), os = require('os'), path = require('path'), fs = require('fs');
const secret = process.argv[2], O = 'https://eyzi.fr';
(async () => {
  // Un Chrome ordinaire, lancé sans les options d'essai (elles coupent les notifications), que l'on pilote ensuite.
  const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((f) => fs.existsSync(f));
  require('child_process').spawn(exe, ['--remote-debugging-port=9333', '--user-data-dir=' + fs.mkdtempSync(path.join(os.tmpdir(), 'tel-')), '--no-first-run', '--no-default-browser-check', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'], { stdio: 'ignore', detached: true }).unref();
  let nav = null; for (let i = 0; i < 40 && !nav; i++) { await new Promise((ok) => setTimeout(ok, 500)); nav = await chromium.connectOverCDP('http://127.0.0.1:9333').catch(() => null); }
  const x = nav.contexts()[0];
  await x.grantPermissions(['notifications', 'camera', 'microphone'], { origin: O });
  const tel = await x.newPage();
  tel.on('console', (m) => { if (/visio/.test(m.text())) console.log('page :', m.text()); });
  await tel.goto(`${O}/visio.html#s=${secret}&n=Laura&q=Mamie`);
  for (let i = 0; i < 60 && !/sonnera|n'a pas pu/.test(await tel.innerText('#cloche-mot').catch(() => '')); i++) await tel.waitForTimeout(500);
  console.log('page du proche :', await tel.innerText('#cloche-mot'));
  const vue = await x.newPage(); await vue.goto(O + '/confidentialite.html');
  await tel.close();
  const notifs = () => vue.evaluate(async () => { const r = (await navigator.serviceWorker.getRegistrations()).find((y) => /\/visio$/.test(y.scope)); return r ? (await r.getNotifications()).map((n) => `${n.title} ${n.body}`) : ['pas de programme']; });
  await vue.evaluate(async (s) => { const V = await import('/web/js/visio.js'); window.h = []; window.t0 = Date.now(); window.c = new V.Contact(new V.Ligne(), s, 'enfant', { relais: async () => V.STUN, quandEtat: (e, r) => window.h.push(`${Date.now() - window.t0} ms ${e} ${r || ''}`), quandTelephones: (n) => window.h.push(`${Date.now() - window.t0} ms téléphones joints : ${n}`) }); await window.c.pret; }, secret);
  await vue.waitForTimeout(1500);
  await vue.evaluate(() => { window.t0 = Date.now(); window.c.appeler(); });
  const t = Date.now(); let bon = false;
  while (Date.now() - t < 40000) { const l = await notifs(); if (l.some((n) => /vous appelle/.test(n))) { bon = true; console.log(`notification reçue en ${Date.now() - t} ms :`, l.join(' | ')); break; } await vue.waitForTimeout(150); }
  console.log((await vue.evaluate(() => window.h)).join('\n'));
  await vue.evaluate(() => window.c.raccrocher()); await vue.waitForTimeout(5000);
  console.log('après avoir raccroché :', (await notifs()).join(' | '));
  console.log(bon ? 'RÉSULTAT : le téléphone sonne' : 'RÉSULTAT : rien reçu');
  await nav.close().catch(() => {}); process.exit(bon ? 0 : 1);
})().catch((e) => { console.log('ARRÊT', e.message.slice(0, 400)); process.exit(1); });
