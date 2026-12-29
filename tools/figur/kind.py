# Macht aus den MakeHuman-Kindern (maedchen, junge) richtige Kinder: zierlicher Koerper, groesserer Kopf, Kindergesicht.
# Laeuft in Blender ohne Fenster:
#   blender -b --factory-startup --python tools/figur/kind.py -- <maedchen.glb> <aus.glb> maedchen
#   blender -b --factory-startup --python tools/figur/kind.py -- <maedchen.glb> <aus.glb> junge <junge.glb>
#       (der Junge bekommt Kopf und Haut aus junge.glb, Koerper und Pulli sind dieselben wie beim Maedchen, der Pulli mit Streifen)
# ein.glb = der Koerper, wie ihn mensch.py gebaut hat. Knochen-Namen und Teile (haut, augen, oberteil ...) bleiben gleich,
# deshalb passen alle Posen, das Reiten, Helm und Frisuren im Spiel weiter.
import bpy, sys, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
ein, aus, wer, *mehr = sys.argv[sys.argv.index('--') + 1:]

# ---------- Zahlen zum Nachstellen ----------
# Wo sitzt was im Gesicht (Meter, x = links, y = hinten, z = oben)? Gemessen am Modell aus MakeHuman.
ORT = {
    'maedchen': dict(auge=(.0262, -.0966, 1.2182), nase=(0, -.1321, 1.1927), nasen_fuss=1.1807, mund=(.0185, -.1165, 1.1690), kinn=1.1320, stirn=(0, -.1150, 1.2650), wange=(.040, -.092, 1.1820)),
    'junge': dict(auge=(.0278, -.1265, 1.3070), nase=(0, -.1601, 1.2740), nasen_fuss=1.2592, mund=(.0190, -.1440, 1.2500), kinn=1.2160, stirn=(0, -.1435, 1.3560), wange=(.043, -.120, 1.2640)),
}[wer]
# Knochen dicker/duenner: (quer, tief, lang)
SCHLANK = {
    'maedchen': dict(Hips=(.86, .84, 1), Spine=(.86, .86, 1), Spine1=(.86, .86, 1), Spine2=(.84, .86, .98), Shoulder=(.92, .92, .84), Neck=(.86, .86, .92), Head=(1.17, 1.17, 1.17),
                     Arm=(.80, .80, .98), ForeArm=(.80, .80, .97), Hand=(.90, .90, .90), UpLeg=(.80, .80, 1), Leg=(.84, .84, 1), Foot=(.88, .88, .86)),
}
SCHLANK['junge'] = dict(SCHLANK['maedchen'], Neck=(.92, .92, .90), Shoulder=(.95, .95, .88))
SCHLANK = SCHLANK[wer]

KOPF_ALT = {'maedchen': np.array([-.0005, -.0121, 1.1473]), 'junge': np.array([-.0001, -.0268, 1.2275])}
bpy.ops.wm.read_factory_settings(use_empty=True)
spende = {}
if wer == 'junge':
    bpy.ops.import_scene.gltf(filepath=mehr[0]); schub = KOPF_ALT['maedchen'] - KOPF_ALT['junge']
    for k in ('auge', 'nase', 'mund', 'stirn', 'wange'): ORT[k] = tuple(np.array(ORT[k]) + schub)
    ORT['nasen_fuss'] += schub[2]; ORT['kinn'] += schub[2]
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.data.materials:
            n = o.data.materials[0].name.split('_')[0]; bild = [k.image for k in o.data.materials[0].node_tree.nodes if k.type == 'TEX_IMAGE'][0]
            spende[n] = (np.array([o.matrix_world @ v.co for v in o.data.vertices]) + schub, bild)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
KOPF_ALT = KOPF_ALT['maedchen']
bpy.ops.import_scene.gltf(filepath=ein)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and not o.data.materials: bpy.data.objects.remove(o)      # die Kugel, die Blender als Knochen-Zeichen mitbringt
rig = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
T = {o.data.materials[0].name.split('_')[0]: o for o in bpy.data.objects if o.type == 'MESH'}
def lies(o): return np.array([o.matrix_world @ v.co for v in o.data.vertices])
def schreib(o, P):
    inv = np.array(o.matrix_world.inverted()); Q = (np.c_[P, np.ones(len(P))] @ inv.T)[:, :3]
    o.data.vertices.foreach_set('co', Q.astype(np.float32).ravel()); o.data.update()
