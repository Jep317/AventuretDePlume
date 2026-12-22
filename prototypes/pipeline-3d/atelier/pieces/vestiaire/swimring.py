# La bouée : un gros boudin rayé de blanc autour du ventre, un reflet, une valve.
import numpy as np

from fabrique.base import C, V
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, anneau, nuance

COULEURS = ['rouge', 'jaune', 'rose', 'vert']


def decrire(p, c):
    a = Piece('swimring', p, 'corps', 'Bouée', image=512, tris=3600, voxel=0.0045)
    g = p.part(p.info['ancres']['tronc']['formes'][0])                 # le ventre
    m = 0.036                                                        # la grosseur du boudin
    y = p.info['ancres']['tronc']['bas'] + 0.045
    h = (1 - ((y - g.c[1]) / g.r[1]) ** 2) ** 0.5
    fond, clair = nuance(c, 0), nuance(c, 0.6)
    rx, rz = g.r[0] * h + 0.62 * m, g.r[2] * h + 0.62 * m

    def plastique(P):
        t = np.arctan2(P[:, 0] / rx, (P[:, 2] - g.c[2]) / rz)
        col = np.tile(fond, (len(P), 1))
        b = ((t / (2 * np.pi) * 8 + 0.5) % 1.0)
        blanc = np.abs(b - 0.5) < 0.2
        col[blanc] = BLANC
        col[np.abs(np.abs(b - 0.5) - 0.2) < 0.008] = nuance(c, -0.2)
        # un long reflet sur l'épaule du boudin
        d = np.hypot(P[:, 0] / rx, (P[:, 2] - g.c[2]) / rz)
        ref = (np.abs(np.arctan2(P[:, 1] - y, (d - 1) * rx) - 1.0) < 0.13) & (((t * 3 / np.pi) % 1.0) < 0.62)
        col[ref & ~blanc] = clair
        col[ref & blanc] = 1.0
        return col
    anneau(a, 'boudin', 'hips', V(g.c[0], y, g.c[2]), rx, rz, m, n=48, paint=plastique, couleur=c)
    for q in a.parts():                                              # une bouée ne se plie pas : elle tient au bassin
        q.epouse = False
    v = V((rx + 0.5 * m) * np.sin(0.75), y + 0.8 * m, (rz + 0.5 * m) * np.cos(0.75))
    a.forme(C('valve', 'hips', v, v + V(0.006, 0.016, 0.006), 0.009, 0.0075, couleur=BLANC))
    return a
