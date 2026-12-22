# Le bonnet à pompon : une calotte tricotée à côtes, un revers clair, un pompon blanc.
import numpy as np

from fabrique.base import E, T, V, bruit, tricot_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, assise, coucher, nuance

COULEURS = ['rouge', 'vert', 'jaune', 'bleu', 'rose']


def decrire(p, c):
    a = Piece('beanie', p, 'tete', 'Bonnet à pompon', image=512, tris=3600)
    base, r, R = assise(p, 0.72)
    ry = p.info['ancres']['tete']['rayons'][1]

    def cotes(couleur, n, force):
        def f(P):
            q = (P - base) @ R
            k = 1 + force * np.cos(np.arctan2(q[:, 0], q[:, 2]) * n)
            return tricot_sur(np.clip(couleur * k[:, None], 0, 1), P, pas=0.011, force=0.13)
        return f

    def laine(P):
        return np.clip(BLANC * (0.86 + 0.22 * bruit(P, 0.007))[:, None], 0, 1)
    a.forme(E('calotte', 'head', base + R @ V(0, 0.02 * ry, 0), V(1.0 * r, 0.8 * ry, 1.0 * r), R=R, paint=cotes(nuance(c, 0), 26, 0.09), couleur=c, proxy='corps', partie='head'))
    for i, (y, m) in enumerate([(-0.02, 0.15), (0.13, 0.14)]):
        a.forme(T(f'revers{i}', 'head', base + R @ V(0, y * ry, 0), 0.985 * r, m * r, R=R, paint=cotes(nuance(c, 0.45), 40, 0.07), couleur=nuance(c, 0.45)))
    haut = base + R @ V(0, 0.9 * ry, 0)
    a.forme(E('pompon', 'head', haut, V(0.31, 0.29, 0.31) * r, paint=laine, couleur=BLANC))
    coucher(a, p, 0.8)
    return a