def gewicht(o, *namen):
    ids = {g.index for g in o.vertex_groups if any(g.name.split(':')[-1] == n for n in namen)}
    return np.array([sum(g.weight for g in v.groups if g.group in ids) for v in o.data.vertices])
def weich(d, innen, aussen):      # 1 bis "innen", dann sanft auf 0 bei "aussen"
    t = np.clip((d - innen) / (aussen - innen), 0, 1); return 1 - t * t * (3 - 2 * t)
def glocke(P, m, r): return np.exp(-np.sum(((P - np.array(m)) / np.array(r)) ** 2, axis=1))

if wer == 'junge':
    for n in ('haut', 'augen', 'brauen', 'wimpern'):
        o = T[n]; P = lies(o); w = np.clip(gewicht(o, 'Head') * 1.0, 0, 1) if n == 'haut' else np.ones(len(P))
        assert len(P) == len(spende[n][0]), n
        schreib(o, P + (spende[n][0] - P) * w[:, None])
    for n in T:
        for k in T[n].data.materials[0].node_tree.nodes:
            if k.type == 'TEX_IMAGE' and n in ('haut', 'augen'): k.image = spende[n][1]
        T[n].data.materials[0].name = n + '_junge'

# ---------- 1. Gesicht (auf Haut, Augen, Brauen und Wimpern dieselbe Verformung, damit alles beisammen bleibt) ----------
A, N, M, W, ST = (np.array(ORT[k]) for k in ('auge', 'nase', 'mund', 'wange', 'stirn'))
def gesicht(P, teil):
    P = P.copy(); s = np.where(P[:, 0] >= 0, 1.0, -1.0); ax = np.abs(P[:, 0])
    vorn = 1 - weich(-P[:, 1], -A[1] - .055, -A[1] - .02)      # 0 am Hinterkopf, 1 im Gesicht
    # untere Gesichtshaelfte kuerzer: kurzes Kinn, Mund naeher an der Nase
    unten = np.clip((A[2] - .012 - P[:, 2]), 0, A[2] - .012 - ORT['kinn'])
    P[:, 2] += unten * .13 * vorn
    # Kinn schmal und ein wenig zurueck
    k = weich(np.abs(P[:, 2] - (ORT['kinn'] + .012)), .008, .034) * vorn
    P[:, 0] *= 1 - .07 * k; P[:, 1] += .0035 * k * weich(ax, .012, .04)
    # Nase: kleiner, schmaler, Spitze ein bisschen nach oben
    g = weich(ax, .010, .024) * weich(np.abs(P[:, 2] - (N[2] + .004)), .012, .034) * vorn
    grund = N[1] + .0155
    vor = np.clip(grund - P[:, 1], 0, None)
    P[:, 1] += vor * .24 * g; P[:, 0] *= 1 - .24 * g
    P[:, 2] += .0010 * g * weich(np.abs(P[:, 2] - N[2]), .004, .02)
    fuss = ORT['nasen_fuss'] + .003; k = weich(ax, .010, .018) * weich(np.abs(P[:, 2] - fuss), .003, .008) * vorn      # kleine Nasenloecher
    P[:, 2] += (fuss - P[:, 2]) * .35 * k
    # runde Baeckchen
    for sx in (-1, 1):
        w = glocke(P, W * [sx, 1, 1], (.021, .03, .019))
        P[:, 0] += sx * .0042 * w; P[:, 1] -= .0045 * w
    # kleiner, froehlicher Mund: Mundwinkel hoch
    mz = M[2] + (A[2] - .012 - M[2]) * .13
    w = weich(np.abs(ax - M[0]), .002, .013) * weich(np.abs(P[:, 2] - mz), .004, .016) * vorn
    P[:, 2] += .0048 * w; P[:, 1] += .0010 * w
    w = weich(ax, .004, .016) * weich(np.abs(P[:, 2] - mz), .003, .010) * vorn
    P[:, 1] -= .0012 * w      # volle Lippen
    # runde Stirn
    P[:, 1] -= .0035 * glocke(P, ST, (.04, .04, .024)) * vorn
    # grosse Augen: rund um jedes Auge aufziehen
    for sx in (-1, 1):
        m = A * [sx, 1, 1]; d = np.hypot(P[:, 0] - m[0], (P[:, 2] - m[2]) * 1.1)
        w = weich(d, .0155, .034) * vorn if teil != 'augen' else (s == sx).astype(float)
        P[:, 0] += ((P[:, 0] - m[0]) * .24 + sx * .0012) * w
        P[:, 2] += ((P[:, 2] - m[2]) * .34 + .0006) * w
        P[:, 1] += (P[:, 1] - m[1]) * .10 * w
    if teil == 'brauen':
        # duenner Bogen: jeder Streifen wird zu seiner eigenen Mittellinie hin zusammengezogen
        u = np.clip((ax - ax.min()) / np.ptp(ax), 0, 1)
        k = np.polyfit(u, P[:, 2], 2); mitte = np.polyval(k, u); rest = P[:, 2] - mitte
        bogen = mitte.mean() + .0012 + .0078 * np.sin(np.pi * np.clip(u * .86 + .06, 0, 1)) - .0004 * u
        P[:, 2] = bogen + rest * .72
    return P
