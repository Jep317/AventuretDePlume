# Une grande plante verte en pot de terre, près de la porte. Origine au sol, au milieu du pot.
import math

from fabrique.base import C, E, T, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet
from objets._poste import grossir


def decrire():
    o = Objet('poste_plante', 'Plante verte', image=256, mode='assemble', lisse=True)
    K = o.couleurs(pot='#C8693F', bord='#A8532F', terre='#5A3B25', feuille='#4E9A48', feuille2='#6DB85A', tige='#3E7A38')
    o.forme(C('pot', None, V(0, 0.09, 0), V(0, 0.22, 0), 0.085, 0.11, couleur=K['pot'], proxy='meuble', partie='meuble'))
    o.forme(T('bord', None, V(0, 0.29, 0), 0.1, 0.018, couleur=K['bord']))
    o.forme(E('terre', None, V(0, 0.3, 0), V(0.1, 0.014, 0.1), couleur=K['terre']))
    for i in range(7):
        a = i * 2 * math.pi / 7 + 0.3
        h = 0.55 + 0.12 * ((i * 3) % 4) / 3
        r = 0.12 + 0.05 * (i % 2)
        bout = V(math.sin(a) * r, h, math.cos(a) * r)
        o.forme(C(f'tige{i}', None, V(0, 0.31, 0), bout * [0.6, 0.85, 0.6], 0.006, couleur=K['tige']))
        R = Ry(a) @ Rx(0.9)
        o.forme(E(f'feuille{i}', None, bout, V(0.045, 0.11, 0.01), R=R, couleur=K['feuille'] if i % 2 else K['feuille2']))
    grossir(o)
    return o
