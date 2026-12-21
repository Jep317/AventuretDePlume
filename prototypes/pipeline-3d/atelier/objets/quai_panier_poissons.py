# Décor du quai : un panier d'osier plein de poissons. Origine au sol, au centre.
import numpy as np

from fabrique.base import Bo, Cy, E, T, V, Ry, Rz
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('quai_panier_poissons', 'Panier de poissons', image=256, mode='assemble', lisse=False)
    K = o.couleurs(osier='#C8A060', brin='#9A7440', bord='#8A6436', poisson='#9FB4C2', dos='#5E7F98', ventre='#E3EAEE', oeil='#1E2228', rouge='#D9735A')

    def osier(P):
        a = np.arctan2(P[:, 2], P[:, 0])
        col = np.tile(K['osier'], (len(P), 1))
        rang = np.floor(P[:, 1] / 0.02)
        col[(((a / (2 * np.pi) * 18) + rang * 0.5) % 1) < 0.18] = K['brin']
        col[(P[:, 1] / 0.02) % 1 < 0.12] = K['brin']
        return col
    o.forme(Cy('panier', None, V(0, 0, 0), V(0, 0.12, 0), 0.1, 0.13, paint=osier, cotes=18))
    o.forme(T('bord', None, V(0, 0.12, 0), 0.13, 0.01, couleur=K['bord'], maille=0.5))
    for i, s in enumerate((-1, 1)):
        o.forme(T(f'anse{i}', None, V(s * 0.135, 0.11, 0), 0.025, 0.006, R=Rz(np.pi / 2) @ Ry(0), couleur=K['bord'], maille=0.4))

    # Des poissons couchés, en tas, la queue qui dépasse.
    for i, (x, z, a, y, c) in enumerate(((-0.04, -0.02, 0.3, 0.125, 'poisson'), (0.04, 0.03, -0.5, 0.13, 'dos'), (0.0, -0.05, 1.4, 0.14, 'poisson'),
                                          (-0.03, 0.05, 2.2, 0.135, 'rouge'), (0.05, -0.04, 0.9, 0.145, 'dos'))):
        R = Ry(a)
        o.forme(E(f'poisson{i}', None, V(x, y, z), V(0.065, 0.02, 0.028), R=R, couleur=K[c], maille=0.45))
        q = V(x, y, z) + R @ V(-0.075, 0, 0)
        o.forme(Bo(f'queue{i}', None, q, V(0.016, 0.004, 0.022), R=R, couleur=K[c]))
        e = V(x, y, z) + R @ V(0.045, 0.012, 0.0)
        o.forme(E(f'oeil{i}', None, e, V(0.006, 0.006, 0.006), couleur=K['oeil'], maille=0.3))
    return o
