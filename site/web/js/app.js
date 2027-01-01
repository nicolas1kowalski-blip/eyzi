// EYZI, VERSION WEB : l'adulte pose une question (au clavier ou à la voix),
// l'enfant répond en regardant ou en touchant une grande case. Même esprit que le monde Parler de l'application Windows.
import { chargerPictos, trouver, trouverCase, urlPicto, chercher } from './pictos.js';
import { reponsesDevinees, estSimple, reglerPrenom, rebonds, jeVeuxDire, rangeeDeBase, mesMotsDeDepart, THEMES, accorder, phraseDe, momentDe } from './devine.js';
import { effet } from './effets.js';
import { classeTon } from './ton.js';
import { creerRegard } from './regard.js';
import { dire, carillon, voixDeFemme, reglerVoix, voixActuelle } from './voix.js';
import * as D from './donnees.js';
import * as IA from './ia.js';
import * as F from './famille.js';
import * as V from './visio.js';
import { versionsVisages, lireVisage } from './visage.js';
import { ecouter, preparer, dicteeNavigateur } from './micro.js';

const $ = (s, r = document) => r.querySelector(s);
const etat = D.lire();
const R = () => etat.reglages;
const acc = (t) => accorder(t, R().genre);
const regard = creerRegard({});
let edition = false;
let vue = null;           // la page affichée (pour la redessiner et la modifier)
let demande = 0;          // la demande à l'IA en cours (une page quittée ignore sa réponse)
const fil = [];           // le fil du jour envoyé à l'IA : les dernières questions et ce que l'enfant a répondu
const dispositions = [];  // les grilles à recalculer quand l'écran change de taille

// ---------------------------------------------------------------- les cases

function emojiEl(c) {
  const e = document.createElement('span');
  e.className = 'emoji';
  e.textContent = c.emoji || '💬';
  return e;
}

async function remplirImage(span, c, question, pris) {
  span.textContent = '';
  span.classList.remove('barre');
  if (c.image) { const im = new Image(); im.alt = ''; im.draggable = false; im.src = c.image; im.onerror = () => { span.textContent = ''; span.append(emojiEl(c)); }; span.append(im); return; }
  if (c.photo) {
    const u = await D.urlPhoto(c.photo);
    if (u) { const im = new Image(); im.className = 'photo'; im.alt = ''; im.src = u; span.append(im); return; }
  }
  let id = typeof c.picto === 'number' ? c.picto : 0;
  let barre = !!c.barre, coin = 0;
  if (!id && c.picto !== 'emoji' && c.texte !== 'Autre chose') {
    const r = trouverCase(c, question, pris);
    id = r.id; coin = r.coin;
    barre = barre || r.barre;
  }
  if (!id) { span.append(emojiEl(c)); return; }
  const im = new Image();
  im.alt = ''; im.decoding = 'async'; im.draggable = false;
  im.onerror = () => { span.textContent = ''; span.classList.remove('barre'); span.append(emojiEl(c)); };
  im.src = urlPicto(id);
  if (coin) {        // la chose qui fait la différence en grand, ce dont on parle en petit (la fraise, et le pot de yaourt)
    const duo = document.createElement('span'), petit = new Image();
    duo.className = 'duo'; petit.className = 'coin'; petit.alt = ''; petit.draggable = false; petit.src = urlPicto(coin);
    petit.onerror = () => petit.remove();
    duo.append(im, petit); span.append(duo);
  } else span.append(im);
  if (barre) span.classList.add('barre');
}

function caseEl(c, { question = '', classe = '', regarde = true, pris } = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'case' + (classe ? ' ' + classe : '') + (c.texte === 'Autre chose' ? ' autre' : '') + (/porte|ajout|portrait/.test(classe) ? '' : classeTon(c.texte));
  if (regarde) b.dataset.regard = '';
  const img = document.createElement('span'); img.className = 'img';
  const mot = document.createElement('span'); mot.className = 'mot'; mot.textContent = acc(c.texte);
  b.append(img, mot);
  remplirImage(img, c, question, pris);
  return b;
}

/** Le nombre de colonnes qui donne les plus grandes cases dans la place disponible. */
function colonnes(n, w, h, max = 8) {
  let mieux = 1, taille = 0;
  for (let c = 1; c <= Math.min(n, max); c++) {
    const r = Math.ceil(n / c);
    const s = Math.min(w / c, (h / r) * 1.15);
    if (s > taille + 0.5) { taille = s; mieux = c; }
  }
  return mieux;
}

function disposer(grille, n, { max = 8, fixe = 0 } = {}) {
  const faire = () => {
    const r = grille.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const c = fixe || colonnes(n, r.width, r.height, max);
    grille.style.gridTemplateColumns = `repeat(${c}, minmax(0, 1fr))`;
    grille.style.gridTemplateRows = `repeat(${Math.ceil(n / c)}, minmax(0, 1fr))`;
  };
  dispositions.push(faire);
  requestAnimationFrame(faire);
}

window.addEventListener('resize', () => dispositions.forEach((f) => f()));

// ---------------------------------------------------------------- les sources modifiables

function sourceListe(s) {
  if (s.genre === 'question') return etat.pages[s.k].cases;
  if (s.genre === 'theme') return etat.themes[s.cle] || THEMES.find((t) => t.cle === s.cle).mots.map((x) => ({ ...x }));
  if (s.genre === 'mesMots') return etat.mesMots || mesMotsDeDepart();
  if (s.genre === 'jeVeux') return etat.jeVeux || jeVeuxDire(R().lieu, new Date().getHours());
  if (s.genre === 'planning') return etat.planning[s.jour][s.moment];
  return [];
}

function sourceEcrire(s, l) {
  if (s.genre === 'question') Object.assign(etat.pages[s.k], { cases: l, modifiee: true });
  else if (s.genre === 'theme') etat.themes[s.cle] = l;
  else if (s.genre === 'mesMots') etat.mesMots = l;
  else if (s.genre === 'jeVeux') etat.jeVeux = l;
  else if (s.genre === 'planning') etat.planning[s.jour][s.moment] = l;
  D.ecrire();
}

function sourceRemettre(s) {
  if (s.genre === 'question') { const p = etat.pages[s.k]; delete p.modifiee; p.cases = limiter(reponsesDevinees(p.q).reponses); p.choix = {}; }
  else if (s.genre === 'theme') delete etat.themes[s.cle];
  else if (s.genre === 'mesMots') etat.mesMots = null;
  else if (s.genre === 'jeVeux') etat.jeVeux = null;
  D.ecrire();
}

// ---------------------------------------------------------------- les écrans

function montrerAccueil() {
  demande++;
  vue = { accueil: true };
  dispositions.length = 0;
  $('#page').hidden = true;
  $('#accueil').hidden = false;
  document.body.classList.toggle('edition', false);
  edition = false;
  appliquerReglages();
  const rec = $('#recentes');
  rec.textContent = '';
  etat.recentes.forEach((q) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'puce'; b.textContent = q;
    b.onclick = () => poserQuestion(q);
    rec.append(b);
  });
  const portes = $('#portes');
  portes.textContent = '';
  const liste = [
    [{ texte: 'Je veux dire…', emoji: '💬', picto: 3345 }, pageJeVeux],
    [{ texte: 'Ma journée', emoji: '☀️', picto: 7022 }, () => pageJournee(0)],
    [{ texte: 'Mes mots', emoji: '⭐', picto: 'emoji' }, () => pageMesMots(0)],
    [{ texte: 'Autre chose', emoji: '💭', picto: 'emoji' }, () => pageThemes()],
  ];
  if (etat.proches.length && V.visioPossible() && !parent()) liste.splice(3, 0, [{ texte: 'Appeler', emoji: '📹', picto: 'emoji' }, pageAppeler]);
  liste.forEach(([c, f]) => { const b = caseEl(c, { classe: 'porte' }); b.onclick = f; portes.append(b); });
  disposer(portes, liste.length, { max: 5 });
  $('#vers-famille').hidden = !parent();
  regard.nouvellePage($('#accueil'));
}

/**
 * Une page de cases. d : { titre, sous, cases, question, source, rangee, colonnesMax, choisir(c), apres }
 * Les cases portent _i, leur place dans la liste d'origine (pour les modifier).
 */
function montrerPage(d) {
  vue = d;
  dispositions.length = 0;
  $('#accueil').hidden = true;
  const page = $('#page');
  page.hidden = false;
  $('#titre').innerHTML = '';
  $('#titre').append(document.createTextNode(d.titre || ''));
  if (d.sous) { const s = document.createElement('span'); s.className = 'sous'; s.textContent = d.sous; $('#titre').append(s); }
  $('#lire').hidden = !d.titre;
  $('#lire').onclick = () => dire(d.titreDit || d.titre);

  const corps = $('#corps');
  corps.textContent = '';
  if (d.corps) d.corps(corps);
  else {
    const g = document.createElement('div');
    g.className = 'grille';
    const cases = d.cases.slice(), pris = new Map();
    cases.forEach((c) => {
      const b = caseEl(c, { question: d.question, pris });
      b.onclick = () => (edition ? modifier(d, c._i) : d.choisir(c, b));
      g.append(b);
    });
    if (edition && d.source) {
      const b = caseEl({ texte: 'Ajouter une case', emoji: '➕', picto: 'emoji' }, { classe: 'ajout', regarde: false });
      b.onclick = () => modifier(d, -1);
      g.append(b);
    }
    corps.append(g);
    disposer(g, g.children.length, { max: d.colonnesMax || 8 });
  }

  const rangee = $('#rangee');
  rangee.textContent = '';
  rangee.className = 'rangee' + (d.rangeeClasse ? ' ' + d.rangeeClasse : '');
  const ligne = d.rangee || [];
  ligne.forEach((c) => {
    const b = caseEl(c, { question: d.question });
    b.onclick = () => { if (!edition) (c.action ? c.action(b) : choisirBase(c, d, b)); };
    rangee.append(b);
  });
  rangee.style.gridTemplateColumns = `repeat(${d.rangeeColonnes || Math.max(1, ligne.length)}, minmax(0, 1fr))`;
  rangee.hidden = !ligne.length;

  ligneAdulte(d);
  if (d.apres) d.apres();
  if (d.lireAvant) {
    page.querySelectorAll('[data-regard]').forEach((el) => el.classList.add('endormi'));
    dire(d.lireAvant).then(() => regard.nouvellePage(page));
  } else if (d.enPlace) { d.enPlace = false; regard.reprendre(); } // les mêmes cases, déjà vues : pas de nouveau temps de découverte
  else regard.nouvellePage(page);
}

function bouton(texte, f, actif = false) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = texte; b.onclick = f;
  if (actif) b.className = 'actif';
  return b;
}

function ligneAdulte(d) {
  const l = $('#ligne-adulte');
  l.textContent = '';
  if (!d.sansRetour) l.append(bouton('← Parle-moi', montrerAccueil));
  if (d.titre) l.append(bouton('🎤 Nouvelle question', demarrerEcoute)); // sans repasser par l'accueil
  if (d.source && d.source.genre === 'question' && etat.pages[d.source.k]?.mieux) d.boutons = [["✨ Les cases de l'IA sont arrivées", () => redemander(d.source.k)]];
  (d.boutons || []).forEach(([t, f]) => l.append(bouton(t, f)));
  if (d.source && d.source.genre === 'question' && !iaPrete()) l.append(bouton(pourquoiSansIa(), allumerIa, true));
  const espace = document.createElement('span'); espace.className = 'espace'; l.append(espace);
  if (d.source) {
    if (edition) l.append(bouton('↺ Cases de départ', () => { if (confirm('Remettre les cases de départ sur cette page ?')) { sourceRemettre(d.source); d.redessiner(); } }));
    l.append(bouton(edition ? '✓ Terminé' : '✏️ Modifier', () => {
      edition = !edition;
      document.body.classList.toggle('edition', edition);
      appliquerReglages();
      d.redessiner();
    }, edition));
  }
}

function choisirBase(c, d, b) {
  b.classList.add('choisie');
  if (d.question && d.cases) noterFil(d.question, d.type, d.cases, c.texte === 'Pas ça' ? '' : c.texte, c.texte === 'Pas ça' ? 'pasca' : '');
  if (c.texte === 'Pas ça') { dire(acc(c.phrase)); pageThemes('Pas ça : je veux dire autre chose'); return; }
  pageReponse(c, d.question, d);
}

function limiter(l) {
  const n = Math.max(2, Math.min(8, R().cases | 0 || 6));
  if (l.length <= n) return l;
  const autre = l.find((c) => c.texte === 'Autre chose');
  const reste = l.filter((c) => c !== autre).slice(0, autre ? n - 1 : n);
  return autre ? [...reste, autre] : reste;
}

function avecPlace(l) { return l.map((c, i) => ({ ...c, _i: i })); }

