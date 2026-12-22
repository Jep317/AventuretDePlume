# Le chapeau de cow-boy : une calotte pincée dessus, un ruban sombre, un grand bord relevé sur les côtés.
import numpy as np

from fabrique.base import C, E, T, V, bruit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, assise, bord_large, coucher, nuance

COULEURS = ['marron', 'noir', 'blanc', 'rose']


def decrire(p, c):
    a = Piece('cowboy', p, 'tete', 'Chapeau de cow-boy', image=512, tris=4600)
    base, r, R = assise(p, 0.6, penche=-0.12)
    fond, ruban = nuance(c, 0.02), nuance(c, -0.4)

    def feutre(P):
        q = (P - base) @ R
        col = np.clip(fond * (0.94 + 0.12 * bruit(P, 0.006))[:, None], 0, 1)
        col[(q[:, 1] > 0.12 * r) & (q[:, 1] < 0.4 * r)] = ruban
        return col
    en = lambda x, y, z: base + R @ V(x, y, z)
    a.forme(E('tour', 'head', en(0, 0.1 * r, 0), V(1.02, 0.95, 1.06) * r, R=R, paint=feutre, couleur=c, proxy='corps', partie='head'))
    for s in (1, -1):                                              # deux bosses, un creux entre elles
        a.forme(C(f'bosse{s}', 'head', en(s * 0.4 * r, 0.78 * r, 0.42 * r), en(s * 0.4 * r, 0.95 * r, -0.4 * r), 0.44 * r, 0.42 * r, paint=feutre, couleur=c))
    a.forme(E('boucle', 'head', en(0, 0.26 * r, 1.05 * r), V(0.15, 0.13, 0.06) * r, R=R, couleur=OR))
    bord_large(a, base, R, 0.9 * r, 1.95 * r, lambda t: 0.72 * r * np.sin(t) ** 4 - 0.14 * r * np.cos(t) ** 2, 0.05 * r, nuance(c, -0.12), k=0.92)
    coucher(a, p, 1.0)
    return a
