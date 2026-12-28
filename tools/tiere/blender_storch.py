# Der Storch: Meshy gibt nur Vierbeinern ein Skelett. Deshalb bekommt er es hier, von Hand in Blender gebaut,
# mit drei Bewegungen: steh (schaut sich um), geh (stakst), friss (pickt im Gras).
# Vorher setzen: T = { 'quelle': '…/model.glb', 'ziel': '…/storch.glb', 'dreiecke': 2000, 'bild': 512 }
import bpy, math, os
from mathutils import Matrix, Vector

def storch(T):
    sz = bpy.context.scene; sz.render.fps = 30
    c = bpy.data.collections.get('Reitturnier Tiere') or bpy.data.collections.new('Reitturnier Tiere')
    if c.name not in sz.collection.children: sz.collection.children.link(c)
    alt = bpy.data.collections.get('Tier storch')
    if alt:
        for o in list(alt.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(alt)
    for a in list(bpy.data.actions):
        if a.get('tier') == 'storch': bpy.data.actions.remove(a)
    k = bpy.data.collections.new('Tier storch'); c.children.link(k)
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=T['quelle'])
    netz = [o for o in bpy.data.objects if o not in vor and o.type == 'MESH'][0]
    for u in list(netz.users_collection): u.objects.unlink(netz)
    k.objects.link(netz); netz.name = 'storch'
    bpy.context.view_layer.update(); netz.data.transform(netz.matrix_world); netz.parent = None; netz.matrix_world = Matrix()
    # Form und Bild wie bei den anderen Tieren
    netz.data.calc_loop_triangles(); vorher = len(netz.data.loop_triangles)
    m = netz.modifiers.new('weniger', 'DECIMATE'); m.ratio = min(1, T['dreiecke'] / vorher)
    with bpy.context.temp_override(object=netz, active_object=netz, selected_objects=[netz]): bpy.ops.object.modifier_apply(modifier='weniger')
    for p in netz.data.polygons: p.use_smooth = True
    for mat in netz.data.materials:
        baum = mat.node_tree; b = [n for n in baum.nodes if n.type == 'BSDF_PRINCIPLED'][0]
        for ein in ('Metallic', 'Roughness', 'Normal', 'Emission Color'):
            for l in list(b.inputs[ein].links): baum.links.remove(l)
        b.inputs['Metallic'].default_value = 0; b.inputs['Roughness'].default_value = 0.9
        im = b.inputs['Base Color'].links[0].from_node.image; im.scale(T['bild'], T['bild']); im.name = 'storch_farbe'; im.pack()
    # das Skelett: Name, Eltern, Anfang, Ende
    KNOCHEN = [('rumpf', None, (0, 0.03, 0.06), (0, -0.05, 0.2)), ('hals1', 'rumpf', (0, -0.05, 0.22), (0, -0.06, 0.32)), ('hals2', 'hals1', (0, -0.06, 0.32), (0, -0.06, 0.41)), ('kopf', 'hals2', (0, -0.06, 0.41), (0, -0.12, 0.44))]
    for s, x in (('L', 1), ('R', -1)):
        KNOCHEN += [('schenkel' + s, 'rumpf', (0.025 * x, -0.02, 0.03), (0.032 * x, -0.035, -0.2)), ('lauf' + s, 'schenkel' + s, (0.032 * x, -0.035, -0.2), (0.047 * x, -0.06, -0.45)), ('fuss' + s, 'lauf' + s, (0.047 * x, -0.06, -0.45), (0.06 * x, -0.13, -0.47))]
    ad_ = bpy.data.armatures.new('storch_knochen'); arm = bpy.data.objects.new('storch_knochen', ad_); k.objects.link(arm)
    for o in bpy.context.view_layer.objects: o.select_set(o == arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    for n, e, a, z in KNOCHEN:
        b = ad_.edit_bones.new(n); b.head, b.tail = a, z
        if e: b.parent = ad_.edit_bones[e]
    bpy.ops.object.mode_set(mode='OBJECT')
    # welcher Punkt hängt an welchem Knochen (an den Gelenken weich gemischt)
    G = {n: netz.vertex_groups.new(name=n) for n, *_ in KNOCHEN}
    weich = lambda z, mitte, halb: max(0, min(1, (z - mitte + halb) / (2 * halb)))       # 0 darunter, 1 darüber
    for v in netz.data.vertices:
        x, y, z = v.co; s = 'L' if x > 0 else 'R'; w = {}
        if z < 0.03 and y < 0.06:
            oben = weich(z, 0.01, 0.02); knie = weich(z, -0.2, 0.025); fuss = weich(z, -0.445, 0.01)
            w = {'rumpf': oben, 'schenkel' + s: (1 - oben) * knie, 'lauf' + s: (1 - knie) * fuss, 'fuss' + s: 1 - fuss}
        elif z > 0.27 and y < -0.105: w = {'kopf': 1}                                    # Schnabel
        elif y < -0.02:
            h1 = weich(z, 0.24, 0.035); h2 = weich(z, 0.32, 0.03); h3 = weich(z, 0.405, 0.02)
            w = {'rumpf': 1 - h1, 'hals1': h1 * (1 - h2), 'hals2': h2 * (1 - h3), 'kopf': h3}
        else: w = {'rumpf': 1}
        for n, g in w.items():
            if g > 0.001: G[n].add([v.index], g, 'REPLACE')
    netz.parent = arm; mo = netz.modifiers.new('knochen', 'ARMATURE'); mo.object = arm
    ad = arm.animation_data_create(); akt = {}
    # Drehung in Grad um die Achse quer durch den Vogel (plus = nach vorn unten) und um die Hochachse
    def stelle(n, nick, dreh=0, f=0, hoch=0):
        p = arm.pose.bones[n]; R = arm.data.bones[n].matrix_local.to_3x3()
        q = Matrix.Rotation(math.radians(dreh), 3, 'Z') @ Matrix.Rotation(math.radians(nick), 3, 'X')
        p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = (R.inverted() @ q @ R).to_quaternion(); p.keyframe_insert('rotation_quaternion', frame=f)
        if n == 'rumpf': p.location = R.inverted() @ Vector((0, 0, hoch)); p.keyframe_insert('location', frame=f)
    def bewegung(name, bilder, wie, schritt=2):
        a = bpy.data.actions.new(name); a['tier'] = 'storch'; ad.action = a; akt[name] = a
        for f in range(0, bilder + 1, schritt):
            S = {n: (0,) for n, *_ in KNOCHEN}; S.update(wie(f / bilder * math.tau))
            for n, w in S.items(): stelle(n, w[0], w[1] if len(w) > 1 else 0, f, w[2] if len(w) > 2 else 0)
    sin, cos = math.sin, math.cos
    bewegung('steh', 120, lambda t: {'hals1': (3 * sin(t),), 'hals2': (-3 * sin(t), 12 * sin(t)), 'kopf': (4 * sin(2 * t), 24 * sin(t))}, 4)
    def gehen(t):
        S = {'rumpf': (3, 0, 0.006 * cos(2 * t)), 'hals1': (6 * sin(2 * t),), 'hals2': (-8 * sin(2 * t),), 'kopf': (2 * sin(2 * t),)}
        for s, ph in (('L', 0), ('R', math.pi)):
            schwung = 20 * cos(t + ph); heb = max(0, -sin(t + ph)) ** 1.0                 # vorn aufsetzen, am Boden nach hinten, dann anheben
            S['schenkel' + s] = (-schwung - 3 - 22 * heb,); S['lauf' + s] = (55 * heb,); S['fuss' + s] = (schwung - 33 * heb + 25 * heb,)
        return S
    bewegung('geh', 44, gehen)
    def picken(t):
        p = 5 * max(0, sin(5 * t)); q = 68
        return {'rumpf': (q, 0, -0.01), 'schenkelL': (-q,), 'schenkelR': (-q,), 'hals1': (58 + p,), 'hals2': (28 + p,), 'kopf': (-88 - p,)}
    bewegung('friss', 90, picken)
    ad.action = None
    for n, a in akt.items():
        s = ad.nla_tracks.new(); s.name = n; st = s.strips.new(n, 0, a)
        if hasattr(st, 'action_slot') and a.slots: st.action_slot = a.slots[0]
    for o in bpy.context.view_layer.objects: o.select_set(o in (arm, netz))
    bpy.ops.export_scene.gltf(filepath=T['ziel'], use_selection=True, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS',
        export_image_format='JPEG', export_image_quality=82, export_optimize_animation_size=True, export_yup=True)
    for n in list(ad.nla_tracks): n.mute = n.name != 'steh'
    return {'dreiecke': vorher, 'bytes': os.path.getsize(T['ziel'])}

result = storch(T)
