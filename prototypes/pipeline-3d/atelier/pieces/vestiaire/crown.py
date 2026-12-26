# La couronne : un bandeau ouvert, huit pointes à perle blanche, des pierres rouges, bleues et vertes.
import numpy as np

from fabrique.base import C, E, T, V, hexa
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, assise, coucher, nuance, vers

COULEURS = ['dore', 'argent', 'rose', 'ciel']


def decrire(p, c):
    a = Piece('crown', p, 'tete', 'Couronne', image=256, tris=4200)
    base, r, R = assise(p, 0.6, recul=-0.04, penche=-0.08)
    metal, bord = nuance(c, 0), nuance(c, -0.2)
    pierres = [hexa('#2E86DE'), hexa('#E8505B'), hexa('#2FA36B'), hexa('#E8505B')]
    n, h = 8, 0.62 * r

    def pt(t, y, k=1.0):
        return base + R @ V(np.sin(t) * k * r * (1 + 0.16 * y / h), y, np.cos(t) * k * r * (1 + 0.16 * y / h))   # un peu évasée
    m = 24
    for i in range(m):                                             # le bandeau
        t0, t1 = 2 * np.pi * i / m, 2 * np.pi * (i + 1) / m
        for j, y in enumerate((0.1, 0.24, 0.38)):
            a.forme(C(f'bandeau{i}_{j}', 'head', pt(t0, y * h), pt(t1, y * h), 0.09 * r, couleur=metal))
    a.forme(T('bas', 'head', base + R @ V(0, 0.02 * h, 0), 1.0 * r, 0.1 * r, R=R, couleur=bord, proxy='corps', partie='head'))
    for i in range(n):
        t = 2 * np.pi * i / n
        d = R @ V(np.sin(t), 0, np.cos(t))
        grand = 1.18 if i % 2 == 0 else 0.95
        a.forme(C(f'pointe{i}', 'head', pt(t, 0.4 * h), pt(t, grand * h), 0.3 * r, 0.05 * r, plat=0.3, face=d, couleur=metal))
        a.forme(E(f'perle{i}', 'head', pt(t, (grand + 0.08) * h), V(1, 1, 1) * 0.085 * r, couleur=BLANC))
        a.forme(E(f'pierre{i}', 'head', pt(t, 0.3 * h) + d * 0.085 * r, V(0.12, 0.12, 0.06) * r, R=vers(d, R[:, 1]), couleur=pierres[i % 4]))
    coucher(a, p, 0.75)
    return a
