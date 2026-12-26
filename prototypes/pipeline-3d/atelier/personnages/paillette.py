# Paillette, la petite licorne du vestiaire (src/components/Unicorn.tsx), en 3D : blanche, corne dorée torsadée,
# crinière et queue arc-en-ciel pastel, museau rose, cils, sabots lilas.
import math

import numpy as np

from fabrique.base import SIDES, C, E, V, Yu, Zf, euler
from personnages.mascotte import VISIBLE, bras, chaussons, finir, gabarit, museau, tete, ventre_clair, yeux

ARC = ['rose', 'lilas', 'ciel', 'pomme', 'soleil']


def decrire(vrai=True, jeu=None):
    g = gabarit('paillette', 'Paillette', vrai, jeu, body='#F7F2FB', dark='#E3D6F2', snout='#F9DDE8', nostril='#D98CA8', hoof='#B79CF0', inner='#F4A6B8', ventre='#FFFFFF', cil='#2B2B3A', or_='#F7C948', orDeep='#E3AE2B',
                rose='#F28AB2', lilas='#B79CF0', ciel='#8FD3F4', pomme='#A4D66E', soleil='#F7D038',
                blanc='#FFFDF6', iris='#7B5CC4', irisLight='#A88BE8', pupil='#24173F', cheek='#F9B5C8', bouche='#8A3B2A')
    p, K, on = g.p, g.K, g.on
    ventre_clair(g, lambda P: np.tile(K['body'], (len(P), 1)), K['ventre'], largeur=0.15, haut=0.2, y=0.0)

    def robe(sh, d):
        def f(P):
            t = np.clip(((P - sh) @ d) / g.long, 0, 1)[:, None]
            return K['body'] + (K['dark'] - K['body']) * t
        return f
    bras(g, K['body'], K['dark'], bout=K['hoof'], paint=robe)
    chaussons(g, K['body'], K['hoof'], r=(0.054, 0.032, 0.066), z=0.022)
    tete(g, K['body'], K['body'], K['lilas'], K['cheek'])
    for nom, s in SIDES:
        R = euler(-0.05, 0, -s * 0.3)
        ax, base = R @ Yu, on(s * 0.78, 0.88, 0.92)
        p.os('ear' + nom, base - ax * 0.02, base + ax * 0.1, 'head')
        p.forme(C('oreille' + nom, 'ear' + nom, base, base + ax * 0.115, 0.05, 0.008, plat=0.45, face=R @ Zf, couleur=K['dark'], proxy='corps', partie='head'), 'tete')
        c = base + R @ V(0, 0.008, 0.017)
        p.forme(C('oreilleRose' + nom, 'ear' + nom, c, c + ax * 0.06, 0.029, 0.005, plat=0.4, face=R @ Zf, couleur=K['inner']), 'tete')
    # La corne : un cône doré, ses torsades plus sombres.
    p.morceau('cornes', tris=900, planche=0)
    h = on(0, 1.12, 0.97)
    axe = euler(0.22, 0, 0) @ Yu

    def torsade(P):
        q = P - h
        a = np.arctan2(q[:, 0], q[:, 2]) / (2 * math.pi)
        return np.where((((q @ axe) / 0.042 + a) % 1.0 < 0.24)[:, None], K['orDeep'], K['or_'])
    p.forme(C('corne', 'head', h, h + axe * 0.175, 0.034, 0.005, paint=torsade, proxy='corps', partie='head'), 'cornes')
    # La crinière : des mèches qui suivent la tête, du sommet vers SA droite et la nuque, une couleur chacune.
    p.morceau('criniere', tris=5200, planche=0, plusieurs=True)
    for i, k in enumerate(ARC):
        fin = -1.2 - 0.44 * i
        pts = [on(-0.5 - 0.55 * i, 1.22, 1.0), on(-0.85 - 0.5 * i, 0.85, 1.03), on(fin, 0.4, 1.05), on(fin - 0.06, -0.02, 1.06), on(fin + 0.04, -0.34, 1.07)]
        for j, (ra, rb) in enumerate([(0.026, 0.036), (0.036, 0.04), (0.04, 0.034), (0.034, 0.012)]):
            p.forme(C(f'meche{i}{j}', 'head', pts[j], pts[j + 1], ra, rb, couleur=K[k]), 'criniere')
    for i, (k, x) in enumerate([('rose', -0.05), ('lilas', -0.018)]):      # la frange, à côté de la corne
        a = on(x * 4 - 0.1, 1.15, 1.0)
        p.forme(C(f'frange{i}', 'head', a, on(x * 6 - 0.12, 0.8, 1.06), 0.026, 0.011, couleur=K[k]), 'criniere')
    # La queue : trois mèches en arc.
    T0 = g.HIPS + V(0, -0.02, -0.17)
    p.os('tail', T0, T0 + V(0.12, -0.03, -0.1), 'hips')
    for i, k in enumerate(ARC[:3]):
        o = V(0.012 * i, -0.036 * i, 0)
        pts = [T0 + o * 0.5, T0 + o + V(0.08, 0.02, -0.085), T0 + o + V(0.17, 0.0, -0.11), T0 + o + V(0.225, 0.055, -0.1)]
        for j, (ra, rb) in enumerate([(0.03, 0.036), (0.036, 0.032), (0.032, 0.01)]):
            p.forme(C(f'queue{i}{j}', 'tail', pts[j], pts[j + 1], ra, rb, couleur=K[k], proxy='corps', partie='hips'), 'criniere')
    yeux(g, sourcil=K['lilas'], paupiere=K['dark'], joue=K['body'], tour=K['lilas'])
    p.morceau('cils', tris=300, mode='assemble', planche=1, lisse=False, plusieurs=True)
    for nom, s in SIDES:
        for j, a in enumerate((0.5, 0.85)):
            d = V(s * math.cos(a), math.sin(a), 0)
            c = g.oeil_c[nom] + g.oeil_r[nom] @ (d * (VISIBLE + 0.006) + V(0, 0, 0.022))
            p.forme(C(f'cil{j}{nom}', 'head', c, c + g.oeil_r[nom] @ (d * 0.026), 0.0055, 0.0025, couleur=K['cil']), 'cils')
    museau(g, K['snout'], K['bouche'], r=(0.09, 0.054, 0.07), narine=K['nostril'])
    p.parole['rythme'] = 1.05
    finir(g)
    p.aisance['etirer_haut'] = 0.75                               # plus haut, l'avant-bras touche la crinière
    return p
