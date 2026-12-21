# La corbeille à papier en osier, au pied du bureau, et ses boules de papier froissé.
# Origine au sol, au milieu.
import math

import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet
from objets._poste import grossir


def decrire():
    o = Objet('poste_corbeille', 'Corbeille à papier', image=256, mode='assemble', lisse=True)
    K = o.couleurs(osier='#C9A06A', tresse='#9E7046', papier='#FBF6E8', ombre='#E3D9C2')

    def osier(P):
        col = np.tile(K['osier'], (len(P), 1))
        a = np.arctan2(P[:, 0], P[:, 2])
        col[((a / (2 * math.pi) * 24 + np.floor(P[:, 1] / 0.025) * 0.5) % 1) < 0.25] = K['tresse']
        return col
    o.forme(C('panier', None, V(0, 0.07, 0), V(0, 0.17, 0), 0.075, 0.095, paint=osier, proxy='meuble', partie='meuble'))
    for i, (x, z, r) in enumerate(((0.02, 0.01, 0.04), (-0.04, -0.02, 0.035), (0.05, -0.05, 0.03))):
        o.forme(E(f'boule{i}', None, V(x, 0.26 + i * 0.01, z), V(r, r * 0.9, r), couleur=K['papier'] if i != 1 else K['ombre']))
    o.forme(E('par_terre', None, V(0.17, 0.028, 0.08), V(0.03, 0.027, 0.03), couleur=K['papier']))
    grossir(o)
    return o
