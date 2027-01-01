# Lit la trace du son d'un essai filmé : chaque phrase demandée a-t-elle été dite, et jusqu'au bout ? Sinon, qu'est-ce qui l'a coupée ?
#   python3 web-outils/voix-coupee.py <dossier de l'essai, avec journal.txt et son/son.txt>  [tout]
import sys, os, re, wave
D = sys.argv[1]; d = os.path.join(D, 'son') if os.path.isdir(os.path.join(D, 'son')) else D
L = [l.rstrip('\n').split('\t') for l in open(os.path.join(d, 'son.txt'), encoding='utf-8')]; L = [(float(t), c, q, x) for t, c, q, x in L]
J = []; film = 0
if os.path.exists(os.path.join(D, 'journal.txt')):
    for l in open(os.path.join(D, 'journal.txt'), encoding='utf-8-sig'):
        m = re.match(r'(\d+\.\d+)  » (.*)', l)
        if m: J.append((float(m[1]), m[2].strip()))
    film = next((t for t, x in J if x == 'filme'), 0)
pages = [(t - film, x) for t, x in J if re.match(r'(aller|essai|monde) ', x)]
def duree(f):
    with wave.open(os.path.join(d, f)) as w: return w.getnframes() / w.getframerate()
def jeu(t): return next((re.sub(r'^essai \w+ |"', '', x) for u, x in reversed(pages) if u <= t and x.startswith('essai')), '?')
ok = quitte = 0; R = []
for i, (t, c, q, x) in enumerate(L):
    if q != 'demande': continue
    suite = [(u, y) for (u, k, p, y) in L[i + 1:] if p == 'demande'][:1]; debut = None
    for (u, k, p, y) in L[i + 1:]:
        if p == 'demande': break
        if k == 'winmm' and p == 'debut' and not re.search(r'-\D', y): debut = (u, y); break
    fin = None
    if debut:
        n = duree(debut[1]); fin = next((u for (u, k, p, y) in L if k == 'winmm' and u > debut[0] + 0.02), 1e9)
        if fin >= debut[0] + n - 0.25: ok += 1; continue
    else: fin = suite[0][0] if suite else 1e9; n = 1
    if any(abs(u - fin) < 1.0 or abs(u - t) < 1.0 for u, _ in pages): quitte += 1; continue                # l'essai change de page : normal
    par = 'un bruit' if debut and any(k == 'winmm' and p == 'debut' and abs(u - fin) < 0.05 and re.search(r'-\D', y) for (u, k, p, y) in L) else ('« ' + suite[0][1][:60] + ' »' if suite and abs(suite[0][0] - fin) < 1.2 else 'un choix, sans phrase après')
    R.append((jeu(t), t, f'{100 * (fin - debut[0]) / n:3.0f} %' if debut else ' rien', x[:80], par))
for r in R: print(f'{r[0][:28]:28} {r[1]:6.1f} {r[2]}  {r[3]}\n{"":42}coupée par {r[4]}')
print(f'{ok} entières, {len(R)} coupées, {quitte} où l\'essai changeait de page')