for n in ('haut', 'augen', 'brauen', 'wimpern'):
    o = T[n]; P = lies(o); w = gewicht(o, 'Head') if n == 'haut' else np.ones(len(P))
    # am Hals laeuft die Verformung aus
    Q = gesicht(P, n); schreib(o, P + (Q - P) * np.clip(w * 1.4, 0, 1)[:, None])
# Haut glatt wie bei einem Kind: Falten unter den Augen, neben der Nase und auf der Stirn sanft ausbuegeln (Lider, Nase und Mund bleiben)
P = lies(T['haut']); ax = np.abs(P[:, 0]); mz = M[2] + (A[2] - .012 - M[2]) * .13
frei = np.clip(gewicht(T['haut'], 'Head'), 0, 1) * (P[:, 1] < -.045) * (P[:, 2] > ORT['kinn'] + .004)
frei = frei * (1 - weich(np.hypot((ax - A[0] - .001) / 1.25, P[:, 2] - A[2] - .001), .0150, .021)) * (1 - weich(np.hypot(ax, (P[:, 2] - N[2] + .002) * .8), .011, .019)) * (1 - weich(np.hypot(ax * .6, P[:, 2] - mz), .010, .016))
GLATT = frei
# untere Wimpern weg (sie sahen aus wie schwarze Zacken)
import bmesh
o = T['wimpern']; P = lies(o); bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
weg = [f for f in bm.faces if np.mean([P[v.index][2] for v in f.verts]) < A[2] - .001]
bmesh.ops.delete(bm, geom=weg, context='FACES'); bm.to_mesh(o.data); bm.free()
# obere Wimpern kurz und dicht am Lid
hautbaum = BVHTree.FromPolygons([Vector(q) for q in lies(T['haut'])], [tuple(p.vertices) for p in T['haut'].data.polygons]); P = lies(o)
for i in range(len(P)):
    t = hautbaum.find_nearest(Vector(P[i]))
    if t[0] is not None: q = np.array(t[0]) + np.array([0, -.0006, 0]); P[i] = q + (P[i] - q) * .13
schreib(o, P)
bild = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]      # als weicher dunkler Lidstrich statt einzelner Zacken
px = np.zeros(bild.size[0] * bild.size[1] * 4, np.float32).reshape(-1, 4); px[:] = (.42, .28, .21, 1); bild.pixels.foreach_set(px.ravel()); bild.scale(8, 8); bild.update(); bild.pack()

