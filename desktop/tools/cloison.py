"""LA CLOISON : le mode ado ne doit avoir aucun effet sur le mode enfant (voir MesPremiersJeux/Ado/LISEZ-MOI.md).
Lancé à chaque compilation. Il refuse la construction si une ligne hors du dossier Ado parle du mode ado sans être dans la liste,
si le mode ado touche à ce qui appartient à l'enfant, ou s'il n'est plus éteint par défaut."""
import pathlib, re, sys
app = pathlib.Path(__file__).resolve().parent.parent / 'MesPremiersJeux'; ado = app / 'Ado'; fautes = []

# Les seules lignes permises hors du dossier Ado (sans effet quand le mode ado est éteint).
PERMISES = {
    'MainWindow.xaml.cs': ['try { PreparerAdo(); } catch (Exception ex) { Lib.Log.Write("ado", "Non préparé : " + ex.Message); }', '|| AdoActif)'],
    'Lib/GazeStats.cs': ['public static bool EnPause;', 'if (EnPause) return;', 'if (EnPause) return;', '/// <summary>Le mode ado est ouvert'],
    'Lib/Vitrine.cs': ['case "ado": Ecrire('],
    'MesPremiersJeux.csproj': ['<!-- Le mode ado : sa police', r'<Resource Include="Ado\Fonts\*.ttf" />', r'<None Update="Ado\Donnees\**" CopyToOutputDirectory="PreserveNewest" />'],
}
MOT = re.compile(r'(?<![A-Za-zÀ-ÿ])ado(?![A-Za-zÀ-ÿ])|Ado(?:Actif|Mode|Reglages|Donnees|Theme|Bouton|Page|Son|Kit)?(?![a-zà-ÿ])|\bEnPause\b')
for f in sorted(app.rglob('*')):
    if f.suffix not in ('.cs', '.xaml', '.csproj') or ado in f.parents or {'bin', 'obj'} & set(f.parts): continue
    nom = f.relative_to(app).as_posix(); reste = list(PERMISES.get(nom, []))
    for n, ligne in enumerate(f.read_text(encoding='utf-8-sig').splitlines(), 1):
        if not MOT.search(ligne): continue
        ok = next((p for p in reste if p in ligne), None)
        if ok: reste.remove(ok)
        else: fautes.append(f'{nom}:{n} parle du mode ado hors de son dossier : {ligne.strip()[:140]}')
    fautes += [f'{nom} : la ligne attendue a disparu : {p}' for p in reste]

# Ce qui appartient à l'enfant : le mode ado n'y touche pas.
INTERDIT = {
    r'\b_?settings\.(?!ChildGarcon\b)\w+': "les réglages de l'enfant", r'\bSettings\.(Load|Save)|_settings\s*=[^=]': "les réglages de l'enfant", r'\bRewardStore\b': 'ses étoiles', r'\bGazeStats\.(?!EnPause\b)': 'son carnet',
    r'\bUsage\.': "l'usage", r'\bHabitudes\b|\bReponsesPref\b|\bAcquisition\b|\bLevel\b|\bNiveau\b': 'ses apprentissages', r'\b(Games|Learning)\.': 'ses jeux', r'\bSoundFx\.Hold\b|\bSpeech\.(Hold|Engine|Pitch|VoiceName|Douce)\s*=': 'sa voix',
    r'\bApplication\.Current\.Resources\b': 'ses styles', r'\bCloud\.|\bHttpClient\b|\bWebClient\b': 'internet',
}
for f in sorted(ado.rglob('*.cs')):
    for n, ligne in enumerate(f.read_text(encoding='utf-8-sig').splitlines(), 1):
        code = re.sub(r'^\s*///.*|(?<!:)//.*', '', ligne)
        fautes += [f'Ado/{f.name}:{n} touche à {quoi} : {ligne.strip()[:140]}' for motif, quoi in INTERDIT.items() if re.search(motif, code)]
        if re.search(r'File\.(Write|Append|Delete|Move)', code) and f.name != 'AdoReglages.cs': fautes.append(f'Ado/{f.name}:{n} écrit un fichier hors de ses réglages')
r = (ado / 'AdoReglages.cs').read_text(encoding='utf-8-sig')
if 'public bool Actif; ' not in r or '"ado.ini"' not in r: fautes.append("Ado/AdoReglages.cs : le mode ado doit rester éteint par défaut, avec son propre fichier")
if len([1 for f in ado.rglob('*.cs') if 'partial class MainWindow' in f.read_text(encoding='utf-8-sig')]) != 1: fautes.append('Une seule porte vers la fenêtre principale : Ado/MainWindow.Ado.cs')
for x in fautes: print('::error::Cloison : ' + x)
print('Cloison : ' + (f'{len(fautes)} problème(s)' if fautes else "le mode ado est bien à part, rien ne touche au mode enfant"))
sys.exit(1 if fautes else 0)