function baseSans(cases) {
  if (!R().rangee) return [];
  const deja = new Set(cases.map((c) => (c.texte || '').toLowerCase()));
  return rangeeDeBase().filter((c) => !deja.has(c.texte.toLowerCase()));
}

// ---------- La question de l'adulte
// Une question déjà posée redonne la même page (l'enfant retrouve ses cases au même endroit,
// et l'IA n'est pas redemandée). Une nouvelle question part à l'IA si la famille l'a activée ;
// sinon, ou si l'IA ne répond pas, Eyzi devine les réponses lui-même.
async function poserQuestion(q) {
  q = String(q || '').trim();
  if (q.length < 2) return;
  q = q[0].toUpperCase() + q.slice(1);
  if (appel && appel.question) { $('#question').value = ''; appel.question(q); return; } // pendant un appel, les cases viennent à côté de l'image
  D.retenirQuestion(q);
  const k = D.cleQuestion(q);
  $('#question').value = '';
  const p = etat.pages[k];
  const vierge = !p || p.enCours || (!p.modifiee && !Object.keys(p.choix || {}).length); // ni choix de l'enfant, ni case arrangée par l'adulte : on peut la refaire
  if (p && vierge && p.mieux) { p.cases = p.mieux; p.ia = true; delete p.mieux; }  // l'IA avait répondu trop tard la dernière fois
  // Oui ou non, « A ou B » : Eyzi sait faire, tout de suite et sans compter une question.
  // « Toujours l'IA » (pour montrer Eyzi) : elle répond à tout, et on l'attend.
  const forcer = R().iaToujours && iaPrete(), simple = !forcer && estSimple(q);
  if (!p || p.enCours || (forcer && !p.ia && !p.modifiee) || (vierge && !p.ia)) {
    if (!simple && iaPrete()) { questionEnDirect(q, k, vierge ? null : p, forcer); return; }
    const d = avecHabitudes(q, reponsesDevinees(q));
    etat.pages[k] = { q, type: d.type, cases: limiter(d.reponses), choix: {} };
  }
  etat.pages[k].vu = Date.now();
  D.ecrire();
  pageQuestion(k, true);
}

// ---------- Ce que la tablette sait de l'enfant
const motsCles = (t) => D.cleQuestion(t).split(' ').filter((m) => m.length > 2 && !/^(que|qui|quoi|est|les|des|une|tes|ton|sur|pour|avec|dans|veux|aimes|fait|faire|comment)$/.test(m));

