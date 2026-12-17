// Fabrique ../MesPremiersJeux/Lib/Amis.cs à partir de catalogue.js, après avoir tout vérifié :
// un ami pour chacun des 366 jours, personne en double, et une image pour chacun (un dessin d'ici ou une image de la banque).
//   node fabrique-calendrier.js            vérifier et écrire Lib/Amis.cs
//   node fabrique-calendrier.js --verifier  vérifier seulement
const fs = require('fs'), path = require('path');
const { AMIS, CALENDRIER, PAQUES } = require('./catalogue.js');
const DESSINS = require('./dessins.js');
const ICI = __dirname, IMAGES = path.join(ICI, '..', 'MesPremiersJeux', 'Images'), SORTIE = path.join(ICI, '..', 'MesPremiersJeux', 'Lib', 'Amis.cs');
const JOURS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const erreurs = [], avis = [];

// l'année, jour après jour
const annee = [];
for (let m = 1; m <= 12; m++) {
  const cles = (CALENDRIER[m] || '').trim().split(/\s+/).filter(Boolean);
  if (cles.length !== JOURS[m - 1]) erreurs.push(`${MOIS[m - 1]} : ${cles.length} amis pour ${JOURS[m - 1]} jours`);
  cles.forEach((c, i) => annee.push({ cle: c, quand: `${i + 1 === 1 ? '1er' : i + 1} ${MOIS[m - 1]}` }));
}
const tous = [...annee, ...PAQUES.map((c, i) => ({ cle: c, quand: i ? 'lundi de Pâques' : 'dimanche de Pâques' }))];
const vus = {};
for (const a of tous) {
  if (!AMIS[a.cle]) { erreurs.push(`${a.quand} : « ${a.cle} » n'est pas dans AMIS`); continue; }
  if (vus[a.cle]) erreurs.push(`« ${a.cle} » vient deux fois : ${vus[a.cle]} et ${a.quand}`);
  vus[a.cle] = a.quand;
  const [nom, phrase] = AMIS[a.cle];
  if (!nom || !phrase || !/[!?.]$/.test(phrase)) erreurs.push(`« ${a.cle} » : nom ou phrase à revoir`);
  a.dessin = !!DESSINS[a.cle];
  a.img = a.dessin ? 'amis\\' + a.cle : a.cle;
  const fichier = path.join(IMAGES, a.dessin ? 'amis' : '', a.cle + '.png');
  if (!fs.existsSync(fichier)) erreurs.push(`« ${a.cle} » (${a.quand}) : pas d'image ${path.relative(IMAGES, fichier)}${a.dessin ? ' — lancer node fabrique-amis.js' : ''}`);
  if (a.dessin && fs.existsSync(path.join(IMAGES, a.cle + '.png'))) avis.push(`« ${a.cle} » existe aussi dans la banque : c'est le dessin d'ici qui sert`);
}
for (const c of Object.keys(DESSINS)) if (!vus[c]) avis.push(`le dessin « ${c} » ne vient aucun jour`);
for (const c of Object.keys(AMIS)) if (!vus[c]) avis.push(`« ${c} » est dans AMIS mais ne vient aucun jour`);
if (fs.existsSync(path.join(IMAGES, 'amis'))) for (const f of fs.readdirSync(path.join(IMAGES, 'amis'))) if (!vus[f.replace(/\.png$/, '')]) avis.push(`Images/amis/${f} ne sert à personne`);

// Pâques (calcul de Meeus) : le même qu'en C#, vérifié ici sur des années connues
const paques = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451); return [Math.floor((h + l - 7 * m + 114) / 31), (h + l - 7 * m + 114) % 31 + 1]; };
for (const [y, m, j] of [[2024, 3, 31], [2025, 4, 20], [2026, 4, 5], [2027, 3, 28], [2028, 4, 16], [2030, 4, 21], [2038, 4, 25]]) { const p = paques(y); if (p[0] !== m || p[1] !== j) erreurs.push(`Pâques ${y} : calculé ${p[1]}/${p[0]}, attendu ${j}/${m}`); }

