# Farce de la rivière (lot F3) : une truite, cachée sous l'eau ; quand on touche l'eau à sa place, elle saute
# en arc et replonge. Origine au milieu du corps ; elle nage vers +z.
from fabrique.base import Bo, C, E, V
from fabrique.ouvrage import Objet
import numpy as np


def decrire():
    o = Objet('berge_poisson', 'Une truite', image=128, mode='assemble', lisse=True)
    K = o.couleurs(dos='#6E8A5A', flanc='#C9C6A0', ventre='#EEEADA', point='#B0503E', oeil='#1E2228', nageoire='#8A9A6A')

    def robe(P):
        col = np.tile(K['flanc'], (len(P), 1))
        col[P[:, 1] > 0.012] = K['dos']
        col[P[:, 1] < -0.012] = K['ventre']
        pois = (np.sin(P[:, 2] * 160) * np.sin(P[:, 1] * 220 + 1) > 0.75) & (np.abs(P[:, 1]) < 0.02)
        col[pois] = K['point']
        return col
    o.forme(E('corps', None, V(0, 0, 0), V(0.028, 0.034, 0.11), paint=robe, maille=0.5))
    o.forme(Bo('queue', None, V(0, 0, -0.125), V(0.004, 0.032, 0.022), couleur=K['nageoire']))
    o.forme(Bo('dorsale', None, V(0, 0.036, 0.0), V(0.003, 0.012, 0.022), couleur=K['nageoire']))
    for s in (-1, 1):
        o.forme(E(f'oeil{s}', None, V(0.02 * s, 0.01, 0.08), V(0.007, 0.007, 0.006), couleur=K['oeil'], maille=0.3))
        o.forme(C(f'nageoire{s}', None, V(0.022 * s, -0.012, 0.05), V(0.04 * s, -0.022, 0.03), 0.008, 0.003, couleur=K['nageoire'], maille=0.3))
    return o
