# Geländewagen und Pferdeanhänger für js/wagen.js, gebaut in Blender ohne Fenster (Anleitung: LIESMICH.md).
#   Blender -b --factory-startup --python wagen.py -- auto <aus.glb>        (oder: anhaenger)
# Maße in Metern wie im Spiel: x = links, y = oben, z = vorne, Boden bei y = 0.
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werkzeug import *

was, aus = sys.argv[sys.argv.index('--') + 1:][:2]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
WEISS, SCHWARZ, GUMMI, GRAU, SILBER, ROT, ORANGE = 0xffffff, 0x1b1c1e, 0x222325, 0x4a4d52, 0xb9bec4, 0xb8161a, 0xe8820c
beide = (1, -1)


def nah_in(poly, a, b, t=.012):
    """liegt der Punkt in dem Vieleck (oder höchstens t daneben)?"""
    for da, db in ((0, 0), (t, 0), (-t, 0), (0, t), (0, -t)):
        c = False
        for i in range(len(poly)):
            (p, q), (u, v) = poly[i - 1], poly[i]
            if (q > b + db) != (v > b + db) and a + da < (u - p) * (b + db - q) / (v - q) + p: c = not c
        if c: return True
    return False


def streifen(a, b, schritt):
    n = int(round((b - a) / schritt))
    return [a + (b - a) * k / n for k in range(n + 1)]


def rad(gruppe, r, b, art):
    """ein Rad, Achse = x, Außenseite bei +x, Mitte im Ursprung"""
    h = b / 2; ri = r * .62
    teil(gruppe, dreh([(-h * .8, ri), (-h, ri + .03), (-h, r - .05), (-h * .82, r - .012), (-h * .5, r), (h * .5, r), (h * .82, r - .012), (h, r - .05), (h, ri + .03), (h * .8, ri)], 32), GUMMI, glatt=50)
    if art == 'auto':
        for k in range(16):      # Stollen vom Geländereifen
            for s in beide:
                w = 2 * math.pi * (k + (0 if s > 0 else .5)) / 16
                bm = kasten(0, r + .001, 0, h * .72, .018, r * .2); setze(bm, s * h * .5, 0, 0); setze(bm, 0, 0, 0, (math.degrees(w), 0, 0))
                teil(gruppe, bm, 0x2b2c2f)
    teil(gruppe, dreh([(-h * .8, ri), (-h * .75, ri - .02), (h * .55, ri - .03), (h * .82, ri - .012), (h * .86, ri + .004), (h * .8, ri + .008)], 28), SILBER if art == 'auto' else 0xd9dcdf)
    if art == 'auto':
        teil(gruppe, dreh([(h * .1, .0001), (h * .1, ri - .03)], 24), 0x2a2b2d)                # dunkel hinter den Speichen
        for k in range(5):
            bm = prisma_z([(h * .15, 0), (h * .62, 0), (h * .5, ri * .5), (h * .72, ri - .01), (h * .2, ri - .01)], -.032, .032)
            teil(gruppe, setze(bm, 0, 0, 0, (72 * k, 0, 0)), SILBER, ecke=.008, seg=1)
        teil(gruppe, dreh([(h * .1, .075), (h * .62, .07), (h * .74, .05), (h * .76, .0001)], 16), 0x9aa0a7)
    else:
        teil(gruppe, dreh([(h * .2, .0001), (h * .2, ri - .02), (h * .62, ri - .02), (h * .42, ri * .78), (h * .62, ri * .5), (h * .62, .04), (h * .95, .035), (h * .98, .0001)], 24), 0xd9dcdf)
        for k in range(8):
            w = 2 * math.pi * k / 8
            x = h * .5; bm = walze((x - .012, math.cos(w) * ri * .72, math.sin(w) * ri * .72), (x + .012, math.cos(w) * ri * .72, math.sin(w) * ri * .72), .017, 8)
            teil(gruppe, bm, 0x2a2b2d)


def schild(gruppe, y, z, dreh_y=0, x=0):      # Nummernschild: weiß mit blauem Rand links und ein paar dunklen Zeichen
    d = 1 if dreh_y == 0 else -1
    teil(gruppe, kasten(x, y, z, .46, .105, .012), 0xf4f4f0, ecke=.004, seg=1)
    teil(gruppe, kasten(x - d * .212, y, z + d * .004, .034, .1, .012), 0x1c4fa0)
    for i, b in enumerate((.035, .035, 0, .035, .018, .035, .035)):
        if b: teil(gruppe, kasten(x - d * (.15 - i * .05), y, z + d * .004, b, .062, .012), 0x202225)


