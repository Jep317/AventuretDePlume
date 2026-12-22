# Un saule pleureur au bord de l'eau (le bois des fagots du défi : on doit le reconnaître) : tronc noueux
# penché vers la rivière, houppier rond d'où pendent de longs rideaux de rameaux. Origine au pied du tronc ;
# il penche vers +x (le tourner par le lacet du décor).
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_saule', 'Un saule pleureur', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tronc=hexton('bois', 1.6), ecorce=hexton('bois', 0.9), f1=hexton('feuillage', 2.2), f2=hexton('feuillage', 2.8), f3=hexton('feuillage', 1.7))
    g = np.random.default_rng(8)

    def ecorce(P):
        col = np.tile(K['tronc'], (len(P), 1))
        col[np.sin(np.arctan2(P[:, 2], P[:, 0] - P[:, 1] * 0.2) * 5 + P[:, 1] * 2) > 0.4] = K['ecorce']   # veines larges
        return col
    haut = V(0.5, 2.3, 0)
    o.forme(C('tronc', None, V(0, -0.2, 0), haut, 0.24, 0.14, paint=ecorce, maille=0.6))
    for i, b in enumerate((V(-0.5, 3.0, 0.3), V(1.3, 2.9, -0.2), V(0.4, 3.2, -0.5))):
        o.forme(C(f'branche{i}', None, haut, b, 0.1, 0.05, paint=ecorce, maille=0.4))
    c = V(0.45, 3.05, 0)
    o.forme(E('houppier', None, c, V(1.4, 0.75, 1.3), couleur=K['f1'], maille=0.5))
    for i in range(8):
        a = i / 8 * 2 * np.pi + g.uniform(-0.2, 0.2)
        o.forme(E(f'touffe{i}', None, c + V(np.cos(a) * 0.95, 0.15, np.sin(a) * 0.9), V(0.6, 0.45, 0.6), couleur=(K['f2'], K['f3'])[i % 2], maille=0.4))
    # Les rideaux qui pendent : de longs boudins fins, tout autour, jusqu'à presque toucher l'eau.
    for i in range(30):
        a = i / 30 * 2 * np.pi + g.uniform(-0.1, 0.1)
        r = g.uniform(1.15, 1.45)
        p = c + V(np.cos(a) * r, -0.1, np.sin(a) * r * 0.95)
        q = p + V(np.cos(a) * 0.12, -g.uniform(1.6, 2.4), np.sin(a) * 0.12)
        o.forme(C(f'rideau{i}', None, p, q, 0.09, 0.04, couleur=(K['f1'], K['f2'], K['f3'])[i % 3], maille=0.25))
    return o
