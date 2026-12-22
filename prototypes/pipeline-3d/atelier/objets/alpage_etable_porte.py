# La grande porte de l'étable de Gisèle (lot MA) : un battant de planches debout, deux traverses et une écharpe en Z,
# deux pentures de fer. Fabriquée FERMÉE, le long de +x depuis ses gonds ; la page la tourne autour de l'origine (les
# gonds) : fermée au matin où les bêtes sont à l'abri, grande ouverte au matin où l'enclos est vide.
# Origine : au pied du gond (le bord gauche du battant), la face tournée vers +z.
import numpy as np

from fabrique.base import Bo, E, V, Rz
from fabrique.matieres import bois, planche
from fabrique.ouvrage import Objet

LARGE, HAUT = 1.46, 1.66


def decrire():
    o = Objet('alpage_etable_porte', "La porte de l'étable", image=256, mode='assemble', lisse=False)
    K = o.couleurs(fer='#3D4148')
    for k in range(8):
        x = (k + 0.5) * LARGE / 8
        o.forme(Bo(f'planche{k}', None, V(x, HAUT / 2 + 0.02, 0.03), V(LARGE / 16 - 0.006, HAUT / 2 - 0.01 * (k % 3), 0.025), paint=planche(axe=(0, 1, 0)), proxy='meuble' if k == 4 else None))
    for y in (0.35, HAUT - 0.3):
        o.forme(Bo(f'traverse{y}', None, V(LARGE / 2, y, 0.07), V(LARGE / 2 - 0.05, 0.055, 0.02), paint=bois(axe=(1, 0, 0))))
        o.forme(Bo(f'penture{y}', None, V(0.3, y, 0.095), V(0.3, 0.025, 0.006), couleur=K['fer']))
    a = np.arctan2(HAUT - 0.65, LARGE - 0.1)
    o.forme(Bo('echarpe', None, V(LARGE / 2, HAUT / 2, 0.07), V(np.hypot(LARGE - 0.1, HAUT - 0.65) / 2, 0.05, 0.02), R=Rz(a), paint=bois(axe=(1, 0, 0))))
    o.forme(E('loquet', None, V(LARGE - 0.12, 0.95, 0.1), V(0.04, 0.04, 0.03), couleur=K['fer']))
    return o
