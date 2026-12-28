// Le banc d'essai du miroir magique : il joue une vraie vidéo (un adulte, une vidéo libre) à la place de la caméra, avec le
// vrai suivi du visage et le vrai moteur du jeu, et écrit une image SVG par instant demandé.
//   mono banc-miroir.exe <dossier> <vidéo brute BGRA> <largeur> <hauteur> <images/s> <images jpg : dossier> <choix> <une image toutes les n>
// <choix> : « 0.5 c:0|1.5 f:1|2.0 c:3|… » (l'instant, la zone) ; « rien » à la place de la vidéo : sans caméra.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;
using MesPremiersJeux.Games;
using MesPremiersJeux.Lib.Visage;

static class BancMiroir
{
    static readonly CultureInfo Inv = CultureInfo.InvariantCulture;
    static readonly FieldInfo[] Champs = typeof(VisageVu).GetFields().Where(f => f.FieldType == typeof(double)).ToArray();

    static void Main(string[] a)
    {
        string dossier = a[0], video = a[1]; Directory.CreateDirectory(dossier);
        if (a[6].StartsWith("essaie ")) { Essaie(a); return; }
        int l = int.Parse(a[2]), h = int.Parse(a[3]); double ips = double.Parse(a[4], Inv); int chaque = int.Parse(a[7]);
        var choix = a[6].Split(new[] { '|' }, StringSplitOptions.RemoveEmptyEntries).Select(c => c.Split(' ')).Select(c => new KeyValuePair<double, string>(double.Parse(c[0], Inv), c[1])).ToList();
        var vus = video == "rien" ? null : Suivi(video, l, h, ips);
        double t = 0, voix = 0; var journal = new StringBuilder();
        var m = new MiroirMoteur(7) { Prenom = "Laura" };
        m.Dit = s => { journal.AppendLine(t.ToString("0.00", Inv) + "  VOIX  " + s); voix = t + .5 + s.Length * .055; }; m.VoixOccupee = () => t < voix;
        m.Son = (s, i) => journal.AppendLine(t.ToString("0.00", Inv) + "  SON   " + s); m.Bravo = () => journal.AppendLine(t.ToString("0.00", Inv) + "  BRAVO"); m.Demande = s => journal.AppendLine(t.ToString("0.00", Inv) + "  DEMANDE " + s);
        m.Demarre(); if (vus == null) m.SansCamera(); else m.Camera(l, h);
        int n = vus?.Count ?? (int)(double.Parse(a[4], Inv) * 30), image = 0;
        for (int i = 0; i < n; i++)
        {
            t = i / (vus == null ? 30.0 : ips);
            while (choix.Count > 0 && choix[0].Key <= t) { m.Appuie(choix[0].Value); choix.RemoveAt(0); }
            m.Regard(610 + 300 * Math.Sin(t * 1.4), 380 + 160 * Math.Sin(t * .9));
            if (vus != null) m.Voit(vus[i]);
            for (int k = 0; k < 2; k++) m.Avance((vus == null ? 1 / 30.0 : 1 / ips) / 2);
            if (i % chaque != 0) continue;
            string fond = vus == null ? "" : Image(m, a[5], i, l, h);
            File.WriteAllText(Path.Combine(dossier, (image++).ToString("0000") + ".svg"), Banc.Svg(m, fond));
        }
        File.WriteAllText(Path.Combine(dossier, "journal.txt"), journal.ToString()); Console.WriteLine(image + " images\n" + journal);
    }

