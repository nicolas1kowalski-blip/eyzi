// L'ANNÉE DES AMIS : pour chacun des 366 jours (et pour les deux jours de Pâques), l'ami qui vient, après avoir tout vérifié.
// Le calendrier (catalogue.js) dit qui est PRÉVU chaque jour. Si l'ami prévu n'a pas encore son dessin (ou sa ligne dans AMIS),
// le jour est tenu par un ami « EN VISITE » : un ami déjà prêt, dont le jour à lui tombe à l'autre bout de l'année (jamais un
// ami de FETES, dont la phrase parle de son jour). Chaque ami ne fait qu'une visite, à deux mois au moins de son jour.
// Dès que le dessin et sa ligne existent, l'ami prévu prend sa place tout seul et la visite disparaît.
// Sert à fabrique-calendrier.js (Lib/Amis.cs) et à planche-calendrier.js (l'affiche).
const fs = require('fs'), path = require('path');
const { AMIS, BANQUE, FETES, CALENDRIER, PAQUES } = require('./catalogue.js');
const DESSINS = require('./tous.js');
const OBJETS = require('./dessins.js').reserve || {};
const IMAGES = path.join(__dirname, '..', 'MesPremiersJeux', 'Images');
const JOURS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const LOIN = 60; // une visite se fait à 60 jours au moins du jour de l'ami
const banque = new Set(BANQUE.trim().split(/\s+/)), fetes = new Set(FETES.trim().split(/\s+/));
const erreurs = [], avis = [];

// l'image d'un ami : son dessin d'ici, sinon son image de la banque si elle est permise ; rien s'il n'en a pas encore
const dessine = c => !!DESSINS[c];
const image = c => dessine(c) ? 'amis\\' + c : banque.has(c) ? c : null;
const fichier = c => path.join(IMAGES, dessine(c) ? 'amis' : '', c + '.png');
const pret = c => !!(AMIS[c] && image(c));

// ── le catalogue ──
for (const [c, v] of Object.entries(AMIS)) {
  const [nom, phrase] = v;
  if (OBJETS[c] && !dessine(c)) erreurs.push(`« ${c} » est un objet (la réserve de dessins.js) : pas d'objet parmi les amis`);
  else if (!image(c)) erreurs.push(`« ${c} » est dans AMIS mais n'a ni dessin ici ni image permise (BANQUE)`);
  else if (!fs.existsSync(fichier(c))) erreurs.push(`« ${c} » : pas d'image ${path.relative(IMAGES, fichier(c))}${dessine(c) ? ' — lancer node fabrique-amis.js' : ''}`);
  if (!nom || !phrase || !/[!?.]$/.test(phrase)) erreurs.push(`« ${c} » : nom ou phrase à revoir`);
  else if (/(\p{L})\1\1/u.test(nom + ' ' + phrase)) erreurs.push(`« ${c} » : des lettres étirées dans « ${phrase} » (la voix les dit mal)`);
  if (dessine(c) && fs.existsSync(path.join(IMAGES, c + '.png')) && banque.has(c)) avis.push(`« ${c} » est dessiné ici : l'ôter de BANQUE`);
}
for (const c of banque) if (!fs.existsSync(path.join(IMAGES, c + '.png'))) erreurs.push(`BANQUE : pas d'image Images/${c}.png`);
for (const c of fetes) if (!AMIS[c]) avis.push(`FETES : « ${c} » n'est pas (encore) dans AMIS`);

// ── l'année prévue, jour après jour ──
const annee = [];
for (let m = 1; m <= 12; m++) {
  const cles = (CALENDRIER[m] || '').trim().split(/\s+/).filter(Boolean);
  if (cles.length !== JOURS[m - 1]) erreurs.push(`${MOIS[m - 1]} : ${cles.length} amis pour ${JOURS[m - 1]} jours`);
  cles.forEach((c, i) => annee.push({ prevu: c, mois: m, jour: i + 1, quand: `${i + 1 === 1 ? '1er' : i + 1} ${MOIS[m - 1]}` }));
}
const paques = PAQUES.map((c, i) => ({ prevu: c, quand: i ? 'lundi de Pâques' : 'dimanche de Pâques' }));
const rang = {};
[...annee, ...paques].forEach((a, i) => {
  if (a.prevu in rang) erreurs.push(`« ${a.prevu} » est prévu deux fois : ${a.quand} et ${rang[a.prevu] < annee.length ? annee[rang[a.prevu]].quand : 'Pâques'}`);
  rang[a.prevu] = i;
  if (OBJETS[a.prevu] && !dessine(a.prevu)) erreurs.push(`${a.quand} : « ${a.prevu} » est un objet`);
});
for (const a of paques) if (!pret(a.prevu)) erreurs.push(`${a.quand} : « ${a.prevu} » n'est pas prêt (pas de visite à Pâques)`);

// ── les visites, pour les jours dont l'ami n'est pas encore prêt ──
const ecart = (a, b) => { const d = Math.abs(a - b); return Math.min(d, annee.length - d); };
const visiteurs = Object.keys(AMIS).filter(c => pret(c) && !fetes.has(c) && !PAQUES.includes(c));
// un ami prêt qui n'a pas de jour à lui reçoit une place de départ, pour venir en visite comme les autres (répartis sur l'année)
const depart = { ...rang };
visiteurs.filter(c => !(c in rang)).forEach((c, k, sansJour) => { depart[c] = Math.round((k + .5) * annee.length / sansJour.length) % annee.length; });
const pris = new Set();
annee.forEach((a, i) => {
  a.cle = a.prevu; a.visite = false;
  if (pret(a.prevu)) return;
  let mieux = null, loin = -1;
  for (const c of visiteurs) {
    if (pris.has(c)) continue;
    const d = ecart(i, depart[c]);
    if (d > loin) { loin = d; mieux = c; }
  }
  if (!mieux || loin < LOIN) { erreurs.push(`${a.quand} : « ${a.prevu} » n'est pas prêt, et plus personne ne peut venir en visite d'assez loin`); return; }
  pris.add(mieux); a.cle = mieux; a.visite = true; a.ecart = loin;
});
paques.forEach(a => { a.cle = a.prevu; a.visite = false; });

// ── ce qui ne sert pas ──
const vus = new Set([...annee, ...paques].filter(a => !a.visite).map(a => a.cle));
for (const c of Object.keys(DESSINS)) if (!AMIS[c]) avis.push(`le dessin « ${c} » n'a pas de ligne dans AMIS`);
for (const c of Object.keys(AMIS)) if (!vus.has(c)) avis.push(`« ${c} » n'a pas de jour à lui${pris.has(c) ? ' (il vient en visite)' : ''}`);
if (fs.existsSync(path.join(IMAGES, 'amis'))) for (const f of fs.readdirSync(path.join(IMAGES, 'amis'))) if (!DESSINS[f.replace(/\.png$/, '')]) avis.push(`Images/amis/${f} n'est le dessin de personne`);

module.exports = { annee, paques, erreurs, avis, AMIS, DESSINS, MOIS, IMAGES, image, fichier, dessine, pret };
