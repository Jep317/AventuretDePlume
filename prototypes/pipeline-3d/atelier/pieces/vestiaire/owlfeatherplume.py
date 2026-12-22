# Le panache : trois grandes plumes en éventail, piquées devant les aigrettes, tenues par un bouton doré.
import numpy as np

from fabrique.base import C, E, Rz, V
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, nuance, vers

COULEURS = ['rouge', 'vert', 'ciel', 'rose', 'dore']


def decrire(p, c):
    a = Piece('owlfeatherplume', p, 'tete', 'Panache', image=512, tris=2800, voxel=0.0026)
    pied = p.sur_tete(0, 0.95, 1.0) + V(0, 0, 0.012)
    F = vers(V(0, -0.06, 1))
    for i, (t, long, dz) in enumerate(((0.5, 0.18, 0), (-0.5, 0.18, 0), (0, 0.21, 0.013))):
        R = F @ Rz(t)
        o = pied + F @ V(0, 0, dz)
        fond, clair = nuance(c, 0 if i == 2 else -0.12), nuance(c, 0.45)

        def barbes(P, R=R, o=o, long=long, fond=fond, clair=clair):
            q = (P - o) @ R
            k = 0.5 + 0.5 * np.sin((q[:, 1] - 0.8 * np.abs(q[:, 0])) * 700)
            col = np.clip(fond * (0.88 + 0.14 * k)[:, None], 0, 1)
            col[(np.abs(q[:, 0]) < 0.0042) & (q[:, 1] < 0.9 * long)] = clair
            return col
        a.forme(E(f'plume{i}', 'head', o + R @ V(0, 0.54 * long, 0), V(0.033, 0.48 * long, 0.0085), R=R, paint=barbes, couleur=c, **(dict(proxy='corps', partie='head') if i == 2 else {})))
        a.forme(C(f'tige{i}', 'head', o, o + R @ V(0, 0.2 * long, 0), 0.006, couleur=clair))
    a.forme(E('bouton', 'head', pied + V(0, 0.002, 0.012), V(0.026, 0.026, 0.017), R=F, couleur=OR))
    return a
