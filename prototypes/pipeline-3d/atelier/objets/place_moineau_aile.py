# Place vivante : une aile de moineau (deux par moineau, accrochées aux épaules). Origine à l'épaule ; l'aile
# s'étend vers +z (la page tourne celle de droite d'un demi-tour), plumes du bout plus sombres. Repliée le
# long du dos au sol, ouverte et battante en vol.
import numpy as np

from fabrique.base import E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_moineau_aile', 'Aile de moineau', image=64, mode='assemble', lisse=True)
    K = o.couleurs(aile='#7A5634', bout='#4A3220', barre='#E8D9C0')

    def plumes(P):
        col = np.tile(K['aile'], (len(P), 1))
        col[P[:, 2] > 0.07] = K['bout']
        col[np.abs(P[:, 2] - 0.045) < 0.006] = K['barre']
        return col
    o.forme(E('aile', None, V(0.0, 0.0, 0.05), V(0.04, 0.007, 0.055), paint=plumes, maille=0.4))
    return o
