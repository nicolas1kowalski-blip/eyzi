// FICHIER FABRIQUÉ par desktop/jeux-dessines/genere.js à partir de desktop/jeux-dessines/loto.js — ne pas le modifier à la main.
using System.Collections.Generic;

namespace MesPremiersJeux.Games
{
    /// <summary>Les dessins du jeu « Le loto » : des formes vectorielles (tracé, remplissage ou dégradé, trait) et la place de chaque objet dans les scènes.</summary>
    internal static class LotoArt
    {
        internal static readonly Dictionary<string, VecForme[]> Dessins = new Dictionary<string, VecForme[]>
        {
            { "lot_ours", new[] {
                new VecForme("M-80,0 a80,12 0 1 0 160,0 a80,12 0 1 0 -160,0 Z", null, "R;0;0;80|0;#1B1238;0.45|1;#1B1238;0", null, 0, 1),
                new VecForme("M-73,-20 a31,23 0 1 0 62,0 a31,23 0 1 0 -62,0 Z", null, "R;-51;-30.5;45|0;#D9985A;1|0.6;#A86A30;1|1;#A86A30;1", "#2A1C4E", 5, 1),
                new VecForme("M11,-20 a31,23 0 1 0 62,0 a31,23 0 1 0 -62,0 Z", null, "R;33;-30.5;45|0;#D9985A;1|0.6;#A86A30;1|1;#A86A30;1", "#2A1C4E", 5, 1),
                new VecForme("M-63,-17 a15,12 0 1 0 30,0 a15,12 0 1 0 -30,0 Z", "#F2D2A4", null, null, 0, 1),
                new VecForme("M33,-17 a15,12 0 1 0 30,0 a15,12 0 1 0 -30,0 Z", "#F2D2A4", null, null, 0, 1),
                new VecForme("M-53,-64 a53,56 0 1 0 106,0 a53,56 0 1 0 -106,0 Z", null, "R;-16.2;-82.9;81|0;#DDA066;1|0.6;#A86A30;1|1;#A86A30;1", "#2A1C4E", 5, 1),
                new VecForme("M-31,-54 a31,35 0 1 0 62,0 a31,35 0 1 0 -62,0 Z", "#F2D2A4", null, null, 0, 0.95),
                new VecForme("M-73,-72 a17,30 0 1 0 34,0 a17,30 0 1 0 -34,0 Z", null, "R;-63.2;-80.4;36|0;#D9985A;1|0.6;#A86A30;1|1;#A86A30;1", "#2A1C4E", 5, 1),
                new VecForme("M39,-72 a17,30 0 1 0 34,0 a17,30 0 1 0 -34,0 Z", null, "R;48.8;-80.4;36|0;#D9985A;1|0.6;#A86A30;1|1;#A86A30;1", "#2A1C4E", 5, 1),
                new VecForme("M-58,-176 a19,19 0 1 0 38,0 a19,19 0 1 0 -38,0 Z", null, "R;-44.7;-182.65;28.5|0;#D9985A;1|0.6;#A86A30;1|1;#A86A30;1", "#2A1C4E", 5, 1),
                new VecForme("M-49,-175 a10,10 0 1 0 20,0 a10,10 0 1 0 -20,0 Z", "#F2B8A0", null, null, 0, 1),
                new VecForme("M20,-176 a19,19 0 1 0 38,0 a19,19 0 1 0 -38,0 Z", null, "R;33.3;-182.65;28.5|0;#D9985A;1|0.6;#A86A30;1|1;#A86A30;1", "#2A1C4E", 5, 1),
                new VecForme("M29,-175 a10,10 0 1 0 20,0 a10,10 0 1 0 -20,0 Z", "#F2B8A0", null, null, 0, 1),
                new VecForme("M-49,-138 a49,49 0 1 0 98,0 a49,49 0 1 0 -98,0 Z", null, "R;-15;-155.5;75|0;#E3AA72;1|0.6;#B0723A;1|1;#B0723A;1", "#2A1C4E", 5, 1),
                new VecForme("M-23,-124 a23,18 0 1 0 46,0 a23,18 0 1 0 -46,0 Z", "#F8E2C0", null, "#2A1C4E", 3, 1),
                new VecForme("M-8.5,-132 a8.5,6.5 0 1 0 17,0 a8.5,6.5 0 1 0 -17,0 Z", "#3A2408", null, "#2A1C4E", 2, 1),
                new VecForme("M0,-126 v8 M-9,-114 Q0,-108 9,-114", null, null, "#2A1C4E", 3, 1),
                new VecForme("M-24.5,-146 a6.5,6.5 0 1 0 13,0 a6.5,6.5 0 1 0 -13,0 Z", "#2A1C4E", null, null, 0, 1),
                new VecForme("M-18.1,-148.3 a2.08,2.08 0 1 0 4.16,0 a2.08,2.08 0 1 0 -4.16,0 Z", "#FFFFFF", null, null, 0, 1),
                new VecForme("M11.5,-146 a6.5,6.5 0 1 0 13,0 a6.5,6.5 0 1 0 -13,0 Z", "#2A1C4E", null, null, 0, 1),
                new VecForme("M17.9,-148.3 a2.08,2.08 0 1 0 4.16,0 a2.08,2.08 0 1 0 -4.16,0 Z", "#FFFFFF", null, null, 0, 1),
                new VecForme("M-36,-128 a8,8 0 1 0 16,0 a8,8 0 1 0 -16,0 Z", "#FF8FA8", null, null, 0, 0.55),
                new VecForme("M20,-128 a8,8 0 1 0 16,0 a8,8 0 1 0 -16,0 Z", "#FF8FA8", null, null, 0, 0.55),
                new VecForme("M0,-94 l-24,-13 v26 Z", null, "L;0;-107;0;-81|0;#F2473C;1|1;#B5261F;1", "#2A1C4E", 4, 1),
                new VecForme("M0,-94 l24,-13 v26 Z", null, "L;0;-107;0;-81|0;#F2473C;1|1;#B5261F;1", "#2A1C4E", 4, 1),
                new VecForme("M-7,-94 a7,7 0 1 0 14,0 a7,7 0 1 0 -14,0 Z", "#F2473C", null, "#2A1C4E", 4, 1),
            } },
            { "sac", new[] {
                new VecForme("M-132,0 a132,16 0 1 0 264,0 a132,16 0 1 0 -264,0 Z", null, "R;0;0;132|0;#1B1238;0.3|1;#1B1238;0", null, 0, 1),
                new VecForme("M-62,-196 C-170,-172 -156,-18 -104,-6 Q0,16 104,-6 C156,-18 170,-172 62,-196 Z", null, "R;-46;-120;190|0;#F0566E;1|0.55;#C42848;1|1;#86163A;1", "#2A1C4E", 7, 1),
                new VecForme("M-40,-180 C-84,-130 -86,-60 -62,-10", null, null, "#86163A", 6, 0.45),
                new VecForme("M40,-180 C84,-130 88,-60 66,-10", null, null, "#86163A", 6, 0.45),
                new VecForme("M0,-186 C-6,-120 -4,-60 2,-2", null, null, "#86163A", 5, 0.3),
                new VecForme("M-104,-140 C-120,-96 -112,-52 -92,-28", null, null, "#FFFFFF", 12, 0.5),
                new VecForme("M0,-136 L10.6,-110.6 L38,-108.4 L17.1,-90.4 L23.5,-63.6 L0,-78 L-23.5,-63.6 L-17.1,-90.4 L-38,-108.4 L-10.6,-110.6 Z", null, "R;-8;-106;44|0;#FFF4B0;1|1;#F2B01E;1", "#2A1C4E", 5, 1),
                new VecForme("M-6,-114 L-2.5,-106.9 L5.4,-105.7 L-0.3,-100.1 L1.1,-92.3 L-6,-96 L-13.1,-92.3 L-11.7,-100.1 L-17.4,-105.7 L-9.5,-106.9 Z", "#FFFFFF", null, null, 0, 0.7),
                new VecForme("M-62,-196 C-92,-222 -104,-250 -88,-268 Q-46,-250 0,-262 Q46,-250 88,-268 C104,-250 92,-222 62,-196 Z", null, "L;0;-268;0;-196|0;#E8475F;1|1;#A81E3E;1", "#2A1C4E", 6, 1),
                new VecForme("M-74,-260 a74,15 0 1 0 148,0 a74,15 0 1 0 -148,0 Z", "#4A0A1E", null, null, 0, 1),
                new VecForme("M-58,-266 a24,24 0 1 0 48,0 a24,24 0 1 0 -48,0 Z", null, "R;-42;-274;30|0;#FBE3B8;1|1;#D9A660;1", "#2A1C4E", 4, 1),
                new VecForme("M-50,-266 a16,16 0 1 0 32,0 a16,16 0 1 0 -32,0 Z", null, null, "#C08A48", 3, 0.8),
                new VecForme("M-10,-272 a24,24 0 1 0 48,0 a24,24 0 1 0 -48,0 Z", null, "R;6;-280;30|0;#FBE3B8;1|1;#D9A660;1", "#2A1C4E", 4, 1),
                new VecForme("M-2,-272 a16,16 0 1 0 32,0 a16,16 0 1 0 -32,0 Z", null, null, "#C08A48", 3, 0.8),
                new VecForme("M22,-262 a24,24 0 1 0 48,0 a24,24 0 1 0 -48,0 Z", null, "R;38;-270;30|0;#FBE3B8;1|1;#D9A660;1", "#2A1C4E", 4, 1),
                new VecForme("M30,-262 a16,16 0 1 0 32,0 a16,16 0 1 0 -32,0 Z", null, null, "#C08A48", 3, 0.8),
                new VecForme("M-88,-268 Q-46,-242 0,-250 Q46,-242 88,-268 Q70,-238 0,-236 Q-70,-238 -88,-268 Z", null, "L;0;-268;0;-236|0;#F0566E;1|1;#C42848;1", "#2A1C4E", 5, 1),
                new VecForme("M-59,-210 h118 a11,11 0 0 1 11,11 v0 a11,11 0 0 1 -11,11 h-118 a11,11 0 0 1 -11,-11 v0 a11,11 0 0 1 11,-11 Z", null, "L;0;-210;0;-188|0;#FFE48A;1|1;#E0A21A;1", "#2A1C4E", 5, 1),
                new VecForme("M34,-196 C46,-170 64,-150 72,-118", null, null, "#2A1C4E", 14, 1),
                new VecForme("M34,-196 C46,-170 64,-150 72,-118", null, null, "#F2C14E", 6, 1),
                new VecForme("M42,-196 C70,-176 96,-160 104,-130", null, null, "#2A1C4E", 14, 1),
                new VecForme("M42,-196 C70,-176 96,-160 104,-130", null, null, "#F2C14E", 6, 1),
                new VecForme("M61,-118 Q72,-128 83,-118 L86,-90 Q72,-84 58,-90 Z", null, "L;0;-126;0;-86|0;#FFE48A;1|1;#D9951A;1", "#2A1C4E", 4, 1),
                new VecForme("M66,-110 L65,-92 M78,-110 L79,-92", null, null, "#B8780E", 3, 0.7),
                new VecForme("M93,-130 Q104,-140 115,-130 L118,-102 Q104,-96 90,-102 Z", null, "L;0;-138;0;-98|0;#FFE48A;1|1;#D9951A;1", "#2A1C4E", 4, 1),
                new VecForme("M98,-122 L97,-104 M110,-122 L111,-104", null, null, "#B8780E", 3, 0.7),
                new VecForme("M26,-199 a12,12 0 1 0 24,0 a12,12 0 1 0 -24,0 Z", null, "R;34;-204;14|0;#FFF0B0;1|1;#E0A21A;1", "#2A1C4E", 4, 1),
            } },
            { "jeton_bois", new[] {
                new VecForme("M-106,18 a112,106 0 1 0 224,0 a112,106 0 1 0 -224,0 Z", "#1B1238", null, null, 0, 0.22),
                new VecForme("M-110,12 a110,106 0 1 0 220,0 a110,106 0 1 0 -220,0 Z", null, "L;0;-90;0;118|0;#C98E4E;1|1;#8E5A26;1", "#2A1C4E", 6, 1),
                new VecForme("M-110,0 a110,110 0 1 0 220,0 a110,110 0 1 0 -220,0 Z", null, "R;-30;-36;150|0;#FFF1D6;1|0.6;#F2CD92;1|1;#DDAA62;1", "#2A1C4E", 6, 1),
                new VecForme("M-95,0 a95,95 0 1 0 190,0 a95,95 0 1 0 -190,0 Z", null, null, "#C48A46", 5, 0.75),
                new VecForme("M-99,0 a99,99 0 1 0 198,0 a99,99 0 1 0 -198,0 Z", null, null, "#FFF4DE", 2, 0.6),
                new VecForme("M-70,-58 Q-20,-80 40,-72", null, null, "#D9A867", 3, 0.35),
                new VecForme("M-84,30 Q-40,60 10,58", null, null, "#D9A867", 3, 0.3),
                new VecForme("M-78,-50 A92,92 0 0 1 -30,-88", null, null, "#FFFFFF", 9, 0.7),
            } },
            { "halo_tirage", new[] {
                new VecForme("M-170,0 a170,170 0 1 0 340,0 a170,170 0 1 0 -340,0 Z", null, "R;0;0;170|0;#FFF6B8;0.95|0.6;#FFE066;0.55|1;#FFE066;0", null, 0, 1),
            } },
            { "jeton_couvre", new[] {
                new VecForme("M-75,9 a80,78 0 1 0 160,0 a80,78 0 1 0 -160,0 Z", "#1B1238", null, null, 0, 0.18),
                new VecForme("M-80,0 a80,80 0 1 0 160,0 a80,80 0 1 0 -160,0 Z", null, "R;-26;-30;120|0;$c2;0.32|0.7;$c;0.42|1;$c;0.62", null, 0, 1),
                new VecForme("M-76,0 a76,76 0 1 0 152,0 a76,76 0 1 0 -152,0 Z", null, null, "$c", 9, 1),
                new VecForme("M-82,0 a82,82 0 1 0 164,0 a82,82 0 1 0 -164,0 Z", null, null, "#2A1C4E", 4, 1),
                new VecForme("M-68,0 a68,68 0 1 0 136,0 a68,68 0 1 0 -136,0 Z", null, null, "#FFFFFF", 3, 0.55),
                new VecForme("M-58,-30 A64,64 0 0 1 -22,-60", null, null, "#FFFFFF", 10, 0.85),
                new VecForme("M29,42 a7,7 0 1 0 14,0 a7,7 0 1 0 -14,0 Z", "#FFFFFF", null, null, 0, 0.7),
            } },
            { "etoile_ok", new[] {
                new VecForme("M0,-30 L8.2,-11.3 L28.5,-9.3 L13.3,4.3 L17.6,24.3 L0,14 L-17.6,24.3 L-13.3,4.3 L-28.5,-9.3 L-8.2,-11.3 Z", null, "R;-6;-8;34|0;#FFF6B0;1|1;#F2B01E;1", "#2A1C4E", 5, 1),
                new VecForme("M-4,-14 L-1.6,-8.2 L4.6,-7.8 L-0.2,-3.8 L1.3,2.3 L-4,-1 L-9.3,2.3 L-7.8,-3.8 L-12.6,-7.8 L-6.4,-8.2 Z", "#FFFFFF", null, null, 0, 0.75),
            } },
            { "pas_moi", new[] {
                new VecForme("M-74,-66 h156 a22,22 0 0 1 22,22 v102 a22,22 0 0 1 -22,22 h-156 a22,22 0 0 1 -22,-22 v-102 a22,22 0 0 1 22,-22 Z", "#1B1238", null, null, 0, 0.2),
                new VecForme("M-82,-76 h156 a22,22 0 0 1 22,22 v102 a22,22 0 0 1 -22,22 h-156 a22,22 0 0 1 -22,-22 v-102 a22,22 0 0 1 22,-22 Z", null, "L;0;-76;0;70|0;#FFFFFF;1|1;#F1E6FF;1", "#2A1C4E", 6, 1),
                new VecForme("M-78,-60 h30 a10,10 0 0 1 10,10 v30 a10,10 0 0 1 -10,10 h-30 a10,10 0 0 1 -10,-10 v-30 a10,10 0 0 1 10,-10 Z", "#E9E1F6", null, "#9C8CC0", 3, 1),
                new VecForme("M-20,-60 h30 a10,10 0 0 1 10,10 v30 a10,10 0 0 1 -10,10 h-30 a10,10 0 0 1 -10,-10 v-30 a10,10 0 0 1 10,-10 Z", "#FFE3A3", null, "#9C8CC0", 3, 1),
                new VecForme("M38,-60 h30 a10,10 0 0 1 10,10 v30 a10,10 0 0 1 -10,10 h-30 a10,10 0 0 1 -10,-10 v-30 a10,10 0 0 1 10,-10 Z", "#E9E1F6", null, "#9C8CC0", 3, 1),
                new VecForme("M-78,0 h30 a10,10 0 0 1 10,10 v30 a10,10 0 0 1 -10,10 h-30 a10,10 0 0 1 -10,-10 v-30 a10,10 0 0 1 10,-10 Z", "#FFE3A3", null, "#9C8CC0", 3, 1),
                new VecForme("M-20,0 h30 a10,10 0 0 1 10,10 v30 a10,10 0 0 1 -10,10 h-30 a10,10 0 0 1 -10,-10 v-30 a10,10 0 0 1 10,-10 Z", "#E9E1F6", null, "#9C8CC0", 3, 1),
                new VecForme("M38,0 h30 a10,10 0 0 1 10,10 v30 a10,10 0 0 1 -10,10 h-30 a10,10 0 0 1 -10,-10 v-30 a10,10 0 0 1 10,-10 Z", "#E9E1F6", null, "#9C8CC0", 3, 1),
                new VecForme("M26,52 a44,44 0 1 0 88,0 a44,44 0 1 0 -88,0 Z", null, "R;60;40;52|0;#FF7A6E;1|1;#D3322A;1", "#2A1C4E", 6, 1),
                new VecForme("M52,34 L88,70 M88,34 L52,70", null, null, "#2A1C4E", 17, 1),
                new VecForme("M52,34 L88,70 M88,34 L52,70", null, null, "#FFFFFF", 9, 1),
            } },
        };

        internal static readonly Dictionary<string, VecPose[]> Scenes = new Dictionary<string, VecPose[]>
        {
        };

        /// <summary>Le ciel de chaque scène : couleur du haut, couleur du bas, couleur du sol sous l'image, et « jour » ou « soir ».</summary>
        internal static readonly Dictionary<string, string[]> Ciels = new Dictionary<string, string[]>
        {

        };

        /// <summary>Les listes du jeu (les familles de pièces et leurs pièces : clé, ce que la voix dit, la boîte de la vignette, des précisions).</summary>
        internal static readonly Dictionary<string, string[][]> Listes = new Dictionary<string, string[][]>
        {

        };
    }
}
