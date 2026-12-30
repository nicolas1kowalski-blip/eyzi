"""Fabrique les sons du mode ado, tous synthétisés ici (aucun droit d'auteur) : le morceau de la leçon sur le rap, couche par couche,
le battement du cœur et les quatre ambiances de Détente. python3 desktop/ado/sons.py (numpy et ffmpeg)."""
import numpy as np, pathlib, subprocess, tempfile, wave
R = 44100; rng = np.random.default_rng(7)
dest = pathlib.Path(__file__).parent.parent / 'MesPremiersJeux/Ado/Donnees/sons'; dest.mkdir(parents=True, exist_ok=True)

def ecrire(nom, x, debit='112k'):
    x = np.asarray(x); x = x / max(1e-9, np.abs(x).max()) * .8
    if x.ndim == 1: x = np.stack([x, x], 1)
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        with wave.open(t.name, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-b:a', debit, str(dest / (nom + '.mp3'))], check=True)

def filtre(x, bas=None, haut=None):
    F = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / R); g = np.ones_like(fr)
    if haut: g *= 1 / np.sqrt(1 + (fr / haut) ** 4)
    if bas: g *= 1 / np.sqrt(1 + (bas / np.maximum(fr, 1)) ** 4)
    return np.fft.irfft(F * g, len(x))
def env(n, a, d): t = np.arange(n) / R; return np.minimum(1, t / a) * np.exp(-t / d)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ───────────── Le morceau : 88 battements par minute, 16 mesures ─────────────
T = 60 / 88; MES = 16; N = int(MES * 4 * T * R)
def pose(piste, quand, son, v=1.0):
    i = int(quand * T * R); j = min(len(piste), i + len(son)); piste[i:j] += son[:j - i] * v
n = int(.42 * R); t = np.arange(n) / R
kick = np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-t * 34)))) * env(n, .002, .13)
n = int(.26 * R); t = np.arange(n) / R
snare = filtre(rng.standard_normal(n), 900, 9000) * env(n, .001, .062) * .8 + np.sin(2 * np.pi * 188 * t) * env(n, .001, .05) * .6
n = int(.07 * R); hat = filtre(rng.standard_normal(n), 7500) * env(n, .001, .016)
def note(m, d, h=(1, .4, .16), a=.008, dec=.6):
    n = int(d * R); t = np.arange(n) / R
    return sum(k * np.sin(2 * np.pi * hz(m) * (i + 1) * t) for i, k in enumerate(h)) * env(n, a, dec) * np.minimum(1, (n - np.arange(n)) / (.02 * R))
bat, bas, cla, mel = (np.zeros(N) for _ in range(4)); swing = .07
for m in range(MES):
    b = m * 4
    for q in ([0, 1.5, 2.5] if m % 2 == 0 else [0, .75, 2.5, 3.5]): pose(bat, b + q, kick, 1)
    for q in (1, 3): pose(bat, b + q, snare, .75)
    for q in range(8): pose(bat, b + q / 2 + (swing if q % 2 else 0), hat, .32 if q % 2 else .22)
    fond = [45, 41, 48, 43][m % 4]
    for q, d, k in ((0, .9, 0), (1.5, .4, 0), (2.5, .8, 7), (3.5, .4, 5)): pose(bas, b + q, note(fond - 12 + k, d * T * 1.6, (1, .5, .2, .08), .01, .5), .9)
    acc = {45: (57, 60, 64, 67), 41: (53, 57, 60, 64), 48: (55, 60, 64, 71), 43: (55, 59, 62, 65)}[fond]
    for q, d in ((0, 1.4), (1.5 + swing, 1.1), (3, .8)):
        for i, x in enumerate(acc): pose(cla, b + q + i * .012, note(x, d * T * 1.5, (1, .28, .1, .05), .006, .55), .22)
