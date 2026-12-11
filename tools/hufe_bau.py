#!/usr/bin/env python3
# Schneidet aus den erzeugten Aufnahmen (3D AI Studio) einzelne Hufschläge je Boden heraus
# und schreibt sie als kleine MP3 in sounds/sounds.js (Namen huf_gras1 … huf_holz5).
# Aufruf:  python3 tools/hufe_bau.py <Ordner mit den Roh-Dateien> [Ordner für Hörproben]
# Die Roh-Dateien liegen in den Projektdateien unter reitturnier/hufe_roh/.
import sys, os, re, wave, base64, subprocess, tempfile
import numpy as np

# Boden -> welche Roh-Dateien taugen (die anderen waren nur Rauschen oder zu leise)
QUELLEN = {
    'gras':  ['gras_d', 'gras_a'],
    'weg':   ['weg_a', 'weg_b'],
    'stein': ['stein_b'],
    'sand':  ['sand_c'],
    'holz':  ['holz_b', 'holz_a'],
}
STUECKE = 5          # so viele Hufschläge je Boden
LANG = 0.34          # höchstens so lang ist ein Hufschlag (Sekunden)
SPITZE = 0.89

def lade(datei):
    w = wave.open(datei)
    d = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    if w.getnchannels() > 1:
        d = d.reshape(-1, w.getnchannels()).mean(1)
    return d, w.getframerate()

def einsaetze(d, sr):
    h = int(sr * 0.005)
    e = np.sqrt(np.convolve(d * d, np.ones(h) / h, 'same'))[::h]
    sp, on = e.max(), []
    for i in range(1, len(e)):
        if e[i] > 0.22 * sp and e[i] > 2.2 * max(1e-5, e[max(0, i - 6):i].min()) and (not on or i - on[-1] > 28):
            on.append(i)
    return [o * h for o in on]

def schneide(roh):
    aus = {}
    for boden, namen in QUELLEN.items():
        kand = []
        for n in namen:
            d, sr = lade(os.path.join(roh, n + '.wav'))
            on = einsaetze(d, sr) + [len(d)]
            for a, b in zip(on[:-1], on[1:]):
                frei = (b - a) / sr                      # so lange bis zum nächsten Hufschlag
                if frei < 0.2 or a < sr * 0.03:
                    continue
                s = d[max(0, a - int(sr * 0.012)): a + int(sr * min(LANG, frei - 0.02))].copy()
                kraft = float(np.sqrt((s * s).mean()))
                kand.append((kraft, frei, s, sr))
        if not kand:
            raise SystemExit('Kein brauchbarer Hufschlag für ' + boden)
        mitte = float(np.median([k[0] for k in kand]))
        kand.sort(key=lambda k: abs(k[0] - mitte) - 0.02 * k[1])    # typische, gut freistehende zuerst
        aus[boden] = []
        for kraft, frei, s, sr in kand[:STUECKE]:
            ein, weg = int(sr * 0.004), int(sr * 0.06)
            s[:ein] *= np.linspace(0, 1, ein)
            s[-weg:] *= np.linspace(1, 0, weg) ** 2
            s *= SPITZE / max(1e-6, np.abs(s).max())
            aus[boden].append((s, sr))
    return aus

def mp3(s, sr, ziel):
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as t:
        w = wave.open(t.name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(s, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, '-ac', '1', '-ar', '32000', '-b:a', '80k', ziel], check=True)
    os.unlink(t.name)

def main():
    roh = sys.argv[1]
    probe = sys.argv[2] if len(sys.argv) > 2 else None
    hier = os.path.dirname(os.path.abspath(__file__))
    ziel = os.path.join(hier, '..', 'sounds', 'sounds.js')
    text = open(ziel, encoding='utf-8').read()
    text = re.sub(r'SOUNDDATEN\.ton\["huf_[a-z]+\d+"\]="[^"]*";\n?', '', text)     # alte Hufschläge raus
    if not text.endswith('\n'):
        text += '\n'
    tmp = tempfile.mkdtemp()
    for boden, liste in schneide(roh).items():
        for i, (s, sr) in enumerate(liste):
            name = 'huf_%s%d' % (boden, i + 1)
            f = os.path.join(probe or tmp, name + '.mp3')
            mp3(s, sr, f)
            text += 'SOUNDDATEN.ton["%s"]="%s";\n' % (name, base64.b64encode(open(f, 'rb').read()).decode())
            print(name, '%.2f s' % (len(s) / sr), os.path.getsize(f), 'Bytes')
    open(ziel, 'w', encoding='utf-8').write(text)

main()
