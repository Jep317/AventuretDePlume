# La casquette : une calotte à coutures, une longue visière devant, une étoile, un bouton.
import numpy as np

from fabrique.base import E, T, V, Rx, piqure, trame_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, assise, coucher, etoile, nuance

COULEURS = ['bleu', 'rouge', 'vert', 'orange', 'noir']


def decrire(p, c):
    a = Piece('cap', p, 'tete', 'Casquette', image=512, tris=3200)
    base, r, R = assise(p, 0.68, penche=-0.14)
    ry = p.info['ancres']['tete']['rayons'][1]
    fond, sombre = nuance(c, 0), nuance(c, -0.25)
    devant = base + R @ V(0, 0.34 * ry, 0.9 * r)
    S = R @ Rx(-0.45)

    def toile(P):
        q = (P - base) @ R
        col = trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.003, force=0.06)
        az = np.arctan2(q[:, 0], q[:, 2])
        d = np.abs((az / (np.pi / 3) + 0.5) % 1.0 - 0.5) * (np.pi / 3) * np.hypot(q[:, 0], q[:, 2])   # six panneaux
        col[d < 0.0016] = nuance(c, -0.2)
        col[piqure(d - 0.005, q[:, 1], 0.0009)] = nuance(c, 0.35)
        col[etoile(P, devant, S, 0.045, fond=0.06) & (q[:, 2] > 0)] = BLANC
        return col
    a.forme(E('calotte', 'head', base, V(1.0 * r, 0.78 * ry, 1.02 * r), R=R, paint=toile, couleur=c, proxy='corps', partie='head'))
    a.forme(T('bord', 'head', base + R @ V(0, 0.02 * ry, 0), 0.98 * r, 0.05 * r, R=R, couleur=sombre))
    VR = R @ Rx(0.3)
    a.forme(E('visiere', 'head', base + R @ V(0, -0.02 * ry, 1.1 * r), V(0.86 * r, 0.06 * ry, 0.85 * r), R=VR, couleur=sombre))
    a.forme(E('bouton', 'head', base + R @ V(0, 0.79 * ry, 0), V(0.11, 0.07, 0.11) * r, R=R, couleur=sombre))
    coucher(a, p, 1.0)
    return a
