# Tiere mit Gelenken bauen (Meshy + Blender)

Hirsch, Reh, Fuchs, Hase, Kuh, Schaf, Storch und Hofhund Bello. (Die Katze ist älter und wurde mit `tools/katze_bau.mjs` gebaut.)

1. **Meshy** macht aus einem Satz ein Modell (rund 4.000 bis 5.000 Dreiecke), dann ein Skelett für Vierbeiner und Bewegungen aus der Sammlung.
   Ein Tier kostet etwa 30 bis 45 Credits. Heraus kommt eine Datei `animation.glb` mit allen Bewegungen.
2. **Blender** macht das Tier fürs Spiel fertig (`blender_tier.py`, läuft in Blender, zum Beispiel über den Blender-Konnektor):
   weniger Dreiecke, kleineres Bild, Farben, Namen der Bewegungen, lose Fetzen weg. Kuh und Schaf bekommen dort auch „Kopf runter und grasen“.
   Die Angaben je Tier stehen in `tiere.json`; dazu kommen `name`, `quelle` und `ziel` (ganze Pfade).
   Alles landet in der Sammlung „Reitturnier Tiere“, der Rest der offenen Blender-Datei bleibt unberührt.
3. **Storch:** Meshy kann nur Vierbeinern ein Skelett geben. Seins und seine drei Bewegungen baut `blender_storch.py`.
4. **Einpacken:** `node tools/tiere/einpacken.mjs hirsch.glb` schreibt `modelle/umwelt/hirsch.js`.
5. **Eintragen:** `ARTEN` in `js/tiere.js` (Größe und Tempo). Ansehen: `tools/tiere.html?hirsch`.

Tempo ausrechnen: Weg eines Fußes nach vorn und hinten, geteilt durch 0,6 (Gehen) oder 0,35 (Rennen) der Dauer der Bewegung.
Die Vorlagen von Meshy liegen nicht im Repository.
