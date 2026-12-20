#!/usr/bin/env python3
"""Finit les images 3D des petits chevaux pour l'application.

Lit brut/ (rendu par rendre.js) et écrit :
  MesPremiersJeux/Images/chevaux-plateau.png        le plateau, avec son ombre douce sur la table
  MesPremiersJeux/Images/chevaux-pion-<c>-<d|g>.png les 4 chevaux, tête à droite ou à gauche
  MesPremiersJeux/Images/chevaux-de-<n>.png         le dé posé, face n en haut
  MesPremiersJeux/Images/chevaux-de-roule-<k>.png   le dé qui roule (8 images)
  MesPremiersJeux/Games/ChevauxPlateau.cs           les positions (cases, marches, écuries, podium)
                                                    et les ancres des images, en pixels des PNG finis.
"""
import json
import os
from PIL import Image, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__))
BRUT = os.path.join(ICI, 'brut')
APP = os.path.normpath(os.path.join(ICI, '..', '..', 'MesPremiersJeux'))
IMG = os.path.join(APP, 'Images')

LARGEUR_PLATEAU = 1800   # px du PNG fini (affiché ~1000 DIP, net sur un écran 2× aussi)
ECH_PION = 0.75          # les pions et le dé sont réduits d'un quart
ECH_DE = 0.8

infos = json.load(open(os.path.join(BRUT, 'infos.json')))


def f(v):
    return f'{v:.1f}'


# ── le plateau ──
brut = Image.open(os.path.join(BRUT, 'plateau.png')).convert('RGBA')
x0, y0, x1, y1 = brut.getchannel('A').getbbox()
# ombre douce sous le plateau, cuite dans l'image (rien à calculer sur la tablette)
M = 90
grand = Image.new('RGBA', (brut.width + 2 * M, brut.height + 2 * M), (0, 0, 0, 0))
alpha = Image.new('L', grand.size, 0)
alpha.paste(brut.getchannel('A'), (M, M + 34))
alpha = alpha.filter(ImageFilter.GaussianBlur(38)).point(lambda a: int(a * 0.42))
ombre = Image.new('RGBA', grand.size, (60, 30, 10, 0))
ombre.putalpha(alpha)
grand.alpha_composite(ombre)
grand.alpha_composite(brut, (M, M))
cx0, cy0, cx1, cy1 = x0 + M - 50, y0 + M - 40, x1 + M + 50, y1 + M + 100
plat = grand.crop((cx0, cy0, cx1, cy1))
k = LARGEUR_PLATEAU / plat.width
plat = plat.resize((LARGEUR_PLATEAU, round(plat.height * k)), Image.LANCZOS)
plat.save(os.path.join(IMG, 'chevaux-plateau.png'), optimize=True)
PW, PH = plat.size


def pt(p):
    x, y, s = p
    return ((x + M - cx0) * k, (y + M - cy0) * k, s * k)


P = infos['plateau']
piste = [pt(p) for p in P['piste']]
marche = [[pt(p) for p in row] for row in P['marche']]
ecurie = [[pt(p) for p in row] for row in P['ecurie']]
arrivee = [[pt(p) for p in row] for row in P['arrivee']]
centre = pt(P['centre'])


# ── les sprites ──
def sprite(nom, sortie, ech, info):
    im = Image.open(os.path.join(BRUT, nom)).convert('RGBA')
    w, h = round(im.width * ech), round(im.height * ech)
    im.resize((w, h), Image.LANCZOS).save(os.path.join(IMG, sortie), optimize=True)
    ax, ay = info['ancre']
    return (ax * ech, ay * ech, info['echelle'] * ech, w, h)


# portraits serrés (sans l'ombre ni les marges) pour les cartes de choix et les étiquettes
for p in infos['pions']:
    c, s = p['couleur'], p['sens']
    im = Image.open(os.path.join(BRUT, f'pion-{c}-{s}.png')).convert('RGBA')
    x0_, y0_, x1_, y1_ = im.getchannel('A').point(lambda a: 255 if a > 150 else 0).getbbox()
    im = im.crop((max(0, x0_ - 4), max(0, y0_ - 4), min(im.width, x1_ + 4), min(im.height, y1_ + 4)))
    im.thumbnail((240, 240), Image.LANCZOS)
    im.save(os.path.join(IMG, f'chevaux-portrait-{c}-{s}.png'), optimize=True)

