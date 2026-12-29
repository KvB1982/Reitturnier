# Kindliche Frisuren: Pferdeschwanz mit Pony, losen Straehnen und Haargummi (zopf) und ein verwuschelter Kurzhaarschnitt (jungs).
#   blender -b --factory-startup --python tools/figur/kindhaar.py -- <haar.glb> <koerper.glb> <aus.glb> zopf|jungs
# haar.glb und koerper.glb sind die unveraenderten Teile aus mensch.py (derselbe Kopf wie in der Haar-Datei).
import bpy, sys, bmesh, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
haar, koerper, aus, art = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=koerper)
o = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.startswith('haut')][0]
kopf = BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=haar)
H = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials][0]
for o in list(bpy.data.objects):
    if o != H and o != H.parent: bpy.data.objects.remove(o)
K = H['kopf']; K = Vector((K[0], -K[2], K[1])); mitte = K + Vector((0, -.022, .078))      # Mitte des Schaedels
Hbaum = BVHTree.FromPolygons([H.matrix_world @ v.co for v in H.data.vertices], [tuple(p.vertices) for p in H.data.polygons])
bm = bmesh.new(); bm.from_mesh(H.data); uv = bm.loops.layers.uv.active; inv = H.matrix_world.inverted()
def aufkopf(p, luft):      # Punkt mindestens "luft" ueber die Kopfhaut (und ueber die Haare darunter) heben
    d = p - mitte; r = d.length; d.normalize()
    soll = 0
    for baum in (kopf, Hbaum):
        t = baum.ray_cast(mitte + d * .3, -d, .29)
        if t[0] is not None: soll = max(soll, (t[0] - mitte).length)
    return mitte + d * (soll + luft) if r < soll + luft + .004 or luft < 0 else p
def straehne(punkte, breit, feld, luft=.0022, spitz=.15, haften=True, n=9):
    """ein Band aus Haar entlang einer Kurve; feld = (u0, u1, v oben, v unten) im Haarbild"""
    P = [Vector(p) for p in punkte]; kurve = []
    for i in range(n + 1):      # Kurve durch die Punkte (Catmull-Rom)
        t = i / n * (len(P) - 1); k = min(int(t), len(P) - 2); f = t - k; a, b, c, d = P[max(k - 1, 0)], P[k], P[k + 1], P[min(k + 2, len(P) - 1)]
        q = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
        kurve.append(aufkopf(q, (-.0035, luft * .3, luft)[min(i, 2)]) if haften else q)      # der Ansatz steckt in den Haaren
    reihen = []
    for i, q in enumerate(kurve):
        r = (kurve[min(i + 1, n)] - kurve[max(i - 1, 0)]).normalized(); raus = (q - mitte).normalized(); quer = r.cross(raus).normalized()
        t = i / n; b = breit * (1 if t < .55 else 1 - (1 - spitz) * ((t - .55) / .45) ** 1.6) * min(1, .55 + t * 2)
        woelb = raus * breit * .10
        reihen.append([bm.verts.new(inv @ (q + quer * b * s + woelb * (1 - abs(s) * 2))) for s in (-.5, 0, .5)])
    for i in range(n):
        for j in range(2):
            f = bm.faces.new((reihen[i][j], reihen[i][j + 1], reihen[i + 1][j + 1], reihen[i + 1][j])); f.smooth = True
            for l, (a, b) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))):
                u0, u1, v0, v1 = feld; l[uv].uv = (u0 + (u1 - u0) * b / 2, 1 - (v0 + (v1 - v0) * a / n))
