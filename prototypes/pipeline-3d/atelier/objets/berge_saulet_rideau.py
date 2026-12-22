# Le rideau du jeune saule (berge_saulet) : de longs rameaux qui pendent tout autour, jusqu'au sol. Origine en haut,
# au point d'accroche (le rideau se balance autour de lui).
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('berge_saulet_rideau', 'Rameaux de saule', image=128, mode='assemble', lisse=False)
    K = o.couleurs(r1='#8DB05A', r2='#A6C46E', r3='#76A04C')
    g = np.random.default_rng(31)
    for i in range(22):
        a = i / 22 * 2 * np.pi + g.uniform(-0.12, 0.12)
        d = g.uniform(0.4, 0.55)
        h = g.uniform(1.0, 1.35)
        p = V(np.cos(a) * d * 0.7, 0.05, np.sin(a) * d * 0.7)
        q = V(np.cos(a) * d, -h, np.sin(a) * d)
        o.forme(C(f'rameau{i}', None, p, q, 0.035, 0.018, couleur=(K['r1'], K['r2'], K['r3'])[i % 3], maille=0.3))
        o.forme(E(f'bout{i}', None, q, V(0.025, 0.05, 0.025), couleur=K['r3'], maille=0.25))
    return o