/** Les habitudes apprises (question → réponse) qui ressemblent à cette question, les plus proches d'abord. */
function habitudesPour(q, max = 8) {
  const m = new Set(motsCles(q));
  if (!m.size || !etat.profil) return [];
  return (etat.profil.habitudes || []).map((h) => ({ h, n: motsCles(h.q).filter((x) => m.has(x)).length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n || (b.h.n || 1) - (a.h.n || 1)).slice(0, max).map((x) => x.h);
}

/** Sans l'IA : ce que l'enfant répond d'habitude à une question proche passe devant les réponses devinées. */
function avecHabitudes(q, d) {
  if (d.type === 'fermee' || d.type === 'choix') return d; // « du jus ou de l'eau ? » : les réponses sont dans la question
  const deja = new Set(d.reponses.map((c) => c.texte.toLowerCase()));
  const plus = habitudesPour(q, 3).map((h) => h.r).filter((t, i, l) => t && !deja.has(t.toLowerCase()) && l.indexOf(t) === i);
  return { ...d, reponses: [...plus.map((texte) => ({ texte })), ...d.reponses] };
}

/** Les mots de la maison, annoncés à l'écoute pour qu'elle les reconnaisse mieux. */
function motsMaison() {
  const p = etat.profil || {};
  const propres = (p.profil || '').match(/\p{Lu}[\p{L}'-]{2,}/gu) || [];
  return [...new Set([R().prenom, ...propres, ...(p.habitudes || []).map((h) => h.r), ...(p.mots || []).map((m) => m.mot), ...(etat.mesMots || []).map((c) => c.texte)].filter(Boolean))];
}

// ---------- ✨ L'IA
const TEXTE_IA = 2; // à augmenter quand ce qui est envoyé change : l'accord est redemandé
function moisCourant() { return new Date().toISOString().slice(0, 7); }

/** La clé Claude de la famille : celle mise ici, sinon celle de la tablette. '' : les questions offertes par Eyzi. */
const cleClaude = () => R().cleClaude || (etat.profil && etat.profil.claude) || '';

/** L'IA peut-elle répondre ? (activée, licence valide, réseau, et le quota du mois pas encore atteint) */
function iaPrete() {
  const r = R();
  return !!(r.ia && r.iaTexte === TEXTE_IA && r.licenceOk && r.licence && r.machine && navigator.onLine !== false && (cleClaude() || r.iaPlein !== moisCourant()));
}

/** Pourquoi les cases sont seulement devinées : dit à l'adulte, sur la page même. */
function pourquoiSansIa() {
  const r = R();
  if (navigator.onLine === false) return '⚠ Pas de réseau : cases devinées';
  if (!r.licenceOk || !r.licence) return '🔑 Sans IA : il faut une licence';
  if (!(r.ia && r.iaTexte === TEXTE_IA)) return '⚠ IA éteinte : l’allumer';
  return '⚠ Questions du mois utilisées';
}
/** Un appui, et on arrive au bon endroit : demander sa licence, donner son accord, ou mettre sa clé. */
function allumerIa() {
  const r = R();
  if (navigator.onLine === false) { note("Il faut Internet pour l'IA."); return; }
  if (r.licenceOk && r.licence && r.iaModule && !(r.ia && r.iaTexte === TEXTE_IA)) { ouvrirAccordIa(); return; }
  if (r.licenceOk) ouvrirReglages('ia'); else ouvrirBienvenue();
}

const LIEUX = { maison: 'à la maison', ecole: "à l'école", dehors: 'dehors', voiture: 'en voiture' };
const MOMENTS_DITS = { matin: 'le matin', midi: 'midi', 'apres-midi': "l'après-midi", soir: 'le soir' };

function corpsIa(q) {
  const r = R();
  const maintenant = new Date();
  const h = maintenant.getHours();
  // ce que l'enfant choisit le plus, toutes questions confondues
  const compte = {};
  Object.values(etat.pages).forEach((p) => Object.entries(p.choix || {}).forEach(([t, n]) => { compte[t] = (compte[t] || 0) + n; }));
  const p = etat.profil || {};
  const preferees = [...new Set([...Object.entries(compte).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => t), ...(p.preferees || [])])].slice(0, 15);
  const aujourdhui = maintenant.toDateString();
  const historique = fil.filter((f) => new Date(f.quand).toDateString() === aujourdhui).slice(-12)
    .map((f) => ({ qui: f.qui, t: f.t, q: f.q, p: f.p, r: f.r, ecart: f.ecart || '', il: Math.round((Date.now() - f.quand) / 60000) }));
  return {
    key: r.licence, machine: r.machine, question: q,
    ...(cleClaude() ? { cleClaude: cleClaude() } : {}),
    ...(r.prenom ? { child: r.prenom } : {}),
    ...(+r.age ? { age: +r.age } : {}),
    ...(p.profil ? { profil: p.profil } : {}),
    ...(p.mots && p.mots.length ? { vocab: p.mots.slice(0, 120) } : {}),
    habitudes: habitudesPour(q),
    heure: h, moment: MOMENTS_DITS[momentDe(h)], lieu: LIEUX[r.lieu] || '',
    jour: maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
    preferees, historique,
  };
}

function noterReste(reste, quota) {
  const r = R();
  if (typeof reste !== 'number') return;
  Object.assign(r, { iaReste: reste, iaQuota: quota || r.iaQuota, iaMois: moisCourant() });
  D.ecrire();
  appliquerReglages();
}

/** encore : si l'adulte a demandé l'IA, une panne de réseau ne suffit pas à renoncer (trois essais, tant qu'il attend). */
async function demanderIa(corps, quandCase, encore = null) {
  for (let essai = 1; ; essai++) {
    try { return await IA.demander(corps, quandCase); } catch (e) {
      if (!encore || essai >= 3 || e.quota || (e.statut && e.statut < 500) || !encore()) throw e;
      await new Promise((ok) => setTimeout(ok, 700));
    }
  }
}

const PREMIERE_MAX = 4000;  // sans aucune case de l'IA au bout de ce temps, Eyzi met les siennes
const SUITE_MAX = 2500;     // et si elle s'arrête en route, il complète
const AUTRE_CHOSE = { texte: 'Autre chose', mot: '', emoji: '💭' };
let derniereMesure = null;

/**
 * Une question ouverte : la page s'affiche tout de suite, et chaque case apparaît à sa place définitive dès que l'IA l'a
 * écrite. Rien de ce qui est affiché ne bouge ni ne change ensuite. Si le réseau est mauvais, l'enfant n'attend pas :
 * Eyzi complète avec ses propres cases, et celles de l'IA, si elles arrivent plus tard, sont proposées à l'adulte.
 * forcer : l'adulte veut l'IA (démonstration, « D'autres cases »). On l'attend, on redemande si le réseau lâche, et un
 * bouton permet de ne plus attendre.
 */
function questionEnDirect(q, k, avant = null, forcer = false) {
  const moi = ++demande, debut = performance.now(), n = Math.max(2, Math.min(8, R().cases | 0 || 6));
  const secours = avant ? { type: avant.type, reponses: avant.cases } : avecHabitudes(q, reponsesDevinees(q));
  const p = etat.pages[k] = { q, type: secours.type, cases: [], choix: (avant && avant.choix) || {}, enCours: true, vu: Date.now() };
  const lecture = R().lireQuestion ? dire(q) : Promise.resolve();
  // « Oui » et « Non » restent en grand quand la question les appelle ; les autres mots de la rangée ne se répètent pas
  const deja = new Set([...(R().rangee ? rangeeDeBase().map((c) => c.texte.toLowerCase()).filter((t) => t !== 'oui' && t !== 'non') : []), 'autre chose']);
  const montrees = [];
  let grille = null, parIa = 0, garde = 0, fini = false, premiere = 0;

  const surPage = () => moi === demande && vue === d;
  const choisir = (c, b) => {
    b.classList.add('choisie');
    if (c.texte === 'Autre chose') { noterFil(q, p.type, montrees, '', 'autre'); pageThemes(); return; }
    p.choix[c.texte] = (p.choix[c.texte] || 0) + 1;
    noterFil(q, p.type, montrees, c.texte);
    pageReponse(c, q, { redessiner: () => (p.enCours ? montrerPage(d) : pageQuestion(k)) });
  };
  const pris = new Map();
  const bouton1 = (c) => {
    const b = caseEl(c, { question: q, pris });
    b.onclick = () => choisir(c, b);
    // avec les yeux, une case qui apparaît sous le regard ne se choisit pas aussitôt
    if (R().mode === 'regard') { b.classList.add('endormi'); lecture.then(() => setTimeout(() => { b.classList.remove('endormi'); regard.reprendre(); }, Math.min(1200, R().decouverte))); }
    return b;
  };
  const placer = (c) => {
    const t = (c.texte || '').toLowerCase();
    if (!t || deja.has(t) || montrees.length >= n - 1) return false;
    deja.add(t); montrees.push(c);
    if (surPage() && grille) grille.children[montrees.length - 1].replaceWith(bouton1(c));
    return true;
  };
  const finir = () => {
    if (fini) return;
    fini = true; clearTimeout(garde);
    // l'IA a répondu : on ne complète pas avec des cases devinées, qui feraient doublon ou diraient autre chose
    if (parIa < (p.type === 'ouverte' ? 3 : 2)) secours.reponses.forEach(placer);
    Object.assign(p, { cases: [...montrees, AUTRE_CHOSE], ...(parIa ? { ia: true } : {}) });
    delete p.enCours;
    D.ecrire();
    if (surPage()) pageQuestion(k, false, true); // la même page, aux mêmes places, maintenant modifiable
  };

  const d = {
    titre: q, question: q, type: p.type, cases: montrees, rangee: baseSans([]),
    boutons: forcer ? [['⏭ Ne plus attendre l’IA', () => finir()]] : [],
    corps(el2) {
      grille = el('div', { class: 'grille' });
      for (let i = 0; i < n - 1; i++) grille.append(montrees[i] ? bouton1(montrees[i]) : el('div', { class: 'place' }));
      grille.append(bouton1(AUTRE_CHOSE));
      el2.append(grille);
      disposer(grille, n, { max: 8 });
    },
    redessiner: () => montrerPage(d),
  };
  montrerPage(d);
  if (!forcer) garde = setTimeout(finir, PREMIERE_MAX);

  demanderIa(corpsIa(q), (c, sortie) => {
    if (fini) return;
    if (sortie.type) p.type = d.type = sortie.type;
    if (!premiere) premiere = performance.now() - debut;
    if (placer(c)) parIa++;
    clearTimeout(garde);
    garde = setTimeout(finir, forcer ? 12000 : SUITE_MAX);
  }, forcer && (() => !fini)).then((r) => {
    noterReste(r.reste, r.quota);
    derniereMesure = { premiere: premiere || performance.now() - debut, tout: performance.now() - debut, ms: r.ms };
    if (!fini) { finir(); return; }
    if (parIa) return;
    // trop tard pour l'écran : gardées pour la prochaine fois, ou tout de suite si l'adulte le demande
    p.mieux = limiter([...r.reponses.filter((c) => c.texte !== 'Autre chose'), AUTRE_CHOSE]);
    D.ecrire();
    if (vue && vue.source && vue.source.k === k) ligneAdulte(vue);
  }).catch((e) => {
    if (e.quota) Object.assign(R(), { iaPlein: moisCourant(), iaReste: 0, iaMois: moisCourant() });
    if (e.statut === 403) R().licenceOk = false;
    D.ecrire(); appliquerReglages();
    const afficher = moi === demande && !parIa;
    finir();
    if (afficher) note(e.quota ? `${e.message} En attendant, Eyzi devine les réponses.` : 'Réponses devinées : ' + (e.message || "l'IA n'a pas répondu."));
  });
}

/** Où est passé le temps de la dernière question : pour savoir si c'est l'IA ou le réseau qui traîne. */
function mesureDite() {
  const m = derniereMesure, sec = (ms) => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
  const serveur = m.ms ? (m.ms.avant || 0) + (m.ms.premier || 0) : 0;
  return `Dernière question : première case en ${sec(m.premiere)}` + (serveur ? `, dont ${sec(serveur)} pour l'IA et ${sec(Math.max(0, m.premiere - serveur))} de réseau.` : '.');
}

/** L'adulte redemande des cases à l'IA pour une question déjà posée (les choix de l'enfant restent). */
function redemander(k) {
  const p = etat.pages[k];
  if (p.mieux) { p.cases = p.mieux; p.ia = true; delete p.mieux; D.ecrire(); pageQuestion(k); return; }
  if (!confirm("Demander d'autres cases à l'IA ? Les cases de cette page seront remplacées (cela compte une question du mois).")) return;
  questionEnDirect(p.q, k, p, true);
}

/** Les cases d'une question, sans changer d'écran (pendant un appel). */
async function casesPour(q) {
  const k = D.cleQuestion(q);
  const forcer = R().iaToujours && iaPrete();
  if (!etat.pages[k] || etat.pages[k].enCours || (forcer && !etat.pages[k].ia)) {
    const recues = [];
    let type = '';
    if ((forcer || !estSimple(q)) && iaPrete()) {
      // quatre secondes au plus (sauf « Toujours l'IA »), puis on prend ce qui est arrivé
      const ia = demanderIa(corpsIa(q), (c, s) => { recues.push(c); type = s.type; }, forcer && (() => true)).then((r) => noterReste(r.reste, r.quota)).catch((e) => console.warn('IA :', e.message));
      await Promise.race([ia, new Promise((ok) => setTimeout(ok, forcer ? 40000 : PREMIERE_MAX))]);
    }
    const devinees = avecHabitudes(q, reponsesDevinees(q)), vus = new Set(['autre chose']);
    const cases = [...recues, ...(recues.length >= 3 ? [] : devinees.reponses)].filter((c) => { const t = c.texte.toLowerCase(); return !vus.has(t) && vus.add(t); });
    etat.pages[k] = { q, type: type || devinees.type, cases: limiter([...cases, AUTRE_CHOSE]), choix: {}, ...(recues.length ? { ia: true } : {}) };
    D.ecrire();
  }
  return etat.pages[k];
}

/** Le fil du jour : ce que l'adulte a demandé et ce que l'enfant a répondu (gardé en mémoire, pas enregistré). */
function noterFil(question, type, cases, reponse, ecart = '') {
  if (!question) return;
  fil.push({ qui: 'adulte', t: type || '', q: question, p: cases.map((c) => c.texte).slice(0, 8), r: reponse || '', ecart, quand: Date.now() });
  if (fil.length > 30) fil.shift();
}

function pageQuestion(k, premiere = false, enPlace = false) {
  const p = etat.pages[k];
  // ce que l'enfant choisit le plus pour cette question vient en premier ; « Autre chose » reste à la fin
  const cases = avecPlace(p.cases).map((c, ordre) => ({ c, ordre }))
    .sort((a, b) => (a.c.texte === 'Autre chose') - (b.c.texte === 'Autre chose') || ((p.choix[b.c.texte] || 0) - (p.choix[a.c.texte] || 0)) || a.ordre - b.ordre)
    .map((x) => x.c);
  const d = {
    titre: p.q, question: p.q, cases,
    source: { genre: 'question', k },
    rangee: baseSans(enPlace ? [] : cases), // la page que l'enfant regarde déjà ne bouge pas
    lireAvant: premiere && R().lireQuestion ? p.q : '',
    type: p.type,
    boutons: p.mieux ? [["✨ Les cases de l'IA sont arrivées", () => redemander(k)]] : iaPrete() ? [["✨ D'autres cases", () => redemander(k)]] : [],
    enPlace,
    choisir(c, b) {
      b.classList.add('choisie');
      if (c.texte === 'Autre chose') { noterFil(p.q, p.type, cases, '', 'autre'); pageThemes(); return; }
      p.choix[c.texte] = (p.choix[c.texte] || 0) + 1;
      D.ecrire();
      noterFil(p.q, p.type, cases, c.texte);
      pageReponse(c, p.q, d);
    },
    redessiner: () => pageQuestion(k),
  };
  montrerPage(d);
}

// ---------- La réponse de l'enfant, en grand, dite à voix haute
function pageReponse(c, question, retour) {
  const phrase = acc(phraseDe(c, question));
  const d = {
    titre: question || '', sous: question ? '' : '', titreDit: question,
    corps(el) {
      const g = document.createElement('div');
      g.className = 'reponse-grande';
      const b = caseEl(c, { question, regarde: false });  // au doigt seulement : le regard ne la répète pas en boucle
      b.onclick = () => dire(phrase);
      const p = document.createElement('p'); p.className = 'phrase'; p.textContent = phrase;
      g.append(b, p);
      el.append(g);
    },
    rangee: rebonds().map((r) => ({ ...r, action: () => pageReponse(r, question, retour) })),
    rangeeClasse: 'rebonds',
    rangeeColonnes: 3,
    boutons: retour && retour.redessiner ? [['↩ Les cases', () => retour.redessiner()]] : [],
    apres: () => dire(phrase),
  };
  montrerPage(d);
}

// ---------- Les thèmes (« Autre chose », « Pas ça »)
function pageThemes(titre = 'Autre chose') {
  const d = {
    titre,
    cases: THEMES.map((t) => ({ texte: t.nom, mot: t.mot, emoji: t.emoji, cle: t.cle })),
    colonnesMax: 6,
    choisir: (c) => pageTheme(c.cle, 0),
    redessiner: () => pageThemes(titre),
  };
  montrerPage(d);
}

const parPage = () => (innerWidth < 600 ? 6 : 12);

function pagePaginee({ titre, liste, debut, source, choisir, redessiner, retour }) {
  const n = parPage();
  const tous = avecPlace(liste);
  const cases = edition ? tous : tous.slice(debut, debut + n);
  const rangee = [];
  if (!edition && debut > 0) rangee.push({ texte: 'Avant', emoji: '◀️', picto: 'emoji', action: () => redessiner(Math.max(0, debut - n)) });
  if (retour) rangee.push(retour);
  if (!edition && debut + n < tous.length) rangee.push({ texte: 'Suite', emoji: '▶️', picto: 'emoji', action: () => redessiner(debut + n) });
  montrerPage({ titre, cases, source, rangee, choisir, redessiner: () => redessiner(debut), sous: !edition && tous.length > n ? `${Math.floor(debut / n) + 1} / ${Math.ceil(tous.length / n)}` : '' });
}

function pageTheme(cle, debut = 0) {
  const t = THEMES.find((x) => x.cle === cle);
  const source = { genre: 'theme', cle };
  pagePaginee({
    titre: t.nom, liste: sourceListe(source), debut, source,
    retour: { texte: 'Les thèmes', emoji: '↩️', picto: 'emoji', action: () => pageThemes() },
    choisir: (c, b) => { b.classList.add('choisie'); pageReponse(c, '', { redessiner: () => pageTheme(cle, debut) }); },
    redessiner: (x) => pageTheme(cle, x),
  });
}

function pageMesMots(debut = 0) {
  const source = { genre: 'mesMots' };
  pagePaginee({
    titre: 'Mes mots', liste: sourceListe(source), debut, source,
    choisir: (c, b) => { b.classList.add('choisie'); pageReponse(c, '', { redessiner: () => pageMesMots(debut) }); },
    redessiner: (x) => pageMesMots(x),
  });
}

function pageJeVeux() {
  carillon();
  const source = { genre: 'jeVeux' };
  const d = {
    titre: 'Je veux dire…', cases: avecPlace(sourceListe(source)), source,
    choisir(c, b) {
      b.classList.add('choisie');
      if (c.texte === 'Autre chose') { pageThemes(); return; }
      pageReponse(c, '', { redessiner: () => pageJeVeux() });
    },
    redessiner: () => pageJeVeux(),
  };
  montrerPage(d);
}

// ---------- Ma journée
function pageJournee(decalage = 0) {
  const now = new Date();
  const j = (now.getDay() + 6 + decalage) % 7;
  const jour = D.JOURS[j];
  const plan = etat.planning[jour] || {};
  const actuel = decalage === 0 ? momentDe(now.getHours()) : '';
  const vide = D.MOMENTS.every((m) => !(plan[m.cle] || []).length);
  const d = {
    titre: (decalage === 0 ? "Aujourd'hui, " : 'Demain, ') + jour,
    corps(el) {
      if (vide) {
        const p = document.createElement('p'); p.className = 'vide-adulte';
        p.textContent = `Rien de prévu ${decalage === 0 ? "aujourd'hui" : 'demain'} pour l'instant. L'adulte remplit la semaine avec 📅 Planning, sur l'écran Parle-moi.`;
        el.append(p); return;
      }
      const box = document.createElement('div'); box.className = 'journee';
      const portrait = innerHeight > innerWidth;
      box.style.gridTemplateColumns = portrait ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))';
      D.MOMENTS.forEach((m) => {
        const bloc = document.createElement('div'); bloc.className = 'moment' + (m.cle === actuel ? ' maintenant' : '');
        const h = document.createElement('h3'); h.textContent = `${m.emoji} ${m.nom}`;
        const g = document.createElement('div'); g.className = 'grille';
        const l = plan[m.cle] || [];
        l.forEach((c) => {
          const b = caseEl(c);
          const dit = `${decalage === 0 ? m.dire : m.demain}, ${acc(c.phrase || c.texte).replace(/^./, (x) => x.toLowerCase())}`;
          b.onclick = () => { bloc.parentElement.querySelectorAll('.choisie').forEach((x) => x.classList.remove('choisie')); b.classList.add('choisie'); dire(dit); };
          g.append(b);
        });
        bloc.append(h, g); box.append(bloc);
        if (l.length) disposer(g, l.length, { max: portrait ? 2 : 1 });
      });
      el.append(box);
    },
    rangee: [decalage === 0
      ? { texte: 'Demain', emoji: '➡️', picto: 'emoji', action: () => pageJournee(1) }
      : { texte: "Aujourd'hui", emoji: '⬅️', picto: 'emoji', action: () => pageJournee(0) }],
    boutons: [['📅 Planning', () => ouvrirPlanning(j)]],
    redessiner: () => pageJournee(decalage),
  };
  montrerPage(d);
}

// ---------------------------------------------------------------- 📹 les appels vidéo
/** Cet appareil est celui d'un parent (choisi dans l'accès famille), pas celui de l'enfant. */
function parent() { return F.appareil().role === 'parent'; }
const contacts = new Map(); // id du proche → son contact (présence, appel)
let ligne = null, appel = null;

/** Ouvre la ligne pour chaque proche enregistré : c'est ce qui permet de recevoir leurs appels. */
function ouvrirLaLigne() {
  if (parent()) return;      // le téléphone d'un parent n'est pas celui de l'enfant : il ne sonne pas quand Mamie appelle l'enfant
  if (!V.visioPossible()) return;
  ligne = ligne || new V.Ligne();
  if (!motsAppel) chargerMotsAppel();
  prendreVisages();
  etat.proches.forEach((p) => {
    if (contacts.has(p.id)) return;
    contacts.set(p.id, new V.Contact(ligne, p.secret, 'enfant', {
      relais: async () => (await IA.serveursVisio(R().licence, R().machine)) || V.STUN,
      quandPresence: () => { if (vue && vue.appeler) marquerPresents(); },
      quandVisage: () => prendreVisages(true),
      quandTelephones: (n) => { const x = $('#attente-mot'); if (x && appel && appel.p === p) x.textContent = n ? `Le téléphone de ${p.nom} sonne, même en veille.` : `Pour l'adulte : ${p.nom} doit ouvrir son lien. Pour que son téléphone sonne tout seul la prochaine fois, il suffit d'y toucher « Faire sonner ce téléphone ».`; },
      quandEtat: (e, raison, detail) => suivreAppel(p, e, raison, detail),
      quandFlux: (f) => { if (appel && appel.eux) { appel.flux = f; jouer(appel.eux, f); } },
      quandMot: (m) => { if (m && m.t === 'question' && appel && appel.question) appel.question(String(m.q || '').slice(0, 200)); else if (m && m.t === 'surprise' && appel && appel.surprise) appel.surprise(String(m.q || '').slice(0, 60)); },
    }));
  });
}
/** 📷 Le visage que chaque proche a mis depuis son lien prend la place du bonhomme jaune (la dernière photo posée est la bonne). */
let visagesVus = 0, visagesEnCours = false;
async function prendreVisages(tout_de_suite = false) {
  if (parent() || visagesEnCours || !etat.proches.length || navigator.onLine === false || (!tout_de_suite && Date.now() - visagesVus < 30 * 60000)) return;
  visagesEnCours = true; visagesVus = Date.now();
  try {
    const la = await versionsVisages(etat.proches.map((p) => p.secret)); let change = false;
    for (const p of etat.proches) {
      const v = la.find((x) => x.secret === p.secret)?.v || '';
      if (v === (/^pp:/.test(p.visage || '') ? '' : p.visage || '')) continue;
      if (v) { const x = await lireVisage(p.secret); if (!x.photo) continue; p.photo = await D.garderPhoto(await (await fetch(x.photo)).blob()); p.visage = x.v; } else { p.photo = ''; p.visage = ''; }
      change = true;
    }
    if (etat.lien && etat.proches.some((p) => !p.photo || /^pp:/.test(p.visage || ''))) change = await visagesDuPasseport().catch((e) => { console.warn('passeport :', e.message); return false; }) || change;
    if (change) { D.ecrire(); if ($('#feuille').hidden && vue) { if (vue.accueil) montrerAccueil(); else if (vue.appeler) pageAppeler(); } }
  } catch (e) { console.warn('visages :', e.message); } finally { visagesEnCours = false; }
}
/** Un proche qui n'a pas mis sa photo prend celle de sa fiche du passeport : c'est la même personne (js/gens.js). */
async function visagesDuPasseport() {
  const [P, G] = await Promise.all([import('./passeport.js'), import('./gens.js')]), fiches = await P.lireTout(etat.lien), liens = G.relier(etat.proches, fiches); let change = false;
  for (const p of etat.proches) {
    const ancienne = /^pp:/.test(p.visage || ''); if (p.photo && !ancienne) continue;
    const f = liens.get(p.id), v = f && f.photo && f.rub !== 'cache' ? `pp:${f.id}_${f.maj}` : ''; if (v === (p.visage || '')) continue;
    p.photo = v ? await D.garderPhoto(new Blob([f.photo], { type: 'image/jpeg' })) : ''; p.visage = v; change = true;
  }
  return change;
}
addEventListener('online', () => ligne && ligne.reveiller());
document.addEventListener('visibilitychange', () => { if (!document.hidden && ligne) { ligne.reveiller(); prendreVisages(); } });

/** Un son ou une image qui arrive ; certains navigateurs veulent d'abord un appui de l'adulte. */
function jouer(video, flux) {
  if (video.srcObject !== flux) video.srcObject = flux;
  video.play().catch(() => { if (appel && appel.toucher) appel.toucher.hidden = false; });
}

/** Un proche arrive ou s'en va : sa case le dit, sans redessiner la page (l'enfant est peut-être en train de la regarder). */
function marquerPresents() { document.querySelectorAll('#corps .case').forEach((b, i) => b.classList.toggle('present', !!contacts.get(etat.proches[i]?.id)?.present)); }

function pageAppeler() {
  montrerPage({
    titre: 'Qui veux-tu appeler ?', appeler: true,
    cases: avecPlace(etat.proches.map((p) => ({ texte: p.nom, photo: p.photo, emoji: '🙂', picto: p.photo ? undefined : 'emoji', proche: p }))),
    colonnesMax: 4,
    choisir(c, b) { b.classList.add('choisie'); dire(`J'appelle ${c.proche.nom}.`); contacts.get(c.proche.id)?.appeler(); },
    boutons: [['👪 Les proches', () => ouvrirReglages('proches')]],
    redessiner: pageAppeler,
    apres: marquerPresents,
  });
}

/** Ce que fait l'écran quand l'état d'un appel change. */
function suivreAppel(p, e, raison, detail = '') {
  const c = contacts.get(p.id);
  if (e === 'libre') {
    if (!appel || appel.p !== p) return;
    clearInterval(appel.sonnerie);
    const dit = V.raisonDite(raison, p.nom);
    appel = null;
    pageAppeler();
    if (dit) note(dit + (['impossible', 'silence', 'coupe'].includes(raison) && detail ? ` (${detail})` : ''));
    return;
  }
  if (appel && appel.p !== p) { c.refuser(); return; }   // déjà avec quelqu'un d'autre
  if (!appel) { appel = { p, c }; if (ecoute) { ecoute.annule = true; ecoute.arreter(false); } }
  if (e === 'sonne') pageSonne(p, c);
  else if (e === 'appelle' || e === 'connecte') pageAttente(p, c, e);
  else if (e === 'en-ligne' && !appel.eux) pageAppel(p, c);
  else if (appel.eux) appel.eux.parentElement.classList.toggle('coupe', e === 'coupe');
}

const portrait = (p) => { const b = caseEl({ texte: p.nom, photo: p.photo, emoji: '🙂', picto: p.photo ? undefined : 'emoji' }, { regarde: false, classe: 'portrait' }); b.tabIndex = -1; return b; };

function pageSonne(p, c) {
  $('#feuille').hidden = true; edition = false; document.body.classList.remove('edition'); appliquerReglages();
  const oui = caseEl({ texte: 'Je réponds', emoji: '📹', picto: 'emoji' }, { classe: 'oui' }), non = caseEl({ texte: 'Pas maintenant', emoji: '🙅', picto: 'emoji' });
  oui.onclick = () => { clearInterval(appel?.sonnerie); oui.classList.add('choisie'); c.accepter(); };
  non.onclick = () => { non.classList.add('choisie'); dire('Pas maintenant.'); c.refuser(); };
  const g = el('div', { class: 'sonne' }, portrait(p), oui, non);
  montrerPage({ titre: `${p.nom} t'appelle !`, sansRetour: true, corps(x) { x.append(g); }, redessiner() {} });
  dire(`${p.nom} t'appelle !`);
  clearInterval(appel.sonnerie);
  appel.sonnerie = setInterval(carillon, 3500);
}

function pageAttente(p, c, e) {
  clearInterval(appel.sonnerie);
  montrerPage({
    titre: e === 'appelle' ? `J'appelle ${p.nom}…` : `${p.nom} arrive…`, sansRetour: true,
    corps(x) {
      x.append(el('div', { class: 'attente-appel' }, portrait(p),
        el('p', { class: 'vide-adulte', id: 'attente-mot', textContent: e === 'connecte' ? 'Les deux appareils se cherchent.' : c.present ? 'Ça sonne chez ' + p.nom + '.' : `Pour l'adulte : ${p.nom} doit avoir ouvert son lien. Envoyez-lui un message, l'appel continue de sonner une minute et demie.` })));
    },
    boutons: [['✕ Arrêter', () => c.raccrocher()], ...(e === 'appelle' && !c.present ? [['✉️ Renvoyer le lien', () => partagerLien(p)]] : [])],
    redessiner() {},
  });
}

// Ce que l'enfant peut dire de lui-même pendant l'appel : une liste partagée avec l'application Windows.
let motsAppel = null;
const chargerMotsAppel = () => fetch(new URL('../data/appel-mots.json', import.meta.url)).then((r) => r.json()).then((d) => { motsAppel = d.pages; }).catch(() => {});
const M_APPEL = [{ texte: 'Coucou !', mot: 'bonjour', emoji: '👋', phrase: 'Coucou !' }, { texte: 'Un bisou', mot: 'bisou', emoji: '😘', phrase: 'Je te fais un gros bisou !' }, { texte: 'Je suis contente', mot: 'content', emoji: '😊', phrase: 'Je suis contente de te voir !' }]; // sans la liste
const RANGEE_APPEL = [
  { texte: 'Oui', mot: 'oui', emoji: '✅', phrase: 'Oui !' }, { texte: 'Non', mot: 'non', emoji: '❌', phrase: 'Non !' }, { texte: 'Encore', mot: 'encore', emoji: '🔁', phrase: 'Encore !' },
  { texte: "Je t'aime", mot: 'amour', emoji: '❤️', phrase: "Je t'aime !" }, { texte: 'Au revoir', mot: 'au revoir', emoji: '👋', phrase: 'Au revoir !' }];

/** L'appel : l'image à gauche, les cases à droite, les mots de toujours en bas (toujours au même endroit). */
function pageAppel(p, c) {
  const eux = el('video', { autoplay: true, playsInline: true }), nous = el('video', { autoplay: true, playsInline: true, muted: true, class: 'nous' });
  nous.muted = true; nous.srcObject = c.medias;
  const toucher = el('button', { type: 'button', class: 'btn principal toucher', textContent: '🔊 Touchez pour entendre', hidden: true, onclick: () => { eux.play(); toucher.hidden = true; } });
  const image = el('div', { class: 'visio-image' }, eux, nous, toucher);
  const grille = el('div', { class: 'grille' }), droite = el('div', { class: 'visio-cases' }, grille);
  Object.assign(appel, { eux, toucher });
  let tour = 0;

  const repondre = (cas, b, question, page) => {
    droite.querySelectorAll('.choisie').forEach((x) => x.classList.remove('choisie'));
    document.querySelectorAll('#rangee .choisie').forEach((x) => x.classList.remove('choisie'));
    b.classList.add('choisie');
    const phrase = acc(phraseDe(cas, question));
    dire(phrase);
    c.mot({ t: 'reponse', texte: phrase, q: question || '', n: cas.n || 0 }); effet(phrase, eux.parentElement);
    if (question && page) { page.choix[cas.texte] = (page.choix[cas.texte] || 0) + 1; D.ecrire(); noterFil(question, page.type, page.cases, cas.texte); }
  };
  const poserCases = (cases, question = '', page = null) => {
    grille.textContent = '';
    const pris = new Map();
    cases.forEach((cas) => {
      const b = caseEl(cas, { question, pris });
      b.onclick = () => (cas.texte === 'Autre chose' && question ? (c.mot({ t: 'reponse', texte: 'Je veux dire autre chose.', q: question }), dire('Je veux dire autre chose.'), montrerMots('autre')) : repondre(cas, b, question, page));
      grille.append(b);
    });
    if (question) $('#titre').textContent = question;
    dispositions.length = 0;
    disposer(grille, cases.length, { max: 3 });
    regard.nouvellePage(droite);
  };
  // Neuf places, toujours les mêmes : au départ les trois portes sont en bas ; ailleurs, « Retour » est en haut à gauche.
  const montrerMots = (cle) => {
    const page = motsAppel && motsAppel[cle]; if (!page) { poserCases(M_APPEL); return; }
    const moi = ++tour;
    $('#titre').textContent = page.titre || `Avec ${p.nom}`;
    grille.textContent = '';
    const l = page.cases.map((x) => ({ texte: x.t, phrase: x.p, picto: x.i || 'emoji', barre: !!x.b, emoji: x.e, va: x.va, suite: x.suite, n: x.n || 0, ...(x.n ? { image: new URL(`../img/echelle-${x.n}.png`, import.meta.url).href } : {}) }));
    if (page.retour) l.unshift({ texte: 'Retour', emoji: '⬅️', picto: 'emoji', va: page.retour });
    l.forEach((cas) => {
      const b = caseEl(cas, { classe: cas.va ? 'porte' : '' }); b.classList.remove('autre');
      b.onclick = () => { if (!cas.va) {
        repondre(cas, b, '', null);
        // il dit d'abord sa phrase ; la suite ne vient que s'il est resté là
        if (cas.suite) setTimeout(() => { if (moi === tour && b.classList.contains('choisie') && appel && appel.eux === eux) { montrerMots(cas.suite); dire(motsAppel[cas.suite].titre); } }, 2800);
        return;
      } if (cas.texte !== 'Retour') dire(acc(cas.texte)); montrerMots(cas.va); };
      grille.append(b);
    });
    dispositions.length = 0;
    disposer(grille, l.length, { max: 3, fixe: page.colonnes || 0 });
    regard.nouvellePage(droite);
  };
  appel.surprise = (q) => { if (effet(q, image)) { $('#titre').textContent = `${p.nom} : ${q}`; dire(q); } };
  appel.question = async (q) => {
    const moi = ++tour;
    $('#titre').textContent = q;
    const page = await casesPour(q);
    if (moi === tour && appel && appel.eux === eux) poserCases(page.cases, q, page);
  };

  const coupe = (genre, oui, non) => { const b = bouton(oui, () => { const marche = c.basculer(genre); b.textContent = marche ? oui : non; b.classList.toggle('actif', !marche); }); return b; };
  montrerPage({
    titre: `Avec ${p.nom}`, sansRetour: true,
    corps(x) { x.append(el('div', { class: 'visio' }, image, droite)); },
    rangee: RANGEE_APPEL.map((cas) => ({ ...cas, action: (b) => repondre(cas, b, '', null) })),
    boutons: [['📞 Raccrocher', () => { if (confirm(`Raccrocher avec ${p.nom} ?`)) c.raccrocher(); }]],
    redessiner() {},
    apres() {
      const l = $('#ligne-adulte'), espace = l.querySelector('.espace');
      espace.before(coupe('audio', '🎙 Micro', '🔇 Micro coupé'), coupe('video', '📷 Caméra', '🚫 Caméra coupée'));
      accesAzure().then((a) => { if (a && appel && appel.eux === eux) espace.before(bouton(`👂 Cases pour ce que dit ${p.nom}`, () => demarrerEcoute(appel.flux))); });
      const image2 = bouton('🙈 Me cacher', () => { nous.hidden = !nous.hidden; image2.textContent = nous.hidden ? '🙂 Me voir' : '🙈 Me cacher'; });
      espace.before(image2);
    },
  });
  montrerMots('accueil');
  if (!motsAppel) chargerMotsAppel().then(() => { if (appel && appel.eux === eux && motsAppel && !tour) montrerMots('accueil'); });
  const annoncer = (n = 0) => { if (appel && appel.eux === eux && !c.mot({ t: 'sait' }) && n < 20) setTimeout(() => annoncer(n + 1), 500); };      // le proche peut envoyer des étoiles
  annoncer();
  if (c.flux) { appel.flux = c.flux; jouer(eux, c.flux); }
}

async function partagerLien(p) {
  const url = V.lienDuProche(p.secret, R().prenom, p.nom);
  const texte = `Bonjour ${p.nom}, voici le lien pour appeler ${R().prenom || "l'enfant"} en vidéo avec Eyzi. Ouvrez-le et gardez la page ouverte : elle sonne quand ${R().prenom || "l'enfant"} appelle.`;
  try { if (navigator.share) { await navigator.share({ title: 'Eyzi', text: texte, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(texte + '\n' + url); note('Le message est copié : collez-le dans un SMS ou un mail.'); } catch { prompt('Copiez ce lien :', url); }
}

/** Réglages : les personnes que l'enfant peut appeler. */
function sectionProches() {
  const boite = el('div', { class: 'section-ia', id: 'reglage-proches' });
  const dessiner = () => {
    boite.textContent = '';
    boite.append(el('h3', { textContent: '📹 Les appels vidéo' }));
    if (!V.visioPossible()) { boite.append(el('p', { class: 'aide', textContent: 'Ce navigateur ne permet pas les appels vidéo.' })); return; }
    if (parent()) { boite.append(el('p', { class: 'aide' }, "Cet appareil est celui d'un parent : pour appeler l'enfant, passez par ", el('a', { href: '/famille/', textContent: "l'accès famille" }), '.')); return; }
    boite.append(el('p', { class: 'aide', textContent: "Chaque proche reçoit son lien. Il l'ouvre sur son téléphone, sans rien installer, et vous vous voyez. L'image va directement d'un appareil à l'autre, chiffrée ; rien n'est enregistré. Ne donnez un lien qu'à la personne concernée : qui a le lien peut appeler." }));
    etat.proches.forEach((p) => {
      const photo = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { if (photo.files[0]) { p.photo = await D.garderPhoto(photo.files[0]); D.ecrire(); dessiner(); montrerAccueil(); } } });
      const mini = el('span', { class: 'mini' }); remplirImage(mini, { texte: p.nom, photo: p.photo, emoji: '🙂', picto: p.photo ? undefined : 'emoji' }, '');
      boite.append(el('div', { class: 'ligne-proche' }, mini, el('strong', { textContent: p.nom }), photo,
        el('button', { type: 'button', class: 'btn principal', textContent: '✉️ Envoyer son lien', onclick: () => partagerLien(p) }),
        el('button', { type: 'button', class: 'btn', textContent: '🖼 Photo', onclick: () => photo.click() }),
        p.tablette ? el('small', { class: 'aide', textContent: 'ajouté sur la tablette' }) : el('button', { type: 'button', class: 'btn danger', textContent: 'Retirer', onclick: () => {
          if (!confirm(`Retirer ${p.nom} ? Son lien ne marchera plus.`)) return;
          contacts.get(p.id)?.oublier(); contacts.delete(p.id);
          etat.proches = etat.proches.filter((x) => x !== p); D.ecrire(); dessiner(); montrerAccueil();
        } })));
    });
    const nom = el('input', { type: 'text', maxLength: 24, placeholder: 'Mamie, Papa, Tata Lucie…' });
    const ok = el('button', { type: 'button', class: 'btn principal', textContent: 'Ajouter', onclick: () => {
      const n = nom.value.trim(); if (!n) return;
      etat.proches.push({ id: V.nouveauSecret(), nom: n, photo: '', secret: V.nouveauSecret() });
      D.ecrire(); ouvrirLaLigne(); dessiner(); montrerAccueil();
    } });
    boite.append(el('div', { class: 'boutons' }, nom, ok));
  };
  dessiner();
  return boite;
}

// ---------------------------------------------------------------- les feuilles de l'adulte

function feuille(titre, remplir, quandFerme) {
  const f = $('#feuille'), p = $('#panneau');
  p.textContent = '';
  const h = document.createElement('h2');
  h.textContent = titre;
  const x = document.createElement('button'); x.className = 'btn fermer'; x.textContent = '✕'; x.setAttribute('aria-label', 'Fermer');
  const fermer = () => { f.hidden = true; regard.regler({ mode: edition ? 'toucher' : R().mode }); if (quandFerme) quandFerme(); };
  x.onclick = fermer;
  h.append(x);
  p.append(h);
  remplir(p, fermer);
  f.hidden = false;
  regard.regler({ mode: 'toucher' });
  p.scrollTop = 0;
}

function el(tag, props = {}, ...enfants) {
  const e = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); });
  enfants.flat().forEach((x) => e.append(x));
  return e;
}