air = [(0, 76), (.5, 79), (1, 81), (2, 79), (2.5, 76), (3, 74), (4, 72), (5, 74), (5.5, 76), (6.5, 72), (8, 76), (8.5, 79), (9, 84), (10, 83), (10.5, 79), (11, 76), (12, 74), (13, 71), (13.5, 74), (14.5, 67)]
for r in range(MES // 4):
    for q, x in air: pose(mel, r * 16 + q + (swing if q % 1 else 0), note(x, T * 1.3, (1, .15, .3, .05), .004, .28), .3)
fin = np.minimum(1, (N - np.arange(N)) / (1.6 * R)); somme = np.zeros(N)
for i, p in enumerate((bat, bas * .8, cla, mel)):
    somme = somme + p; ecrire(f'rap-{i + 1}', np.tanh(somme * .8) * fin)

# ───────────── Le cœur : un battement, « boum-boum » ─────────────
n = int(.5 * R); t = np.arange(n) / R; c = np.zeros(n)
for d, v, h in ((0, 1, 52), (.17, .7, 64)):
    k = int(d * R); u = t[:n - k]; c[k:] += v * np.sin(2 * np.pi * (h * u + 2.5 * (1 - np.exp(-u * 40)))) * np.minimum(1, u / .006) * np.exp(-u / .055)
ecrire('coeur', c, '64k')

# ───────────── Les ambiances : 64 secondes, en boucle ─────────────
D = 64; N = D * R; t = np.arange(N) / R
boucle = lambda x: (lambda k: np.concatenate([x[:k] * np.linspace(0, 1, k) + x[-k:] * np.linspace(1, 0, k), x[k:-k]]))(4 * R)
bruit = lambda: rng.standard_normal(N)
def deux(f): return np.stack([boucle(f()), boucle(f())], 1)
def mer():
    v = np.zeros(N); p = rng.uniform(0, 3)
    while p < D: L = rng.uniform(5, 8); k = (t - p) / L; v += np.where((k > 0) & (k < 1), np.sin(np.pi * np.clip(k, 0, 1) ** .6) ** 2, 0) * rng.uniform(.6, 1); p += L * rng.uniform(.65, .9)
    return filtre(bruit(), 60, 700) * (.25 + v) + filtre(bruit(), 1500, 5000) * v ** 2 * .5
ecrire('mer', deux(mer), '96k')
vent = filtre(bruit(), 80, 420); gr = np.zeros(N)
def foret():
    x = filtre(bruit(), 80, 380) * (.5 + .3 * np.sin(2 * np.pi * t / 17 + rng.uniform(0, 6))) * .6
    for fq, per, vo in ((4100, .62, .05), (3650, .81, .04), (4600, 1.13, .025)):
        ph = (t + rng.uniform(0, 1)) % per; x += vo * np.sin(2 * np.pi * fq * t) * (np.sin(2 * np.pi * 27 * ph) > 0) * (ph < .24) * np.sin(np.pi * np.clip(ph / .24, 0, 1)) * 3
    return x
ecrire('foret', deux(foret), '96k')
def espace():
    x = np.zeros(N)
    for m, v in ((36, 1), (43, .8), (48, .7), (55, .5), (60, .35), (62, .28), (67, .22)):
        x += v * np.sin(2 * np.pi * hz(m) * (1 + rng.uniform(-.0015, .0015)) * t + rng.uniform(0, 6)) * (.55 + .45 * np.sin(2 * np.pi * t / rng.uniform(11, 23) + rng.uniform(0, 6)))
    return x + filtre(bruit(), 200, 900) * .5
ecrire('espace', deux(espace), '96k')
def pluie():
    x = filtre(bruit(), 900, 7000) * .4 + filtre(bruit(), 90, 500) * .5
    for _ in range(900):
        i = rng.integers(0, N - 4000); u = np.arange(1800) / R; x[i:i + 1800] += np.sin(2 * np.pi * rng.uniform(900, 2600) * u * (1 + u * 3)) * np.exp(-u / .008) * rng.uniform(.3, 1.6)
    return x
ecrire('pluie', deux(pluie), '96k')
print(sorted(p.name + ' ' + str(p.stat().st_size // 1024) + ' Ko' for p in dest.iterdir()))
