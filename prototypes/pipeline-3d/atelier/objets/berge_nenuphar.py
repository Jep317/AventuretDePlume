# Farce de la rivière (lot F3) : trois feuilles de nénuphar et une fleur, petites, au bord de l'eau (la grenouille
# s'assoit sur la grande). Origine au niveau de l'eau, au centre de la grande feuille.
from fabrique.base import Cy, E, V
from fabrique.ouvrage import Objet
import numpy as np


def decrire():
    o = Objet('berge_nenuphar', 'Des nénuphars', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(f1='#4F8A3C', f2='#62A048', fleur='#F6E0EE', coeur='#F2D24A')
    for i, (x, z, r) in enumerate(((0, 0, 0.14), (0.2, -0.12, 0.09), (-0.16, -0.16, 0.1))):
        o.forme(Cy(f'feuille{i}', None, V(x, 0.0, z), V(x, 0.008, z), r, couleur=(K['f1'], K['f2'])[i % 2], cotes=12))
    for k in range(7):
        a = k / 7 * 2 * np.pi
        o.forme(E(f'petale{k}', None, V(0.2 + np.cos(a) * 0.035, 0.03, -0.12 + np.sin(a) * 0.035), V(0.035, 0.016, 0.016), couleur=K['fleur'], maille=0.25))
    o.forme(E('coeur', None, V(0.2, 0.04, -0.12), V(0.016, 0.012, 0.016), couleur=K['coeur'], maille=0.25))
    return o