function choixEl(options, valeur, quandChange) {
  const box = el('div', { class: 'choix' });
  options.forEach(([v, t]) => {
    const b = el('button', { type: 'button', textContent: t, class: v === valeur ? 'oui' : '' });
    b.onclick = () => { box.querySelectorAll('button').forEach((x) => x.classList.remove('oui')); b.classList.add('oui'); quandChange(v); };
    box.append(b);
  });
  return box;
}

const secondes = (ms) => (ms / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' s';

// ---------- Modifier une case
function modifier(d, i) {
  const source = d.source;
  const liste = sourceListe(source).slice();
  const c = i >= 0 ? { ...liste[i] } : { texte: '', emoji: '' };
  ouvrirEditeur(c, i >= 0 ? i : liste.length, liste.length, {
    question: d.question,
    enregistrer(nc, place) {
      const l = liste.slice();
      if (i >= 0) l.splice(i, 1);
      l.splice(Math.min(place, l.length), 0, nc);
      sourceEcrire(source, l); d.redessiner();
    },
    supprimer: i >= 0 ? () => { const l = liste.slice(); l.splice(i, 1); sourceEcrire(source, l); d.redessiner(); } : null,
  });
}

function ouvrirEditeur(c, place, total, { question = '', enregistrer, supprimer, quandFerme } = {}) {
  delete c._i;
  feuille(c.texte ? 'Modifier la case' : 'Nouvelle case', (p, fermer) => {
    const apercu = el('div', { class: 'apercu' });
    const majApercu = () => { apercu.textContent = ''; apercu.append(caseEl(c.texte ? c : { ...c, texte: '…' }, { question, regarde: false })); };
    const texte = el('input', { type: 'text', value: c.texte || '', placeholder: 'Le mot sur la case', maxLength: 40 });
    const phrase = el('input', { type: 'text', value: c.phrase || '', maxLength: 120 });
    const majPhrase = () => { phrase.placeholder = c.texte ? 'Dit : « ' + phraseDe({ ...c, phrase: '' }, question) + ' »' : 'Ce qu’Eyzi dit quand l’enfant choisit la case'; };
    texte.oninput = () => { c.texte = texte.value.trim(); majPhrase(); majApercu(); };
    texte.onchange = () => { if (!recherche.value) { recherche.value = c.texte; chercherPictos(); } };
    phrase.oninput = () => { c.phrase = phrase.value.trim(); };

    // l'image : un picto ARASAAC, une photo de l'appareil, ou un emoji
    const recherche = el('input', { type: 'search', value: c.mot || c.texte || '', placeholder: 'Chercher un picto : pomme, piscine, mamie…' });
    const resultats = el('div', { class: 'resultats' });
    const chercherPictos = () => {
      resultats.textContent = '';
      const ids = chercher(recherche.value);
      if (!ids.length) { resultats.append(el('p', { class: 'aide', textContent: recherche.value ? 'Aucun picto pour ce mot. Essayez un mot plus simple.' : '' })); return; }
      ids.forEach((id) => {
        const b = el('button', { type: 'button', class: c.picto === id ? 'oui' : '' }, el('img', { src: urlPicto(id), alt: '', loading: 'lazy' }));
        b.onclick = () => { c.picto = id; c.photo = null; resultats.querySelectorAll('.oui').forEach((x) => x.classList.remove('oui')); b.classList.add('oui'); majApercu(); };
        resultats.append(b);
      });
    };
    recherche.oninput = () => { clearTimeout(recherche._t); recherche._t = setTimeout(chercherPictos, 200); };

    const photo = el('input', { type: 'file', accept: 'image/*' });
    photo.onchange = async () => {
      if (!photo.files[0]) return;
      try { c.photo = await D.garderPhoto(photo.files[0]); majApercu(); } catch { alert("Cette photo n'a pas pu être lue."); }
    };
    const emoji = el('input', { type: 'text', value: c.picto === 'emoji' ? c.emoji || '' : '', placeholder: 'Un emoji : 🍎', maxLength: 8 });
    emoji.oninput = () => { c.emoji = emoji.value.trim(); if (c.emoji) { c.picto = 'emoji'; c.photo = null; } majApercu(); };
    const barre = el('input', { type: 'checkbox', checked: !!c.barre });
    barre.onchange = () => { c.barre = barre.checked; majApercu(); };

    p.append(
      apercu,
      el('label', { textContent: 'Le mot sur la case' }), texte,
      el('label', { textContent: 'La phrase dite (facultatif)' }), phrase,
      el('h3', { textContent: "L'image" }),
      recherche, resultats,
      el('label', { textContent: 'Ou une photo' }), el('p', { class: 'aide', textContent: "Une photo de l'appareil : maman, le doudou, la maîtresse… Elle reste sur cet appareil." }), photo,
      el('label', { textContent: 'Ou un emoji' }), emoji,
      el('label', {}, barre, ' Barrer l’image (pour « pas de… », « je ne veux pas… »)'),
    );
    if (c.photo || c.picto === 'emoji' || typeof c.picto === 'number') {
      const auto = el('button', { type: 'button', class: 'btn', textContent: 'Image trouvée toute seule' });
      auto.onclick = () => { delete c.picto; c.photo = null; emoji.value = ''; majApercu(); };
      p.append(el('div', { class: 'boutons' }, auto));
    }
    const pos = el('span', { class: 'aide', textContent: '' });
    const majPos = () => { pos.textContent = `Place : ${place + 1} / ${Math.max(total, place + 1)}`; };
    const avant = el('button', { type: 'button', class: 'btn', textContent: '◀ Avant', onclick: () => { place = Math.max(0, place - 1); majPos(); } });
    const apres = el('button', { type: 'button', class: 'btn', textContent: 'Après ▶', onclick: () => { place = Math.min(total, place + 1); majPos(); } });
    const ok = el('button', { type: 'button', class: 'btn principal', textContent: 'Enregistrer' });
    ok.onclick = () => {
      if (!c.texte) { texte.focus(); return; }
      enregistrer({ ...c }, place); fermer();
    };
    const bas = el('div', { class: 'boutons' }, avant, apres, pos, el('span', { class: 'espace' }));
    if (supprimer) bas.append(el('button', { type: 'button', class: 'btn danger', textContent: '🗑 Supprimer', onclick: () => { if (confirm('Supprimer cette case ?')) { supprimer(); fermer(); } } }));
    bas.append(el('button', { type: 'button', class: 'btn', textContent: 'Annuler', onclick: fermer }), ok);
    p.append(bas);
    majPos(); majPhrase(); majApercu();
    chargerPictos().then(chercherPictos);
  }, quandFerme);
}

// ---------- Le planning de la semaine
function ouvrirPlanning(jourIndex = (new Date().getDay() + 6) % 7) {
  let j = jourIndex;
  const redessiner = () => { if (vue && vue.redessiner) vue.redessiner(); };
  feuille('📅 Le planning de la semaine', (p) => {
    const jours = el('div', { class: 'jours' });
    D.JOURS.forEach((nom, k) => {
      const b = el('button', { type: 'button', class: 'btn' + (k === j ? ' principal' : ''), textContent: nom[0].toUpperCase() + nom.slice(1, 3) });
      b.onclick = () => { $('#feuille').hidden = true; ouvrirPlanning(k); };
      jours.append(b);
    });
    p.append(el('p', { class: 'aide', textContent: "Ce que l'enfant fait dans la journée, moment par moment. Il le voit dans « Ma journée » et peut le dire." }), jours);
    const jour = D.JOURS[j];
    D.MOMENTS.forEach((m) => {
      const ligne = el('div', { class: 'ligne-moment' }, el('strong', { textContent: `${m.emoji} ${m.nom}` }));
      const l = etat.planning[jour][m.cle];
      l.forEach((c, i) => {
        const r = trouver(c.mot || c.texte);
        const id = typeof c.picto === 'number' ? c.picto : r.id;
        const puce = el('span', { class: 'activite' }, id ? el('img', { src: urlPicto(id), alt: '' }) : (c.emoji || ''), c.texte,
          el('button', { type: 'button', textContent: '✕', title: 'Retirer', onclick: () => { l.splice(i, 1); D.ecrire(); $('#feuille').hidden = true; ouvrirPlanning(j); redessiner(); } }));
        ligne.append(puce);
      });
      const plus = el('button', { type: 'button', class: 'btn', textContent: '＋ Ajouter' });
      plus.onclick = () => ouvrirEditeur({ texte: '' }, l.length, l.length, {
        enregistrer: (nc) => { l.push(nc); D.ecrire(); redessiner(); },
        quandFerme: () => ouvrirPlanning(j),
      });
      ligne.append(plus);
      p.append(ligne);
    });
    const vers = el('select', {}, D.JOURS.map((nom, k) => el('option', { value: String(k), textContent: nom, disabled: k === j })));
    vers.value = String((j + 1) % 7);
    const copier = el('button', { type: 'button', class: 'btn', textContent: 'Copier' });
    copier.onclick = () => {
      const cible = D.JOURS[+vers.value];
      etat.planning[cible] = JSON.parse(JSON.stringify(etat.planning[jour]));
      D.ecrire(); note(`${jour} copié sur ${cible}.`); redessiner();
    };
    p.append(el('h3', { textContent: 'Copier ce jour' }), el('div', { class: 'boutons' }, el('span', { textContent: `Copier ${jour} sur ` }), vers, copier));
  });
}

// ---------- Avec les yeux, ou au doigt et à la souris : une seule question, posée la première fois
/** Ce qui reste à demander à l'adulte : la licence, le mode, puis l'accord pour l'IA s'il a été donné pour un texte plus ancien. */
function questionsDuDebut() {
  if (!R().modeChoisi && !(R().licenceOk || R().sansLicence || etat.lien || parent())) ouvrirBienvenue();
  else if (!R().modeChoisi) ouvrirChoixMode();
  else if (R().ia && R().iaTexte !== TEXTE_IA) ouvrirAccordIa();
}
/** 🔑 Pour commencer : demander sa licence, ou entrer son numéro. En attendant le mail, on peut déjà essayer sans l'IA. */
function ouvrirBienvenue() {
  const premiere = !R().modeChoisi;
  let suite = questionsDuDebut;
  feuille('Pour commencer', (p, fermer) => {
    const message = el('p', { class: 'aide message', role: 'status' });
    const cle = el('input', { type: 'text', maxLength: 30, placeholder: 'EYZ-XXXX-XXXX-XXXX-XXXX', autocapitalize: 'characters', spellcheck: false, 'aria-label': 'Votre numéro de licence' });
    const ok = el('button', { type: 'button', class: 'btn', textContent: 'Commencer' });
    ok.onclick = async () => {
      if (!cle.value.trim()) { message.textContent = 'Écrivez le numéro reçu par e-mail.'; cle.focus(); return; }
      ok.disabled = true; message.textContent = 'Vérification…';
      try {
        const machine = R().machine || IA.nomAppareil(), j = await IA.activer(cle.value, machine);
        if (!j.ok) { message.textContent = j.message; return; }
        Object.assign(R(), { licence: j.cle, licenceOk: true, famille: j.famille, machine, iaModule: j.parler, ia: false }); D.ecrire(); appliquerReglages();
        if (j.parler) suite = ouvrirAccordIa; else note("Le monde Parler ne fait pas partie de cette licence : l'IA n'est pas disponible.");
        fermer();
      } catch (e) { message.textContent = e.message || 'Le serveur des licences ne répond pas.'; } finally { ok.disabled = false; }
    };
    cle.onkeydown = (e) => { if (e.key === 'Enter') ok.click(); };
    p.append(
      el('p', { textContent: "Eyzi est gratuit. Il faut une licence : un numéro, que vous recevez par e-mail, en général sous 48 heures." }),
      el('div', { class: 'boutons' }, el('a', { class: 'btn principal', href: (IA.API || '') + '/licence.html?web', target: '_blank', rel: 'noopener', textContent: '🔑 Demander ma licence, gratuite' })),
      el('h3', { textContent: "J'ai déjà mon numéro" }),
      el('div', { class: 'boutons numero' }, cle, ok), message,
      el('details', {}, el('summary', { textContent: "J'ai déjà Eyzi sur une tablette" }),
        el('p', { textContent: 'Sur la tablette, ⚙ → « Eyzi sur mon téléphone », puis scannez le QR code avec cet appareil. Il reprend tout seul le prénom, le profil et les habitudes de l’enfant.' }),
        el('div', { class: 'boutons' }, el('button', { type: 'button', class: 'btn', textContent: 'Relier sans QR code', onclick: () => { suite = () => ouvrirReglages('tablette'); fermer(); } }))),
      ...(premiere ? [
        el('hr'),
        el('div', { class: 'boutons' }, el('button', { type: 'button', class: 'btn', textContent: 'En attendant, essayer sans licence', onclick: () => fermer() })),
        el('p', { class: 'aide', textContent: "Les cases marchent déjà, avec des réponses simples. Les réponses de l'IA demandent la licence." })] : []));
  }, () => { if (!R().licenceOk) { R().sansLicence = true; D.ecrire(); } suite(); });
}
function ouvrirChoixMode() {
  feuille("Comment l'enfant choisit-il une case ?", (p, fermer) => {
    const r = R();
    const carte = (mode, emoji, titre, texte) => {
      const b = el('button', { type: 'button', class: 'mode-carte' + (r.modeChoisi && r.mode === mode ? ' oui' : '') },
        el('span', { class: 'emoji', textContent: emoji }), el('strong', { textContent: titre }), el('span', { class: 'aide', textContent: texte }));
      b.onclick = () => { Object.assign(r, { mode, modeChoisi: true }); D.ecrire(); appliquerReglages(); fermer(); };
      return b;
    };
    p.append(
      el('div', { class: 'modes' },
        carte('toucher', '👆', 'Au doigt ou à la souris', 'Il touche ou il clique. Rien ne se choisit tout seul.'),
        carte('regard', '👁', 'Avec les yeux', 'Avec une commande oculaire : il regarde une case un instant, et elle se choisit.')),
      el('p', { class: 'aide', textContent: 'Avec les yeux, le doigt et le clic marchent aussi. Vous pouvez changer quand vous voulez, en bas de l’accueil.' }));
  }, () => { if (R().modeChoisi) questionsDuDebut(); });
}

// ---------- 👨‍👩‍👧 Le lien avec la tablette
/** Relie ce navigateur, puis reprend le prénom, l'âge, le profil, les habitudes et la clé Azure de la tablette. */
async function relier(lien) {
  const profil = await F.lireTout(lien);
  etat.lien = lien;
  Object.assign(R(), { licence: lien.licence, licenceOk: true, machine: lien.machine, iaModule: lien.parler !== false, ...(lien.nom ? { famille: lien.nom } : {}) });
  prendreProfil(profil);
  return profil;
}

function prendreProfil(profil) {
  if (profil) {
    etat.profil = profil;
    Object.assign(R(), { ...(profil.prenom ? { prenom: profil.prenom } : {}), ...(profil.genre ? { genre: profil.genre } : {}), ...(profil.age ? { age: String(profil.age) } : {}) });
  }
  // le carnet des appels vidéo : celui de la tablette, plus les proches ajoutés ici
  const carnet = (profil && profil.proches) || [];
  if (profil) {
    etat.proches.filter((x) => x.tablette && !carnet.some((y) => y.secret === x.secret)).forEach((x) => { contacts.get(x.id)?.oublier(); contacts.delete(x.id); });
    etat.proches = [...etat.proches.filter((x) => !x.tablette || carnet.some((y) => y.secret === x.secret)),
      ...carnet.filter((y) => !etat.proches.some((x) => x.secret === y.secret)).map((y) => ({ id: y.id, nom: y.nom, photo: '', secret: y.secret, tablette: true }))];
    if (etat.proches.length) ouvrirLaLigne();
  }
  D.ecrire(); appliquerReglages();
  if (vue && vue.accueil && $('#feuille').hidden) montrerAccueil();
}

const TABLETTE_A_JOUR = "La tablette n'a pas encore envoyé le profil. Mettez Eyzi à jour dessus (version 332 ou plus) et laissez-la ouverte deux minutes avec Internet.";

/** À l'ouverture : le lien du QR code s'il y en a un, sinon les nouvelles de la tablette. */
async function nouvellesDeLaTablette() {
  // l'accès famille a déjà relié cet appareil : on reprend son lien, sans rien redemander
  const range = F.lienDeLaFamille(), neuf = range && (!etat.lien || ['licence', 'email', 'secret', 'passe', 'famille'].some((k) => etat.lien[k] !== range[k]));
  const recu = F.lienDeLAdresse() || (neuf ? range : null);
  if (parent() && !R().modeChoisi) Object.assign(R(), { mode: 'toucher', modeChoisi: true });
  if (recu) {
    try {
      const p = await relier(recu);
      montrerAccueil();
      if (!p) note(TABLETTE_A_JOUR);
      if (R().ia && R().iaTexte === TEXTE_IA) note(`C'est relié${R().prenom ? ' : bonjour ' + R().prenom : ''} !`); else ouvrirAccordIa();
    } catch (e) { note(e.message || 'Le lien avec la tablette a échoué.'); }
    return;
  }
  if (!etat.lien || navigator.onLine === false) return;
  try { prendreProfil(await F.lireTout(etat.lien)); } catch (e) { console.warn('profil :', e.message); }
}

/** L'accord pour l'IA, en entier, sur une seule page. */
function ouvrirAccordIa() {
  feuille(R().prenom ? `Des réponses qui ressemblent à ${R().prenom}` : "Des réponses faites pour l'enfant", (p, fermer) => {
    p.append(...texteAccord(),
      el('div', { class: 'boutons' },
        el('button', { type: 'button', class: 'btn principal', textContent: "J'accepte, activer l'IA", onclick: () => { accorderIa(true); fermer(); note("L'IA est activée."); } }),
        el('button', { type: 'button', class: 'btn', textContent: "Non, sans l'IA", onclick: () => { accorderIa(false); fermer(); } })));
  }, () => { if (!R().modeChoisi) ouvrirChoixMode(); });
}
function accorderIa(oui) { Object.assign(R(), { ia: oui, iaTexte: oui ? TEXTE_IA : 0 }); D.ecrire(); appliquerReglages(); }
function texteAccord() {
  const lien = (f, t) => el('a', { href: (IA.API || '') + f, target: '_blank', rel: 'noopener', textContent: t });
  return [
    el('p', { textContent: "Pour proposer des réponses, Eyzi interroge une intelligence artificielle (Claude, de la société Anthropic, aux États-Unis), en passant par eyzi.fr. À chaque nouvelle question partent :" }),
    el('ul', {},
      el('li', { textContent: 'la question, et les dernières questions du jour avec leurs réponses ;' }),
      el('li', { textContent: "le prénom, l'âge et le profil de l'enfant, comme vous les avez écrits sur la tablette ;" }),
      el('li', { textContent: 'ses habitudes, ses réponses préférées et ses mots ;' }),
      el('li', { textContent: "le lieu, le jour et l'heure ;" }),
      el('li', { textContent: 'le numéro de licence et le nom de l’appareil (pour eyzi.fr seulement).' })),
    el('p', { textContent: "Ni photo, ni planning. eyzi.fr n'enregistre pas ces échanges, il tient seulement un compteur. Ces informations peuvent toucher à la santé de l'enfant : en acceptant, vous donnez votre accord comme parent ou représentant légal. Vous pouvez l'arrêter à tout moment dans les réglages." }),
    el('p', { class: 'aide' }, 'À lire : ', lien('/confidentialite.html', 'confidentialité'), ' · ', lien('/conditions.html', "conditions d'utilisation"), '.'),
  ];
}

// ---------- Les réglages
function ouvrirReglages(vers) {
  feuille('⚙️ Réglages', (p) => {
    const r = R();
    const sauver = (maj) => { Object.assign(r, maj); D.ecrire(); appliquerReglages(); };
    const prenom = el('input', { type: 'text', value: r.prenom, maxLength: 30, placeholder: 'Le prénom de l’enfant' });
    prenom.oninput = () => sauver({ prenom: prenom.value.trim() });

    const age = el('input', { type: 'number', min: 1, max: 29, value: r.age, placeholder: 'ans', class: 'court' });
    age.oninput = () => sauver({ age: age.value ? String(Math.max(1, Math.min(29, +age.value | 0))) : '' });

    const cases = el('input', { type: 'range', min: 2, max: 8, step: 1, value: r.cases });
    const casesTxt = el('span', { textContent: ` ${r.cases} cases au plus` });
    cases.oninput = () => { sauver({ cases: +cases.value }); casesTxt.textContent = ` ${cases.value} cases au plus`; };

    const fix = el('input', { type: 'range', min: 400, max: 3000, step: 100, value: r.fixation });
    const fixTxt = el('span', { textContent: secondes(r.fixation) });
    fix.oninput = () => { sauver({ fixation: +fix.value }); fixTxt.textContent = secondes(+fix.value); };
    const dec = el('input', { type: 'range', min: 0, max: 5000, step: 250, value: r.decouverte });
    const decTxt = el('span', { textContent: r.decouverte ? secondes(r.decouverte) : 'aucun' });
    dec.oninput = () => { sauver({ decouverte: +dec.value }); decTxt.textContent = +dec.value ? secondes(+dec.value) : 'aucun'; };

    const essai2 = el('input', { type: 'checkbox', checked: r.essaiSouris });
    essai2.onchange = () => sauver({ essaiSouris: essai2.checked });
    const reglagesYeux = el('div', { class: 'reglages-yeux', hidden: r.mode !== 'regard' },
      el('label', { textContent: 'Temps de fixation : ' }, fixTxt), fix,
      el('p', { class: 'aide', textContent: 'Le temps que le regard reste sur une case pour la choisir. Après un choix, il faut regarder ailleurs avant de choisir à nouveau.' }),
      el('label', { textContent: 'Temps de découverte : ' }, decTxt), dec,
      el('p', { class: 'aide', textContent: 'Quand une page apparaît, les cases restent pâles ce temps-là : l’enfant les regarde toutes sans en choisir une par erreur.' }),
      el('label', {}, essai2, " Je n'ai pas de commande oculaire : la souris fait semblant d'être le regard, pour essayer"));

    const voix = voixDeFemme();
    const choixVoix = el('select', {}, voix.map((v) => el('option', { value: v.name, textContent: `${v.name} (${v.lang})` })));
    if (voixActuelle()) choixVoix.value = voixActuelle().name;
    choixVoix.onchange = () => sauver({ voix: choixVoix.value });
    const essai = el('button', { type: 'button', class: 'btn', textContent: '🔊 Essayer', onclick: () => dire(acc('Bonjour ! Je suis contente de te voir.')) });

    const lire = el('input', { type: 'checkbox', checked: r.lireQuestion });
    lire.onchange = () => sauver({ lireQuestion: lire.checked });
    const rangee = el('input', { type: 'checkbox', checked: r.rangee });
    rangee.onchange = () => sauver({ rangee: rangee.checked });

    const fichier = el('input', { type: 'file', accept: 'application/json,.json', hidden: true });
    fichier.onchange = async () => {
      try { await D.importer(fichier.files[0]); location.reload(); } catch (e) { alert(e.message || 'Fichier illisible.'); }
    };

    p.append(
      sectionTablette(),

      el('h3', { textContent: "Comment l'enfant choisit" }),
      choixEl([['toucher', '👆 Au doigt ou à la souris'], ['regard', '👁 Avec les yeux']], r.mode, (v) => { sauver({ mode: v, modeChoisi: true }); reglagesYeux.hidden = v !== 'regard'; }),
      el('p', { class: 'aide', textContent: "Au doigt ou à la souris, rien ne se choisit tout seul : il faut toucher ou cliquer. Avec les yeux (commande oculaire), une case regardée un instant se choisit ; le doigt et le clic marchent toujours." }),
      reglagesYeux,

      sectionProches(),

      el('h3', { textContent: "L'enfant" }),
      el('label', { textContent: 'Son prénom' }), prenom,
      el('p', { class: 'aide', textContent: "Il reste sur cet appareil, sauf si vous activez l'IA : il part alors avec chaque nouvelle question." }),
      el('label', { textContent: 'Son âge' }), age,
      el('label', { textContent: 'Les phrases au' }),
      choixEl([['fille', 'féminin (je suis fatiguée)'], ['garcon', 'masculin (je suis fatigué)']], r.genre, (v) => sauver({ genre: v })),
      el('label', { textContent: 'Où est l’enfant ?' }),
      el('p', { class: 'aide', textContent: '« Je veux dire… » propose ce qui va avec le lieu et l’heure.' }),
      choixEl([['maison', '🏠 Maison'], ['ecole', '🏫 École'], ['dehors', '🌳 Dehors'], ['voiture', '🚗 Voiture']], r.lieu, (v) => { sauver({ lieu: v }); }),
      el('label', { textContent: 'Les cases pour une question' }), cases, casesTxt,

      sectionIa(sauver),

      el('h3', { textContent: 'La voix' }),
      voix.length ? el('div', { class: 'boutons' }, choixVoix, essai)
        : el('p', { class: 'aide', textContent: "Aucune voix de femme en français sur cet appareil : Eyzi affiche les phrases sans les dire. Ajoutez-en une dans les réglages de l'appareil (sur iPad : Réglages → Accessibilité → Contenu énoncé → Voix → Français), puis rouvrez Eyzi." }),
      el('label', {}, lire, ' Lire la question à voix haute avant les cases'),
      el('label', {}, rangee, ' La rangée du bas : Oui, Non, Encore, Fini, Pas ça'),

      el('h3', { textContent: 'Sauvegarde' }),
      el('p', { class: 'aide', textContent: 'Les réglages, les cases modifiées, les photos et le planning sont gardés sur cet appareil. Le fichier de sauvegarde permet de les retrouver sur un autre appareil.' }),
      el('div', { class: 'boutons' },
        el('button', { type: 'button', class: 'btn', textContent: '⬇ Enregistrer une sauvegarde', onclick: async () => {
          const blob = await D.exporter();
          const a = el('a', { href: URL.createObjectURL(blob), download: `eyzi-sauvegarde-${new Date().toISOString().slice(0, 10)}.json` });
          document.body.append(a); a.click(); a.remove();
        } }),
        el('button', { type: 'button', class: 'btn', textContent: '⬆ Reprendre une sauvegarde', onclick: () => fichier.click() }), fichier,
        el('button', { type: 'button', class: 'btn danger', textContent: 'Tout effacer', onclick: async () => {
          if (confirm('Effacer tous les réglages, les cases modifiées, les photos et le planning de cet appareil ?')) { await D.toutEffacer(); location.reload(); }
        } })),

      el('h3', { textContent: 'À propos' }),
      el('p', { class: 'credit', innerHTML: 'Eyzi, version web · <a href="https://eyzi.fr" target="_blank" rel="noopener">eyzi.fr</a>' }),
      el('p', { class: 'credit', textContent: "Pictogrammes : Sergio Palao. Origine : ARASAAC (https://arasaac.org). Licence : CC BY-NC-SA. Propriété : Gouvernement d'Aragon (Espagne)." }),
    );
  });
  if (vers) $('#reglage-' + vers)?.scrollIntoView();
}

/** Réglages : le lien avec la tablette (profil, habitudes, écoute). */
function sectionTablette() {
  const boite = el('div', { class: 'section-ia', id: 'reglage-tablette' });
  const dessiner = () => {
    boite.textContent = '';
    boite.append(el('h3', { textContent: '📱 L’accès famille' }));
    if (F.appareil().role) boite.append(el('p', { class: 'aide' }, `Cet appareil est celui ${parent() ? "d'un parent" : "de l'enfant"}. `, el('a', { href: '/famille/?menu', textContent: 'Changer, ou ouvrir l’accès famille' })));
    const message = el('p', { class: 'aide message' });
    if (etat.lien) {
      const p = etat.profil;
      const quoi = p ? [p.profil ? 'son profil' : '', (p.habitudes || []).length ? `${p.habitudes.length} habitudes` : '', p.azure && p.azure.cle ? "l'écoute Azure" : ''].filter(Boolean).join(', ') : '';
      message.textContent = p ? '' : TABLETTE_A_JOUR;
      boite.append(
        el('p', { class: 'aide', textContent: p ? `Relié. Reçu de la tablette : ${quoi || 'son prénom et son âge'} (${new Date(p.maj).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}). C'est repris tout seul à chaque ouverture.` : 'Relié.' }),
        message,
        el('div', { class: 'boutons' },
          el('button', { type: 'button', class: 'btn', textContent: '↻ Reprendre maintenant', onclick: async () => {
            message.textContent = 'Je regarde…';
            try { const n = await F.lireTout(etat.lien); prendreProfil(n); dessiner(); if (n) note('Le profil est à jour.'); } catch (e) { message.textContent = e.message; }
          } }),
          el('button', { type: 'button', class: 'btn', textContent: 'Oublier la tablette', onclick: () => {
            if (!confirm("Oublier le profil, les habitudes et la clé Azure sur cet appareil ? La tablette, elle, ne change pas.")) return;
            etat.lien = null; etat.profil = null; Object.assign(R(), { licence: '', licenceOk: false, ia: false, iaTexte: 0 }); D.ecrire(); appliquerReglages(); $('#feuille').hidden = true; ouvrirReglages();
          } })));
      return;
    }
    const cle = el('input', { type: 'text', value: R().licence, maxLength: 30, placeholder: 'EYZ-XXXX-XXXX-XXXX-XXXX', autocapitalize: 'characters', spellcheck: false });
    const passe = el('input', { type: 'password', maxLength: 64, placeholder: 'Mot de passe famille', autocomplete: 'off' });
    const ok = el('button', { type: 'button', class: 'btn principal', textContent: 'Relier' });
    ok.onclick = async () => {
      ok.disabled = true; message.textContent = 'Je relie…';
      try {
        const n = await relier(await F.lienParCode(cle.value, passe.value, R().machine || IA.nomAppareil()));
        $('#feuille').hidden = true; montrerAccueil();
        if (!n) note(TABLETTE_A_JOUR);
        if (!(R().ia && R().iaTexte === TEXTE_IA)) ouvrirAccordIa();
      } catch (e) { message.textContent = e.message || 'Le lien a échoué.'; } finally { ok.disabled = false; }
    };
    boite.append(
      el('p', { class: 'aide', textContent: "Eyzi reprend alors tout seul le prénom, l'âge, le profil et les habitudes de l'enfant, et la clé Azure pour bien entendre votre voix." }),
      el('p', {}, el('strong', { textContent: 'Le plus simple : ' }), 'sur la tablette, ⚙ → « Eyzi sur mon téléphone ». Scannez le QR code avec ce téléphone ou cet iPad : il ouvre tout, les cases, les appels et le cahier de vie. Vous êtes sur la tablette elle-même ? ⚙ → Tous les réglages → Parler & IA → « L’ouvrir sur cette tablette ».'),
      el('p', {}, el('strong', { textContent: 'Sur un ordinateur : ' })),
      el('div', { class: 'boutons' }, cle, passe, ok), message,
      el('p', { class: 'aide', textContent: "Ces informations sont gardées dans ce navigateur : ne le faites pas sur un ordinateur partagé. Avec le numéro de licence, l'ordinateur compte comme une tablette ; avec le QR code, non." }));
  };
  dessiner();
  return boite;
}

/** Réglages : la licence de la famille et l'IA. */
function sectionCle(sauver) {
  const deLaTablette = !R().cleClaude && etat.profil && etat.profil.claude;
  const champ = el('input', { type: 'password', value: R().cleClaude, maxLength: 220, placeholder: deLaTablette ? 'Reçue de la tablette' : 'sk-ant-…', autocomplete: 'off', spellcheck: false });
  const dit = el('p', { class: 'aide message' });
  const ok = el('button', { type: 'button', class: 'btn', textContent: 'Essayer et enregistrer' });
  ok.onclick = async () => {
    const c = champ.value.trim();
    if (!c) { sauver({ cleClaude: '' }); dit.textContent = deLaTablette ? 'La clé de la tablette sert.' : "Pas de clé : les questions offertes par Eyzi servent."; return; }
    ok.disabled = true; dit.textContent = 'Essai…';
    try { await IA.essayerCle(R().licence, R().machine, c); sauver({ cleClaude: c }); dit.textContent = "C'est bon : l'IA se sert de votre clé, sans limite d'Eyzi."; }
    catch (e) { dit.textContent = e.message; } finally { ok.disabled = false; }
  };
  return el('details', { open: !!R().cleClaude }, el('summary', { textContent: '🔑 Votre propre clé Claude (facultatif)' }),
    el('p', { class: 'aide', textContent: "Pour ne pas dépendre des questions offertes par Eyzi. Vous la créez sur platform.claude.com et vous payez vos questions directement à Anthropic. La clé reste dans ce navigateur ; elle passe par eyzi.fr avec chaque question, sans y être enregistrée." }),
    el('div', { class: 'boutons' }, champ, ok), dit,
    el('p', { class: 'aide' }, el('a', { href: (IA.API || '') + '/guide.html#mettre-sa-propre-cl-claude', target: '_blank', rel: 'noopener', textContent: 'La marche à suivre' }), '.'));
}

function sectionIa(sauver) {
  const r = R();
  const boite = el('div', { class: 'section-ia', id: 'reglage-ia' });
  const dessiner = () => {
    boite.textContent = '';
    boite.append(el('h3', { textContent: '✨ Les réponses proposées par l’IA' }));
    const message = el('p', { class: 'aide message' });
    if (!r.licenceOk) {
      const cle = el('input', { type: 'text', value: r.licence, maxLength: 30, placeholder: 'EYZ-XXXX-XXXX-XXXX-XXXX', autocapitalize: 'characters', spellcheck: false });
      const activer = el('button', { type: 'button', class: 'btn', textContent: 'Activer' });
      activer.onclick = async () => {
        activer.disabled = true; message.textContent = 'Vérification…';
        try {
          const machine = r.machine || IA.nomAppareil();
          const j = await IA.activer(cle.value, machine);
          if (!j.ok) { message.textContent = j.message; return; }
          sauver({ licence: j.cle, licenceOk: true, famille: j.famille, machine, iaModule: j.parler, ia: false });
          if (!j.parler) note("Le monde Parler ne fait pas partie de cette licence : l'IA n'est pas disponible.");
          dessiner();
        } catch (e) { message.textContent = e.message || 'Le serveur des licences ne répond pas.'; }
        finally { activer.disabled = false; }
      };
      boite.append(
        el('p', { class: 'aide', textContent: "Avec le numéro de licence d'Eyzi, une nouvelle question est envoyée à l'IA, qui propose des cases adaptées. 200 questions par mois pour la famille, toutes les tablettes ensemble. Sans licence, ou au-delà, Eyzi devine les réponses lui-même, sans réseau." }),
        el('label', { textContent: 'Le numéro de licence' }),
        el('div', { class: 'boutons' }, cle, activer),
        message,
        el('p', { class: 'aide', textContent: 'Ce navigateur compte comme une tablette de la licence.' }),
      );
      return;
    }
    const caseIa = el('input', { type: 'checkbox', checked: r.ia && r.iaTexte === TEXTE_IA, disabled: !r.iaModule });
    caseIa.onchange = () => accorderIa(caseIa.checked);
    const labelIa = r.iaModule
      ? el('label', {}, caseIa, " J'active l'IA : j'ai lu ce qui est envoyé et je donne mon accord, comme parent ou représentant légal.")
      : el('p', { class: 'aide', textContent: "Le monde Parler ne fait pas partie de cette licence : l'IA n'est pas disponible." });
    const liberer = el('button', { type: 'button', class: 'btn', textContent: 'Retirer cet appareil de la licence' });
    liberer.onclick = async () => {
      if (!confirm('Retirer ce navigateur de la licence ? Sa place redeviendra libre pour une autre tablette.')) return;
      liberer.disabled = true;
      try { await IA.liberer(r.licence, r.machine); } catch { /* hors ligne : on l'oublie quand même ici */ }
      sauver({ licenceOk: false, famille: '', iaReste: null, iaMois: '', iaPlein: '' });
      dessiner();
    };
    boite.append(
      el('p', { class: 'aide', textContent: `Licence ${r.famille ? 'de ' + r.famille + ' ' : ''}(${r.licence.slice(0, 8)}…) · cet appareil : ${r.machine}` }),
      el('details', {}, el('summary', { textContent: 'Ce qui est envoyé' }), ...texteAccord()), labelIa,
      ...(r.iaModule ? [el('label', {}, (() => { const c = el('input', { type: 'checkbox', checked: !!r.iaToujours }); c.onchange = basculerIaToujours; return c; })(), " Toujours l'IA (pour montrer Eyzi) : elle répond à toutes les questions, et on l'attend même si le réseau est lent. Chaque question compte dans celles du mois.")] : []),
      ...(derniereMesure ? [el('p', { class: 'aide', textContent: mesureDite() })] : []),
      el('p', { class: 'aide', textContent: texteIa().replace('✨ IA : ', 'Ce mois-ci : ').replace('✨ IA prête', 'Le compteur s’affiche après la première question.') + " Une question déjà posée redonne les mêmes cases, sans compter. Le bouton « ✨ D'autres cases » redemande à l'IA." }),
      sectionCle(sauver),
      el('div', { class: 'boutons' }, liberer),
    );
  };
  dessiner();
  return boite;
}

function note(t) {
  document.querySelectorAll('.note').forEach((x) => x.remove());
  const n = el('div', { class: 'note', textContent: t });
  document.body.append(n);
  setTimeout(() => n.remove(), 2500);
}

// ---------------------------------------------------------------- démarrage

function appliquerReglages() {
  const r = R();
  if (r.mode === 'souris') Object.assign(r, { mode: 'regard', essaiSouris: true }); // ancien réglage « Souris (pour essayer) »
  regard.regler({ mode: edition ? 'toucher' : r.mode, essai: r.essaiSouris, fixation: r.fixation, decouverte: r.decouverte });
  reglerVoix(r.voix);
  reglerPrenom(r.prenom);
  $('#prenom').textContent = r.prenom || '';
  $('#etat-regard').textContent = r.mode === 'toucher' ? '👆 Au doigt ou à la souris' : `👁 Avec les yeux (${secondes(r.fixation)})`;
  const ia = $('#etat-ia');
  const allumee = r.ia && r.iaTexte === TEXTE_IA && r.licenceOk;
  ia.hidden = !allumee;
  ia.textContent = texteIa();
  $('#ia-allumer').hidden = !!allumee;
  $('#ia-allumer').textContent = r.licenceOk ? '⚠ IA éteinte : l’allumer' : '🔑 Sans IA : il faut une licence';
  const t = $('#ia-toujours');
  t.hidden = ia.hidden;
  t.textContent = r.iaToujours ? '✨ Toujours l’IA : oui' : '✨ Toujours l’IA : non';
  t.classList.toggle('actif', !!r.iaToujours);
}

/** Pour montrer Eyzi : toutes les questions passent par l'IA, et on l'attend même si le réseau est lent. */
function basculerIaToujours() {
  R().iaToujours = !R().iaToujours; D.ecrire(); appliquerReglages(); reveillerIa();
  note(R().iaToujours ? "Toutes les questions passent par l'IA, et on l'attend." : "Eyzi répond tout de suite aux questions simples, et n'attend l'IA que 4 secondes.");
}

/** « ✨ IA : 87 questions ce mois-ci » (ce que le serveur a dit la dernière fois). */
function texteIa() {
  const r = R();
  if (cleClaude()) return '✨ IA : votre clé Claude';
  if (r.iaPlein === moisCourant()) return '✨ IA : questions du mois utilisées';
  if (r.iaMois === moisCourant() && typeof r.iaReste === 'number') return `✨ IA : ${r.iaReste} question${r.iaReste > 1 ? 's' : ''} ce mois-ci`;
  return '✨ IA prête';
}

$('#poser').addEventListener('submit', (e) => { e.preventDefault(); poserQuestion($('#question').value); });
document.querySelectorAll('#accueil [data-action]').forEach((b) => {
  b.onclick = () => ({ allumer: allumerIa, ia: basculerIaToujours, reglages: () => ouvrirReglages(), mode: ouvrirChoixMode }[b.dataset.action] || (() => ouvrirPlanning()))();
});
$('#feuille').addEventListener('click', (e) => { if (e.target.id === 'feuille') $('#panneau .fermer')?.click(); });

// 🎤 La question dite à voix haute : une barre montre que la tablette entend, et ce qu'elle comprend.
let ecoute = null, jetonPrete = null;

/** L'accès Azure : la clé de la famille (reçue de la tablette), sinon celui qu'Eyzi prête à certaines licences. */
async function accesAzure() {
  const a = etat.profil && etat.profil.azure;
  if (a && a.cle) return { cle: a.cle, region: a.region || 'francecentral' };
  if (jetonPrete && jetonPrete.jusqua > Date.now()) return jetonPrete;
  if (jetonPrete === false || !R().licenceOk) return null;
  jetonPrete = (await IA.jetonAzure(R().licence, R().machine)) || false;
  return jetonPrete || null;
}

/** source : le son d'un appel, pour faire des cases avec ce que dit le proche (sinon, le micro). */
async function demarrerEcoute(source) {
  reveillerIa();
  if (!(source instanceof MediaStream)) source = null;
  if (ecoute) { ecoute.arreter(true); return; }
  const acces = await accesAzure();
  // La voix ne reste pas sur l'appareil : on le dit une fois, avant la première écoute.
  const par = acces ? 'azure' : 'navigateur';
  if (R().dictee !== par) {
    const qui = acces ? "le service Azure de Microsoft, comme sur la tablette" : "le service de votre navigateur (Google, Apple ou Microsoft selon l'appareil)";
    if (!confirm(`Pour écrire votre question, la voix est envoyée à ${qui}. Eyzi ne la reçoit pas et ne la garde pas.\n\nUtiliser le micro ?`)) return;
    R().dictee = par; D.ecrire();
  }
  window.speechSynthesis?.cancel(); // Eyzi se tait : il s'écouterait lui-même
  const barre = $('#ecoute'), texte = $('#ecoute-texte'), jauge = $('#ecoute-niveau');
  let fort = 0;
  jauge.parentElement.hidden = true; // montrée dès que le son est mesuré (pas sur iPad avec la dictée d'Apple)
  barre.hidden = false; barre.classList.remove('prete');
  texte.textContent = 'Un instant…';
  $('#micro').classList.add('ecoute');
  const moi = ecoute = ecouter({
    acces, source, mots: motsMaison(),
    pret: () => { barre.classList.add('prete'); if (!texte.dataset.dit) texte.textContent = 'Je vous écoute, parlez…'; },
    partiel: (t) => { texte.dataset.dit = '1'; texte.textContent = t; },
    niveau: (n) => { jauge.parentElement.hidden = false; fort = Math.max(fort, n); jauge.style.transform = `scaleX(${Math.max(0.03, n)})`; },
  });
  try {
    const t = await moi.fini;
    if (t) poserQuestion(t);
    else if (!moi.annule) note(fort > 0.08 ? "Je vous ai entendu, mais je n'ai pas compris. Réessayez, plus près du micro." : "Je n'ai rien entendu. Vérifiez que le bon micro est choisi et qu'il n'est pas coupé.");
  } catch (e) { note(e.message); } finally {
    if (ecoute === moi) ecoute = null;
    barre.hidden = true; delete texte.dataset.dit; $('#micro').classList.remove('ecoute');
  }
}
/** La question se prépare : le serveur aussi. */
function reveillerIa() { if (iaPrete()) IA.reveiller(R().licence, R().machine); }
$('#question').addEventListener('focus', reveillerIa);
$('#micro').onclick = demarrerEcoute;
$('#ecoute-fini').onclick = () => ecoute && ecoute.arreter(true);
$('#ecoute-annuler').onclick = () => { if (ecoute) { ecoute.annule = true; ecoute.arreter(false); } };

chargerPictos().then(() => { if (vue && vue.redessiner) vue.redessiner(); else montrerAccueil(); });
montrerAccueil();
nouvellesDeLaTablette().finally(() => {
  if ($('#feuille').hidden) questionsDuDebut();
  if (etat.lien || !dicteeNavigateur) preparer();
  ouvrirLaLigne();
  reveillerIa();
});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// pour les essais automatiques
window.eyzi = { regard, poserQuestion, etat };
