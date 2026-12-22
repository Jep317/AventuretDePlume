# Les lunettes de nuit : deux gros viseurs ronds aux verres de couleur, un pont, une sangle autour de la tête.
import numpy as np

from fabrique.base import SIDES, Cy, E, C, T, V, frame_y, hexa
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, bandeau_tete, nuance, vers

COULEURS = ['vert', 'ciel', 'violet', 'rose']


def decrire(p, c):
    a = Piece('owlnightgoggles', p, 'yeux', 'Lunettes de nuit', image=512, tris=3600)
    y = p.info['ancres']['yeux']
    sombre = hexa('#3A3D52')
    R0 = 1.16 * y['rayonL']
    dedans = {}
    for nom, s in SIDES:
        n, h = y['regard' + nom], y['haut' + nom]
        F = vers(n, h)
        m = y['sommet' + nom] + 0.012 * n

        def verre(P, m=m, F=F):
            q = (P - m) @ F / R0
            d = np.hypot(q[:, 0], q[:, 1])
            col = np.tile(nuance(c, 0), (len(P), 1))
            col[d < 0.48] = nuance(c, 0.45)
            col[np.hypot(q[:, 0] + 0.27, q[:, 1] - 0.27) < 0.17] = BLANC
            return col
        a.forme(Cy('viseur' + nom, 'head', m - 0.055 * n, m + 0.008 * n, 0.96 * R0, R0, couleur=sombre))
        a.forme(T('bord' + nom, 'head', m + 0.01 * n, 0.88 * R0, 0.013, R=frame_y(n, h), couleur=sombre))
        a.forme(E('verre' + nom, 'head', m + 0.006 * n, V(0.8 * R0, 0.8 * R0, 0.012), R=F, paint=verre, couleur=c))
        dedans[nom] = m - 0.01 * n - s * 0.85 * R0 * F[:, 0]
    a.forme(C('pont', 'head', dedans['L'] + V(0, 0.022, 0), dedans['R'] + V(0, 0.022, 0), 0.014, couleur=sombre))
    haut = np.arcsin((y['sommetL'][1] - p.info['ancres']['tete']['centre'][1]) / p.info['ancres']['tete']['rayons'][1])
    bandeau_tete(a, p, 'sangle', haut, 0.7, 2 * np.pi - 0.7, 0.02, n=34, couleur=sombre)
    return a
