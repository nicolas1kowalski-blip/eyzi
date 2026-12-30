using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Runtime.Serialization.Json;

namespace MesPremiersJeux.Ado
{
    /// <summary>
    /// Les réglages du mode ado, dans LEUR fichier (ado.ini), jamais dans ceux du mode enfant. Absent, illisible ou neuf : le mode ado
    /// est éteint. Rien de ce que fait l'ado n'est noté : ni ses phrases, ni ses réponses, ni ses leçons.
    /// </summary>
    public sealed class AdoReglages
    {
        public bool Actif;                 // éteint par défaut
        public string Theme = "ocean";
        public int Ton = 1;                // 0 posé, 1 normal, 2 cool
        public int Cases = 6;              // 4, 6 ou 12 cases par écran dans Parler
        public bool Sensibles = true;      // la leçon sur la puberté est montrée

        private static string Fichier => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "ado.ini");

        public static AdoReglages Lire()
        {
            var r = new AdoReglages();
            try
            {
                if (!File.Exists(Fichier)) return r;
                foreach (var ligne in File.ReadAllLines(Fichier))
                {
                    int i = ligne.IndexOf('=');
                    if (i < 1) continue;
                    string cle = ligne.Substring(0, i).Trim(), v = ligne.Substring(i + 1).Trim();
                    if (cle == "actif") r.Actif = v == "1";
                    else if (cle == "theme") r.Theme = v;
                    else if (cle == "ton" && int.TryParse(v, out var t)) r.Ton = Math.Max(0, Math.Min(2, t));
                    else if (cle == "cases" && int.TryParse(v, out var c)) r.Cases = c <= 4 ? 4 : c <= 6 ? 6 : 12;
                    else if (cle == "sensibles") r.Sensibles = v != "0";
                }
            }
            catch (Exception ex) { Lib.Log.Write("ado", "Réglages illisibles, mode ado éteint : " + ex.Message); return new AdoReglages(); }
            return r;
        }

        public void Garder()
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(Fichier));
                File.WriteAllLines(Fichier, new[] { "actif=" + (Actif ? "1" : "0"), "theme=" + Theme, "ton=" + Ton.ToString(CultureInfo.InvariantCulture), "cases=" + Cases.ToString(CultureInfo.InvariantCulture), "sensibles=" + (Sensibles ? "1" : "0") });
            }
            catch (Exception ex) { Lib.Log.Write("ado", "Réglages non gardés : " + ex.Message); }
        }
    }

    // ───────────── Les leçons et les mots (Ado/Donnees, fabriqués par desktop/ado) ─────────────
    public sealed class JFamille { public string id, nom, couleur; }
    public sealed class JPoint { public double x, y; public string titre, dit; }
    public sealed class JEtape { public string titre, dit, image, son; public int pouls; }
    public sealed class JAgir { public string consigne; public JEtape[] etapes; }
    public sealed class JChoix { public string image, texte; public bool juste; }
    public sealed class JEssai { public string question, oui; public JChoix[] choix; }
    public sealed class JDebat { public string phrase, suite; }
    public sealed class JLecon
    {
        public string id, famille, matiere, titre, question, couleur, image; public bool sensible;
        public JPoint[] points; public JAgir agir; public JEssai[] essais; public JDebat[] debat; public string[] dire;
    }
    public sealed class JLecons { public JFamille[] familles; public JLecon[] lecons; }
    public sealed class JMot { public string l; public string[] t; public int picto; public bool seul; }
    public sealed class JPage { public string nom, dit, couleur; public JMot[] cases; }

    public static class AdoDonnees
    {
        public static string Dossier => Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Ado", "Donnees");
        private static JLecons _lecons; private static JPage[] _mots;
        public static JLecons Lecons => _lecons ?? (_lecons = Lire<JLecons>("lecons.json"));
        public static JPage[] Mots => _mots ?? (_mots = Lire<JPage[]>("mots.json"));

        private static T Lire<T>(string nom)
        {
            using (var f = File.OpenRead(Path.Combine(Dossier, nom))) return (T)new DataContractJsonSerializer(typeof(T)).ReadObject(f);
        }

        /// <summary>« fatigué{|e} » : la forme pour un garçon, ou pour une fille.</summary>
        public static string Accorder(string t, bool garcon) =>
            System.Text.RegularExpressions.Regex.Replace(t ?? "", @"\{([^|{}]*)\|([^|{}]*)\}", m => m.Groups[garcon ? 1 : 2].Value);
    }
}
