# Les pierres plates devant le barrage (« pierres devant ») : elles s'appuient contre le pied du barrage côté aval
# pour que l'eau qui passe ne creuse pas dessous. Origine : celle du barrage.
import numpy as np

from fabrique.base import E, V, Rx
from fabrique.ouvrage import Objet
from objets._hutte import DESSUS_POUTRE, DEVANT_Z, FOND, RIV, SEUIL


def decrire():
    o = Objet('barrage_rang_pierres', 'Les pierres plates devant le barrage', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#8C8A80', pierre2='#A3A094', pierre3='#7A786E', mousse='#5E7A3C')

    def peint(P):
        col = np.tile(K['pierre'], (len(P), 1))
        col[(np.sin(P[:, 0] * 31) + np.sin(P[:, 2] * 27 + P[:, 1] * 13)) > 1.0] = K['pierre2']
        col[(np.sin(P[:, 0] * 11 + P[:, 1] * 7)) > 0.85] = K['pierre3']
        col[P[:, 1] > SEUIL + 0.12] = K['mousse']
        return col
    rng = np.random.default_rng(17)
    x = -RIV - 0.1
    i = 0
    while x < RIV + 0.1:
        r = rng.uniform(0.16, 0.22)
        # chaque pierre debout, penchée contre le barrage (vers l'amont), le pied dans le lit
        h = (DESSUS_POUTRE - FOND) / 2 + rng.uniform(-0.02, 0.03)
        o.forme(E(f'pierre{i}', None, V(x + r, FOND + h * 0.95, DEVANT_Z + rng.uniform(-0.02, 0.03)), V(r, h, 0.06),
                  R=Rx(-0.28 + rng.uniform(-0.05, 0.05)), paint=peint, maille=0.35))
        x += r * 1.85
        i += 1
    return o
