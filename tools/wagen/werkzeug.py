# Werkzeugkasten für tools/wagen/wagen.py: kleine Helfer, die in Blender (ohne Fenster) Teile bauen.
# Alle Maße in Metern, wie im Spiel: x = links, y = oben, z = vorne. (Blender denkt anders herum, das macht P.)
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree


def P(x, y, z):
    return Vector((x, -z, y))


def Q(v):  # zurück: Blender -> Spiel
    return (v.x, v.z, -v.y)


def lin(farbe):  # 0xrrggbb, wie man sie auf dem Bildschirm sieht -> Zahlen fürs Rechnen mit Licht
    r = []
    for s in (16, 8, 0):
        c = ((farbe >> s) & 255) / 255
        r.append(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)
    return r


def rund(poly, r, n=4):
    """Ecken von einem Vieleck abrunden. r = eine Zahl oder eine je Ecke."""
    out, L = [], len(poly)
    for i, p in enumerate(poly):
        q = r[i] if isinstance(r, (list, tuple)) else r
        a, b, p2 = Vector(poly[i - 1]), Vector(poly[(i + 1) % L]), Vector(p)
        if q <= 0:
            out.append(tuple(p2)); continue
        u, v = (a - p2), (b - p2)
        w = u.angle(v)
        t = min(q / math.tan(w / 2), u.length * .49, v.length * .49)
        q = t * math.tan(w / 2)
        u.normalize(); v.normalize()
        m = p2 + (u + v).normalized() * (q / math.sin(w / 2))
        s, e = p2 + u * t - m, p2 + v * t - m
        ws, we = math.atan2(s.y, s.x), math.atan2(e.y, e.x)
        d = (we - ws + math.pi) % (2 * math.pi) - math.pi
        for k in range(n + 1):
            f = ws + d * k / n
            out.append((m.x + math.cos(f) * q, m.y + math.sin(f) * q))
    return out


def rechteck(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def bogen(cx, cy, r, w0, w1, n):
    return [(cx + math.cos(math.radians(w0 + (w1 - w0) * k / n)) * r, cy + math.sin(math.radians(w0 + (w1 - w0) * k / n)) * r) for k in range(n + 1)]


def _form(ringe, zu=True, deckel=True):
    """Ringe aus Punkten zu einer Haut verbinden"""
    bm = bmesh.new()
    R = [[bm.verts.new(P(*p)) for p in r] for r in ringe]
    n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n if zu else n - 1):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if deckel:
        bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def prisma_x(poly, x0, x1):  # poly aus (z, y), in die Breite gezogen
    return _form([[(x, y, z) for z, y in poly] for x in (x0, x1)])


def prisma_z(poly, z0, z1):  # poly aus (x, y)
    return _form([[(x, y, z) for x, y in poly] for z in (z0, z1)])


def prisma_y(poly, y0, y1):  # poly aus (x, z)
    return _form([[(x, y, z) for x, z in poly] for y in (y0, y1)])


def schraeg(poly, mitte, oben, tiefe):
    """poly aus (x, s) auf einer geneigten Scheibe: mitte = Punkt (y, z) bei s = 0, oben = Richtung (y, z) von s"""
    ny, nz = -oben[1], oben[0]
    return _form([[(x, mitte[0] + oben[0] * s + ny * t, mitte[1] + oben[1] * s + nz * t) for x, s in poly] for t in tiefe])


def kasten(x, y, z, b, h, t, dreh=(0, 0, 0)):
    bm = prisma_x(rechteck(-t / 2, -h / 2, t / 2, h / 2), -b / 2, b / 2)
    return setze(bm, x, y, z, dreh)


