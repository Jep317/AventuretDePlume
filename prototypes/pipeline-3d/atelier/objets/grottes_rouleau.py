# Le rouleau de la corde-guide (lot RG) : une longue corde enroulée en couronne, qui pend au crochet de l'entrée
# (grottes_crochet, accroche « rouleau »). On le déroule en avançant dans la galerie : la page cache le rouleau et
# tire la corde le long de la paroi (src/grottes-relief.ts). Origine : le point où il pend ; la couronne descend.
import numpy as np

from fabrique.base import C, T, V, Rx, Rz
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('grottes_rouleau', 'Le rouleau de la corde-guide', image=256, mode='assemble', lisse=False)
    K = o.couleurs(corde='#C9B386', corde2='#B09C70', lien='#8A6E48')
    for k in range(5):
        o.forme(T(f'tour{k}', None, V(0.004 * k - 0.008, -0.17 + 0.004 * k, 0.01 * (k - 2)), 0.15, 0.012, R=Rx(np.pi / 2) @ Rz(0.06 * (k - 2)),
                  couleur=K['corde'] if k % 2 else K['corde2']))
    o.forme(C('lien', None, V(0, -0.03, -0.02), V(0, -0.03, 0.05), 0.022, couleur=K['lien']))
    o.forme(C('bout', None, V(0.12, -0.26, 0.02), V(0.16, -0.42, 0.03), 0.011, couleur=K['corde']))
    o.prise('rouleau', 'paume', rayon=0.05, centre=[0, -0.05, 0.0])
    return o