# ---------- 2. Koerper: jeden Knochen schmaler machen und das als neue Ruhehaltung uebernehmen ----------
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='POSE')
for b in rig.pose.bones:
    b.bone.inherit_scale = 'NONE'
    n = b.name.split(':')[-1].replace('Left', '').replace('Right', ''); g = SCHLANK.get(n)
    if g is None and any(k in n for k in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')): g = SCHLANK['Hand']
    if g is None and n == 'ToeBase': g = SCHLANK['Foot']
    if not g: continue
    quer_ist_x = abs(b.bone.x_axis.x) >= abs(b.bone.z_axis.x)
    b.scale = (g[0] if quer_ist_x else g[1], g[2], g[1] if quer_ist_x else g[0])
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode='OBJECT')
dg = bpy.context.evaluated_depsgraph_get(); NEU = {}
for n, o in T.items():
    e = o.evaluated_get(dg); m = e.to_mesh(); NEU[n] = np.array([o.matrix_world @ v.co for v in m.vertices]); e.to_mesh_clear()
bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT'); bpy.ops.pose.armature_apply(selected=False)
for b in rig.data.bones: b.inherit_scale = 'FULL'
bpy.ops.object.mode_set(mode='OBJECT')
for n, o in T.items(): schreib(o, NEU[n])
bpy.context.view_layer.update()

# ---------- 3. Kleidung: Oberteil glatt und kindlich, Hose steckt sauber im Stiefel und unter dem Pulli ----------
def knochen(n): b = rig.data.bones['mixamorig:' + n]; return np.array(rig.matrix_world @ b.head_local), np.array(rig.matrix_world @ b.tail_local)
def glaetten(o, maske, runden, staerke=.5):
    P = lies(o)
    # Punkte, die nur wegen einer Naht im Bild doppelt sind, gemeinsam bewegen
    _, paar = np.unique(P.round(5), axis=0, return_inverse=True); paar = paar.ravel(); k = paar.max() + 1
    zahl = np.bincount(paar, minlength=k); V = np.stack([np.bincount(paar, P[:, i], k) / zahl for i in range(3)], 1); m = np.bincount(paar, maske, k) / zahl
    E = np.array([[paar[a], paar[b]] for a, b in (e.vertices for e in o.data.edges)]); E = np.unique(np.sort(E[E[:, 0] != E[:, 1]], 1), axis=0)
    grad = np.bincount(E.ravel(), minlength=k)
    for r in range(runden):
        for f in (staerke, -staerke * .94):      # erst glatt ziehen, dann fast so viel zurueck: glaettet, ohne zu schrumpfen
            S = np.stack([np.bincount(E[:, 0], V[E[:, 1], i], k) + np.bincount(E[:, 1], V[E[:, 0], i], k) for i in range(3)], 1) / np.maximum(grad, 1)[:, None]
            V = V + (S - V) * (f * m)[:, None]
    schreib(o, V[paar])
