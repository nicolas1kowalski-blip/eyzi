// Un vrai appel entre deux machines sur deux réseaux, par eyzi.fr et le vrai canal temps réel (caméras simulées).
// node outils/appel-reel.js enfant|proche <secret>   — lancé par .github/workflows/appel-reel.yml
const { chromium } = require('playwright-core');
const [, , role, secret] = process.argv;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ permissions: ['camera', 'microphone'] })).newPage();
  p.on('console', (m) => { if (/visio/.test(m.text())) console.log('page :', m.text()); });
  await p.goto('https://api.ipify.org').then(async () => console.log('adresse Internet, fin :', (await p.innerText('body')).slice(-6))).catch(() => {});
  await p.goto('https://eyzi.fr/visio.html');
  await p.evaluate(async ({ role, secret }) => {
    const V = await import('/web/js/visio.js');
    const l = new V.Ligne(); window.h = []; window.t0 = Date.now();
    const c = window.c = new V.Contact(l, secret, role, {
      relais: async () => V.STUN,
      quandPresence: (oui) => window.h.push(`${Date.now() - window.t0} ms présence ${oui}`),
      quandEtat: (e, r, d) => { window.h.push(`${Date.now() - window.t0} ms ${e} ${r || ''} ${d || ''}`); if (e === 'sonne') setTimeout(() => c.accepter(), 500); if (e === 'en-ligne') { window.vu = true; } },
    });
    await c.pret;
  }, { role, secret });
  const fin = Date.now() + 240000; let appels = 0, bons = 0;
  while (Date.now() < fin) {
    const e = await p.evaluate(() => ({ present: window.c.present, etat: window.c.etat }));
    if (role === 'enfant' && e.present && e.etat === 'libre') {
      if (appels >= 3) break;
      appels++; await p.evaluate(() => { window.vu = false; window.h.push('--- appel'); window.c.appeler(); });
      const lim = Date.now() + 45000;
      while (Date.now() < lim) { const s = await p.evaluate(() => [window.vu, window.c.etat]); if (s[0] || s[1] === 'libre') break; await p.waitForTimeout(200); }
      if (await p.evaluate(() => window.vu)) {
        bons++; await p.waitForTimeout(4000);
        console.log('chemin :', await p.evaluate(async () => { const s = await window.c.pc.getStats(); let r = ''; s.forEach((x) => { if (x.type === 'candidate-pair' && x.nominated) { const a = s.get(x.localCandidateId), d = s.get(x.remoteCandidateId); r = `${a.candidateType} → ${d.candidateType}, ${a.protocol}, aller-retour ${Math.round((x.currentRoundTripTime || 0) * 1000)} ms`; } }); return r; }));
        await p.evaluate(() => window.c.raccrocher());
      }
      await p.waitForTimeout(4000);
    }
    await p.waitForTimeout(400);
  }
  console.log((await p.evaluate(() => window.h)).join('\n'));
  if (role === 'enfant') console.log(`RÉSULTAT : ${bons}/${appels} appels reliés`);
  await b.close();
})().catch((e) => { console.log('ARRÊT', e.message); process.exit(1); });
