# Bereitet ein Tier von Meshy in Blender fürs Spiel auf (läuft IN Blender, zum Beispiel über den Blender-Konnektor).
#
# Vorher in Blender die Angaben setzen, dann diese Datei ausführen:
#   T = { 'name': 'hirsch', 'quelle': '…/animation.glb', 'ziel': '…/hirsch.glb', 'hoehe': 1.9, 'dreiecke': 2600,
#         'bild': 512, 'farbe': (1, 0.8, 0.9), 'bewegungen': { 'deer_idle': 'steh', … } }
# Es passiert:
#   1. einlesen in die Sammlung „Reitturnier Tiere“ (alles andere in Blender bleibt, wie es ist)
#   2. weniger Dreiecke (Decimate), kleineres Bild, Farben etwas anpassen (Sättigung, Helligkeit)
#   3. die Bewegungen bekommen ihre Namen aus dem Spiel, überflüssige fliegen hinaus
#      und wer keine Bewegung zum Fressen mitbringt, bekommt eine: 'grasen': { Knochen: [Grad, tiefer, vor] } senkt Hals und Kopf (grase)
#      lose Fetzen, zum Beispiel Schnurrhaare, fliegen hinaus: 'fetzen': größte Zahl Dreiecke
#   4. ausmessen, wie schnell das Tier in jeder Bewegung läuft, damit die Füße im Spiel nicht rutschen
#   5. als kleine GLB-Datei speichern
import bpy, bmesh, os, math
import numpy as np
from mathutils import Matrix, Vector

# Kopf hinunter: die Bewegung „steh“ noch einmal, aber Hals und Kopf sind nach unten gedreht und das Tier rupft dabei
def grase(T, arm, steh):
    sz, ad = bpy.context.scene, arm.animation_data
    ad.action = steh
    if hasattr(ad, 'action_slot') and steh.slots: ad.action_slot = steh.slots[0]
    f0, f1 = [int(round(v)) for v in steh.frame_range]; M = arm.matrix_world
    ort = lambda teil: sum(((M @ b.head_local) for b in arm.data.bones if teil in b.name), Vector()) / max(1, sum(teil in b.name for b in arm.data.bones))
    vorn = ort('frontToe') - ort('rearToe'); vorn.z = 0; vorn.normalize()
    achse = (M.inverted().to_3x3() @ vorn.cross(Vector((0, 0, -1)))).normalized()       # um diese Achse nickt das Tier
    stand = []
    for f in range(f0, f1 + 1, 2):
        sz.frame_set(f); phase = (f - f0) / max(1, f1 - f0); rupf = math.sin(phase * math.tau * 4) * 4
        for name, (grad, tiefer, vor) in T['grasen'].items():
            p = arm.pose.bones[name]; k = p.matrix.translation.copy(); weg = M.inverted().to_3x3() @ (vorn * vor + Vector((0, 0, -tiefer)))
            p.matrix = Matrix.Translation(k + weg) @ Matrix.Rotation(math.radians(grad + rupf), 4, achse) @ Matrix.Translation(-k) @ p.matrix
            bpy.context.view_layer.update()
        stand.append((f - f0, {p.name: p.matrix_basis.copy() for p in arm.pose.bones}))
    neu = bpy.data.actions.new('friss'); ad.action = neu
    vorher = {}
    for f, B in stand:
        for p in arm.pose.bones:
            ort_, dreh, _ = B[p.name].decompose()
            if p.name in vorher and vorher[p.name].dot(dreh) < 0: dreh.negate()
            vorher[p.name] = dreh; p.rotation_mode = 'QUATERNION'; p.location = ort_; p.rotation_quaternion = dreh
            p.keyframe_insert('rotation_quaternion', frame=f); p.keyframe_insert('location', frame=f)
    return neu

# lose Teile mit höchstens n Dreiecken löschen
def ohneFetzen(netz, n):
    bm = bmesh.new(); bm.from_mesh(netz.data); ecke = {}
    # gleiche Ecken zusammendenken (an den Nähten vom Bild sind sie doppelt)
    nr = {v: ecke.setdefault(tuple(round(c, 4) for c in v.co), len(ecke)) for v in bm.verts}; chef = list(range(len(ecke)))
    def oben(i):
        while chef[i] != i: chef[i] = chef[chef[i]]; i = chef[i]
        return i
    for f in bm.faces:
        for v in f.verts[1:]: chef[oben(nr[v])] = oben(nr[f.verts[0]])
    zahl = {}
    for f in bm.faces: k = oben(nr[f.verts[0]]); zahl[k] = zahl.get(k, 0) + 1
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if zahl[oben(nr[f.verts[0]])] <= n], context='FACES'); bm.to_mesh(netz.data); bm.free()

