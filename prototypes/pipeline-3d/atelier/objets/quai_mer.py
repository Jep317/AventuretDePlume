# Décor lointain : la grande mer, au niveau de l'eau du quai (EAU), qui va jusqu'à l'horizon, et sur les
# côtés et devant le quai (elle passe sous lui, caché par son plancher). Un rien plus basse que l'eau
# du quai, qu'elle prolonge. Pour l'ouverture en mer, on la place autour du bateau.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets.quai import BORD, EAU

LX, LZ = 80.0, 60.0


def decrire():
    o = Objet('quai_mer', 'La mer', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(eau='#4E9CC2', vague='#7FBEDB', large='#3F8BB5')

    def mer(P):
        x, z = P[:, 0], P[:, 2] - BORD
        col = np.tile(K['eau'], (len(P), 1))
        col[z < -25] = K['large']
        ride = np.abs(((x * 0.35 + np.sin(z * 0.6) * 0.8) % 1) - 0.5) < 0.04
        col[ride & (((z * 0.45) % 1) < 0.35)] = K['vague']
        return col
    o.forme(Bo('mer', None, V(0, EAU - 0.053, BORD - LZ + 20), V(LX, 0.05, LZ), paint=mer))
    return o
