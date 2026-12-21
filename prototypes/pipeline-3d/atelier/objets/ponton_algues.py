# Sur le sable que la mer découvre à marée basse (lot RP, ponton et crique) : une touffe d'algues brunes et
# vertes étalées, deux coquillages et une étoile de mer. Origine au sol. Peu de triangles : on en sème.
import numpy as np

from fabrique.base import E, V, Ry
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('ponton_algues', 'Algues et coquillages', image=128, mode='assemble', lisse=False)
    K = o.couleurs(brune='#6B5A2A', verte='#4D6B35', fonce='#3E4A26', coquille='#EDE2CF', rose='#E3A9A0', etoile='#E07A3A')
    for i in range(7):
        a = i * 0.9
        c, s = np.cos(a), np.sin(a)
        r = 0.09 + 0.03 * (i % 3)
        o.forme(E(f'algue{i}', None, V(c * r * 0.6, 0.008, s * r * 0.6), V(r * 0.75, 0.01, 0.025), R=Ry(-a), couleur=K[('brune', 'verte', 'fonce')[i % 3]], maille=0.35))
    o.forme(E('coquille0', None, V(0.19, 0.01, 0.05), V(0.022, 0.012, 0.018), couleur=K['coquille'], maille=0.3))
    o.forme(E('coquille1', None, V(-0.15, 0.01, 0.12), V(0.018, 0.01, 0.015), R=Ry(0.7), couleur=K['rose'], maille=0.3))
    for i in range(5):
        a = i * 2 * np.pi / 5
        o.forme(E(f'etoile{i}', None, V(-0.05 + np.cos(a) * 0.025, 0.007, -0.17 + np.sin(a) * 0.025), V(0.03, 0.007, 0.01), R=Ry(-a), couleur=K['etoile'], maille=0.3))
    return o
