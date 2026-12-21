# Les lianes des écureuils, pour attacher le radeau s'il n'y a pas de corde : une brassée de longues lianes
# vertes enroulées au pied d'un saule, et quelques-unes qui pendent encore d'une branche basse (on les tire).
# Origine au sol, au milieu de la brassée ; la branche est vers -x.
import numpy as np

from fabrique.base import C, E, T, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('berge_lianes', 'Une brassée de lianes', image=128, mode='assemble', lisse=False)
    K = o.couleurs(l1='#5E8A3A', l2='#76A04C', feuille='#8DB05A', bois='#6B5A44')
    g = np.random.default_rng(11)
    for i, (R, y) in enumerate(((0.16, 0.012), (0.13, 0.03), (0.1, 0.048), (0.14, 0.05))):
        o.forme(T(f'tour{i}', None, V(0.01 * i, y, -0.01 * i), R, 0.012, couleur=K['l1' if i % 2 else 'l2'], maille=0.3))
    for i in range(10):
        a = g.uniform(0, 2 * np.pi)
        o.forme(E(f'feuille{i}', None, V(np.cos(a) * 0.15, 0.06, np.sin(a) * 0.15), V(0.03, 0.006, 0.015), couleur=K['feuille'], maille=0.35))
    # une branche basse, et les lianes qui en pendent
    b0, b1 = V(-0.7, 0.95, -0.1), V(-0.15, 1.05, 0.05)
    o.forme(C('branche', None, b0, b1, 0.03, 0.018, couleur=K['bois'], maille=0.4))
    for i in range(6):
        p = b0 + (b1 - b0) * (0.2 + 0.13 * i)
        q = p + V(g.uniform(-0.03, 0.03), -g.uniform(0.55, 0.85), g.uniform(-0.03, 0.03))
        o.forme(C(f'liane{i}', None, p, q, 0.01, 0.008, couleur=K['l1' if i % 2 else 'l2'], maille=0.3))
    o.zone('lianes', (-0.42, 0.55, 0.0), (0.3, 0.45, 0.12))
    return o
