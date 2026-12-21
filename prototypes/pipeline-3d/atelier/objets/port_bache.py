# La bâche qui couvre la lentille du vieux phare dans la remise (lot TQ) : une toile goudronnée jetée par-dessus, qui
# tombe en plis jusqu'au sol, nouée d'une ficelle. La page la soulève (le capitaine la montre) ou le vent l'arrache
# quand le toit s'envole. Origine au sol, au milieu ; la lentille est dessous (port_lentille, 0,5 m de haut).
import numpy as np

from fabrique.base import C, Cy, E, T, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('port_bache', 'La bâche de la lentille', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(toile='#5A6B5E', pli='#445247', clair='#6F8273', ficelle='#D8BE86')

    def toile(P):
        a = np.arctan2(P[:, 2], P[:, 0])
        col = np.tile(K['toile'], (len(P), 1))
        col[np.sin(a * 7 + P[:, 1] * 4) > 0.6] = K['pli']
        col[np.sin(a * 7 + P[:, 1] * 4) < -0.85] = K['clair']
        return col
    o.forme(Cy('jupe', None, V(0, 0.0, 0), V(0, 0.36, 0), 0.21, 0.165, cotes=9, paint=toile))
    o.forme(E('dessus', None, V(0, 0.4, 0), V(0.17, 0.13, 0.17), paint=toile, maille=0.35))
    for i in range(5):                             # les plis qui retombent au sol
        a = i * 2 * np.pi / 5 + 0.3
        o.forme(C(f'pli{i}', None, V(np.cos(a) * 0.17, 0.36, np.sin(a) * 0.17), V(np.cos(a) * 0.23, 0.02, np.sin(a) * 0.23), 0.025, 0.04, couleur=K['pli'], maille=0.35))
    o.forme(T('ficelle', None, V(0, 0.3, 0), 0.172, 0.006, couleur=K['ficelle'], maille=0.4))
    return o