pions = {}
for p in infos['pions']:
    c, s = p['couleur'], p['sens']
    pions[(c, s)] = sprite(f'pion-{c}-{s}.png', f'chevaux-pion-{c}-{s}.png', ECH_PION, p)
des = {}
for n in range(1, 7):
    des[n] = sprite(f'de-{n}.png', f'chevaux-de-{n}.png', ECH_DE, infos['de'][str(n)])
for r in range(1, 9):
    des[6 + r] = sprite(f'de-roule-{r}.png', f'chevaux-de-roule-{r}.png', ECH_DE, infos['de'][f'r{r}'])


# ── le C# ──
def tab1(lst):
    return ', '.join('{' + f'{f(x)}, {f(y)}, {f(s)}' + '}' for x, y, s in lst)


L = []
L.append('// Généré par desktop/jeux-dessines/chevaux3d/finir.py — ne pas modifier à la main.')
L.append('namespace MesPremiersJeux.Games')
L.append('{')
L.append('    /// <summary>Le plateau 3D des petits chevaux (rendu three.js, voir chevaux3d/LISEZ-MOI.txt) :')
L.append('    /// chaque point est {x, y, échelle}, en pixels du PNG fini ; échelle = pixels par unité du monde 3D')
L.append('    /// (une case de la piste fait 0,86 unité). Les ancres des images sont le point posé au sol.</summary>')
L.append('    internal static class ChevauxPlateau')
L.append('    {')
L.append(f'        public const double LargeurImage = {PW}, HauteurImage = {PH};')
L.append('        /// <summary>Les 56 cases, dans le sens de la course (0 = bas à droite, puis vers la gauche).</summary>')
L.append('        public static readonly double[,] Piste = { ' + tab1(piste) + ' };')
L.append('        /// <summary>[joueur, marche 1..6 → 0..5]</summary>')
L.append('        public static readonly double[,,] Marche = { ' + ', '.join('{ ' + tab1(r) + ' }' for r in marche) + ' };')
L.append('        /// <summary>[joueur, cheval] : les places dans l\'enclos.</summary>')
L.append('        public static readonly double[,,] Ecurie = { ' + ', '.join('{ ' + tab1(r) + ' }' for r in ecurie) + ' };')
L.append('        /// <summary>[joueur, cheval] : les places sur le podium étoilé du centre.</summary>')
L.append('        public static readonly double[,,] Arrivee = { ' + ', '.join('{ ' + tab1(r) + ' }' for r in arrivee) + ' };')
L.append(f'        public static readonly double[] Centre = {{ {f(centre[0])}, {f(centre[1])}, {f(centre[2])} }};')
L.append('')
L.append('        /// <summary>[couleur, 0 tête à droite · 1 tête à gauche] : {ancreX, ancreY, échelle, largeur, hauteur}.</summary>')
L.append('        public static readonly double[,,] Pion = { ' + ', '.join(
    '{ ' + ', '.join('{' + ', '.join(f(v) for v in pions[(c, s)]) + '}' for s in 'dg') + ' }' for c in range(4)) + ' };')
L.append('        /// <summary>Le dé : 0..5 faces 1..6 posées, 6..13 le dé qui roule. {ancreX, ancreY, échelle, largeur, hauteur}.</summary>')
L.append('        public static readonly double[,] De = { ' + ', '.join('{' + ', '.join(f(v) for v in des[i]) + '}' for i in range(1, 15)) + ' };')
L.append('    }')
L.append('}')
open(os.path.join(APP, 'Games', 'ChevauxPlateau.cs'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')

taille = os.path.getsize(os.path.join(IMG, 'chevaux-plateau.png'))
print(f'plateau {PW}×{PH} ({taille // 1024} Ko), case de départ rouge à {f(piste[0][0])},{f(piste[0][1])} éch {f(piste[0][2])}')
