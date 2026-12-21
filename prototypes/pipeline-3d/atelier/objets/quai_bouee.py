# Décor du quai : une bouée de sauvetage rouge et blanche accrochée à un poteau. Origine au pied ;
# la bouée regarde +z.
import numpy as np

from fabrique.base import Cy, E, T, V, Rx
from fabrique.ouvrage import Objet

H = 0.62


def decrire():
    o = Objet('quai_bouee', 'Bouée de sauvetage', image=256, mode='assemble', lisse=False)
    K = o.couleurs(poteau='#7E5B3A', tete='#5E4430', rouge='#D9443A', blanc='#F4F0E6', corde='#D8BE86')
    o.forme(Cy('poteau', None, V(0, 0, 0), V(0, H, 0), 0.035, couleur=K['poteau'], cotes=10))
    o.forme(Cy('tete', None, V(0, H, 0), V(0, H + 0.02, 0), 0.042, couleur=K['tete'], cotes=10))
    c = V(0, H - 0.2, 0.06)

    def bouee(P):
        a = np.arctan2(P[:, 1] - c[1], P[:, 0] - c[0])
        col = np.tile(K['blanc'], (len(P), 1))
        col[((a / (np.pi / 2)) % 1) < 0.5] = K['rouge']
        return col
    o.forme(T('bouee', None, c, 0.11, 0.035, R=Rx(np.pi / 2), paint=bouee, maille=0.6))
    o.forme(E('crochet', None, V(0, H - 0.07, 0.04), V(0.012, 0.012, 0.03), couleur=K['tete'], maille=0.3))
    return o