const nDessins = tous.filter(a => a.dessin).length;
console.log(`${tous.length} amis : ${nDessins} dessinés ici, ${tous.length - nDessins} de la banque d'images.`);
avis.forEach(a => console.log('  · ' + a));
if (erreurs.length) { erreurs.forEach(e => console.log('  ✗ ' + e)); console.log(`${erreurs.length} erreur(s) : Lib/Amis.cs n'est pas écrit.`); process.exit(1); }
if (process.argv.includes('--verifier')) { console.log('Tout est en ordre.'); process.exit(0); }

const cs = s => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
const ligne = a => `new Ami(${cs(a.img)}, ${cs(AMIS[a.cle][0])}, ${cs(AMIS[a.cle][1])})`;
const code = `// FICHIER FABRIQUÉ par desktop/amis/fabrique-calendrier.js à partir de desktop/amis/catalogue.js.
// Ne pas le modifier à la main : changer le catalogue, puis relancer la fabrique.
using System;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// L'AMI DU JOUR : chaque jour de l'année, l'accueil présente un ami différent (son image, son nom avec l'article, et sa
    /// petite phrase, dite à voix haute quand on le regarde). ${annee.length} amis, un par jour, plus ceux de Pâques : des animaux,
    /// des métiers, des héros d'histoires, des amis de fête et de saison. Ils suivent l'année : la galette le 6 janvier,
    /// le muguet le 1er mai, le feu d'artifice le 14 juillet, la citrouille à Halloween, le Père Noël le 25 décembre…
    /// </summary>
    public static class Amis
    {
        public struct Ami
        {
            /// <summary>Le nom de son image (dans Images, sans extension ; « amis\\… » pour les dessins des amis du jour).</summary>
            public string Img;
            /// <summary>Son nom avec l'article : « le hérisson », « l'abeille ».</summary>
            public string Nom;
            /// <summary>Sa petite phrase.</summary>
            public string Phrase;
            public Ami(string img, string nom, string phrase) { Img = img; Nom = nom; Phrase = phrase; }
        }

        /// <summary>Un ami par jour, du 1er janvier au 31 décembre d'une année de 366 jours (le 29 février compris).</summary>
        private static readonly Ami[] Tous =
        {
${annee.map(a => `            ${ligne(a)}, // ${a.quand}`).join('\n')}
        };

        /// <summary>Ceux de Pâques, dont la date change chaque année : le dimanche, puis le lundi.</summary>
        private static readonly Ami DePaques = ${ligne(tous[annee.length])};
        private static readonly Ami DuLundiDePaques = ${ligne(tous[annee.length + 1])};

        /// <summary>L'ami de ce jour-là (le même toute la journée, un autre le lendemain, le même l'année suivante).</summary>
        public static Ami DuJour(DateTime d)
        {
            var paques = Paques(d.Year);
            if (d.Date == paques) return DePaques;
            if (d.Date == paques.AddDays(1)) return DuLundiDePaques;
            return Tous[new DateTime(2024, d.Month, d.Day).DayOfYear - 1]; // 2024 : une année de 366 jours
        }

        /// <summary>Le dimanche de Pâques de cette année-là (calcul de Meeus).</summary>
        public static DateTime Paques(int annee)
        {
            int a = annee % 19, b = annee / 100, c = annee % 100, d = b / 4, e = b % 4, f = (b + 8) / 25, g = (b - f + 1) / 3;
            int h = (19 * a + b - d - g + 15) % 30, i = c / 4, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451;
            return new DateTime(annee, (h + l - 7 * m + 114) / 31, (h + l - 7 * m + 114) % 31 + 1);
        }
    }
}
`;
fs.writeFileSync(SORTIE, code);
console.log('écrit', path.relative(path.join(ICI, '..', '..'), SORTIE), `(${annee.length} jours + Pâques)`);