glaetten(T['haut'], GLATT, 14)
ob = T['oberteil']
bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=6); bm.to_mesh(ob.data); bm.free()      # kleines Loch auf der Brust
P = lies(ob)
rumpf = gewicht(ob, 'Spine', 'Spine1', 'Spine2', 'Hips', 'LeftShoulder', 'RightShoulder')
hals = knochen('Neck')[0][2]
brust = weich(np.abs(P[:, 2] - (knochen('Spine2')[0][2] - .0)), .05, .11) * (P[:, 1] < knochen('Spine2')[0][1] - .02)
glaetten(ob, np.clip(rumpf, 0, 1) * weich(P[:, 2], hals - .07, hals - .035) * .9 + 0.0, 14)
P = lies(ob); glaetten(ob, 1 - weich(P[:, 2], hals - .040, hals - .015), 12, .55)      # Kragen ohne Zacken
# flache Kinderbrust: was vorn weiter heraussteht als der Bauch, zuruecknehmen
P = lies(ob); b = (np.abs(P[:, 0]) < .03) & (P[:, 1] < 0) & (np.abs(P[:, 2] - knochen('Spine1')[0][2]) < .03)
bauch = P[b][:, 1].mean() if b.any() else P[:, 1].min()
z = np.clip(bauch + .004 - P[:, 1], 0, None); P[:, 1] += z * .85 * np.clip(rumpf, 0, 1) * (P[:, 2] < hals)
schreib(ob, P)
# Aermel und Schultern: weniger Beulen, Buendchen am Handgelenk statt ueber den halben Fingern
arm = np.clip(gewicht(ob, 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftShoulder', 'RightShoulder', 'LeftHand', 'RightHand'), 0, 1)
P = lies(ob); glaetten(ob, arm * weich(P[:, 2], hals - .03, hals - .0) * .8, 10)
P = lies(ob)
for S in ('Left', 'Right'):
    a, e = knochen(S + 'ForeArm')[0], knochen(S + 'Hand')[0]; r = e - a; L = np.linalg.norm(r); r = r / L
    w = gewicht(ob, S + 'ForeArm', S + 'Hand') > .5; t = (P - a) @ r / L
    ende = t[w].max() if w.any() else 0
    if ende > 1.0:
        t2 = np.where(t > .55, .55 + (t - .55) * (.99 - .55) / (ende - .55), t); P[w] += (r * L)[None, :] * (t2 - t)[w][:, None]
schreib(ob, P)

def drunter(innen, aussen, achse, maske, luft):
    """zieht Punkte von "innen" zur Achse hin, bis sie "luft" Meter unter der Flaeche "aussen" liegen"""
    P = lies(innen); Q = lies(aussen); baum = BVHTree.FromPolygons([Vector(q) for q in Q], [tuple(p.vertices) for p in aussen.data.polygons])
    for i in np.nonzero(maske)[0]:
        c = achse(P[i]); d = Vector(P[i] - c); r = d.length
        if r < 1e-5: continue
        d.normalize(); t = baum.ray_cast(Vector(c), d, .4)
        if t[0] is not None and r > t[3] - luft: P[i] = c + np.array(d) * max(t[3] - luft, .004)
    schreib(innen, P)
ho, sch = T['hose'], T['schuhe']
Ps = lies(sch); rand = Ps[:, 2].max(); Ph = lies(ho)
def beinachse(p):
    S = 'Left' if p[0] > 0 else 'Right'; a, e = knochen(S + 'Leg'); t = (p[2] - a[2]) / (e[2] - a[2]); c = a + (e - a) * t
    n = Ps[(np.sign(Ps[:, 0]) == np.sign(p[0])) & (np.abs(Ps[:, 2] - min(p[2], rand - .012)) < .02)]      # Mitte des Stiefelschafts auf dieser Hoehe
    return np.array([(n[:, 0].max() + n[:, 0].min()) / 2, (n[:, 1].max() + n[:, 1].min()) / 2, p[2]]) if len(n) else c
drunter(ho, sch, beinachse, Ph[:, 2] < rand + .001, .006)
saum = lies(ob)[rumpf > .5][:, 2].min(); Ph = lies(ho)
drunter(ho, ob, lambda p: np.array([0, knochen('Spine')[0][1] - .008, p[2]]), Ph[:, 2] > saum + .004, .010)
# die Hose nach unten verlaengern, tief in den Stiefel hinein: sonst sieht man hinten in den leeren Schaft
bm = bmesh.new(); bm.from_mesh(ho.data); mw, inv = ho.matrix_world, ho.matrix_world.inverted()
bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if v.is_boundary and (mw @ v.co).z < rand + .06], dist=.0005)
kante = [e for e in bm.edges if e.is_boundary and all((mw @ v.co).z < rand + .06 for v in e.verts)]
neu = [v for v in bmesh.ops.extrude_edge_only(bm, edges=kante)['geom'] if isinstance(v, bmesh.types.BMVert)]
for v in neu:
    q = np.array(mw @ v.co); q[2] = rand - .055; c = beinachse(q); q = c + (q - c) * .8; v.co = inv @ Vector(q)
