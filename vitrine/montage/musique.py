#!/usr/bin/env python3
# musique.py <durée en s> <sortie.wav> : une petite musique douce pour le fond de la vidéo, composée ici (aucun
# emprunt) et fabriquée note par note : un marimba qui égrène les accords, une nappe très douce et une basse.
# Do majeur, 96 à la noire, la grille Do – La mineur – Fa – Sol, deux mesures par accord ; fondu au début et à la fin.
import sys, wave
import numpy as np

R = 48000
BPM = 96
NOIRE = 60 / BPM
GRILLE = [('C', [60, 64, 67]), ('Am', [57, 60, 64]), ('F', [53, 57, 60]), ('G', [55, 59, 62])]
# l'ordre des notes de l'arpège, en croches (indices dans l'accord, + 3 = une octave au-dessus)
ARPEGE = [0, 1, 2, 3, 4, 3, 2, 1]
# une petite mélodie de clochettes, une note par noire (None : silence), sur les huit mesures du tour
MELODIE = [76, None, 79, None, 76, 74, 72, None,
           72, None, 76, None, 74, 72, 69, None,
           69, None, 72, None, 77, 76, 72, None,
           71, None, 74, None, 79, None, 74, None]


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)


def marimba(m, d, v):
    t = np.arange(int(d * R)) / R; f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.42) + 0.22 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.06)
    s *= np.minimum(1, t / 0.004)
    return v * s


def clochette(m, d, v):
    t = np.arange(int(d * R)) / R; f = hz(m)
    s = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.25)) * np.exp(-t / 0.9)
    s *= np.minimum(1, t / 0.003)
    return v * s


def basse(m, d, v):
    t = np.arange(int(d * R)) / R; f = hz(m)
    s = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t / 0.7)
    s *= np.minimum(1, t / 0.01)
    return v * s


def nappe(notes, d, v):
    t = np.arange(int(d * R)) / R
    s = sum(np.sin(2 * np.pi * hz(m) * t * (1 + 0.0015 * np.sin(2 * np.pi * 0.3 * t + k))) for k, m in enumerate(notes))
    env = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.6)
    return v * s * env / len(notes)


def main():
    total = float(sys.argv[1]); sortie = sys.argv[2]
    piste = np.zeros(int((total + 4) * R))
    def pose(s, t):
        i = int(t * R); j = min(len(piste), i + len(s))
        if j > i: piste[i:j] += s[:j - i]
    mesure = 4 * NOIRE; t0 = 0.0; tour = 0
    while t0 < total:
        for a, (nom, acc) in enumerate(GRILLE):
            for b in range(2):                       # deux mesures par accord
                tm = t0 + (a * 2 + b) * mesure
                if tm >= total: break
                notes = acc + [m + 12 for m in acc]
                for k, i in enumerate(ARPEGE):
                    pose(marimba(notes[i] + 12, 1.2, 0.16 if k % 2 == 0 else 0.11), tm + k * NOIRE / 2)
                pose(basse(acc[0] - 12, 1.6, 0.30), tm); pose(basse(acc[0] - 12 + 7, 1.2, 0.18), tm + 2 * NOIRE)
                if b == 0: pose(nappe([m + 12 for m in acc], 2 * mesure, 0.10), tm)
                if tour % 2 == 1:                     # la mélodie, un tour sur deux
                    for q in range(4):
                        m = MELODIE[(a * 2 + b) * 4 + q]
                        if m: pose(clochette(m + 12, 2.0, 0.09), tm + q * NOIRE)
        t0 += len(GRILLE) * 2 * mesure; tour += 1
    piste = piste[:int(total * R)]
    t = np.arange(len(piste)) / R
    piste *= np.minimum(1, t / 2.0) * np.minimum(1, (total - t) / 3.0)
    piste = piste / max(1e-9, np.max(np.abs(piste))) * 0.5
    st = np.repeat((piste * 32767).astype(np.int16)[:, None], 2, axis=1)
    with wave.open(sortie, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes(st.tobytes())
    print(f'{sortie} : {total:.1f} s')


if __name__ == '__main__':
    main()
