# La toque de cuisinier : un bandeau droit à plis, un gros nuage bouffant au-dessus.
import numpy as np

from fabrique.base import Cy, E, T, V, trame_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import assise, coucher, nuance

COULEURS = ['blanc', 'jaune', 'ciel', 'rose']


def decrire(p, c):
    a = Piece('chef', p, 'tete', 'Toque de cuisinier', image=512, tris=4200)
    base, r, R = assise(p, 0.56, penche=-0.12)
    clair = nuance(c, -0.03)
    en = lambda x, y, z: base + R @ V(x, y, z)

    def toile(P):
        q = (P - base) @ R
        t = np.arctan2(q[:, 0], q[:, 2])
        plis = np.where(q[:, 1] < 0.8 * r, 0.97 + 0.05 * np.cos(t * 22), 0.98 + 0.03 * np.cos(t * 16))
        return trame_sur(np.clip(clair * plis[:, None], 0, 1), P, pas=0.003, force=0.05)
    a.forme(Cy('bandeau', 'head', en(0, -0.06 * r, 0), en(0, 0.85 * r, 0), 0.99 * r, 0.97 * r, paint=toile, couleur=c, proxy='corps', partie='head'))
    a.forme(T('bas', 'head', en(0, 0, 0), 0.97 * r, 0.065 * r, R=R, couleur=nuance(c, -0.08)))
    n = 7
    for i in range(n):
        t = 2 * np.pi * i / n
        a.forme(E(f'bouffant{i}', 'head', en(0.72 * r * np.sin(t), (1.16 + 0.07 * (i % 2)) * r, 0.72 * r * np.cos(t)), V(0.6, 0.48, 0.6) * r, R=R, paint=toile, couleur=c, sig=0.004))
    a.forme(E('dessus', 'head', en(0, 1.42 * r, 0), V(0.82, 0.5, 0.82) * r, R=R, paint=toile, couleur=c, sig=0.004))
    coucher(a, p, 1.0)
    return a
