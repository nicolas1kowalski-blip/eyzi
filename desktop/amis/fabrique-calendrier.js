// Fabrique ../MesPremiersJeux/Lib/Amis.cs à partir de catalogue.js, après avoir tout vérifié (annee.js) :
// un ami pour chacun des 366 jours, rien que du vivant (aucun objet), personne prévu deux fois, une image pour chacun
// (un dessin d'ici ou une image permise de la banque). Un jour dont l'ami n'est pas encore dessiné est tenu par un ami en visite.
//   node fabrique-calendrier.js             vérifier et écrire Lib/Amis.cs
//   node fabrique-calendrier.js --verifier  vérifier seulement
//   node fabrique-calendrier.js --complet   refuser les visites : chaque jour doit avoir son ami à lui (le calendrier fini)
const fs = require('fs'), path = require('path');
const { annee, paques, erreurs, avis, AMIS, image, dessine } = require('./annee.js');
const ICI = __dirname, SORTIE = path.join(ICI, '..', 'MesPremiersJeux', 'Lib', 'Amis.cs');
const tous = [...annee, ...paques];
const visites = annee.filter(a => a.visite);
if (process.argv.includes('--complet')) for (const a of visites) erreurs.push(`${a.quand} : « ${a.prevu} » n'est pas prêt`);

// Pâques (calcul de Meeus) : le même qu'en C#, vérifié ici sur des années connues
const dimanche = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451); return [Math.floor((h + l - 7 * m + 114) / 31), (h + l - 7 * m + 114) % 31 + 1]; };
for (const [y, m, j] of [[2024, 3, 31], [2025, 4, 20], [2026, 4, 5], [2027, 3, 28], [2028, 4, 16], [2030, 4, 21], [2038, 4, 25]]) { const p = dimanche(y); if (p[0] !== m || p[1] !== j) erreurs.push(`Pâques ${y} : calculé ${p[1]}/${p[0]}, attendu ${j}/${m}`); }

const prets = tous.filter(a => !a.visite), nDessins = prets.filter(a => dessine(a.cle)).length;
console.log(`${tous.length} jours : ${prets.length} amis à leur jour (${nDessins} dessinés ici, ${prets.length - nDessins} de la banque d'images)` +
  (visites.length ? `, ${visites.length} jours tenus par un ami en visite (écart le plus court : ${Math.min(...visites.map(a => a.ecart))} jours).` : '.'));
if (visites.length) console.log('  à venir : ' + visites.map(a => a.prevu).join(' '));
avis.forEach(a => console.log('  · ' + a));
if (erreurs.length) { erreurs.forEach(e => console.log('  ✗ ' + e)); console.log(`${erreurs.length} erreur(s) : Lib/Amis.cs n'est pas écrit.`); process.exit(1); }
if (process.argv.includes('--verifier')) { console.log('Tout est en ordre.'); process.exit(0); }

const cs = s => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
const ligne = a => `new Ami(${cs(image(a.cle))}, ${cs(AMIS[a.cle][0])}, ${cs(AMIS[a.cle][1])})`;
const code = `// FICHIER FABRIQUÉ par desktop/amis/fabrique-calendrier.js à partir de desktop/amis/catalogue.js.
// Ne pas le modifier à la main : changer le catalogue, puis relancer la fabrique.
using System;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// L'AMI DU JOUR : chaque jour de l'année, l'accueil présente un ami différent (son image, son nom avec l'article, et sa
    /// petite phrase, dite à voix haute quand on le regarde). ${annee.length} jours, plus ceux de Pâques. Rien que du vivant : des
    /// animaux, des gens (métiers, artistes, sportifs, famille) et des personnages d'histoires et de fêtes, jamais un objet.
    /// Ils suivent l'année : le roi le jour de la galette, Cupidon le 14 février, l'hirondelle au printemps, l'artificière
    /// le 14 juillet, la sorcière à Halloween, le Père Noël le 25 décembre…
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
${annee.map(a => `            ${ligne(a)}, // ${a.quand}${a.visite ? ' (en visite, en attendant « ' + a.prevu + ' »)' : ''}`).join('\n')}
        };

        /// <summary>Ceux de Pâques, dont la date change chaque année : le dimanche, puis le lundi.</summary>
        private static readonly Ami DePaques = ${ligne(paques[0])};
        private static readonly Ami DuLundiDePaques = ${ligne(paques[1])};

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