z = np.random.default_rng(4)
if art == 'zopf':
    F = [(.022, .110, .62, .955), (.120, .182, .66, .950), (.462, .522, .62, .93), (.866, .918, .66, .95), (.932, .984, .64, .95)]
    # Pony: weich zur Seite gekaemmt, laesst die Augen frei
    for i, x in enumerate(np.linspace(-.050, .046, 13)):
        ende = x * 1.10 + .010 + z.normal(0, .0015); tief = 1.2445 + .10 * abs(ende) ** 1.0 - 2.2 * max(0, abs(ende) - .03) ** 1.2 + z.normal(0, .0025)
        a = Vector((x * .80 - .004, -.088 + abs(x) * .45, 1.303 - abs(x) * .22)); m = Vector((x * .98 + .002, -.113 + abs(x) * .42, 1.276 - abs(x) * .14)); e = Vector((ende, -.121 + abs(ende) * .42, tief))
        straehne((a, m, e), .0165 + z.uniform(-.002, .002), F[i % 5], luft=.0025 + .0011 * (i % 3), spitz=.25)
    # lose Straehnen vor den Ohren
    for s in (-1, 1):
        for k, (x, y, lang, b) in enumerate(((.058, -.070, 1.142, .013), (.061, -.058, 1.168, .011))):
            straehne(((s * (x - .006), y + .006, 1.268), (s * (x + .006), y - .010, 1.232), (s * (x + .011), y - .012, 1.196), (s * (x + .002), y - .016, lang)), b, F[(k * 2 + (s > 0)) % 5], luft=.004, spitz=.2, n=10)
else:
    F = [(.30, .36, .16, .36), (.36, .42, .14, .36), (.42, .47, .12, .34), (.53, .58, .12, .34), (.58, .64, .14, .36)]
    v = K.z - 1.1473; w = K.y + .0121
    # drei Lagen kurzer Straehnen, vom Wirbel nach vorn und zur Seite
    for lage, (y0, z0, lang, zahl) in enumerate(((-.050, 1.318, 1.0, 11), (-.080, 1.306, .95, 13), (-.094, 1.296, .8, 12))):
        for i, x in enumerate(np.linspace(-.058, .058, zahl)):
            d = z.normal(0, .004); a = Vector((x * .82, y0 + w + abs(x) * .4, z0 + v - abs(x) * .33))
            e = Vector((x * 1.08 + .010 + d, y0 - .042 * lang + w + abs(x) * .45, z0 + v - .040 * lang - abs(x) * .42 + z.normal(0, .004))); e.y = max(e.y, -.121 + w + abs(x) * .42); e.z = max(e.z, 1.256 + v - abs(x) * .3)
            m = (a + e) / 2 + Vector((0, -.006, .010))
            straehne((a, m, e), .019, F[(i + lage) % 5], luft=.003 + .0012 * lage, spitz=.08, n=6)
    for s in (-1, 1):      # an den Schlaefen
        for k in range(4):
            y = -.070 + k * .013 + w; straehne(((s * .056, y + .012, 1.285 + v), (s * .066, y + .004, 1.262 + v), (s * .068, y - .004, 1.232 + v + k * .003)), .017, F[k % 5], luft=.003, spitz=.1, n=6)
bm.normal_update(); bm.to_mesh(H.data); bm.free()
if art == 'zopf':
    # Haargummi: ein gekraeuselter Stoffring um den Ansatz vom Pferdeschwanz
    m = bpy.data.materials.new('band_haar'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = .85; b.inputs['Metallic'].default_value = 0
    c = Vector((0, .063, 1.260)); achse = Vector((0, .97, .06)).normalized(); e1 = Vector((1, 0, 0)); e2 = achse.cross(e1).normalized(); bm = bmesh.new(); N, R = 30, 7; ringe = []
    for i in range(N):
        w = i / N * 2 * math.pi; kr = 1 + .16 * math.sin(w * 11); a = e1 * math.cos(w) + e2 * math.sin(w)
        ringe.append([bm.verts.new(c + a * .0165 + (a * math.cos(q) * 1.0 + achse * math.sin(q) * 1.15) * .0075 * kr) for q in (j / R * 2 * math.pi for j in range(R))])
    for i in range(N):
        for j in range(R): bm.faces.new((ringe[i][j], ringe[(i + 1) % N][j], ringe[(i + 1) % N][(j + 1) % R], ringe[i][(j + 1) % R])).smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); d = bpy.data.meshes.new('band'); bm.to_mesh(d); bm.free(); d.materials.append(m); g = bpy.data.objects.new('haargummi', d); bpy.context.scene.collection.objects.link(g)
print('DREIECKE', sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons), 'Material', H.data.materials[0].name)
bpy.ops.export_scene.gltf(filepath=aus, export_format='GLB', export_yup=True, export_extras=True, export_animations=False)
