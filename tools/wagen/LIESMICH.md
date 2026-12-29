# Geländewagen und Pferdeanhänger

Beide sind in Blender gebaut, aber nicht von Hand: Das Skript `wagen.py` schreibt jedes Teil in echten Metern auf
(Bleche, Fenster, Sitze, Räder …), Blender rundet die Kanten, schneidet die Fenster aus und rechnet die Schatten in den Ecken aus.

## Neu bauen

```bash
B=/Applications/Blender.app/Contents/MacOS/Blender        # Blender 5.3, läuft ohne Fenster
$B -b --factory-startup --python tools/wagen/wagen.py -- auto auto.glb
$B -b --factory-startup --python tools/wagen/wagen.py -- anhaenger anhaenger.glb
PAKETE=<Ordner mit @gltf-transform> node tools/wagen/einpacken.mjs auto.glb anhaenger.glb
```

Das letzte schreibt `modelle/umwelt/gelaendewagen.js` und `anhaenger.js`. Mit `--zahlen` am Ende sagt `wagen.py`, welche Zeile wie viele Dreiecke kostet.

- `werkzeug.py`: die Helfer (Kasten mit runden Kanten, Rohr, Rad drehen, Fenster ausschneiden, Ecken-Schatten rechnen, speichern).
- `wagen.py`: die beiden Fahrzeuge. Vorne = +z, links = +x, Boden = 0.
- Die Teile heißen `koerper`, `innen`, `rad`, `lenkrad`, `rampe`, `klappe`, `stange`; die Farben `lack` (im Spiel wählbar), `matt`, `glas`.
- Ein leerer Punkt namens `genau` in der Datei sagt `js/modelle3d.js`: nicht verschieben, die Maße stimmen schon.
- Die Farben sind als Wurzel gespeichert, damit dunkle Töne beim Kleinpacken fein bleiben. `js/wagen.js` rechnet sie zurück.

## Im Spiel (`js/wagen.js`, `WAGEN`)

`WAGEN.auto(gruppe, farbe)` und `WAGEN.anhaenger(gruppe, farbe)` zum Fahren (Räder rollen, Lenkrad, Rampe und Klappe),
`WAGEN.geparkt(gruppe, farbe)` für ein stehendes Gespann (wenige Zeichenaufrufe, innen nur aus der Nähe).

Zahlen: Auto etwa 24.600 Dreiecke, Anhänger etwa 19.700 (jeweils mit einem Rad gezählt), zusammen 1,2 MB als Text.