def setze(bm, x, y, z, dreh=(0, 0, 0)):  # dreh in Grad um x, y, z (Spiel-Achsen)
    M = Matrix.Translation(P(x, y, z)) @ Matrix.Rotation(math.radians(dreh[1]), 4, P(0, 1, 0)) @ Matrix.Rotation(math.radians(dreh[0]), 4, P(1, 0, 0)) @ Matrix.Rotation(math.radians(dreh[2]), 4, P(0, 0, 1))
    bm.transform(M)
    return bm


def walze(a, b, r, n=12, r2=None):  # von Punkt a nach b
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    u = d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))).normalized()
    v = d.cross(u)
    r2 = r if r2 is None else r2
    return _form([[tuple(m + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * q) for k in range(n)] for m, q in ((a, r), (b, r2))])


def rohr(punkte, r, n=8, zu=False):
    pts = [Vector(p) for p in punkte]
    ringe, L = [], len(pts)
    alt = None
    for i, p in enumerate(pts):
        if zu:
            d = pts[(i + 1) % L] - pts[i - 1]
        else:
            d = pts[min(i + 1, L - 1)] - pts[max(i - 1, 0)]
        d.normalize()
        u = alt - d * alt.dot(d) if alt else d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0)))
        u.normalize(); alt = u
        v = d.cross(u)
        ringe.append([tuple(p + (u * math.cos(2 * math.pi * (k + .5) / n) + v * math.sin(2 * math.pi * (k + .5) / n)) * r) for k in range(n)])
    if zu:
        ringe.append(ringe[0])
        bm = _form(ringe, deckel=False)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return bm
    return _form(ringe)


