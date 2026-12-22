# Le chapeau haut-de-forme : un tuyau un peu évasé, un bord aux côtés relevés, un ruban doré.
import numpy as np

from fabrique.base import Cy, T, V, trame_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, assise, bord_large, coucher, nuance

COULEURS = ['noir', 'violet', 'rouge', 'vert']


def decrire(p, c):
    a = Piece('tophat', p, 'tete', 'Chapeau haut-de-forme', image=512, tris=4200)
    base, r, R = assise(p, 0.58, penche=-0.14)
    h = 1.55 * r
    fond = nuance(c, 0.03)
    en = lambda y: base + R @ V(0, y, 0)

    def soie(P):
        q = (P - base) @ R
        col = trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.0028, force=0.05)
        col[(q[:, 1] > 0.12 * h) & (q[:, 1] < 0.34 * h)] = OR       # le ruban
        return col
    a.forme(Cy('tuyau', 'head', en(-0.06 * r), en(h), 0.97 * r, 1.1 * r, paint=soie, couleur=c, proxy='corps', partie='head'))
    a.forme(T('dessus', 'head', en(h - 0.03 * r), 1.06 * r, 0.06 * r, R=R, couleur=fond))
    bord_large(a, base, R, 0.9 * r, 1.68 * r, lambda t: 0.3 * r * np.sin(t) ** 2, 0.045 * r, nuance(c, -0.2), k=0.95)
    coucher(a, p, 1.0)
    return a
