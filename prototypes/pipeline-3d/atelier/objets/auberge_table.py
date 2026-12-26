# La table de l'auberge, dehors sur la place (jeu annexe 28, l'ardoise du jour, lot JA1) : une petite table ronde à nappe,
# deux gobelets, deux cuillères ; le plat du jour se pose au milieu (accroche « plat »). Origine au sol, au milieu.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V
from fabrique.ouvrage import Objet

H = 0.5


def decrire():
    o = Objet('auberge_table', "La table de l'auberge", image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#8A5D36', nappe='#F7EFE0', carreau='#2F6B5A', gobelet='#C9A97E', fer='#B8BEC6')

    def nappe(P):
        col = np.tile(K['nappe'], (len(P), 1))
        a = np.arctan2(P[:, 2], P[:, 0])
        u = np.where(P[:, 1] > H - 0.004, P[:, 0], a * 0.4)
        v = np.where(P[:, 1] > H - 0.004, P[:, 2], P[:, 1])
        col[((u / 0.075) % 1 < 0.5) ^ ((v / 0.075) % 1 < 0.5)] = K['carreau']
        return col
    o.forme(Cy('nappe', None, V(0, H - 0.13, 0), V(0, H, 0), 0.42, 0.4, paint=nappe, cotes=28))
    o.forme(Cy('fut', None, V(0, 0.03, 0), V(0, H - 0.12, 0), 0.05, couleur=K['bois'], cotes=12))
    o.forme(Cy('pied', None, V(0, 0, 0), V(0, 0.04, 0), 0.2, 0.17, couleur=K['bois'], cotes=16))
    for i, s in enumerate((-1, 1)):
        o.forme(Cy(f'gobelet{i}', None, V(s * 0.27, H, -0.12), V(s * 0.27, H + 0.085, -0.12), 0.03, 0.036, couleur=K['gobelet'], cotes=12))
        o.forme(C(f'manche{i}', None, V(s * 0.29, H + 0.006, 0.04), V(s * 0.24, H + 0.006, 0.17), 0.006, couleur=K['fer'], maille=0.4))
        o.forme(E(f'cuiller{i}', None, V(s * 0.235, H + 0.007, 0.185), V(0.017, 0.006, 0.024), couleur=K['fer'], maille=0.4))
    o.accroche('plat', (0, H, 0.02), normale=(0, 1, 0), haut=(0, 0, -1))
    return o
