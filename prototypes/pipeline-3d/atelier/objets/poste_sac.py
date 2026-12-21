# Le gros sac postal, posé par terre au premier plan : toile brune affaissée, rabat, sangle, des
# lettres qui dépassent. Origine au sol, au milieu.
import numpy as np

from fabrique.base import Bo, C, E, T, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet
from objets._poste import grossir


def decrire():
    o = Objet('poste_sac', 'Sac postal', image=256, mode='assemble', lisse=True)
    K = o.couleurs(toile='#8A6A48', fonce='#6A4E34', couture='#C9A06A', lettre='#FBF6E8', lettre2='#F3D9A0', cuir='#5A3B25', laiton='#C9A040')

    def toile(P):
        col = np.tile(K['toile'], (len(P), 1))
        col[np.abs(((P[:, 1] / 0.09) % 1) - 0.5) < 0.03] = K['couture']
        return col
    o.forme(E('sac', None, V(0, 0.2, 0), V(0.25, 0.2, 0.18), paint=toile, proxy='meuble', partie='meuble'))
    o.forme(E('col', None, V(0, 0.38, -0.01), V(0.17, 0.05, 0.13), couleur=K['fonce']))
    for i, (x, a, c) in enumerate(((-0.06, 0.2, 'lettre'), (0.03, -0.15, 'lettre2'), (0.1, 0.35, 'lettre'))):
        o.forme(Bo(f'lettre{i}', None, V(x, 0.45, 0), V(0.05, 0.035, 0.003), R=Rz(a) @ Ry(0.3 * i), couleur=K[c]))
    o.forme(T('sangle', None, V(0, 0.22, 0.0), 0.26, 0.012, R=Rx(1.4) @ Rz(0.2), couleur=K['cuir']))
    o.forme(E('boucle', None, V(0.0, 0.2, 0.18), V(0.03, 0.03, 0.01), couleur=K['laiton']))
    grossir(o)
    return o
