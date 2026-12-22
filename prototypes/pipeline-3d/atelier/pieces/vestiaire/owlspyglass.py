# La longue-vue : trois tubes qui s'emboîtent devant l'œil gauche, un cerclage doré, une sangle qui la tient à la tête.
import numpy as np

from fabrique.base import C, Cy, E, T, V, bruit, frame_y, hexa, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, bandeau_tete, nuance, vers

COULEURS = ['marron', 'dore', 'marine', 'rouge']


def decrire(p, c):
    a = Piece('owlspyglass', p, 'yeux', 'Longue-vue', image=512, tris=3400)
    y = p.info['ancres']['yeux']
    R0 = 1.12 * y['rayonL']
    n = y['regardL']
    d = unit(n + V(0.12, 0.2, 0))                                  # elle vise un peu plus haut que l'œil
    m = y['sommetL'] + 0.012 * n
    a.forme(T('oeilleton', 'head', m, R0, 0.0125, R=frame_y(n, y['hautL']), couleur=OR))
    cuir = lambda k: lambda P: np.clip(nuance(c, k) * (0.94 + 0.12 * bruit(P, 0.006))[:, None], 0, 1)
    a.forme(Cy('coupelle', 'head', m, m + 0.03 * d, 0.95 * R0, 0.052, couleur=nuance(c, -0.25)))
    o = m + 0.028 * d
    for i, (long, r) in enumerate(((0.065, 0.05), (0.058, 0.041), (0.05, 0.033))):
        a.forme(Cy(f'tube{i}', 'head', o, o + long * d, r, couleur=c, paint=cuir(-0.15 if i == 1 else 0)))
        o = o + long * d
        a.forme(T(f'bague{i}', 'head', o - 0.004 * d, r - 0.002, 0.0065, R=frame_y(d, V(0, 1, 0)), couleur=OR))
    a.forme(E('lentille', 'head', o, V(0.03, 0.03, 0.008), R=vers(d), couleur=hexa('#BFE6F2')))
    haut = np.arcsin((m[1] - p.info['ancres']['tete']['centre'][1]) / p.info['ancres']['tete']['rayons'][1])
    # La sangle part du bord de l'œil, fait le tour, et remonte sur le front : elle ne barre pas l'autre œil.
    tete = p.info['ancres']['tete']['centre']
    pts = []
    for k in np.linspace(0, 1, 41):
        t = 0.72 + (2 * np.pi - 0.42 - 0.72) * k
        q = p.sur_tete(t, haut + (0.8 - haut) * np.clip((k - 0.35) / 0.45, 0, 1) ** 1.5, 1.0)
        pts.append(q + unit(q - tete) * 0.006)
    pts += [p.sur_tete(t, g, 1.0) * 1.0 + unit(p.sur_tete(t, g, 1.0) - tete) * 0.008 for t, g in ((-0.2, 0.82), (0.02, 0.8), (0.2, 0.72))] + [m + unit(y['hautL'] - 0.25 * V(1, 0, 0)) * R0]
    for i in range(len(pts) - 1):
        a.forme(C(f'sangle{i}', 'head', pts[i], pts[i + 1], 0.0125, plat=0.45, face=unit(pts[i] - tete), couleur=nuance('#6B4A2E', 0)))
    return a
