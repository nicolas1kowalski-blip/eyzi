using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;
using System.Windows.Media.Animation;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// « J'entends la lettre » (MS · GS, phonologie) : l'enfant choisit SA lettre, de A à Z. Eyzi la présente
    /// (« O, comme orange ! O, comme oignon ! »), puis pose six questions : « Est-ce que tu entends le O dans moto ? »,
    /// trois fois oui, trois fois non. Chaque bonne réponse allume une étoile, et la lettre gagnée garde la sienne dans
    /// la grille. Se tromper n'enlève rien : on réécoute le mot, et la bonne case respire.
    /// </summary>
    public sealed class HearLetterGame : GameControl
    {
        private const double W = 1400, H = 740;
        private const int Questions = 6;

        // Les mots sont en minuscules ; la MAJUSCULE marque la lettre que l'on entend (celle qui se colorie : « Cochon », un
        // seul C). « ~ » : la lettre n'est pas au début (« E, comme dans cheval »). Chaque « non » ne contient ni la lettre, ni
        // son bruit, ni un bruit voisin (pas de P quand on cherche le B). Vérifié mot par mot avec la vraie prononciation.
        private sealed class Lettre
        {
            public readonly string L;
            public readonly string[] Exemples, Oui, Non;
            public Lettre(string l, string exemples, string oui, string non) { L = l; Exemples = exemples.Split(' '); Oui = oui.Split(' '); Non = non.Split(' '); }
        }

        private static readonly Lettre[] Lettres =
        {
            new Lettre("A", "Avion Arbre AnAnAs", "Âne bAnAne vAche lApin tomAte sAlAde", "poule oignon pomme chou soleil chien vélo hélicoptère hibou"),
            new Lettre("B", "Ballon Banane Bateau", "Bus roBe craBe hiBou roBot", "fée carotte nuage fusée ananas maison violon vache orange"),
            new Lettre("C", "Canard Carotte Cadeau", "Camion CroCodile Cochon esCargot saC", "papillon yoyo renard melon dauphin âne train voiture avion"),
            new Lettre("D", "Dauphin Dinosaure Dragon", "Dent Doigt salaDe raDis caDeau panDa", "glace parapluie banane fleur xylophone kangourou girafe mixeur requin"),
            new Lettre("E", "~chEval ~rEnard ~rEquin", "fEu chEvEux gEnou mElon cErise", "panda sac ours radis piano lion ballon camion koala"),
            new Lettre("F", "Fleur Fraise Fusée", "Fée giraFe Feu gauFre", "pastèque toupie robe hippopotame crayon taxi kiwi hérisson crocodile"),
            new Lettre("G", "Gâteau Guitare Glace", "Gant Gaufre kanGourou escarGot tiGre", "salade marteau poisson pizza fraise moto lapin souris chat"),
            new Lettre("H", "Hibou Hérisson Hélicoptère", "Hippopotame Herbe Horloge", "mouton tomate cadeau tasse arbre dragon cerise robot bus"),
            new Lettre("I", "Île Igloo Iguane", "hIbou kIwI sourIs pIzza tIgre gIrafe lIt", "castor casque gâteau anorak canard crabe bateau cochon fleur"),
            new Lettre("J", "Jupe Jus Jardin", "Jambe Jouet Judo pyJama", "poupée tortue cookie guitare lune livre tigre lion hélicoptère"),
            new Lettre("K", "Koala Kiwi Kangourou", "sKi anoraK basKet cooKie", "jupe dinosaure zèbre soleil violon fée robot robe fraise"),
            new Lettre("L", "Lion Lune Lapin", "Livre Lit véLo baLLon saLade Lézard", "cactus escargot basket bateau cookie yoyo poisson hérisson ours"),
            new Lettre("M", "Maison Moto Mouton", "Marteau Melon toMate poMMe caMion", "chien tasse gâteau souris tortue parapluie tigre cochon chou"),
            new Lettre("N", "Nuage Nid Nez", "luNe baNaNe aNaNas caNard piaNo Neige", "castor fusée zèbre voiture crocodile pizza crabe cerise poupée"),
            new Lettre("O", "Orange Oignon Olive", "Os mOtO rObOt vélO pianO écOle", "sac chat girafe lune bus livre radis train pastèque"),
            new Lettre("P", "PaPillon Pomme Poisson", "Pizza Poule PouPée ParaPluie laPin juPe Panda", "crayon dragon camion carotte mixeur dinosaure cactus ananas requin"),
            new Lettre("Q", "Quatre Quille", "reQuin casQue masQue pastèQue moustiQue", "melon banane oignon panda tomate papillon âne hibou vélo"),
            new Lettre("R", "Robot RenaRd Radis", "Requin Robe souRis giRafe fRaise cRocodile Roue", "nuage xylophone ballon taxi hippopotame maison pomme cadeau moto"),
            new Lettre("S", "Soleil Souris Salade", "Sac Ski caStor eScargot buS Serpent", "mouton poule avion canard anorak dauphin marteau koala kangourou"),
            new Lettre("T", "TorTue Train TomaTe", "Tigre Tasse Taxi guiTare caroTTe Toupie baTeau", "renard vache lapin piano arbre kiwi casque glace jupe"),
            new Lettre("U", "Usine ~lUne", "jUpe bUs tortUe tUlipe plUme fUsée", "escargot orange basket salade vache ballon train yoyo violon"),
            new Lettre("V", "Vache Vélo Voiture", "Violon aVion liVre cheVal oliVe", "toupie guitare ours dragon pomme kiwi nuage renard souris"),
            new Lettre("W", "~kiWi Wapiti", "sandWich tramWay Wok", "canard moto âne bateau girafe tigre banane fraise cochon"),
            // Pas « xylophone » : la voix dit « gzilophone », et c'est le bruit « ks » que l'on cherche.
            new Lettre("X", "~taXi ~boXe", "saXophone miXeur", "poule robot piano fleur lapin chou avion tomate chat"),
            new Lettre("Y", "YoYo Yaourt Yeux", "craYon tuYau", "pastèque arbre tasse koala poisson oignon casque crabe glace"),
            new Lettre("Z", "Zèbre Zéro Zoo", "piZZa léZard onZe", "lune crayon cookie gâteau voiture fée cadeau toupie crocodile"),
        };

        // Le dessin de chaque mot : un dessin d'Eyzi, ou « #numéro » d'un picto ARASAAC choisi à l'œil.
        private static readonly Dictionary<string, string> Dessins = new Dictionary<string, string>
        {
            ["avion"] = "avion", ["arbre"] = "arbre", ["ananas"] = "ananas", ["âne"] = "ane", ["banane"] = "banane", ["vache"] = "vache",
            ["lapin"] = "lapin", ["tomate"] = "tomate", ["salade"] = "salade", ["ballon"] = "ballon", ["bateau"] = "bateau", ["bus"] = "bus",
            ["robe"] = "robe", ["crabe"] = "crabe", ["hibou"] = "hibou", ["robot"] = "robot", ["canard"] = "canard", ["carotte"] = "carotte",
            ["cadeau"] = "cadeau", ["camion"] = "camion", ["crocodile"] = "crocodile", ["cochon"] = "cochon", ["escargot"] = "escargot", ["dauphin"] = "dauphin",
            ["dinosaure"] = "dinosaure", ["dragon"] = "dragon", ["dent"] = "#10267", ["doigt"] = "#3298", ["radis"] = "radis", ["panda"] = "panda",
            ["cheval"] = "#2294", ["renard"] = "renard", ["requin"] = "requin", ["feu"] = "#4654", ["cheveux"] = "#2851", ["genou"] = "#2810",
            ["melon"] = "melon", ["cerise"] = "cerises", ["fleur"] = "fleur", ["fraise"] = "fraise", ["fusée"] = "fusee", ["fée"] = "fee",
            ["girafe"] = "girafe", ["gaufre"] = "#34227", ["gâteau"] = "gateau", ["guitare"] = "guitare", ["glace"] = "glace", ["gant"] = "#8353",
            ["kangourou"] = "kangourou", ["tigre"] = "tigre", ["hérisson"] = "herisson", ["hélicoptère"] = "helicoptere", ["hippopotame"] = "hippopotame", ["herbe"] = "#3113",
            ["horloge"] = "#5561", ["île"] = "#2966", ["igloo"] = "#8137", ["iguane"] = "#26134", ["kiwi"] = "kiwi", ["souris"] = "souris",
            ["pizza"] = "pizza", ["livre"] = "livre", ["lit"] = "#25900", ["jupe"] = "jupe", ["jus"] = "#11461", ["jardin"] = "#2434",
            ["jambe"] = "#8666", ["jouet"] = "#32568", ["judo"] = "#21943", ["pyjama"] = "#2522", ["koala"] = "koala", ["ski"] = "#8348",
            ["anorak"] = "anorak", ["basket"] = "baskets", ["cookie"] = "cookie", ["lion"] = "lion", ["lune"] = "lune", ["vélo"] = "velo",
            ["soleil"] = "soleil", ["lézard"] = "#2949", ["maison"] = "maison", ["moto"] = "moto", ["mouton"] = "mouton", ["marteau"] = "marteau",
            ["pomme"] = "pomme", ["nuage"] = "nuage", ["nid"] = "#7173", ["nez"] = "#2887", ["neige"] = "#3135", ["piano"] = "piano",
            ["orange"] = "orange", ["oignon"] = "oignon", ["olive"] = "#8317", ["os"] = "#6528", ["école"] = "#3082", ["papillon"] = "papillon",
            ["poisson"] = "poisson", ["poule"] = "poule", ["poupée"] = "poupee", ["parapluie"] = "parapluie", ["tulipe"] = "#3163", ["quatre"] = "#7005",
            ["quille"] = "#8297", ["casque"] = "casque", ["masque"] = "#5904", ["pastèque"] = "pasteque", ["moustique"] = "#2479", ["tortue"] = "tortue",
            ["roue"] = "#5566", ["sac"] = "sac", ["castor"] = "castor", ["serpent"] = "#2568", ["train"] = "train", ["tasse"] = "tasse",
            ["taxi"] = "taxi", ["toupie"] = "toupie", ["usine"] = "#8581", ["plume"] = "#5545", ["voiture"] = "voiture", ["violon"] = "violon",
            ["wapiti"] = "#8010", ["wok"] = "#39542", ["sandwich"] = "#2281", ["tramway"] = "#2602", ["xylophone"] = "xylophone", ["saxophone"] = "#2559",
            ["boxe"] = "#8981", ["mixeur"] = "mixeur", ["yoyo"] = "yoyo", ["yaourt"] = "#2618", ["yeux"] = "#2876", ["crayon"] = "crayon",
            ["tuyau"] = "#23963", ["zèbre"] = "zebre", ["zéro"] = "#2626", ["zoo"] = "#4773", ["onze"] = "#29260", ["ours"] = "ours",
            ["chat"] = "chat", ["chien"] = "chien", ["chou"] = "chou", ["cactus"] = "cactus",
        };

        private static readonly Color[] Couleurs =
        {
            Color.FromRgb(0xE5, 0x39, 0x5B), Color.FromRgb(0xE6, 0x7E, 0x00), Color.FromRgb(0x2E, 0x9E, 0x5B),
            Color.FromRgb(0x1E, 0x88, 0xE5), Color.FromRgb(0x8E, 0x4F, 0xD0), Color.FromRgb(0xD8, 0x3A, 0x9A),
        };
        private static readonly Color Encre = Color.FromRgb(0x3B, 0x2A, 0x5A);

        private Canvas _canvas;
        private Lettre _lettre;
        private List<(string Mot, bool Oui)> _suite;
        private int _question;
        private bool _repondu;
        private StackPanel _motEcrit;
        private Button _oui, _non;
        private int _attente; // change à chaque écran : ce qui attendait la fin d'une phrase de l'écran d'avant est oublié

        public HearLetterGame(Action celebrate) : base(celebrate) { }

        protected override void NewRound() => Choisir();

        private Color Couleur => Couleurs[Array.IndexOf(Lettres, _lettre) % Couleurs.Length];
        private static string Lire(string mot) => mot.TrimStart('~').ToLowerInvariant();
        private static string Cap(string s) => char.ToUpperInvariant(s[0]) + s.Substring(1);

        // ------------------------------------------------------------------
        //  1 · La grille : on choisit sa lettre
        // ------------------------------------------------------------------
        private void Choisir()
        {
            Page("🔤 Choisis une lettre");
            string gagnees = Settings.Load().LettresGagnees ?? "";
            Poser(new Border
            {
                Background = new SolidColorBrush(Color.FromArgb(0xE6, 0xFF, 0xFF, 0xFF)), CornerRadius = new CornerRadius(30), Width = 560, Height = 60,
                Child = new TextBlock
                {
                    Text = "Choisis une lettre" + (gagnees.Length > 0 ? "   ⭐ " + gagnees.Length + " / 26" : ""), FontSize = 30, FontWeight = FontWeights.Bold,
                    Foreground = new SolidColorBrush(Encre), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center,
                },
            }, W / 2 - 280, 12);

            const double w = 184, h = 138, pas = 10;
            double x0 = (W - 7 * w - 6 * pas) / 2;
            for (int i = 0; i < Lettres.Length; i++)
            {
                var l = Lettres[i];
                var g = new Grid { Width = w - 20, Height = h - 20 };
                g.Children.Add(Dessinee(l.L, h - 26));
                if (gagnees.IndexOf(l.L, StringComparison.Ordinal) >= 0)
                {
                    var etoile = Etoile(46, true);
                    etoile.Margin = new Thickness(0);
                    etoile.HorizontalAlignment = HorizontalAlignment.Right;
                    etoile.VerticalAlignment = VerticalAlignment.Top;
                    g.Children.Add(etoile);
                }
                var b = Case(g, w, h, "lettre " + l.L);
                b.Click += (s, e) => { if (!Locked) Presenter(l); };
                Poser(b, x0 + i % 7 * (w + pas), 84 + i / 7 * (h + pas));
            }
            // Les deux dernières cases : Eyzi choisit, une lettre pas encore gagnée d'abord.
            var hasard = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
            hasard.Children.Add(Art.ForEmoji("🎁", 84));
            hasard.Children.Add(Texte("Surprise", 38, Encre, new Thickness(18, 0, 0, 0)));
            var sb = Case(hasard, 2 * w + pas, h, "surprise");
            sb.Click += (s, e) =>
            {
                if (Locked) return;
                var reste = Lettres.Where(l => gagnees.IndexOf(l.L, StringComparison.Ordinal) < 0).ToList();
                Presenter(GameKit.Rand(reste.Count > 0 ? reste : Lettres.ToList()));
            };
            Poser(sb, x0 + 5 * (w + pas), 84 + 3 * (h + pas));
            SetBody(_canvas);
            Speak("Choisis une lettre !");
        }

        // ------------------------------------------------------------------
        //  2 · La lettre se présente : son bruit, et les mots où on l'entend
        // ------------------------------------------------------------------
        private void Presenter(Lettre l)
        {
            _lettre = l;
            Page("🔤 La lettre " + l.L);
            var lettre = Case(Pile(Dessinee(l.L, 250), Art.ForEmoji("👂", 70)), 330, 400, "la lettre");
            lettre.Click += (s, e) => { if (Locked) return; Pop(lettre); DireLettre(); };
            Poser(lettre, 40, 90);

            int n = l.Exemples.Length;
            double w = 300, pas = 20, x0 = 400 + (960 - n * w - (n - 1) * pas) / 2;
            for (int i = 0; i < n; i++)
            {
                var ex = l.Exemples[i];
                var b = Case(Pile(Image(ex, 230), Ecrit(ex, 52, true, 270)), w, 400, Lire(ex));
                b.Click += (s, e) => { if (Locked) return; Pop(b); Speak(Comme(ex)); };
                Poser(b, x0 + i * (w + pas), 90);
            }

            var autre = new StackPanel { Orientation = Orientation.Horizontal };
            autre.Children.Add(Art.ForEmoji("🔤", 70));
            autre.Children.Add(Texte("Les lettres", 34, Encre, new Thickness(14, 0, 0, 0)));
            var retour = Case(autre, 330, 150, "les lettres");
            retour.Click += (s, e) => { if (!Locked) Choisir(); };
            Poser(retour, 40, 520);

            var fleche = new StackPanel { Orientation = Orientation.Horizontal };
            fleche.Children.Add(new System.Windows.Shapes.Polygon { Points = new PointCollection { new Point(0, 0), new Point(48, 30), new Point(0, 60) }, Fill = Brushes.White, Stroke = Brushes.White, StrokeThickness = 8, StrokeLineJoin = PenLineJoin.Round, VerticalAlignment = VerticalAlignment.Center });
            fleche.Children.Add(Texte("Je joue !", 56, Colors.White, new Thickness(30, 0, 0, 0)));
            var jouer = Case(fleche, 560, 150, "je joue");
            jouer.Background = new SolidColorBrush(Color.FromRgb(0x2E, 0xA0, 0x57));
            jouer.Click += (s, e) => { if (!Locked) Commencer(); };
            Poser(jouer, 600, 520);
            SetBody(_canvas);

            var parts = new List<string> { "La lettre " + l.L + " !" };
            if (l.L == "H") parts.Add("Le H ne fait pas de bruit. On ne l'entend pas, on le voit !");
            else { parts.Add(Bruit()); parts.Add(Bruit()); }
            parts.Add(string.Join(" ", l.Exemples.Select(Comme)));
            Speech.SayParts(parts.ToArray());
        }

        private string Comme(string ex) => _lettre.L + ", comme " + (ex[0] == '~' ? "dans " : "") + Lire(ex) + " !";

        private void DireLettre()
        {
            if (_lettre.L == "H") Speak("Le H ne fait pas de bruit. On le voit, mais on ne l'entend pas !");
            else Speech.SayParts("Écoute !", Bruit(), Bruit());
        }

        /// <summary>Le bruit de la lettre : l'enregistrement de l'abécédaire (ou celui de la famille).</summary>
        private string Bruit()
        {
            if (_lettre.L == "Y") return "{yeu|jə}"; // « yoyo » : l'enregistrement, lui, dit « iii »
            var cat = AlphabetBookGame.SoundCategory(_lettre.L);
            if (VoiceBank.Has(cat)) return "@" + cat;
            foreach (var s in AlphabetBookGame.SoundSlots) if (s.L == _lettre.L) return s.Phon + ".";
            return "le " + _lettre.L;
        }

        // Une voyelle s'appelle comme elle chante : une seule phrase. Une consonne se dit par son bruit (« mmm »), pas par son nom.
        private bool Chante => "AEIOU".Contains(_lettre.L);

        private void Dire(string avant, string apres)
        {
            if (Chante) Speak(avant + " le " + _lettre.L + " " + apres);
            else Speech.SayParts(avant, Bruit(), apres);
        }

        // ------------------------------------------------------------------
        //  3 · Six questions : oui ou non
        // ------------------------------------------------------------------
        private void Commencer()
        {
            var oui = GameKit.Shuffle(_lettre.Oui).Concat(GameKit.Shuffle(_lettre.Exemples)).Take(Questions / 2).Select(m => (m, true)).ToList();
            var non = GameKit.Shuffle(_lettre.Non).Take(Questions - oui.Count).Select(m => (m, false)).ToList();
            // On commence par un « oui », et jamais trois fois de suite la même réponse.
            _suite = null;
            for (int essai = 0; essai < 60 && _suite == null; essai++)
            {
                var s = GameKit.Shuffle(oui.Concat(non));
                if (s[0].Item2 && !Enumerable.Range(2, s.Count - 2).Any(i => s[i].Item2 == s[i - 1].Item2 && s[i].Item2 == s[i - 2].Item2)) _suite = s;
            }
            _suite = _suite ?? oui.Concat(non).ToList();
            _question = 0;
            Poser1();
        }

        private void Poser1()
        {
            var (mot, vrai) = _suite[_question];
            Page("👂 " + _lettre.L + " dans " + Lire(mot) + " ?");
            _repondu = false;

            _motEcrit = new StackPanel { Height = 110, VerticalAlignment = VerticalAlignment.Center };
            if (_lettre.L == "H") _motEcrit.Children.Add(Ecrit(mot, 76, false, 500)); // le H se cherche avec les yeux
            var carte = Case(Pile(Image(mot, 430), _motEcrit), 560, 600, "le mot");
            carte.Click += (s, e) => { if (Locked) return; Pop(carte); SpeakSlow(Cap(Lire(mot)) + " !"); };
            Poser(carte, 40, 84);

            var lettre = Case(Dessinee(_lettre.L, 150), 190, 190, "la lettre");
            lettre.Click += (s, e) => { if (Locked) return; Pop(lettre); Demander(mot); };
            Poser(lettre, 640, 70);
            Etoiles(870, 130, 62, _question);

            _oui = Reponse("Oui", "✓", Color.FromRgb(0x2E, 0xA0, 0x57));
            _non = Reponse("Non", "✗", Color.FromRgb(0xE0, 0x45, 0x4F));
            _oui.Click += (s, e) => Repondre(_oui, true);
            _non.Click += (s, e) => Repondre(_non, false);
            Poser(_oui, 640, 290);
            Poser(_non, 1015, 290);
            SetBody(_canvas);

            Demander(mot);
            // La question d'abord : les deux cases s'allument quand elle est dite. Au doigt, on répond quand on veut.
            if (!Settings.Load().AuDoigt)
            {
                Locked = true;
                _oui.Opacity = _non.Opacity = 0.45;
                QuandCalme(1.0, 11, () =>
                {
                    Locked = false;
                    _oui.Opacity = _non.Opacity = 1;
                    Pop(_oui); Pop(_non);
                    ArmHint(vrai ? _oui : _non, () => Question1(mot));
                });
            }
            else ArmHint(vrai ? _oui : _non, () => Question1(mot));
        }

        private string Question1(string mot) => _lettre.L == "H"
            ? "Est-ce que tu vois un H dans " + Lire(mot) + " ?"
            : "Est-ce que tu entends le " + _lettre.L + " dans " + Lire(mot) + " ?";

        private void Demander(string mot)
        {
            var m = Cap(Lire(mot)) + " !";
            if (_lettre.L == "H" || Chante) Speak(m + " " + Question1(mot));
            else Speech.SayParts(m, "Est-ce que tu entends", Bruit(), "dans " + Lire(mot) + " ?");
        }

        private void Repondre(Button b, bool oui)
        {
            if (Locked || _repondu) return;
            var (mot, vrai) = _suite[_question];
            string m = Lire(mot);
            Montrer(mot);
            if (oui != vrai)
            {
                // Rien n'est perdu : on réécoute, et l'autre case respire.
                Shake(b);
                b.Opacity = 0.35;
                var juste = vrai ? _oui : _non;
                if (_lettre.L == "H") Speak(vrai ? "Regarde bien : il y a un H dans " + m + " !" : "Regarde bien : il n'y a pas de H dans " + m + ".");
                else if (vrai) Dire("Écoute bien : " + m + ". On entend", "dans " + m + " !");
                else Dire("Écoute bien : " + m + ". On n'entend pas", "dans " + m + ".");
                Respirer(juste);
                ArmHint(juste, () => vrai ? "Regarde Oui !" : "Regarde Non !");
                return;
            }
            _repondu = true;
            Locked = true;
            DisarmHint();
            GameKit.Success();
            Pop(b);
            (oui ? _non : _oui).Opacity = 0.35;
            Level.Record(true);
            RewardStar();
            Etoiles(870, 130, 62, _question + 1);
            if (_lettre.L == "H") Speak(vrai ? "Oui ! Il y a un H dans " + m + ". On le voit, mais on ne l'entend pas !" : "Bravo ! Il n'y a pas de H dans " + m + " !");
            else if (vrai) Dire("Oui ! On entend", "dans " + m + " !");
            else Dire("Bravo ! On n'entend pas", "dans " + m + " !");
            QuandCalme(2.2, 10, () =>
            {
                _question++;
                if (_question < _suite.Count) Poser1(); else Fini();
            });
        }

        /// <summary>Le mot s'écrit sous l'image, la lettre en couleur.</summary>
        private void Montrer(string mot)
        {
            _motEcrit.Children.Clear();
            _motEcrit.Children.Add(Ecrit(mot, 76, true, 500));
        }

        // ------------------------------------------------------------------
        //  4 · La lettre est gagnée
        // ------------------------------------------------------------------
        private void Fini()
        {
            Page("⭐ La lettre " + _lettre.L);
            var s = Settings.Load();
            bool nouvelle = (s.LettresGagnees ?? "").IndexOf(_lettre.L, StringComparison.Ordinal) < 0;
            if (nouvelle) { s.LettresGagnees = (s.LettresGagnees ?? "") + _lettre.L; try { s.Save(); } catch { } }

            Poser(new Border
            {
                Width = 960, Height = 270, CornerRadius = new CornerRadius(40), Background = new SolidColorBrush(Color.FromArgb(0xE6, 0xFF, 0xFF, 0xFF)),
            }, 220, 84);
            Poser(Dessinee(_lettre.L, 230), 270, 104);
            Etoiles(560, 176, 88, Questions);

            var suivante = Lettres[(Array.IndexOf(Lettres, _lettre) + 1) % Lettres.Length];
            var l = _lettre;
            Choix(60, Dessinee(suivante.L, 150), "Le " + suivante.L, () => Presenter(suivante));
            Choix(500, Art.ForEmoji("🔤", 150), "Les lettres", Choisir);
            Choix(940, Art.ForEmoji("🔁", 140), "Encore le " + l.L, () => Presenter(l));
            SetBody(_canvas);
            Celebrate();
            int gagnees = s.LettresGagnees.Length;
            Speak("Bravo ! Six étoiles ! " + (nouvelle ? "Tu as gagné la lettre " + l.L + " !" : "Tu connais bien la lettre " + l.L + " !")
                + (nouvelle && gagnees == 26 ? " Et tu as toutes les lettres !" : ""));
        }

        private void Choix(double x, FrameworkElement image, string texte, Action faire)
        {
            var b = Case(Pile(image, Texte(texte, 40, Encre)), 400, 260, texte);
            b.Click += (s, e) => { if (!Locked) faire(); };
            Poser(b, x, 390);
        }

        // ------------------------------------------------------------------
        //  Les petits outils de la page
        // ------------------------------------------------------------------
        private void Page(string titre)
        {
            _attente++;
            Locked = false;
            DisarmHint();
            Question.Text = titre;
            _etoiles = null;
            _canvas = new Canvas { Width = W, Height = H };
        }

        private void Poser(FrameworkElement el, double x, double y)
        {
            Canvas.SetLeft(el, x);
            Canvas.SetTop(el, y);
            _canvas.Children.Add(el);
        }

        private static Button Case(UIElement contenu, double w, double h, string nom)
        {
            var b = new Button
            {
                Style = (Style)Application.Current.Resources["AnswerButton"], Width = w, Height = h, Margin = new Thickness(0),
                RenderTransformOrigin = new Point(0.5, 0.5), Content = contenu,
            };
            AutomationProperties.SetName(b, nom);
            return b;
        }

        private static Button Reponse(string mot, string signe, Color c)
        {
            var b = Case(Pile(Texte(signe, 130, Colors.White), Texte(mot, 64, Colors.White)), 345, 330, mot);
            b.Background = new SolidColorBrush(c);
            return b;
        }

        private static StackPanel Pile(params UIElement[] elements)
        {
            var p = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            foreach (var e in elements) { if (e is FrameworkElement f) f.HorizontalAlignment = HorizontalAlignment.Center; p.Children.Add(e); }
            return p;
        }

        private static TextBlock Texte(string t, double taille, Color c, Thickness marge = default) => new TextBlock
        {
            Text = t, FontSize = taille, FontWeight = FontWeights.ExtraBold, Foreground = new SolidColorBrush(c), Margin = marge,
            HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center,
        };

        /// <summary>La lettre dessinée de l'abécédaire.</summary>
        private static FrameworkElement Dessinee(string l, double taille)
        {
            var src = Art.Find("lettre-" + l);
            if (src != null) return new Image { Source = src, Width = taille, Height = taille, Stretch = Stretch.Uniform };
            return Texte(l, taille * 0.8, Encre);
        }

        private static FrameworkElement Image(string mot, double taille)
        {
            var m = Lire(mot);
            var nom = Dessins[m];
            if (nom[0] != '#') return Art.Visual(nom, "🖼️", taille);
            return Arasaac.ParId(int.Parse(nom.Substring(1)), taille, Texte(m.ToUpperInvariant(), 40, Encre), false);
        }

        /// <summary>Le mot en capitales ; la lettre que l'on entend prend la couleur de la page.</summary>
        private FrameworkElement Ecrit(string mot, double taille, bool colorier, double largeur)
        {
            var t = new TextBlock { FontSize = taille, FontWeight = FontWeights.ExtraBold, Foreground = new SolidColorBrush(Encre) };
            foreach (var c in mot.TrimStart('~'))
            {
                var r = new Run(char.ToUpperInvariant(c).ToString());
                if (colorier && char.IsUpper(c)) r.Foreground = new SolidColorBrush(Couleur);
                t.Inlines.Add(r);
            }
            return new Viewbox { Child = t, MaxWidth = largeur, Height = taille * 1.35, StretchDirection = StretchDirection.DownOnly, HorizontalAlignment = HorizontalAlignment.Center };
        }

        private StackPanel _etoiles;

        private static FrameworkElement Etoile(double taille, bool gagnee)
        {
            var points = new PointCollection();
            for (int i = 0; i < 10; i++)
            {
                double r = i % 2 == 0 ? 0.46 : 0.225, a = Math.PI * (i / 5.0 - 0.5);
                points.Add(new Point(taille * (0.5 + r * Math.Cos(a)), taille * (0.5 + r * Math.Sin(a))));
            }
            return new System.Windows.Shapes.Polygon
            {
                Points = points, Width = taille, Height = taille, Margin = new Thickness(0, 0, taille * 0.12, 0), StrokeLineJoin = PenLineJoin.Round, StrokeThickness = taille * 0.07,
                Fill = new SolidColorBrush(gagnee ? Color.FromRgb(0xFF, 0xC4, 0x1F) : Color.FromRgb(0xFF, 0xFF, 0xFF)),
                Stroke = new SolidColorBrush(gagnee ? Color.FromRgb(0xE0, 0x90, 0x00) : Color.FromRgb(0xCF, 0xBF, 0xA6)),
            };
        }

        /// <summary>Les six étoiles de la lettre : les gagnées brillent, les autres attendent.</summary>
        private void Etoiles(double x, double y, double taille, int gagnees)
        {
            if (_etoiles != null) _canvas.Children.Remove(_etoiles);
            _etoiles = new StackPanel { Orientation = Orientation.Horizontal, IsHitTestVisible = false };
            for (int i = 0; i < Questions; i++)
            {
                bool brille = i < gagnees;
                _etoiles.Children.Add(Etoile(taille, brille));
            }
            Poser(_etoiles, x, y);
        }

        /// <summary>Agit quand la voix s'est vraiment tue : une phrase en plusieurs morceaux a de petits silences au milieu.</summary>
        private void QuandCalme(double auMoins, double auPlus, Action faire)
        {
            int moi = ++_attente;
            var debut = DateTime.Now;
            DateTime? calme = null;
            void Voir()
            {
                if (moi != _attente) return;
                var t = DateTime.Now;
                if (Speech.IsBusy) calme = null; else calme = calme ?? t;
                double passe = (t - debut).TotalSeconds;
                if (passe >= auPlus || passe >= auMoins && calme != null && (t - calme.Value).TotalSeconds >= 0.8) { faire(); return; }
                Schedule(120, Voir);
            }
            Schedule(120, Voir);
        }

        private static void Pop(FrameworkElement el) => Battre(el, 1.06, 1);
        private static void Respirer(FrameworkElement el) => Battre(el, 1.05, 4);

        private static void Battre(FrameworkElement el, double jusqua, int fois)
        {
            var sc = new ScaleTransform(1, 1);
            el.RenderTransformOrigin = new Point(0.5, 0.5);
            el.RenderTransform = sc;
            var a = new DoubleAnimation(1, jusqua, TimeSpan.FromMilliseconds(fois > 1 ? 420 : 200)) { AutoReverse = true, RepeatBehavior = new RepeatBehavior(fois), EasingFunction = new SineEase() };
            sc.BeginAnimation(ScaleTransform.ScaleXProperty, a);
            sc.BeginAnimation(ScaleTransform.ScaleYProperty, a);
        }
    }
}