bm.to_mesh(ho.data); bm.free()
# Haut, die unter Pulli, Hose und Stiefeln liegt, braucht niemand
o = T['haut']; P = lies(o); w = gewicht(o, 'Hips', 'Spine', 'Spine1', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase')
w2 = gewicht(o, 'Spine2', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm') * (P[:, 2] < hals - .012)
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[v for v in bm.verts if w[v.index] > .4 or w2[v.index] > .4], context='VERTS'); bm.to_mesh(o.data); bm.free()
# Hose oben und am Po etwas glatter
Ph = lies(ho); glaetten(ho, weich(-Ph[:, 2], -(rand + .10), -(rand + .04)), 6)

for o in T.values():
    for p in o.data.polygons: p.use_smooth = True

# ---------- 4. Haut: rosige Wangen, ein paar Sommersprossen, helle Augenpartie ----------
o = T['haut']; P = lies(o); uv = np.zeros((len(o.data.loops), 2), np.float32); o.data.uv_layers[0].data.foreach_get('uv', uv.ravel())
buv = np.zeros(len(o.data.loops) * 2, np.float32); o.data.uv_layers[0].data.foreach_get('uv', buv); buv = buv.reshape(-1, 2)
lv = np.zeros(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', lv)
UV = np.zeros((len(P), 2)); UV[lv] = buv
bild = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]
B, H = bild.size; px = np.array(bild.pixels[:], np.float32).reshape(H, B, 4)
kopfgr = SCHLANK['Head'][2]; kj = knochen('Head')[0]
def stelle(p):      # Punkt im alten Gesicht -> Ort im Hautbild (naechster Punkt der Haut, erst durch dieselbe Verformung geschickt)
    q = gesicht(np.array([p], float), 'haut')[0]; q = kj + (q - KOPF_ALT) * kopfgr
    i = np.argmin(np.sum((P - q) ** 2, 1)); return UV[i]
X, Y = np.meshgrid((np.arange(B) + .5) / B, (np.arange(H) + .5) / H)
def fleck(p, r, farbe, staerke):
    u, v = stelle(p); w = staerke * np.exp(-(((X - u) / r) ** 2 + ((Y - v) / r) ** 2)); px[..., :3] = px[..., :3] * (1 - w[..., None]) + np.array(farbe) * w[..., None]
def linear_mal(p, r, mal, staerke):
    u, v = stelle(p); w = staerke * np.exp(-(((X - u) / r) ** 2 + ((Y - v) / r) ** 2)); px[..., :3] *= 1 + (np.array(mal) - 1) * w[..., None]
massst = np.linalg.norm(stelle(A) - stelle(A * [-1, 1, 1])) / (2 * A[0])      # Bildanteil je Meter
for sx in (-1, 1):
    linear_mal((sx * .034, W[1] - .012, W[2] - .001), .019 * massst, (1.10, .84, .82), .62 if wer == 'maedchen' else .40)
    linear_mal((sx * .0105, A[1] - .010, A[2] + .007), .009 * massst, (1.10, 1.09, 1.08), .8)      # dunkle Ecke zwischen Auge und Nase
    linear_mal((sx * A[0], A[1] - .012, A[2] + .012), .012 * massst, (1.05, 1.06, 1.05), .7)
    linear_mal(A * [sx, 1, 1] + [0, -.01, 0], .022 * massst, (1.05, 1.10, 1.09), .8)      # Roetung um die Augen aufhellen
linear_mal((0, M[1], M[2] - .001), .013 * massst, (1.08, .86, .88), .6)
if wer == 'maedchen':
    z = np.random.default_rng(7)
    for i in range(26):
        x = z.normal(0, .017); p = (x, N[1] + .02 + abs(x) * .5, N[2] + .006 - abs(x) * .16 + z.normal(0, .0045))
        linear_mal(p, z.uniform(.0006, .0011) * massst, (.74, .60, .50), z.uniform(.35, .7))
# alles im Bild, was auf keiner uebrigen Hautflaeche liegt, wird einfarbig (spart Platz)
belegt = np.zeros((H, B), bool)
for p in o.data.polygons:
    e = np.array([buv[l] for l in p.loop_indices]); a, b = np.floor(e.min(0) * [B, H]).astype(int) - 6, np.ceil(e.max(0) * [B, H]).astype(int) + 6
    belegt[max(a[1], 0):b[1], max(a[0], 0):b[0]] = True
px[~belegt, :3] = (.80, .62, .50)
np.clip(px, 0, 1, out=px); bild.pixels.foreach_set(px.ravel()); bild.update(); bild.pack()

# ---------- 5. Augen: groessere Iris und ein Lichtpunkt, dann schauen sie lebendig ----------
bild = [n.image for n in T['augen'].data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]
B, H = bild.size; px = np.array(bild.pixels[:], np.float32).reshape(H, B, 4); alt = px.copy(); X, Y = np.meshgrid(np.arange(B), np.arange(H))
for u, v in ((.293, .30), (.704, .704)):
    cx, cy = u * B, v * H; d = np.hypot(X - cx, Y - cy) / B; k = np.where(d < .165, d * (.115 / .150), .127 + (d - .165) * ((.25 - .127) / (.25 - .165)))
    m = d < .25; f = np.where(d > 0, k / np.maximum(d, 1e-6), 1); f = np.where(d < .150, .115 / .150, f)
    sx = np.clip((cx + (X - cx) * f).round().astype(int), 0, B - 1); sy = np.clip((cy + (Y - cy) * f).round().astype(int), 0, H - 1); px[m] = alt[sy, sx][m]
    weiss = m & (d > .152); px[weiss, :3] = px[weiss, :3] * .5 + .47
    iris = (d < .15) & (d > .05); px[iris, :3] = np.clip(px[iris, :3] * (1.25 if wer == 'maedchen' else 1.5), 0, 1)
    if wer == 'junge': h = px[iris, :3].max(1); px[iris, :3] = h[:, None] * np.array((.98, .62, .36))      # warmes Braun statt Rot
    for dx, dy, r, h in ((-.045, .055, .022, 1), (.04, -.045, .011, .6)):
        g = np.clip((r - np.hypot(X - cx - dx * B, Y - cy - dy * B) / B) / .006, 0, 1) * h; px[..., :3] = px[..., :3] * (1 - g[..., None]) + g[..., None]
bild.pixels.foreach_set(np.clip(px, 0, 1).ravel()); bild.update(); bild.pack()

# ---------- 6. Der Junge bekommt helle Streifen auf den Pulli ----------
if wer == 'junge':
    o = T['oberteil']; P = lies(o); bild = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]; B, H = bild.size
    px = np.array(bild.pixels[:], np.float32).reshape(H, B, 4); uvs = o.data.uv_layers[0].data; hoch = np.full((H, B), np.nan)
    nah = gewicht(o, 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand') < .5
    o.data.calc_loop_triangles()
    for t in o.data.loop_triangles:
        e = np.array([uvs[l].uv for l in t.loops]) * [B, H]; zz = [P[v][2] if nah[v] else np.nan for v in t.vertices]
        if np.isnan(zz).any(): continue
        a, b = np.floor(e.min(0)).astype(int) - 1, np.ceil(e.max(0)).astype(int) + 2; gx, gy = np.meshgrid(np.arange(max(a[0], 0), min(b[0], B)), np.arange(max(a[1], 0), min(b[1], H)))
        n = (e[1][1] - e[2][1]) * (e[0][0] - e[2][0]) + (e[2][0] - e[1][0]) * (e[0][1] - e[2][1])
        if abs(n) < 1e-9: continue
        l1 = ((e[1][1] - e[2][1]) * (gx - e[2][0]) + (e[2][0] - e[1][0]) * (gy - e[2][1])) / n; l2 = ((e[2][1] - e[0][1]) * (gx - e[2][0]) + (e[0][0] - e[2][0]) * (gy - e[2][1])) / n; l3 = 1 - l1 - l2
        drin = (l1 > -.12) & (l2 > -.12) & (l3 > -.12); hoch[gy[drin], gx[drin]] = (l1 * zz[0] + l2 * zz[1] + l3 * zz[2])[drin]
    zb = knochen('Spine2')[0][2] - .012; dunkel = np.zeros((H, B), bool)
    for m, b in ((zb, .016), (zb - .042, .007), (zb + .042, .007)): dunkel |= np.abs(hoch - m) < b
    px[..., :3] *= np.where(dunkel, 1, .62)[..., None]; bild.pixels.foreach_set(px.ravel()); bild.update(); bild.pack()

print('MASSE', wer, 'hoch', round(float(max(lies(x)[:, 2].max() for x in T.values())), 3), 'Hose unten', lies(ho)[:, 2].min().round(3), 'Stiefelrand', rand.round(3))
bpy.ops.export_scene.gltf(filepath=aus, export_format='GLB', export_yup=True, export_extras=True, export_animations=False)
