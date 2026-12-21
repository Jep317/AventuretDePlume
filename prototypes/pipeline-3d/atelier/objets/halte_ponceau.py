# La halte de la rive est (lot RE) : le ponceau de pierre qui fait passer le ruisseau de la clairière sous la
# voie du petit train. Un corps de maçonnerie sous le ballast, une tête de pierre de chaque côté avec sa voûte
# sombre. Origine : sur l'axe de la voie (z = VOIE_Z), au niveau du sol de la voie ; le ruisseau va de -z à +z.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets.pont import VOIE_Z

L, H = 0.9, 1.05                 # demi-largeur des têtes, hauteur sous la voie


def decrire():
    o = Objet('halte_ponceau', 'Le ponceau sous la voie', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#B5AC9C', joint='#8E8676', noir='#15171A', mousse='#6E9A4A')

    def tete(P):
        col = np.tile(K['pierre'], (len(P), 1))
        col[((P[:, 1] / 0.18) % 1) < 0.1] = K['joint']
        col[(((P[:, 0] / 0.3 + np.floor(P[:, 1] / 0.18) * 0.5) % 1) < 0.06)] = K['joint']
        y = P[:, 1] + H
        voute = (np.abs(P[:, 0]) < 0.42) & ((y < 0.45) | (P[:, 0] ** 2 + (y - 0.45) ** 2 < 0.42 ** 2))
        col[voute & (np.abs(np.abs(P[:, 2] - VOIE_Z) - 1.12) < 0.05)] = K['noir']
        return col
    o.forme(Bo('corps', None, V(0, -H / 2 - 0.02, VOIE_Z), V(L, H / 2, 1.15), paint=tete))
    for s in (-1, 1):
        o.forme(Bo(f'parapet{s}', None, V(0, 0.0, VOIE_Z + s * 1.1), V(L + 0.1, 0.07, 0.08), couleur=K['pierre']))
        o.forme(Bo(f'mousse{s}', None, V(-0.5, 0.075, VOIE_Z + s * 1.1), V(0.25, 0.012, 0.07), couleur=K['mousse']))
    return o
