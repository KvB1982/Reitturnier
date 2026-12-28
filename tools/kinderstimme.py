#!/usr/bin/env python3
"""Macht aus den Aufnahmen erwachsener Sprecherinnen und Sprecher Kinderstimmen.

Ein Kind hat einen kleineren Mund und Hals als ein Erwachsener. Darum klingt es
nicht nur höher, sondern auch heller. Das Programm zerlegt jede Aufnahme (WORLD-
Vocoder) in Tonhöhe und Klangfarbe, ändert beides ein wenig und spricht ein
kleines bisschen langsamer. Zu viel davon klingt nach Schlumpf!

    pip install pyworld scipy numpy
    python3 tools/kinderstimme.py emma lotte      # ganze Personen umrechnen
    python3 tools/kinderstimme.py --zeige emma    # nur zeigen, was passieren würde

Schon umgerechnete Dateien tragen den Vermerk „verjuengt“ und werden übersprungen.
Braucht ffmpeg. Die erwachsenen Originale stehen in der Git-Geschichte.
"""
import os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import pyworld as w

FS = 44100
ORDNER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sprache')

# Person: (Klangfarbe heller mal, Tonhöhe mal, Dauer mal)
STIMMEN = {
    'lotte':  (1.10, 1.16, 1.06),
    'emma':   (1.10, 1.10, 1.06),
    'hanna':  (1.10, 1.14, 1.06),
    'lina':   (1.10, 1.17, 1.06),
    'mia':    (1.10, 1.15, 1.06),
    'frieda': (1.10, 1.10, 1.06),
    'nele':   (1.10, 1.16, 1.06),
    'carla':  (1.10, 1.13, 1.06),
    'jule':   (1.10, 1.16, 1.06),
    'ich_m':  (1.10, 1.17, 1.06),
    # Jungen (Stufe B): aus den Männerstimmen, bis die Stimme bei etwa 210 Hertz liegt
    'jonas':  (1.14, 1.60, 1.05),
    'ben':    (1.14, 1.43, 1.05),
    'paul':   (1.14, 1.49, 1.05),
    'tom':    (1.14, 1.37, 1.05),
    'ich_j':  (1.14, 1.42, 1.05),
    # Oskars Stimme (River) ist von Haus aus so hoch wie die eines Kindes: nur etwas heller
    'oskar':  (1.06, 1.00, 1.05),
}


def laden(pfad):
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ar', str(FS), '-ac', '1', '-f', 'f64le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(roh, dtype=np.float64).copy()


def sichern(x, pfad):
    neu = pfad + '.neu.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-',
                    '-ar', '32000', '-b:a', '48k', '-metadata', 'comment=verjuengt', neu],
                   input=(np.clip(x, -.98, .98) * 32767).astype('<i2').tobytes(), check=True)
    os.replace(neu, pfad)


def schon_fertig(pfad):
    aus = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format_tags=comment', '-of', 'csv=p=0', pfad],
                         capture_output=True, text=True, check=True).stdout
    return 'verjuengt' in aus


def verjuengen(x, hell, hoch, lang):
    f0, t = w.harvest(x, FS, f0_floor=75, f0_ceil=600)
    f0 = w.stonemask(x, f0, t, FS)
    farbe = w.cheaptrick(x, f0, t, FS)
    rauschen = w.d4c(x, f0, t, FS)
    n = farbe.shape[1]
    k = np.arange(n)
    # Die Klangfarbe bis 5 kHz strecken, darüber sanft auslaufen: sonst klingt es blechern
    fr = k * (FS / 2) / (n - 1)
    ziel = np.interp(fr, [0, 5000 * hell, FS / 2], [0, 5000, FS / 2]) / (FS / 2) * (n - 1)
    farbe = np.exp(np.array([np.interp(ziel, k, z) for z in np.log(farbe)]))
    rauschen = np.array([np.interp(ziel, k, z) for z in rauschen])
    y = w.synthesize(f0 * hoch, farbe.copy(order='C'), rauschen.copy(order='C'), FS, frame_period=5.0 * lang)
    # So laut wie vorher
    return y * np.sqrt((x ** 2).mean() / max((y ** 2).mean(), 1e-12))


def eine(auftrag):
    pfad, werte = auftrag
    if schon_fertig(pfad):
        return 0
    sichern(verjuengen(laden(pfad), *werte), pfad)
    return 1


if __name__ == '__main__':
    zeige = '--zeige' in sys.argv
    leute = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not leute:
        sys.exit(__doc__)
    liste = []
    for p in leute:
        d = os.path.join(ORDNER, p)
        liste += [(os.path.join(d, f), STIMMEN[p]) for f in sorted(os.listdir(d)) if f.endswith('.mp3')]
    if zeige:
        for pfad, werte in liste:
            print(os.path.relpath(pfad, ORDNER), 'fertig' if schon_fertig(pfad) else werte)
    else:
        with ProcessPoolExecutor() as ex:
            print(sum(ex.map(eine, liste, chunksize=4)), 'von', len(liste), 'Aufnahmen umgerechnet')