def dreh(profil, n=28, achse='x'):  # profil aus (Lage auf der Achse, Halbmesser), rundherum gedreht
    ringe = []
    for k in range(n):
        w = 2 * math.pi * k / n
        c, s = math.cos(w), math.sin(w)
        ringe.append([(a, r * c, r * s) if achse == 'x' else ((r * s, r * c, a) if achse == 'z' else (r * c, a, r * s)) for a, r in profil])
    ringe.append(ringe[0])
    bm = _form(ringe, zu=False, deckel=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


ARTEN = ['lack', 'matt', 'glas']
TEILE = {}  # Name -> Liste von fertigen Netzen


def obj(bm, name='t'):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def wende_an(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    alt = o.data; o.data = me
    bpy.data.meshes.remove(alt)
    return o


def schneide(bm, *weg):
    """aus bm die Formen weg herausschneiden"""
    o = obj(bm)
    for w in weg:
        c = obj(w, 'c')
        m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = c
        wende_an(o)
        bpy.data.objects.remove(c)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bpy.data.objects.remove(o)
    return bm


def teil(gruppe, bm, farbe, art='matt', ecke=0, seg=2, winkel=35, gitter=None, biege=None, glatt=40, still=False):
    """ein Teil fertig machen: Kanten brechen, feiner teilen, biegen, einfärben. farbe = Zahl oder Funktion (Mitte, Richtung) -> (Farbe, Art)"""
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
    if ecke:
        o = obj(bm)
        m = o.modifiers.new('e', 'BEVEL'); m.width = ecke; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(winkel); m.use_clamp_overlap = True
        wende_an(o)
        bm = bmesh.new(); bm.from_mesh(o.data); bpy.data.objects.remove(o)
    if gitter:
        for achse, stellen in gitter.items():
            n = {'x': P(1, 0, 0), 'y': P(0, 1, 0), 'z': P(0, 0, 1)}[achse]
            for s in stellen:
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * s, plane_no=n, dist=1e-4)
    lack = bm.loops.layers.float_vector.new('farbe'); leise = bm.faces.layers.int.new('still')      # still = zu klein, um Schatten zu werfen
    bm.faces.ensure_lookup_table()
    bm.normal_update()
    for f in bm.faces:
        q, a = (farbe(Q(f.calc_center_median()), Q(f.normal)) if callable(farbe) else (farbe, art))
        f.material_index = ARTEN.index(a); f[leise] = 1 if still else 0
        c = lin(q)
        for l in f.loops: l[lack] = c
    if biege:
        for v in bm.verts: v.co = P(*biege(*Q(v.co)))
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    for f in bm.faces: f.smooth = True
    o = obj(bm)
    for a in ARTEN: o.data.materials.append(bpy.data.materials.get(a) or bpy.data.materials.new(a))
    o.data.set_sharp_from_angle(angle=math.radians(glatt))
    m = o.modifiers.new('n', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60
    wende_an(o)
    TEILE.setdefault(gruppe, []).append(o)
    if '--zahlen' in sys.argv: print('TEIL', sys._getframe(1).f_lineno, len(o.data.loops) - 2 * len(o.data.polygons))
    return o


def fuege(gruppe, ursprung=(0, 0, 0)):
    L = TEILE[gruppe]
    ziel = L[0]
    if len(L) > 1:
        with bpy.context.temp_override(active_object=ziel, object=ziel, selected_objects=L, selected_editable_objects=L):
            bpy.ops.object.join()
    ziel.name = gruppe; ziel.data.name = gruppe
    ziel['ursprung'] = ursprung
    return ziel


def schatten(ziele, welt, strahlen=40, weit=.7, staerke=.75, boden=True):
    """In Ecken und unter dem Wagen wird es dunkler: ausgerechnet mit Strahlen, gemalt in die Farben der Ecken"""
    verts, polys = [], []
    for o in welt:
        n = len(verts); me = o.data
        verts += [v.co.copy() for v in me.vertices]
        st = me.attributes['still'].data
        polys += [[n + i for i in p.vertices] for p in me.polygons if p.material_index != 2 and not st[p.index].value]
    if boden:
        n = len(verts); verts += [P(x, 0, z) for x, z in ((-9, -9), (9, -9), (9, 9), (-9, 9))]; polys.append([n, n + 1, n + 2, n + 3])
    baum = BVHTree.FromPolygons(verts, polys)
    kugel = []
    for k in range(strahlen):
        z = (k + .5) / strahlen; r = math.sqrt(1 - z * z); w = k * 2.39996
        kugel.append((r * math.cos(w), r * math.sin(w), z))
    for o in ziele:
        me = o.data
        F = me.attributes['farbe']; C = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
        merk = {}
        for p in me.polygons:
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index; no = me.corner_normals[li].vector
                key = (vi, round(no.x, 1), round(no.y, 1), round(no.z, 1))
                if key not in merk:
                    u = no.orthogonal().normalized(); v = no.cross(u)
                    co = me.vertices[vi].co + no * .006
                    s = g = 0
                    for a, b, c in kugel:
                        g += c
                        h = baum.ray_cast(co, u * a + v * b + no * c, weit)
                        if h[0] is not None: s += c * (1 - h[3] / weit) ** .6
                    merk[key] = 1 - staerke * s / g
                q = F.data[li].vector; k = merk[key]
                C.data[li].color = [math.sqrt(q[j] * k) for j in range(3)] + [1]      # Wurzel: so bleiben dunkle Farben beim Kleinpacken fein (js/wagen.js nimmt sie wieder mal sich selbst)
        for a in ('farbe', 'still'): me.attributes.remove(me.attributes[a])
        me.color_attributes.active_color = me.color_attributes['Color']


def speichere(datei, ziele):
    for o in list(bpy.context.scene.objects):
        o.select_set(o in ziele)
    tri = 0
    for o in ziele:
        u = P(*o['ursprung'])
        o.data.transform(Matrix.Translation(-u)); o.location = u
        del o['ursprung']
        tri += sum(len(p.vertices) - 2 for p in o.data.polygons)
        print('  ', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
    e = bpy.data.objects.new('genau', None); bpy.context.scene.collection.objects.link(e); e.select_set(True)
    bpy.ops.export_scene.gltf(filepath=datei, export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False, export_animations=False, export_normals=True)
    print('Dreiecke', tri, datei)
