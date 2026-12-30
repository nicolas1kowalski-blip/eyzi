"""Fabrique Lib/AmisPresentation.cs à partir de presentations.txt, après avoir vérifié que chaque ami a la sienne.
Lancer : python3 desktop/amis/fabrique-presentations.py"""
import pathlib, re, sys
ici = pathlib.Path(__file__).parent; lib = ici.parent / 'MesPremiersJeux' / 'Lib'
amis = re.findall(r'Ami\("amis\\\\([^"]+)", "([^"]+)", "((?:[^"\\]|\\.)*)"\)', (lib / 'Amis.cs').read_text(encoding='utf-8-sig'))
textes = {}
for l in (ici / 'presentations.txt').read_text(encoding='utf-8').splitlines():
    if not l.strip() or l.startswith('#'): continue
    cle, t = l.split('|'); assert cle not in textes, 'en double : ' + cle; textes[cle] = t.strip()
manquent = [a for a, _, _ in amis if a not in textes]; trop = [k for k in textes if k not in {a for a, _, _ in amis}]
if manquent or trop: sys.exit(f'manquent : {manquent} ; en trop : {trop}')
# le premier « il » ou « elle » doit être le même que dans la petite phrase
def genre(t): m = re.search(r"\b(il|elle|ils|elles)\b", t.lower()); return m and m.group(1)
for a, n, p in amis:
    g, h = genre(p), genre(textes[a])
    if g and h and g != h: print(f'à relire ({g} / {h}) {a} : {p} || {textes[a]}')
corps = ''.join(f'            ["{a}"] = "{textes[a]}",\n' for a, _, _ in amis)
(lib / 'AmisPresentation.cs').write_text(f'''// FICHIER FABRIQUÉ par desktop/amis/fabrique-presentations.py à partir de desktop/amis/presentations.txt.
// Ne pas le modifier à la main : changer le texte, puis relancer la fabrique.
using System.Collections.Generic;

namespace MesPremiersJeux.Lib
{{
    /// <summary>La présentation de l'ami du jour, dite après sa petite phrase : où il habite, ce qu'il mange, ce qu'il aime.</summary>
    public static class AmisPresentation
    {{
        /// <summary>Une ou deux phrases sur cet ami (rien s'il n'en a pas).</summary>
        public static string De(Amis.Ami ami)
        {{
            var cle = (ami.Img ?? "").Replace("amis\\\\", "");
            return Textes.TryGetValue(cle, out var t) ? t : "";
        }}

        private static readonly Dictionary<string, string> Textes = new Dictionary<string, string>
        {{
{corps}        }};
    }}
}}
''', encoding='utf-8')
print(len(amis), 'amis présentés')
