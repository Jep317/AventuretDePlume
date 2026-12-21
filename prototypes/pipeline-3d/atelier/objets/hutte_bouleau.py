# Un bouleau (le bois « trop lourd » du défi des fagots : on doit le voir au bord de l'eau) : tronc blanc
# fin taché de noir, houppier léger, clair et haut. Origine au pied.
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_bouleau', 'Un bouleau', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(blanc='#EDEAE2', noir='#2E2A26', f1='#9CC45A', f2='#B6D46E', f3='#86B24C')

    def ecorce(P):
        col = np.tile(K['blanc'], (len(P), 1))
        col[(np.sin(P[:, 1] * 23) > 0.75) & (np.sin(np.arctan2(P[:, 2], P[:, 0]) * 3 + P[:, 1] * 7) > 0.1)] = K['noir']
        return col
    o.forme(C('tronc', None, V(0, -0.1, 0), V(0.12, 3.6, 0.05), 0.1, 0.05, paint=ecorce, maille=0.4))
    o.forme(C('branche', None, V(0.06, 2.0, 0.02), V(-0.5, 2.8, 0.1), 0.04, 0.02, paint=ecorce, maille=0.3))
    g = np.random.default_rng(41)
    for i in range(10):
        c = V(g.uniform(-0.55, 0.6), g.uniform(2.4, 3.9), g.uniform(-0.45, 0.45))
        r = g.uniform(0.35, 0.55)
        o.forme(E(f'touffe{i}', None, c, V(r, r * 0.8, r), couleur=(K['f1'], K['f2'], K['f3'])[i % 3], maille=0.3))
    return o
