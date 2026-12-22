# La bâche de toile qui couvre un grand miroir (lot MO, état « couverts » : on les a protégés de la tempête). Une toile
# claire tombée sur le cadre, serrée par une corde. Posée au même endroit que le miroir (même origine, même sens).
from fabrique.base import E, T, V, Rx
from fabrique.matieres import nappe
from fabrique.ouvrage import Objet
from objets._observatoire import MIROIR_PENCHE, MIROIR_R, MIROIR_Y

import numpy as np


def decrire():
    o = Objet('observatoire_bache', 'Bâche', image=256, mode='assemble', lisse=False)
    K = o.couleurs(toile='#CDBF98', pli='#B8A97F', corde='#9C8460')
    R = Rx(-MIROIR_PENCHE)

    def toile(P):
        from fabrique.base import bruit
        b = bruit(P, 0.25)
        return np.where(b[:, None] > 0.55, K['pli'], K['toile'])
    o.forme(E('toile', None, V(0, MIROIR_Y - 0.04, -0.02), V(MIROIR_R + 0.1, MIROIR_R + 0.14, 0.12), R=R, paint=toile, maille=0.5))
    o.forme(E('jupe', None, V(0, MIROIR_Y - 0.42, 0.0), V(MIROIR_R + 0.06, 0.12, 0.14), R=R, paint=toile, maille=0.5))
    o.forme(T('corde', None, V(0, MIROIR_Y - 0.25, 0.02), MIROIR_R + 0.02, 0.012, R=R @ Rx(np.pi / 2), couleur=K['corde'], maille=0.5))
    return o
