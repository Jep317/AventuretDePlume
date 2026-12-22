# La cravate : un col fin, un nœud, une lame à rayures qui s'élargit et finit en pointe sur le ventre.
import numpy as np

from fabrique.base import C, T, V, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance, tombe

COULEURS = ['rouge', 'bleu', 'vert', 'noir', 'jaune']


def decrire(p, c):
    a = Piece('tie', p, 'cou', 'Cravate', image=256, tris=2600, voxel=0.0026, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    a.forme(T('ruban', 'chest', o + V(0, -0.35 * ep, 0), r - 0.1 * ep, 0.26 * ep, couleur=nuance(c, -0.2)))
    fond, raie = nuance(c, 0), nuance(c, 0.45)

    def soie(P):
        col = np.tile(fond, (len(P), 1))
        col[((P[:, 1] - 0.6 * P[:, 0]) / 0.034) % 1.0 < 0.26] = raie
        return trame_sur(col, P, pas=0.0028, force=0.06)
    haut, bas = o[1] - 1.0 * ep, o[1] - 0.25
    S = tombe(p, 0.0215, bas - 0.02, o[1])                             # la place d'un pull ou d'un manteau dessous
    ys = np.concatenate([np.linspace(haut, bas + 0.066, 7), np.linspace(bas + 0.05, bas, 4)])
    larg = lambda y: np.interp(y, (bas, bas + 0.066, haut), (0.007, 0.045, 0.02))
    pts = [S(0, y) for y in ys]
    for i in range(len(ys) - 1):
        n = unit(np.cross(V(1, 0, 0), pts[i + 1] - pts[i]))
        l0, l1 = larg(ys[i]), larg(ys[i + 1])
        a.forme(C(f'lame{i}', 'chest', pts[i], pts[i + 1], l0, l1, plat=0.0062 / max(l0, l1), face=n, paint=soie, couleur=c, epouse=True))
    m = V(0, o[1] - 0.45 * ep, pts[0][2] + 0.004)
    a.forme(C('noeud', 'chest', m + V(0, 0.3 * ep, -0.002), m - V(0, 0.55 * ep, 0), 0.028, 0.02, plat=0.62, face=V(0, 0, 1), couleur=nuance(c, -0.2)))
    return a
