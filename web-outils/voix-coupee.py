# Lit la trace du son d'un essai filmé (son/son.txt) : chaque phrase demandée a-t-elle été dite, et jusqu'au bout ?
#   python3 web-outils/voix-coupee.py <dossier son>
import sys, os, wave
d = sys.argv[1]; L = [l.rstrip('\n').split('\t') for l in open(os.path.join(d, 'son.txt'), encoding='utf-8')]
def duree(f):
    with wave.open(os.path.join(d, f)) as w: return w.getnframes() / w.getframerate()
ok = coupe = jamais = 0
for i, (t, canal, quoi, x) in enumerate(L):
    if quoi != 'demande': continue
    t = float(t); debut = None
    for (u, c, q, y) in L[i + 1:]:
        if q == 'demande': break
        if c == 'winmm' and q == 'debut' and 'pop' not in y: debut = (float(u), y); break
    if not debut: jamais += 1; print(f'{t:7.1f}  JAMAIS DITE      {x}'); continue
    n = duree(debut[1]); fin = next((float(u) for (u, c, q, y) in L if c == 'winmm' and float(u) > debut[0] + 0.02), 1e9)
    if fin < debut[0] + n - 0.25: coupe += 1; print(f'{t:7.1f}  COUPÉE à {100 * (fin - debut[0]) / n:3.0f} %   {x}')
    else: ok += 1; print(f'{t:7.1f}  entière          {x}')
print(f'{ok} entières, {coupe} coupées, {jamais} jamais dites')
