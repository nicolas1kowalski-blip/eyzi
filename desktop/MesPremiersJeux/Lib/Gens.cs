using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Media;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 👪 LES GENS DE L'ENFANT, UNE SEULE FOIS CHACUN. Le carnet des appels, le passeport et les photos de famille restent rangés où ils
    /// sont ; ici on voit que « Mamie » est la même partout. Sa photo, mise à un seul endroit, sert dans les trois ; elle est dans la page
    /// « Les gens », dans ses appels et dans « Ma famille ». Rien n'est recopié ni effacé : si un endroit change, les autres suivent.
    /// </summary>
    public static class Gens
    {
        public sealed class Personne
        {
            /// <summary>Le nom que l'enfant voit et entend (« Maman », « Mamie Jeanne », « Tata Julie »).</summary>
            public string Nom; public string Photo;
            public Passeport.Fiche Fiche; public Appels.Proche Proche;
            /// <summary>Connue de la page « Les gens » avant le passeport : une photo de famille, ou un proche qui a mis son visage.</summary>
            public bool Ancienne;
        }

        private static bool Egal(string a, string b) => string.Equals((a ?? "").Trim(), (b ?? "").Trim(), StringComparison.CurrentCultureIgnoreCase);
        private static QuiEstCe.Connu Connu(Passeport.Fiche f) => new QuiEstCe.Connu { Rub = f.Rub, Cle = f.Role, Titre = f.Titre, Sous = f.Sous, Prenom = f.Prenom, Surnom = f.Surnom };
        /// <summary>Une fiche où l'on reconnaît quelqu'un (pas « Mon école », pas « la piscine »).</summary>
        private static bool Quelquun(Passeport.Fiche f) => (f.Rub == "famille" || f.Rub == "ecole" || f.Rub == "aides" || f.Rub == Passeport.Cachee) && f.Role != "ecole" && f.Role != "classe";
        private static Passeport.Fiche Trouver(string nom, List<Passeport.Fiche> l, bool net = false) { int i = QuiEstCe.Trouver(nom, l.Select(Connu).ToList(), net); return i < 0 ? null : l[i]; }

        /// <summary>Qui est qui : d'abord ceux que le parent a reliés lui-même sur son téléphone, puis les noms. Un proche, une fiche.</summary>
        private static Dictionary<string, Passeport.Fiche> Relier(List<Appels.Proche> proches)
        {
            var par = new Dictionary<string, Passeport.Fiche>(StringComparer.Ordinal); var libres = Passeport.Toutes().Concat(Passeport.Cachees()).Where(Quelquun).ToList();
            foreach (var p in proches) { var f = libres.FirstOrDefault(x => x.Appel.Length > 0 && x.Appel == p.Id); if (f != null) { par[p.Id] = f; libres.Remove(f); } }
            libres.RemoveAll(f => f.Appel.Length > 0 && proches.Any(p => p.Id == f.Appel));
            foreach (var p in proches) { if (par.ContainsKey(p.Id)) continue; var f = Trouver(p.Nom, libres); if (f != null) { par[p.Id] = f; libres.Remove(f); } }
            return par;
        }

        private static readonly object Verrou = new object();
        private static List<Personne> _tous; private static DateTime _quand;
        /// <summary>Tous ses gens, sans doublon : ceux de la page « Les gens » d'abord, dans leur ordre ; puis le passeport (papa, maman, frères et sœurs…) ; puis les autres proches des appels.</summary>
        public static List<Personne> Tous()
        {
            lock (Verrou)
            {
                if (_tous != null && (DateTime.UtcNow - _quand).TotalSeconds < 2) return _tous;      // le tableau la demande pour chacune de ses cases
                var l = new List<Personne>();
                try
                {
                    var proches = Appels.Liste(); var liens = Relier(proches); var fiches = Passeport.Toutes().Where(Quelquun).ToList();
                    Passeport.Fiche De(Appels.Proche p) => p != null && liens.TryGetValue(p.Id, out var f) && f.Rub != Passeport.Cachee ? f : null;
                    foreach (var (nom, photo) in UserContent.LoadFamily(false))
                    {
                        var p = proches.FirstOrDefault(x => Egal(x.Nom, nom)); var f = De(p) ?? Trouver(nom, fiches);
                        if (f != null && l.Any(x => x.Fiche == f)) f = null;      // deux photos de maman : la fiche va avec la première
                        if (p == null && f != null) p = proches.FirstOrDefault(x => De(x) == f);
                        l.Add(new Personne { Nom = nom, Photo = photo, Fiche = f, Proche = p, Ancienne = true });
                    }
                    bool DejaLa(Appels.Proche p) => l.Any(x => x.Proche == p || Egal(x.Nom, p.Nom) || x.Fiche != null && x.Fiche == De(p));
                    foreach (var p in proches) { var v = Visages.Chemin(p); if (v != null && !DejaLa(p)) l.Add(new Personne { Nom = p.Nom, Photo = v, Fiche = De(p), Proche = p, Ancienne = true }); }
                    foreach (var f in fiches)
                    {
                        if (l.Any(x => x.Fiche == f)) continue;
                        var p = proches.FirstOrDefault(x => De(x) == f); var nom = p?.Nom ?? NomDe(f); if (nom.Length == 0 || l.Any(x => Egal(x.Nom, nom))) continue;
                        l.Add(new Personne { Nom = nom, Photo = f.Photo ?? Visages.Chemin(p), Fiche = f, Proche = p });
                    }
                    foreach (var p in proches) if (!DejaLa(p)) l.Add(new Personne { Nom = p.Nom, Fiche = De(p), Proche = p });
                }
                catch (Exception ex) { Log.Write("gens", ex.Message); }
                _tous = l; _quand = DateTime.UtcNow; return l;
            }
        }
        /// <summary>Quelqu'un vient d'être ajouté, ou une photo vient de changer.</summary>
        public static void Oublier() { lock (Verrou) _tous = null; }

        /// <summary>Le nom qu'on donne à quelqu'un du passeport : papa reste « Papa » ; les autres, leur surnom s'ils en ont un.</summary>
        private static string NomDe(Passeport.Fiche f) => f.Role == "papa" || f.Role == "maman" || f.Surnom.Length == 0 || f.Surnom.Length > 20 ? f.Titre : char.ToUpper(f.Surnom[0]) + f.Surnom.Substring(1);

        public static Appels.Proche ProcheDe(Passeport.Fiche f) => f == null ? null : Tous().FirstOrDefault(x => x.Proche != null && (x.Fiche == f || Virtuelle(f) && "appel-" + x.Proche.Id == f.Id))?.Proche;
        /// <summary>La photo d'une fiche : la sienne, sinon celle que la même personne a mise ailleurs (ses appels, les photos de famille).</summary>
        public static string PhotoDe(Passeport.Fiche f)
        {
            if (f == null || f.Photo != null || !Quelquun(f)) return f?.Photo;
            try { var x = Tous().FirstOrDefault(q => q.Fiche == f); return x == null ? null : Visages.Chemin(x.Proche) ?? x.Photo; } catch { return null; }
        }
        /// <summary>La photo à montrer pour ce nom, d'où qu'elle vienne ; null si on ne sait pas qui c'est. <paramref name="net"/> : une réponse
        /// (« Mamie »), pas un bout de phrase (« jouer avec papa »).</summary>
        public static string PhotoPour(string nom, bool net = false)
        {
            try
            {
                var tous = Tous(); var x = tous.FirstOrDefault(p => Egal(p.Nom, nom) && p.Photo != null); if (x != null) return x.Photo;
                var f = Trouver(nom, tous.Where(p => p.Fiche != null).Select(p => p.Fiche).ToList(), net); return f == null ? null : tous.First(p => p.Fiche == f).Photo ?? f.Photo;
            }
            catch { return null; }
        }

        /// <summary>Ce qui part à l'IA ne nomme pas ceux que seuls le passeport et le carnet des appels connaissent : elle lit « ma tante », pas « Tata Julie ».</summary>
        public static string SansNoms(string texte)
        {
            try { return QuiEstCe.SansNoms(texte, Tous().Where(p => !p.Ancienne).SelectMany(p => new[] { p.Nom, p.Fiche?.Titre }.Where(n => !string.IsNullOrWhiteSpace(n)).Distinct().Select(n => new KeyValuePair<string, string>(n, p.Fiche?.Role)))); }
            catch (Exception ex) { Log.Write("gens", ex.Message); return ""; }      // dans le doute, rien ne part
        }

        // ------------------------------------------------------------------ « Ma famille », dans le passeport
        private static bool Virtuelle(Passeport.Fiche f) => f.Id.StartsWith("appel-", StringComparison.Ordinal);
        /// <summary>Les fiches d'une rubrique, et ceux des appels que le passeport ne connaît pas encore : « Mamie » y est déjà, le parent peut compléter.</summary>
        public static List<Passeport.Fiche> De(string rub)
        {
            var l = Passeport.De(rub); if (rub != "famille" && rub != "ecole" && rub != "aides") return l;
            try
            {
                var liens = Relier(Appels.Liste());
                foreach (var p in Appels.Liste().Where(p => !liens.ContainsKey(p.Id)))
                {
                    var d = QuiEstCe.Decouper(p.Nom); if (d.Role == null || d.Role.Rub != rub) continue;
                    var texte = QuiEstCe.Phrase(d.Role, d.Reste);
                    l.Add(new Passeport.Fiche { Id = "appel-" + p.Id, Maj = "", Cree = "9", Rub = rub, Role = d.Role.Cle, Titre = char.ToUpper(p.Nom[0]) + p.Nom.Substring(1), Sous = "", Prenom = d.Reste, Surnom = "", Appel = p.Id, Texte = texte, Mot = d.Role.Picto, Photo = PhotoPour(p.Nom),
                        Phrases = { new Passeport.Phrase { Cle = "qui", Texte = texte, Mot = d.Role.Picto } } });
                }
                return Passeport.Ranger(l);
            }
            catch (Exception ex) { Log.Write("gens", ex.Message); return l; }
        }
        public static List<Passeport.Fiche> Toutes() => Passeport.Rubriques.SelectMany(r => De(r.Id)).ToList();

        // ------------------------------------------------------------------ montrer
        /// <summary>La photo de quelqu'un dans un carré : trop haute, on garde plutôt le haut (les visages y sont).</summary>
        public static Brush Carre(string chemin, int pixels)
        {
            var im = UserContent.LoadBitmap(chemin, pixels); if (im == null) return null;
            double r = (double)im.PixelWidth / im.PixelHeight;
            return new ImageBrush(im) { Viewbox = r > 1 ? new Rect((1 - 1 / r) / 2, 0, 1 / r, 1) : new Rect(0, (1 - r) * 0.28, 1, r), Stretch = Stretch.Fill };
        }
    }
}
