#!/usr/bin/env python3
# son.py <dossier d'un passage> [décalage en s] [canal=retard…] : refait la bande son d'un film de la vitrine.
#
# Le runner de GitHub n'a pas de carte son : ffmpeg ne peut rien enregistrer. L'application, compilée pour la vitrine,
# note donc chaque son qu'elle joue (son/son.txt : l'instant depuis le début du film, le canal, début ou fin, le
# fichier) et en garde une copie (son/0001.wav…). On rejoue ici ces sons aux mêmes instants, comme l'application :
#   winmm  — les bruitages et la voix hors ligne (SoundPlayer) : un seul son à la fois, un nouveau coupe le précédent ;
#   banque — la voix enregistrée (MediaPlayer) : un seul son à la fois, à part ;
#   humeur — le petit film d'une humeur (sa piste son, volume 0,85) ;
#   boucle-… — un son qui reboucle jusqu'à sa fin notée (les oiseaux chanteurs : un canal par oiseau, volume 0,6).
# Le décalage : ffmpeg pose sa première image un peu après le top du film (0,17 s sur les passages mesurés).
# Un retard par canal (ex. humeur=4.6) : les passages filmés avant que l'application note l'ouverture réelle du film
# d'une humeur (MediaOpened) notaient l'instant où on le demandait ; sur le runner, l'image n'arrive que ~4,6 s après.
# Écrit <dossier>/piste.wav (48 kHz, stéréo), de la durée du film.
import os, subprocess, sys, wave
import numpy as np

R = 48000
GAIN = {'winmm': 1.0, 'banque': 1.0, 'humeur': 0.85}


def lire(chemin):
    """Le son d'un fichier (wav, mp4…), en mono 48 kHz, flottants."""
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', chemin, '-vn', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True)
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def duree(chemin):
    p = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', chemin], capture_output=True, text=True)
    return float(p.stdout.strip())


def main():
    d = sys.argv[1]
    decalage = float(sys.argv[2]) if len(sys.argv) > 2 and '=' not in sys.argv[2] else 0.17
    retards = {a.split('=')[0]: float(a.split('=')[1]) for a in sys.argv[2:] if '=' in a}
    film = os.path.join(d, 'film.mp4')
    total = duree(film)
    piste = np.zeros(int(total * R) + R, dtype=np.float32)
    cache = {}
    # les sons joués : (canal, début, fin ou None, fichier)
    joues, en_cours = [], {}
    for ligne in open(os.path.join(d, 'son', 'son.txt'), encoding='utf-8'):
        champs = ligne.rstrip('\n').split('\t')
        if len(champs) < 3:
            continue
        canal, quoi = champs[1], champs[2]
        t = float(champs[0]) - decalage + retards.get(canal, 0)
        nom = champs[3] if len(champs) > 3 else ''
        if canal in en_cours:                      # un début ou une fin coupe le son en cours sur ce canal
            c = en_cours.pop(canal); c[2] = t
        if quoi == 'debut' and nom:
            c = [canal, t, None, nom]; joues.append(c); en_cours[canal] = c
    n_coupes = 0
    for canal, debut, fin, nom in joues:
        if nom not in cache:
            cache[nom] = lire(os.path.join(d, 'son', nom))
        s = cache[nom]
        if canal.startswith('boucle') and len(s):  # reboucle jusqu'à la fin notée (ou celle du film)
            jusqua = fin if fin is not None else total
            s = np.tile(s, int(max(0, jusqua - debut) * R / len(s)) + 1)
        if fin is not None and fin < debut + len(s) / R:
            s = s[:max(0, int((fin - debut) * R))].copy(); n_coupes += 1
            f = min(len(s), int(0.012 * R))        # pas de clic là où le son est coupé
            if f:
                s[-f:] *= np.linspace(1, 0, f, dtype=np.float32)
        i = int(round(debut * R))
        if i < 0:
            s = s[-i:]; i = 0
        j = min(len(piste), i + len(s))
        if j > i:
            piste[i:j] += s[:j - i] * GAIN.get(canal, 0.6 if canal.startswith('boucle') else 1.0)
    piste = piste[:int(total * R)]
    crete = float(np.max(np.abs(piste))) if len(piste) else 0
    if crete > 0.98:                               # un léger écrêtage doux, au cas où deux sons s'additionnent trop
        piste = np.tanh(piste / crete * 1.2) / np.tanh(1.2) * 0.98
    st = np.repeat((np.clip(piste, -1, 1) * 32767).astype(np.int16)[:, None], 2, axis=1)
    with wave.open(os.path.join(d, 'piste.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes(st.tobytes())
    print(f'{os.path.basename(d.rstrip("/"))} : {len(joues)} sons ({n_coupes} coupés), {len(cache)} fichiers, {total:.1f} s, crête {crete:.2f}')


if __name__ == '__main__':
    main()