    /// <summary>L'image de la caméra, en miroir et déformée comme dans l'application.</summary>
    static string Image(MiroirMoteur m, string dossier, int i, int l, int h)
    {
        string f(double v) => v.ToString("0.####", Inv);
        string teinte = m.VieillePhoto ? "<filter id=\"sepia\"><feColorMatrix type=\"matrix\" values=\".393 .769 .189 0 0 .349 .686 .168 0 0 .272 .534 .131 0 0 0 0 0 1 0\"/></filter>" : "";
        return teinte + $"<g transform=\"translate({f(MiroirMoteur.DefCX)},{f(MiroirMoteur.DefCY)}) skewX({f(m.Biais)}) scale({f(m.DefX)},{f(m.DefY)}) translate({f(-MiroirMoteur.DefCX)},{f(-MiroirMoteur.DefCY)})\">"
            + $"<g transform=\"translate({f(m.ImageX + l * m.ImageK)},{f(m.ImageY)}) scale({f(-m.ImageK)},{f(m.ImageK)})\"><image href=\"file://{dossier}/{i + 1:0000}.jpg\" width=\"{l}\" height=\"{h}\" {(m.VieillePhoto ? "filter=\"url(#sepia)\"" : "")}/></g></g>";
    }

    /// <summary>« essaie famille image » : chaque pièce d'une famille, l'une après l'autre, sur le visage d'une même image de la vidéo.</summary>
    static void Essaie(string[] a)
    {
        int l = int.Parse(a[2]), h = int.Parse(a[3]); double ips = double.Parse(a[4], Inv); var q = a[6].Split(' '); int no = int.Parse(q[2]);
        var vus = Suivi(a[1], l, h, ips); int f = Array.FindIndex(MiroirArt.Listes["familles"], x => x[0] == q[1]); int n = MiroirArt.Listes[q[1]].Length;
        for (int i = 0; i < n; i++)
        {
            var m = new MiroirMoteur(7) { Prenom = "Laura", Dit = s => { }, VoixOccupee = () => true, Son = (s, k) => { }, Bravo = () => { }, Demande = s => { } };
            m.Demarre(); m.Camera(l, h);
            for (int k = Math.Max(0, no - 20); k <= no; k++) { m.Voit(vus[k]); m.Avance(.05); m.Avance(.05); }
            m.Appuie("f:" + f); if (i >= 9 && n > 10) m.Appuie("c:-2"); m.Appuie("c:" + i);
            for (int k = 0; k < 60; k++) { m.Voit(vus[no]); m.Avance(.05); }
            string fond = Image(m, a[5], no, l, h);
            File.WriteAllText(Path.Combine(a[0], i.ToString("0000") + ".svg"), Banc.Svg(m, fond).Replace("viewBox=\"0 0 1600 900\"", "viewBox=\"196 14 824 776\"").Replace("width=\"1600\" height=\"900\" viewBox", "width=\"412\" height=\"388\" viewBox"));
        }
        Console.WriteLine(n + " pièces");
    }

    /// <summary>Le suivi du visage, gardé dans un fichier à côté de la vidéo (sous mono, il est lent).</summary>
    static List<List<VisageVu>> Suivi(string video, int l, int h, double ips)
    {
        string garde = video + ".visages"; var r = new List<List<VisageVu>>();
        if (!File.Exists(garde))
        {
            var s = new SuiviVisage(Environment.GetEnvironmentVariable("EYZI_VISAGE")); var b = new byte[l * h * 4]; int n = 0;
            using (var f = File.OpenRead(video)) using (var o = new StreamWriter(garde + ".tmp"))
                while (f.Read(b, 0, b.Length) == b.Length) { foreach (var v in s.Regarde(b, l, h, n / ips)) o.WriteLine(n + " " + v.Numero + " " + string.Join(" ", Champs.Select(c => ((double)c.GetValue(v)).ToString("0.####", Inv)))); n++; if (n % 10 == 0) o.Flush(); }
            File.AppendAllText(garde + ".tmp", "fin " + n + "\n"); File.Move(garde + ".tmp", garde);
        }
        foreach (var li in File.ReadLines(garde))
        {
            var q = li.Split(' ');
            if (q[0] == "fin") { while (r.Count < int.Parse(q[1])) r.Add(new List<VisageVu>()); break; }
            var v = new VisageVu { Numero = int.Parse(q[1]) }; for (int i = 0; i < Champs.Length; i++) Champs[i].SetValue(v, double.Parse(q[i + 2], Inv));
            while (r.Count <= int.Parse(q[0])) r.Add(new List<VisageVu>()); r[int.Parse(q[0])].Add(v);
        }
        return r;
    }
}