# ------------------------------------------------------------------ AUTO
def auto():
    K = 'koerper'; W = .93
    def biege(x, y, z):
        a = min(1, abs(x) / W)
        if y > 1.15: x *= 1 - .16 * (y - 1.15) / .75
        elif y < .85: x *= 1 - .05 * (.85 - y) / .4
        if z > 1.2: x *= 1 - .06 * min(1, (z - 1.2) / .8) ** 2
        vorn = min(1, max(0, (z - 1.4) / .5)); hint = min(1, max(0, (-z - 1.7) / .3))
        z += -.09 * a * a * vorn + .04 * a * a * hint
        if y > 1.7: y += .035 * (1 - a * a) * min(1, (y - 1.7) / .15)
        elif y > .95 and z > .75: y += .03 * (1 - a * a) * min(1, (z - .75) / .2)
        return x, y, z
    gitter = {'x': [-.6, -.3, 0, .3, .6], 'y': [.65, .85, 1.15, 1.45, 1.76], 'z': streifen(-1.7, 1.9, .6)}
    # ---- Karosserie: ein Profil von der Seite, in die Breite gezogen, innen hohl
    aussen = rund([(-2.0, .47), (-2.03, 1.10), (-1.95, 1.86), (.10, 1.90), (.76, 1.17), (1.93, 1.05), (2.05, .92), (2.05, .47)], [.05, .3, .13, .14, .05, .13, .1, .05], 4)
    innen = [(-1.93, .97), (-1.93, 1.1), (-1.86, 1.80), (.06, 1.84), (.70, 1.13), (.70, .55), (-.80, .55), (-.80, .97)]
    fensterV = rund([(-.37, 1.20), (.60, 1.20), (.10, 1.76), (-.37, 1.76)], [.04, .03, .05, .04], 3)
    fensterH = rund([(-1.13, 1.20), (-.47, 1.20), (-.47, 1.76), (-1.13, 1.76)], .04, 3)
    fensterE = rund([(-1.86, 1.20), (-1.23, 1.20), (-1.23, 1.76), (-1.82, 1.76)], .05, 3)
    ob = Vector((1.90 - 1.17, .10 - .76)).normalized()            # die Frontscheibe steht schräg: Richtung (y, z)
    frontS = rund(rechteck(-.83, .075, .83, .90), .06, 3)
    heckS = rund(rechteck(-.70, 1.24, .70, 1.76), .06, 3)
    loecher = [prisma_x(innen, -.865, .865), prisma_x(fensterV, -1.2, 1.2), prisma_x(fensterH, -1.2, 1.2), prisma_x(fensterE, -1.2, 1.2),
               schraeg(frontS, (1.17, .76), ob, (-.12, .12)), prisma_z(heckS, -2.3, -1.8)]
    for zr in (1.36, -1.36):
        for s in beide: loecher.append(prisma_x(bogen(zr, .42, .5, 0, 360, 24)[:-1], s * .58, s * 1.2))
    drinV = lambda x, y, z: abs(x) < .872 and nah_in(innen, z, y)
    def farbe(m, n):
        x, y, z = m
        for zr in (1.36, -1.36):
            if math.hypot(z - zr, y - .42) < .503 and abs(x) < .925: return 0x17181a, 'matt'
        if y < .48: return 0x1d1e20, 'matt'
        if drinV(x, y, z):
            if y > 1.76: return 0xc9c4b8, 'matt'
            if n[1] > .8: return 0x2c2d30, 'matt'
            if y < 1.19: return 0x57534d, 'matt'
            return 0x3a3b3e, 'matt'
        return WEISS, 'lack'
    teil(K, schneide(prisma_x(aussen, -W, W), *loecher), farbe, ecke=.022, seg=2, gitter=gitter, biege=biege, winkel=40)
    # ---- Scheiben
    G = {'x': [-.5, 0, .5], 'y': [1.35, 1.55], 'z': []}
    for f in (fensterV, fensterH, fensterE):
        for s in beide: teil(K, prisma_x(f, s * .895, s * .902), 0x9fb8c0, 'glas', gitter=G, biege=biege)
    teil(K, schraeg(frontS, (1.17, .76), ob, (-.035, -.028)), 0x9fb8c0, 'glas', gitter=G, biege=biege)
    teil(K, prisma_z(heckS, -1.955, -1.948), 0x9fb8c0, 'glas', gitter=G, biege=biege)
    # Gummi um die Scheiben
    def gummi(f, wo):
        teil(K, rohr([wo(a, b) for a, b in f], .011, 4, zu=True), 0x17181a, biege=biege, still=True)
    for s in beide:
        for f in (fensterV, fensterH, fensterE): gummi(f, lambda z, y, s=s: (s * .925, y, z))
    gummi(frontS, lambda x, t: (x, 1.17 + ob[0] * t, .76 + ob[1] * t)); gummi(heckS, lambda x, y: (x, y, -2.035 + (y - 1.1) * .105))
    # ---- Fugen: Türen, Motorhaube, Heckklappe
    def fuge(punkte): teil(K, rohr(punkte, .0065, 4), 0x141516, biege=biege, still=True)
    ab = bogen(-1.36, .42, .575, 62, 8, 6)
    for s in beide:
        x = s * W
        fuge([(x, y, z) for z, y in [(.10, 1.86), (.40, 1.53), (.70, 1.17), (.72, 1.0), (.72, .85), (.72, .65), (.72, .54), (.3, .52), (-.1, .52), (-.42, .52)]])
        fuge([(x, y, z) for z, y in [(-.42, .50), (-.42, .65), (-.42, .85), (-.42, 1.15), (-.42, 1.5), (-.42, 1.84)]])
        fuge([(x, y, z) for z, y in [(-.42, .52)] + ab[::-1] + [(-1.18, 1.0), (-1.18, 1.2), (-1.18, 1.5), (-1.18, 1.84)]])
        fuge([(s * .80, 1.185 - (z - .76) * .1026, z) for z in streifen(.80, 1.92, .28)])
        teil(K, kasten(s * .94, 1.06, -.30, .035, .028, .15), SCHWARZ, ecke=.01, seg=2, biege=biege)
        teil(K, kasten(s * .94, 1.06, -1.06, .035, .028, .15), SCHWARZ, ecke=.01, seg=2, biege=biege)
        # Sicke an der Seite
        teil(K, kasten(s * .932, .80, -.22, .02, .055, 1.05), 0x26272a, ecke=.008, seg=1, gitter={'z': [-.5, 0]}, biege=biege)
    fuge([(-.80, 1.045, 1.93), (-.4, 1.045, 1.965), (0, 1.045, 1.975), (.4, 1.045, 1.965), (.80, 1.045, 1.93)])
    fuge([(-.78, 1.17, -2.035), (-.78, .85, -2.02), (-.78, .74, -2.015), (0, .74, -2.015), (.78, .74, -2.015), (.78, .85, -2.02), (.78, 1.17, -2.035)])
    # Motorhaube: die etwas höhere Mitte
    teil(K, prisma_x([(.86, 1.14), (1.88, 1.04), (1.88, 1.068), (1.80, 1.09), (.93, 1.178)], -.50, .50), WEISS, 'lack', ecke=.012, seg=2, gitter={'x': [-.25, 0, .25], 'z': [1.1, 1.35, 1.6]}, biege=biege)
    # ---- Radläufe, Schweller, Trittbretter
    for zr in (1.36, -1.36):
        for s in beide:
            ring = bogen(zr, .42, .575, -8, 188, 14) + bogen(zr, .42, .492, 188, -8, 14)
            teil(K, prisma_x(ring, s * .88, s * .985), 0x232427, ecke=.014, seg=2, biege=biege, winkel=50)
    for s in beide:
        teil(K, kasten(s * .90, .45, 0, .16, .10, 1.62), 0x232427, ecke=.02, seg=2)
        teil(K, kasten(s * 1.0, .43, 0, .13, .035, 1.45), 0x33353a, ecke=.012, seg=2)
    teil(K, kasten(0, .42, 0, 1.5, .10, 3.6), 0x17181a)      # Unterboden
    # ---- vorn: Stoßstange, Kühlergrill, Lampen
    pf = rund([(-.93, 1.92), (-.70, 2.10), (0, 2.17), (.70, 2.10), (.93, 1.92), (.93, 1.80), (-.93, 1.80)], [.08, .2, .5, .2, .08, 0, 0], 3)
    teil(K, prisma_y(pf, .47, .70), 0x2a2c30, ecke=.03, seg=3, winkel=40)
    teil(K, kasten(0, .50, 2.05, 1.1, .07, .2), 0x9ea3a9, ecke=.02, seg=2)
    teil(K, prisma_z(rund(rechteck(-.86, .735, .86, 1.0), .11, 4), 2.02, 2.066), 0x1d1e21, ecke=.008, seg=1, gitter={'x': [-.6, -.3, 0, .3, .6]}, biege=biege)
    for i in range(5): teil(K, kasten(0, .775 + i * .047, 2.075, .98, .017, .02), SILBER, ecke=.005, seg=1, gitter={'x': [-.3, 0, .3]}, biege=biege)
    for s in beide:
        def lampe(x, y, r, z, f, ring=SILBER):
            bm = dreh([(0, r + .018), (.03, r + .016), (.036, r), (.02, r - .004)], 20, 'z'); teil(K, setze(bm, x, y, z), ring)
            bm = dreh([(.015, r), (.035, r * .7), (.045, .0001)], 20, 'z'); teil(K, setze(bm, x, y, z), f)
        lampe(s * .66, .868, .098, 2.005, 0xf6f3e4)
        teil(K, kasten(s * .815, .868, 1.955, .06, .11, .05, (0, s * 25, 0)), ORANGE, ecke=.012, seg=2)
        lampe(s * .60, .585, .045, 2.085, 0xf4eecb, 0x17181a)
    schild(K, .585, 2.175)
    # ---- hinten: Stoßstange, Lampen, Ersatzrad, Griff, Kupplung
    ph = rund([(-.93, -1.86), (-.86, -2.10), (.86, -2.10), (.93, -1.86)], [0, .1, .1, 0], 4)
    teil(K, prisma_y(ph, .47, .66), 0x2a2c30, ecke=.03, seg=3, winkel=40)
    for s in beide:
        for y, h, f in ((1.05, .13, ROT), (.945, .07, ORANGE), (.87, .07, 0xefe9dc)):
            teil(K, kasten(s * .835, y, -2.0, .10, h, .06), f, ecke=.012, seg=2)
        teil(K, kasten(s * .835, .965, -1.995, .125, .33, .05), 0x1d1e21, ecke=.015, seg=2)
        teil(K, kasten(s * .62, .565, -2.10, .12, .045, .012), ROT)
    schild(K, .84, -2.045, 180, -.53)
    teil(K, kasten(.60, .98, -2.05, .16, .035, .03), SCHWARZ, ecke=.01, seg=2)
    TEILE['ersatz'] = []; rad('ersatz', .36, .22, 'auto')
    for o in TEILE.pop('ersatz'):
        o.data.transform(Matrix.Translation(P(.08, 1.0, -2.15)) @ Matrix.Rotation(math.radians(90), 4, P(0, 1, 0)))
        TEILE[K].append(o)
    teil(K, walze((0, .42, -1.9), (0, .42, -2.2), .035, 8), 0x3a3c40); teil(K, walze((0, .42, -2.2), (0, .47, -2.2), .02, 8), SILBER)
    bm = dreh([(-.03, .0001), (-.02, .022), (0, .031), (.02, .022), (.03, .0001)], 12, 'y'); teil(K, setze(bm, 0, .49, -2.2), SILBER)
    teil(K, walze((-.55, .40, -1.6), (-.55, .38, -2.12), .032, 10), 0x8a8e93)      # Auspuff
    # ---- Spiegel, Scheibenwischer, Dachträger, Antenne
    for s in beide:
        teil(K, rohr([(s * .90, 1.20, .56), (s * .98, 1.22, .57), (s * 1.03, 1.24, .56)], .018, 6), 0x232427)
        teil(K, kasten(s * 1.07, 1.29, .55, .17, .20, .09, (0, s * -8, 0)), 0x232427, ecke=.03, seg=3)
        teil(K, kasten(s * 1.07, 1.29, .507, .135, .16, .012, (0, s * -8, 0)), 0xa9c0cc)
    for x in (.12, -.62):
        a = (x, .10); b = (x + .40, .30)
        w = lambda q, h=.02: (q[0], 1.17 + ob[0] * q[1] - ob[1] * h, .76 + ob[1] * q[1] + ob[0] * h)
        teil(K, rohr([w((x, .0)), w(a, .035), w(b, .03)], .008, 4), SCHWARZ, biege=biege)
        teil(K, rohr([w((x + .14, .115), .012), w((x + .56, .45), .012)], .008, 4), SCHWARZ, biege=biege)
    for s in beide:
        teil(K, rohr([(s * .66, 1.90, .0), (s * .66, 1.975, -.06), (s * .66, 1.985, -.9), (s * .66, 1.975, -1.78), (s * .66, 1.90, -1.84)], .017, 8), 0x2a2c30)
    for z in (-.3, -1.4): teil(K, kasten(0, 1.99, z, 1.40, .03, .07), 0x2a2c30, ecke=.01, seg=1)
    # ---- innen: Armaturenbrett, Sitze, Türen (eigenes Teil: von weitem malt das Spiel es nicht)
    K = 'innen'
    teil(K, prisma_x([(.71, 1.13), (.71, .70), (.52, .68), (.42, .80), (.37, 1.0), (.42, 1.09), (.58, 1.14)], -.83, .83), 0x2b2c2f, ecke=.025, seg=3, gitter={'x': [-.4, 0, .4]})
    teil(K, prisma_x(rund([(.34, 1.04), (.60, 1.12), (.58, 1.19), (.40, 1.20), (.33, 1.15)], .03, 2), .21, .59), 0x232427, ecke=.015, seg=2)      # Dach über den Instrumenten
    teil(K, kasten(0, .93, .385, .26, .17, .02, (-9, 0, 0)), 0x101418, ecke=.01, seg=1)
    teil(K, kasten(0, .945, .372, .21, .11, .006, (-9, 0, 0)), 0x3d7fa6)
    for s in beide:
        bm = dreh([(0, .045), (.012, .04), (.014, .0001)], 12, 'z'); teil(K, setze(bm, s * .72, 1.0, .368, (0, 180, 0)), 0x55585e)
    teil(K, kasten(-.42, .88, .388, .42, .012, .012), 0x15161a)
    teil(K, kasten(0, .66, -.05, .22, .22, .80), 0x2f3033, ecke=.03, seg=2)
    teil(K, walze((0, .77, .10), (0, .90, .07), .010, 6), SILBER); bm = dreh([(-.03, .0001), (-.02, .02), (.01, .027), (.03, .0001)], 10, 'y'); teil(K, setze(bm, 0, .915, .067), 0x17181a)
    sitz, naht = 0x7a5a3c, 0xa98660
    for s in beide:
        x = s * .42
        teil(K, kasten(x, .62, -.25, .40, .14, .42), 0x232427)
        teil(K, prisma_x(rund([(-.50, .69), (.03, .69), (.05, .80), (-.02, .845), (-.48, .81)], .04, 3), x - .235, x + .235), sitz, ecke=.035, seg=3)
        teil(K, setze(prisma_z(rund([(-.235, 0), (.235, 0), (.22, .50), (.15, .60), (-.15, .60), (-.22, .50)], .05, 3), -.06, .07), x, .80, -.46, (-14, 0, 0)), sitz, ecke=.035, seg=3)
        teil(K, setze(prisma_z(rund(rechteck(-.13, 0, .13, .17), .05, 3), -.05, .05), x, 1.41, -.625, (-10, 0, 0)), sitz, ecke=.03, seg=3)
        for q in (-.06, .06): teil(K, walze((x + q, 1.34, -.60), (x + q, 1.43, -.63), .008, 6), SILBER)
    teil(K, prisma_x(rund([(-1.18, .80), (-.72, .80), (-.70, .92), (-1.14, .90)], .03, 3), -.74, .74), sitz, ecke=.03, seg=3)
    teil(K, setze(prisma_z(rund(rechteck(-.74, 0, .74, .56), .06, 3), -.06, .06), 0, .88, -1.17, (-12, 0, 0)), sitz, ecke=.035, seg=3)
    for x in (-.45, .45): teil(K, setze(prisma_z(rund(rechteck(-.12, 0, .12, .13), .04, 3), -.04, .04), x, 1.43, -1.30, (-10, 0, 0)), sitz, ecke=.025, seg=2)
    for s in beide:
        for z in (-.02, -.80): teil(K, kasten(s * .84, .93, z, .06, .05, .46), 0x3a3b3e, ecke=.02, seg=2)
    teil(K, kasten(0, 1.73, .10, .22, .065, .025, (12, 0, 0)), 0x1b1c1e, ecke=.015, seg=2)      # Innenspiegel
    teil(K, kasten(0, 1.73, .084, .19, .045, .006, (12, 0, 0)), 0xa9c0cc)
    teil(K, kasten(.32, 1.13, -1.62, .55, .32, .36), 0xd2ad55, ecke=.02, seg=1)      # im Kofferraum: ein Strohballen
    for z in (-1.72, -1.52): teil(K, kasten(.32, 1.13, z, .556, .326, .012), 0x9a3b2c)
    teil(K, kasten(-.42, 1.05, -1.60, .42, .14, .40), 0x2d5c8f, ecke=.05, seg=3)     # und eine Pferdedecke
    # ---- Lenkrad (eigenes Teil, dreht sich um z)
    teil('lenkrad', rohr([(math.cos(w) * .185, math.sin(w) * .185, 0) for w in [2 * math.pi * k / 24 for k in range(24)]], .017, 8, zu=True), 0x1b1c1e)
    for w in (0, 180, 270): teil('lenkrad', setze(kasten(.095, 0, .012, .15, .035, .018), 0, 0, 0, (0, 0, w)), 0x2f3135, ecke=.006, seg=1)
    bm = dreh([(-.02, .055), (-.035, .045), (-.04, .0001)], 16, 'z'); teil('lenkrad', bm, 0x2a2c30)
    teil(K, walze((.42, 1.0, .46), (.42, 1.075, .27), .028, 10), 0x232427)
    rad('rad', .42, .27, 'auto')
    return {'koerper': (0, 0, 0), 'innen': (0, 0, 0), 'lenkrad': (0, 0, 0), 'rad': (0, 0, 0)}


