# La lampe frontale : une sangle autour du front, sous les aigrettes, un boîtier, une ampoule claire, trois rayons dorés.
import numpy as np

from fabrique.base import C, E, Rx, T, V, hexa
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, bandeau_tete, nuance, vers

COULEURS = ['rouge', 'jaune', 'vert', 'bleu']


def decrire(p, c):
    a = Piece('owlheadlamp', p, 'tete', 'Lampe frontale', image=256, tris=3200)
    haut = 0.8
    bandeau_tete(a, p, 'sangle', haut, 0, 2 * np.pi, 0.017, n=36, couleur=nuance(c, -0.25))
    d = V(0, np.sin(0.45), np.cos(0.45))
    m = p.sur_tete(0, haut, 1.0) + d * 0.024
    F = vers(d)
    for i, (x, y) in enumerate(((-1, -1), (-1, 1), (1, -1), (1, 1))):      # le boîtier : un carré aux coins ronds
        a.forme(E(f'coin{i}', 'head', m + F @ V(0.017 * x, 0.012 * y, 0), V(0.026, 0.024, 0.022), R=F, couleur=c))
    a.forme(E('boitier', 'head', m, V(0.043, 0.036, 0.024), R=F, couleur=c, proxy='corps', partie='head'))
    a.forme(T('cercle', 'head', m + d * 0.021, 0.026, 0.007, R=F @ Rx(np.pi / 2), couleur=OR))
    a.forme(E('ampoule', 'head', m + d * 0.018, V(0.025, 0.025, 0.016), R=F, couleur=hexa('#FFF6C8')))
    for i, t in enumerate((-0.6, 0, 0.6)):
        u = F @ V(np.sin(t), np.cos(t), 0)
        a.forme(C(f'rayon{i}', 'head', m + u * 0.03, m + u * 0.085, 0.0065, couleur=OR))
    return a
