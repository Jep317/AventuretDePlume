# Le globe terrestre posé sur les casiers : pied, demi-cercle de laiton, boule bleue aux terres vertes
# (pas de nom de pays). Origine sous le pied.
import math

import numpy as np

from fabrique.base import C, E, T, V, Rx, Rz
from fabrique.ouvrage import Objet
from objets._poste import grossir

R0, Y0 = 0.075, 0.13


def decrire():
    o = Objet('poste_globe', 'Globe', image=256, mode='assemble', lisse=True)
    K = o.couleurs(mer='#4A8CC0', terre='#7DBA5A', pied='#5A3B25', laiton='#C9A040')
    o.forme(E('pied', None, V(0, 0.01, 0), V(0.05, 0.01, 0.05), couleur=K['pied']))
    o.forme(C('tige', None, V(0, 0.015, 0), V(0, Y0 - R0 - 0.005, 0), 0.008, couleur=K['laiton']))

    def monde(P):
        q = (P - V(0, Y0, 0)) / R0
        col = np.tile(K['mer'], (len(P), 1))
        terre = np.sin(q[:, 0] * 5 + 1) * np.cos(q[:, 1] * 4) + np.sin(q[:, 2] * 6 - q[:, 1] * 3) > 0.7
        col[terre] = K['terre']
        return col
    o.forme(E('boule', None, V(0, Y0, 0), V(R0, R0, R0), R=Rz(0.4), paint=monde))
    o.forme(T('meridien', None, V(0, Y0, 0), R0 + 0.008, 0.004, R=Rz(0.4) @ Rx(math.pi / 2), couleur=K['laiton']))
    grossir(o)
    return o