def tier(T):
    sz = bpy.context.scene
    c = bpy.data.collections.get('Reitturnier Tiere') or bpy.data.collections.new('Reitturnier Tiere')
    if c.name not in sz.collection.children: sz.collection.children.link(c)
    # ein früherer Versuch mit demselben Namen wird ersetzt
    alt = bpy.data.collections.get('Tier ' + T['name'])
    if alt:
        for o in list(alt.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(alt)
    for a in list(bpy.data.actions):
        if a.get('tier') == T['name']: bpy.data.actions.remove(a)
    k = bpy.data.collections.new('Tier ' + T['name']); c.children.link(k)
    vor, va = set(bpy.data.objects), set(bpy.data.actions)
    sz.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=T['quelle'])
    neu = [o for o in bpy.data.objects if o not in vor]
    arm = [o for o in neu if o.type == 'ARMATURE'][0]
    netz = [o for o in neu if o.type == 'MESH' and o.parent == arm][0]
    for o in neu:
        if o not in (arm, netz): bpy.data.objects.remove(o, do_unlink=True); continue
        for u in list(o.users_collection): u.objects.unlink(o)
        k.objects.link(o)
    arm.name = T['name'] + '_knochen'; netz.name = T['name']
    # 2. Dreiecke und Bild
    if T.get('fetzen'): ohneFetzen(netz, T['fetzen'])
    netz.data.calc_loop_triangles(); vorher = len(netz.data.loop_triangles)
    if vorher > T['dreiecke']:
        m = netz.modifiers.new('weniger', 'DECIMATE'); m.ratio = T['dreiecke'] / vorher
        netz.modifiers.move(len(netz.modifiers) - 1, 0)
        with bpy.context.temp_override(object=netz, active_object=netz, selected_objects=[netz]): bpy.ops.object.modifier_apply(modifier='weniger')
    for p in netz.data.polygons: p.use_smooth = True
    for mat in netz.data.materials:
        baum = mat.node_tree; b = [n for n in baum.nodes if n.type == 'BSDF_PRINCIPLED'][0]
        for ein in ('Metallic', 'Roughness', 'Normal', 'Emission Color'):
            for l in list(b.inputs[ein].links): baum.links.remove(l)
        b.inputs['Metallic'].default_value = 0; b.inputs['Roughness'].default_value = 0.9
        if 'Emission Strength' in b.inputs: b.inputs['Emission Strength'].default_value = 0
        im = b.inputs['Base Color'].links[0].from_node.image
        im.scale(T['bild'], T['bild'])
        f = np.array(im.pixels[:], dtype=np.float32).reshape(-1, 4)
        satt, hell = T.get('satt', 1), T.get('hell', 1); grau = f[:, :3] @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
        f[:, :3] = np.clip((grau[:, None] + (f[:, :3] - grau[:, None]) * satt) * hell * np.array(T.get('farbe', (1, 1, 1)), dtype=np.float32), 0, 1)
        im.pixels[:] = f.ravel().tolist(); im.name = T['name'] + '_farbe'; im.pack()
    # 3. Bewegungen
    if arm.animation_data:
        for s in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(s)
    akt = {}
    for a in [a for a in bpy.data.actions if a not in va]:
        n = T['bewegungen'].get(a.name.split('.')[0])
        if not n: bpy.data.actions.remove(a); continue
        a['tier'] = T['name']; a.name = n; akt[n] = a
    # 4. ausmessen: Höhe, Fußpunkte, Tempo
    ad = arm.animation_data or arm.animation_data_create(); tempo = {}
    if T.get('grasen'): a = grase(T, arm, akt['steh']); a['tier'] = T['name']; akt['friss'] = a
    zeh = [p.name for p in arm.pose.bones if 'Toe' in p.name and 'front' in p.name]
    netzhoehe = None
    for n, a in akt.items():
        ad.action = a
        if hasattr(ad, 'action_slot') and a.slots: ad.action_slot = a.slots[0]
        f0, f1 = [int(round(v)) for v in a.frame_range]; orte = []
        for f in range(f0, f1 + 1):
            sz.frame_set(f); orte.append([tuple(arm.matrix_world @ arm.pose.bones[z].head) for z in zeh])
        O = np.array(orte)            # Bild, Zeh, xyz
        if len(O) > 2 and zeh:
            v = (O[1:, :, 1] - O[:-1, :, 1]) * sz.render.fps      # nach +y gleitet der Fuß, der am Boden steht (die Nase zeigt nach −y)
            tief = O[1:, :, 2] < O[:, :, 2].min(axis=0) + 0.25 * np.ptp(O[:, :, 2], axis=0)
            tempo[n] = float(np.median(v[tief])) if tief.any() else 0
        if n == 'steh':
            dg = bpy.context.evaluated_depsgraph_get(); e = netz.evaluated_get(dg); me = e.to_mesh()
            z = [(e.matrix_world @ p.co).z for p in me.vertices]; netzhoehe = (min(z), max(z)); e.to_mesh_clear()
    # für die Datei: jede Bewegung auf eine eigene Spur legen
    ad.action = None
    for n, a in akt.items():
        s = ad.nla_tracks.new(); s.name = n; st = s.strips.new(n, 0, a)
        if hasattr(st, 'action_slot') and a.slots: st.action_slot = a.slots[0]
    # 5. speichern (nur dieses Tier)
    for o in bpy.context.view_layer.objects: o.select_set(o in (arm, netz))
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(filepath=T['ziel'], use_selection=True, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS',
        export_image_format='JPEG', export_image_quality=82, export_optimize_animation_size=True, export_tangents=False, export_yup=True)
    for n in list(ad.nla_tracks): n.mute = n.name != 'steh'
    netz.data.calc_loop_triangles()
    return {'dreiecke': [vorher, len(netz.data.loop_triangles)], 'hoehe': netzhoehe, 'tempo': tempo, 'bewegungen': list(akt), 'bytes': os.path.getsize(T['ziel'])}

result = tier(T)
