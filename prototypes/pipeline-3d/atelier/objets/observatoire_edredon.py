# L'édredon du lit du professeur (lot MO) : il couvre Anatole couché, des pieds aux épaules (carreaux jaunes et bleus,
# les couleurs de son pull). Posé sur le lit par le décor ; caché quand le lit est vide. Origine : comme le lit.
import numpy as np

from fabrique.base import E, V
from fabrique.ouvrage import Objet
from objets.observatoire_lit import L, LA, MATELAS


def decrire():
    o = Objet('observatoire_edredon', "L'édredon", image=256, mode='assemble', lisse=False)
    K = o.couleurs(clair='#F1E2A6', fonce='#3F5D8C')

    def carreaux(P):
        a = (np.floor(P[:, 0] / 0.12) + np.floor(P[:, 2] / 0.12)) % 2
        return np.where(a[:, None] > 0, K['clair'], K['fonce'])
    o.forme(E('edredon', None, V(-0.12, MATELAS + 0.04, 0), V(L - 0.1, 0.14, LA + 0.03), paint=carreaux, maille=0.6))
    # la bosse des pieds (couché sur le dos, les pieds font une petite tente)
    o.forme(E('pieds', None, V(-0.22, MATELAS + 0.1, 0), V(0.21, 0.22, LA * 0.75), paint=carreaux, maille=0.6))
    return o
