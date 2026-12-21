# Un tronc de bois flotté, blanchi par la mer, échoué sur le sable de la plage est (lot RP). Origine au sol.
import numpy as np

from fabrique.base import C, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('plage_bois_flotte', 'Bois flotté', image=128, mode='assemble', lisse=False)
    K = o.couleurs(bois='#C9BFAE', fonce='#9A8F7E')

    def bois(P):
        col = np.tile(K['bois'], (len(P), 1))
        col[np.sin(P[:, 0] * 70 + np.sin(P[:, 2] * 40) * 2) > 0.7] = K['fonce']
        return col
    o.forme(C('tronc', None, V(-0.55, 0.07, 0.0), V(0.55, 0.06, 0.08), 0.075, 0.055, paint=bois, maille=0.5))
    o.forme(C('branche0', None, V(0.1, 0.09, 0.03), V(0.32, 0.2, -0.16), 0.03, 0.018, paint=bois, maille=0.4))
    o.forme(C('branche1', None, V(-0.3, 0.08, 0.0), V(-0.45, 0.14, 0.2), 0.025, 0.015, paint=bois, maille=0.4))
    o.forme(C('souche', None, V(-0.58, 0.07, 0.0), V(-0.66, 0.16, -0.05), 0.09, 0.05, paint=bois, maille=0.4))
    return o
