# Un tapis de nénuphars sur le lac : des feuilles rondes fendues, deux fleurs roses et blanches.
# Origine au niveau de l'eau (il flotte : la page le pose au niveau du lac).
import numpy as np

from fabrique.base import Cy, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_nenuphars', 'Des nénuphars', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(f1='#4F8A3C', f2='#62A048', rose='#F2A8C8', blanc='#FAF2F6', coeur='#F2D24A')
    g = np.random.default_rng(51)
    for i in range(9):
        a, d = g.uniform(0, 2 * np.pi), g.uniform(0, 0.75)
        x, z = np.cos(a) * d, np.sin(a) * d
        o.forme(Cy(f'feuille{i}', None, V(x, 0.0, z), V(x, 0.01, z), g.uniform(0.12, 0.22), couleur=(K['f1'], K['f2'])[i % 2], cotes=11))
    for i, (x, z, c) in enumerate(((0.15, 0.1, 'rose'), (-0.4, -0.3, 'blanc'))):
        for k in range(7):
            a = k / 7 * 2 * np.pi
            o.forme(E(f'petale{i}_{k}', None, V(x + np.cos(a) * 0.05, 0.05, z + np.sin(a) * 0.05), V(0.05, 0.025, 0.025), couleur=K[c], maille=0.22))
        o.forme(E(f'coeur{i}', None, V(x, 0.06, z), V(0.025, 0.02, 0.025), couleur=K['coeur'], maille=0.2))
    return o
