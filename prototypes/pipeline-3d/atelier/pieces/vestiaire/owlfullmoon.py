# La pleine lune : un grand disque bombé à cratères qui flotte derrière l'épaule gauche, trois étoiles de l'autre côté.
import numpy as np

from fabrique.base import E, V, bruit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, OR, etoile_relief, nuance, vers

COULEURS = ['jaune', 'argent', 'blanc', 'ciel']


def decrire(p, c):
    a = Piece('owlfullmoon', p, 'dos', 'Pleine lune', image=512, tris=3000, voxel=0.004, plusieurs=True)
    t = p.info['ancres']['tete']
    r = 0.19
    z = t['centre'][2] - t['rayons'][2] - 0.1                      # assez loin pour que la tête tourne et se renverse
    m = V(0.2, t['centre'][1] + 0.13, z)
    F = vers(V(0, 0, 1))
    crateres = [(0.45, 0.32, 0.2), (0.58, -0.35, 0.14), (0.2, -0.7, 0.12), (-0.1, 0.62, 0.13), (-0.55, 0.1, 0.17), (0.02, 0.02, 0.1)]

    def sol(P):
        q = (P - m) / r
        col = np.clip(nuance(c, 0) * (0.95 + 0.1 * bruit(P, 0.05))[:, None], 0, 1)
        for x, y, k in crateres:
            d = np.hypot(q[:, 0] - x, q[:, 1] - y)
            col[d < k] = nuance(c, -0.14)
            col[(d < k) & (d > 0.84 * k)] = nuance(c, -0.24)
        return col
    a.forme(E('lune', 'chest', m, V(r, r, 0.05), paint=sol, couleur=c, proxy='corps', partie='chest'))
    for i, (x, y, k, teinte) in enumerate(((-0.29, 0.2, 0.042, OR), (-0.34, 0.04, 0.026, BLANC), (-0.22, 0.31, 0.026, OR))):
        etoile_relief(a, f'etoile{i}_', 'chest', V(x, t['centre'][1] + y, z), F, k, couleur=teinte)
    return a
