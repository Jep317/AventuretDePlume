# Un buisson rond de noisetier ou de sureau, avec des grappes de baies rouges. Origine au sol.
import numpy as np

from fabrique.base import E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_buisson', 'Un buisson à baies', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(f1=hexton('feuillage', 1.2), f2=hexton('feuillage', 1.9), f3=hexton('feuillage', 0.7), baie=hexton('fleur', 0))
    g = np.random.default_rng(31)
    o.forme(E('coeur', None, V(0, 0.32, 0), V(0.55, 0.38, 0.5), couleur=K['f1'], maille=0.35))
    for i in range(8):
        a = i / 8 * 2 * np.pi + g.uniform(-0.2, 0.2)
        c = V(np.cos(a) * 0.38, 0.28 + g.uniform(0, 0.25), np.sin(a) * 0.34)
        r = g.uniform(0.22, 0.32)
        o.forme(E(f'touffe{i}', None, c, V(r, r * 0.85, r), couleur=(K['f2'], K['f3'])[i % 2], maille=0.3))
        if i % 2 == 0:
            for k in range(3):
                o.forme(E(f'baie{i}_{k}', None, c * 1.35 + V(0.025 * k, -0.02 * k, 0.02), V(0.025, 0.025, 0.025), couleur=K['baie'], maille=0.2))
    return o