# ------------------------------------------------------------------ ANHÄNGER
def anhaenger():
    K = 'koerper'; W = .87; WAND, ALU, HOLZ = 0xe9ebec, 0xa7adb3, 0xc9a26c
    def biege(x, y, z):
        a = min(1, abs(x) / W)
        if z > .9: z -= .30 * a ** 3 * min(1, (z - .9) / .5)
        if y > 2.3: y += .09 * (1 - a * a) * min(1, (y - 2.3) / .25)
        if y > 2.0: x *= 1 - .03 * min(1, (y - 2.0) / .6)
        return x, y, z
    gitter = {'x': [-.75, -.5, -.25, 0, .25, .5, .75], 'y': [.8, 1.2, 1.5, 1.62, 2.0, 2.16, 2.3, 2.45], 'z': streifen(-1.5, 1.5, .5)}
    aussen = rund([(-2.3, .42), (-2.3, 2.64), (.85, 2.70), (1.42, 2.36), (1.66, 1.55), (1.66, .85), (1.40, .42)], [0, .03, .5, .35, .4, .3, .1], 5)
    innen = rund([(-2.5, .47), (-2.5, 2.59), (.83, 2.65), (1.36, 2.33), (1.60, 1.55), (1.60, .87), (1.36, .47)], [0, 0, .5, .35, .4, .3, .1], 5)
    fV = rund(rechteck(.42, 1.72, 1.02, 2.12), .07, 4); fH = rund(rechteck(-1.30, 1.78, -.50, 2.10), .07, 4)
    fN = [rund(rechteck(x - .27, 1.74, x + .27, 2.14), .07, 4) for x in (-.36, .36)]
    loch = [prisma_x(innen, -.825, .825)]
    for s in beide: loch += [prisma_x(fV, s * .7, s * 1.1), prisma_x(fH, s * .7, s * 1.1)]
    loch += [prisma_z(f, 1.0, 2.0) for f in fN]
    def farbe(m, n):
        x, y, z = m
        inn = abs(x) < .829 and nah_in(innen, z, y, .008)
        if inn:
            if n[1] > .7 and y < .6: return 0x2a2b2d, 'matt'
            if y < 1.2: return 0x3b3d41, 'matt'
            if y > 2.3: return 0xe4e2da, 'matt'
            return HOLZ, 'matt'
        if y < .425: return 0x2a2b2d, 'matt'
        if y > 2.16: return WEISS, 'lack'
        if 1.5 < y < 1.62: return WEISS, 'lack'
        return WAND, 'matt'
    teil(K, schneide(prisma_x(aussen, -W, W), *loch), farbe, ecke=.014, seg=2, gitter=gitter, biege=biege, winkel=40)
    G = {'x': [-.5, 0, .5], 'z': [.7]}
    def rahmen(f, wo): teil(K, rohr([wo(a, b) for a, b in f], .015, 5, zu=True), 0x232427, biege=biege, still=True)
    for s in beide:
        for f in (fV, fH):
            teil(K, prisma_x(f, s * .845, s * .851), 0xa8bcc2, 'glas', gitter=G, biege=biege)
            rahmen(f, lambda z, y, s=s: (s * W, y, z))
            m = sum(z for z, y in f) / len(f)
            teil(K, rohr([(s * .862, 1.72 if f is fV else 1.78, m), (s * .862, 2.12 if f is fV else 2.10, m)], .010, 4), 0x232427, biege=biege)      # Schiebefenster: der Steg
    vz = lambda y: 1.66 - max(0, y - 1.55) * .296          # wie weit vorn die Bugwand auf dieser Höhe steht
    for f in fN:
        teil(K, _form2([[(x, y, vz(y) - .045 + t) for x, y in f] for t in (0, .006)]), 0xa8bcc2, 'glas', biege=biege)
        rahmen(f, lambda x, y: (x, y, vz(y) - .005))
    # ---- Bretter aus Aluminium: feine waagerechte Rillen in der Seitenwand, senkrechte Leisten
    for s in beide:
        for y in (.65, .86, 1.07, 1.28): teil(K, rohr([(s * W, y, z) for z in (-2.24, -1.2, -.2, .6, .9)], .006, 4), 0xb4b9be, biege=biege, still=True)
        teil(K, kasten(s * .872, .455, -.70, .03, .075, 3.2), ALU, ecke=.008, seg=1)
        teil(K, kasten(s * .845, 1.50, -2.285, .085, 2.14, .06), ALU, ecke=.012, seg=2, gitter={'y': [2.0, 2.3]}, biege=biege, still=True)     # Pfosten am Heck
        # ein Hufeisen als Zeichen
        for r0, r1, f in ((.17, .115, 'lack'),):
            huf = bogen(-1.75, 1.05, r0, -55, 235, 16) + bogen(-1.75, 1.05, r1, 235, -55, 16)
            teil(K, prisma_x(huf, s * .866, s * .878), WEISS, 'lack', ecke=.003, seg=1, winkel=60)
        for z, f in ((-2.1, ORANGE), (.72, ORANGE)): teil(K, kasten(s * .885, .56, z, .012, .035, .10), f, ecke=.003, seg=1)
    teil(K, prisma_z([(-.845, 2.53), (.845, 2.53)] + [(x, 2.645 + .085 * (1 - (x / .87) ** 2)) for x in (.845, .6, .3, 0, -.3, -.6, -.845)], -2.315, -2.245), ALU, ecke=.012, seg=2, winkel=40)                       # Balken über der Öffnung
    teil(K, kasten(0, .435, -2.27, 1.70, .05, .08), ALU, ecke=.01, seg=1)
    # Tür für die Menschen, rechts vorn
    t = rund(rechteck(.34, .52, 1.10, 2.22), .08, 4)
    teil(K, rohr([(-W - .001, y, z) for z, y in t], .008, 4, zu=True), 0x3a3c40, biege=biege)
    teil(K, kasten(-.892, 1.36, .43, .04, .03, .13), SCHWARZ, ecke=.01, seg=2)
    for y in (.75, 1.40, 2.0): teil(K, walze((-.88, y - .05, 1.105), (-.88, y + .05, 1.105), .016, 8), 0x3a3c40, biege=biege)
    # Lüfter auf dem Dach
    teil(K, kasten(0, 2.80, -.7, .34, .055, .42), 0xdfe2e4, ecke=.02, seg=2)
    # ---- Fahrgestell, Achsen, Kotflügel
    for s in beide:
        teil(K, kasten(s * .62, .37, -.5, .06, .10, 3.5), 0x8d9398)
        teil(K, rohr([(s * .62, .37, 1.1), (s * .40, .37, 1.55), (s * .06, .42, 2.02)], .042, 6), 0x9aa0a5)
    for z in (-2.0, -1.0, .3, 1.1): teil(K, kasten(0, .385, z, 1.6, .06, .06), 0x8d9398)
    for z in (-.72, .04): teil(K, walze((-.92, .33, z), (.92, .33, z), .035, 8), 0x3a3c40)
    kot = lambda r: bogen(.04, .33, r, 5, 90, 7) + bogen(-.72, .33, r, 90, 175, 7)
    for s in beide:
        teil(K, prisma_x(kot(.415) + kot(.385)[::-1], s * .865, s * 1.12), 0x2a2c30, ecke=.010, seg=1, winkel=50, still=True)
        teil(K, prisma_x([(-1.10, .35), (.42, .35)] + kot(.39), s * .866, s * .878), 0x1d1e20, still=True)
    # ---- Deichsel mit Kupplung, Bugrad und Handbremse
    teil(K, walze((0, .42, 1.95), (0, .44, 2.18), .04, 10), 0x8d9398)
    teil(K, kasten(0, .47, 2.24, .09, .09, .15), 0x3a3c40, ecke=.025, seg=2); teil(K, rohr([(0, .51, 2.20), (0, .60, 2.14), (0, .62, 2.05)], .013, 6), ROT)
    teil(K, rohr([(-.07, .45, 1.95), (-.08, .62, 1.90), (-.08, .80, 1.84)], .014, 6), 0x3a3c40); teil(K, rohr([(-.08, .80, 1.84), (-.08, .87, 1.82)], .02, 6), 0x17181a)
    teil(K, walze((.20, .30, 1.80), (.20, .85, 1.80), .025, 10), SILBER); teil(K, rohr([(.20, .85, 1.80), (.20, .88, 1.80), (.29, .88, 1.80), (.29, .93, 1.80)], .010, 5), 0x3a3c40)
    teil(K, walze((.165, .22, 1.80), (.235, .22, 1.80), .085, 14), 0x232427); teil(K, kasten(.20, .37, 1.80, .13, .05, .05), 0x8d9398)
    # ---- Lampen
    teil(K, kasten(0, .33, -2.29, 1.70, .13, .06), 0x2a2c30, ecke=.015, seg=2)
    for s in beide:
        for x, f, b in ((.74, ROT, .10), (.64, ORANGE, .08), (.565, ROT, .05)): teil(K, kasten(s * x, .335, -2.325, b, .085, .025), f, ecke=.008, seg=2)
        teil(K, prisma_z([(s * .36, .285), (s * .48, .285), (s * .42, .385)], -2.33, -2.31), 0xe0261f)
        teil(K, kasten(s * .80, 2.58, -2.325, .05, .035, .02), ROT)
        teil(K, kasten(s * .62, .70, 1.585, .09, .05, .03), 0xf5f2e6, biege=biege)
        teil(K, kasten(s * .955, .74, .22, .10, .035, .035), 0x232427); teil(K, kasten(s * .985, .74, .235, .035, .03, .02), 0xf5f2e6)
    schild(K, .335, -2.33, 180)
    # ---- innen: Matten, Polster, Trennwand, Stangen, Heunetz (eigenes Teil: von weitem malt das Spiel es nicht)
    K = 'innen'
    for z in streifen(-2.15, 1.2, .1675): teil(K, kasten(0, .476, z, 1.62, .008, .02), 0x1d1e20)
    for s in beide:
        teil(K, prisma_z(rund(rechteck(s * .80 - .035, 1.17, s * .80 + .035, 1.33), .03, 3), -2.1, .55), 0x6e3d28, ecke=.008, seg=1, gitter={'z': streifen(-1.7, .3, .4)})
    tx = -.50                    # Trennwand: zur Seite geschwenkt, damit ein einzelnes Pferd breit stehen kann
    teil(K, rohr([(tx, .55, .62), (tx, 1.86, .62), (tx, 1.93, .50), (tx, 1.80, -.4), (tx, 1.62, -1.55), (tx, 1.5, -1.66), (tx, .55, -1.66)], .024, 8), SILBER)
    pol = rund([(-1.60, 1.02), (.56, 1.02), (.56, 1.86), (.46, 1.88), (-1.52, 1.58), (-1.60, 1.5)], .05, 3)
    teil(K, prisma_x(pol, tx - .045, tx + .045), 0x7a4630, ecke=.03, seg=3, gitter={'z': [-1.25, -.9, -.55, -.2, .15]})
    for z in (-1.07, -.52, .02): teil(K, rohr([(tx + s * .048, y, z) for s, y in ((1, 1.05), (1, 1.62 + (z + 1.07) * .15))], .006, 4), 0x4d2a1c)
    teil(K, kasten(tx, .78, -.52, .015, .50, 2.1), 0x26272a)
    def stange(g, x0, x1, y, z):
        teil(g, walze((x0, y, z), (x1, y, z), .022, 8), SILBER); teil(g, walze((x0 + .10, y, z), (x1 - .10, y, z), .055, 12), 0x7a4630)
    stange(K, tx, .82, 1.40, .66); stange(K, -.82, tx, 1.40, .66); stange('stange', tx, .82, 1.36, -1.80)      # die hintere kommt erst dran, wenn das Pferd drin steht
    random.seed(4)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    for v in bm.verts: v.co = Vector((v.co.x * .15, v.co.y * .17, v.co.z * .24)) * (1 + random.uniform(-.10, .10))
    teil(K, setze(bm, .60, 1.55, 1.02), 0xb9a350, glatt=60)
    for w in range(0, 180, 30):      # die Maschen vom Heunetz
        pts = [(math.sin(a) * .163 * math.cos(math.radians(w)), math.cos(a) * .255, math.sin(a) * .183 * math.sin(math.radians(w))) for a in [2 * math.pi * k / 16 for k in range(16)]]
        teil(K, setze(rohr(pts, .005, 4, zu=True), .60, 1.55, 1.02), 0x2f6b46)
    for h in (-.12, 0, .12):
        r = math.sqrt(1 - (h / .25) ** 2)
        teil(K, setze(rohr([(math.cos(a) * .163 * r, h, math.sin(a) * .183 * r) for a in [2 * math.pi * k / 16 for k in range(16)]], .005, 4, zu=True), .60, 1.55, 1.02), 0x2f6b46)
    teil(K, rohr([(.60, 1.79, 1.02), (.62, 1.95, 1.02), (.66, 2.28, 1.02)], .009, 5), 0x2f6b46)
    teil(K, kasten(0, 2.60, -.6, .30, .03, .12), 0xfff4d2, ecke=.01, seg=1)     # Lampe an der Decke
    for i in range(80):          # Stroh auf dem Boden
        x, z, w = random.uniform(-.44, .78), random.uniform(-2.1, 1.0), random.uniform(0, 180)
        teil(K, kasten(x, .485 + random.random() * .012, z, .012, .004, random.uniform(.10, .2), (random.uniform(-4, 4), w, 0)), random.choice((0xd9bc62, 0xc9a84c, 0xe6cd7c)))
    # ---- Rampe: liegt hier flach nach hinten, Drehkante bei (0, 0.45, -2.3)
    L = 1.40; R = 'rampe'
    def r(bm): return setze(bm, 0, .45, -2.3)
    teil(R, r(kasten(0, -.005, -L / 2, 1.60, .05, L)), lambda m, n: (0x2a2b2d if n[1] > .7 else WAND, 'matt'), ecke=.008, seg=1, gitter={'x': [-.4, 0, .4], 'z': [-2.65, -3.0, -3.35]})
    for s in beide:
        teil(R, r(kasten(s * .776, 0, -L / 2, .05, .075, L)), ALU, ecke=.012, seg=2)
        teil(R, r(kasten(s * .765, -.045, -L + .13, .07, .035, .13)), 0x2a2c30, ecke=.012, seg=2)          # Verschluss
    teil(R, r(kasten(0, 0, -L + .02, 1.60, .07, .05)), ALU, ecke=.012, seg=2)
    for i in range(8): teil(R, r(kasten(0, .028, -.13 - i * .158, 1.46, .022, .035)), 0x3a3c40, ecke=.008, seg=1)
    for z in (-.35, -.70, -1.05): teil(R, r(kasten(0, -.032, z, 1.48, .008, .012)), 0xb4b9be)
    teil(R, r(kasten(0, -.034, -1.17, 1.48, .012, .11)), WEISS, 'lack')
    huf = bogen(0, -.62, .19, -55, 235, 16) + bogen(0, -.62, .13, 235, -55, 16)
    teil(R, r(prisma_y([(x, 2 * -.62 - z) for x, z in huf][::-1], -.040, -.028)), WEISS, 'lack')
    # ---- Klappe darüber: hängt an der Drehkante bei (0, 2.53, -2.3) nach unten
    Kp = 'klappe'
    loch = rund(rechteck(-.60, 1.96, .60, 2.40), .06, 4)
    teil(Kp, schneide(prisma_z(rund([(-.80, 1.853), (.80, 1.853), (.79, 2.527), (-.79, 2.527)], .02, 2), -2.32, -2.28), prisma_z(loch, -2.5, -2.1)), WEISS, 'lack', ecke=.007, seg=1, gitter={'x': [-.4, 0, .4], 'y': [2.18]})
    teil(Kp, prisma_z(loch, -2.303, -2.297), 0xa8bcc2, 'glas')
    teil(Kp, rohr([(x, y, -2.32) for x, y in loch], .013, 5, zu=True), 0x232427, still=True)
    for s in beide: teil(Kp, kasten(s * .70, 1.91, -2.335, .05, .06, .03), 0x2a2c30, ecke=.01, seg=2)
    rad('rad', .33, .19, 'anh')
    return {'koerper': (0, 0, 0), 'innen': (0, 0, 0), 'stange': (0, 0, 0), 'rampe': (0, .45, -2.3), 'klappe': (0, 2.53, -2.3), 'rad': (0, 0, 0)}


from werkzeug import _form as _form2
gruppen = auto() if was == 'auto' else anhaenger()
O = {g: fuege(g, u) for g, u in gruppen.items()}
fest = [o for g, o in O.items() if g not in ('rad', 'lenkrad')]
if was == 'anhaenger':       # für die Schatten steht die Rampe zu
    ram = O['rampe']; u = P(0, .45, -2.3); D = Matrix.Translation(u) @ Matrix.Rotation(math.radians(90), 4, P(1, 0, 0)) @ Matrix.Translation(-u)
    ram.data.transform(D)
schatten(fest, fest)
if was == 'anhaenger': ram.data.transform(D.inverted())
for g in ('rad', 'lenkrad'):
    if g in O: schatten([O[g]], [O[g]], boden=False, weit=.2, staerke=.6)
speichere(aus, list(O.values()))
