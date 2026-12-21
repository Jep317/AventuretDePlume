# La barre de la remise (lot TQ) : une grosse poutre qu'on pose en travers de la porte, sur ses deux crochets, pour
# qu'elle ne s'ouvre plus dans le vent. Origine au milieu ; la barre va le long de x.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._port import PORTE_L


def decrire():
    o = Objet('port_remise_barre', 'La barre de la remise', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#9A7448', fil='#6E5232')
    l = PORTE_L / 2 + 0.09
    o.forme(Bo('barre', None, V(0, 0, 0), V(l, 0.022, 0.02), paint=lambda P: np.where(((P[:, 0] / 0.05 + P[:, 1] * 9) % 1 < 0.12)[:, None], K['fil'], K['bois'])))
    o.prise('barre', 'paume', rayon=0.022, centre=[0.0, 0.0, 0.0])
    return o
