# La béquille de Barnabé, appuyée contre quelque chose : deux montants de bois qui se rejoignent en bas sur
# un pied à embout de caoutchouc, une poignée au milieu, un coussinet en haut. Elle est fabriquée déjà
# penchée (on la pose sans la tourner que de son lacet) : origine au sol sous l'embout, le haut part vers -z
# de PENCHE (on l'adosse par -z). Hauteur à la taille de Barnabé (sous son bras).
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet

HAUT = 0.78
PENCHE = 0.2              # de combien le haut recule (vers -z) : appuyée


def decrire():
    o = Objet('poste_bequille', 'Béquille', image=256, mode='assemble', lisse=True)
    K = o.couleurs(bois='#C99A62', fonce='#8A5A36', gomme='#3A2A22', coussin='#E8DCC4')
    d = np.array([0.0, HAUT, -PENCHE])
    d = d / np.linalg.norm(d)                               # le long de la béquille
    L = HAUT / d[1]
    P = lambda s, x=0.0: V(x, 0, 0) + d * s                 # un point à s mètres du sol le long de la béquille
    o.forme(C('embout', None, P(0.012), P(0.05), 0.017, couleur=K['gomme'], proxy='meuble', partie='meuble'))
    o.forme(C('pied', None, P(0.05), P(0.36), 0.013, couleur=K['fonce'], proxy='meuble', partie='meuble'))
    for i, s in enumerate((-1, 1)):
        o.forme(C(f'montant{i}', None, P(0.33, s * 0.012), P(L - 0.06, s * 0.05), 0.011, couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.forme(C('poignee', None, P(0.5 * L, -0.04), P(0.5 * L, 0.04), 0.014, couleur=K['fonce']))
    o.forme(C('haut', None, P(L - 0.04, -0.075), P(L - 0.04, 0.075), 0.026, couleur=K['coussin'], proxy='meuble', partie='meuble'))
    return o
