# Un battant de la double porte de la poste (lot ED1), à part, pour la laisser entrouverte la nuit de guet : on se cache
# derrière. Le même bois que la porte fermée (qg_porte). Origine au pied, sur les gonds ; il s'étend vers +x ; pareil des
# deux côtés, il sert à gauche comme à droite.
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet
from objets.qg_porte import H, L


def decrire():
    o = Objet('qg_battant', 'Un battant de la porte de la poste', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B07A4F', fonce='#5A3B25', laiton='#C9A040')
    l = L / 4

    def planches(P):
        col = np.tile(K['bois'], (len(P), 1))
        col[(P[:, 0] / (l / 2)) % 1 < 0.06] = K['fonce']
        col[np.abs(np.abs(P[:, 1] - H / 2) - H * 0.3) < 0.02] = K['fonce']
        col[np.abs(P[:, 0] - l) > l - 0.012] = K['fonce']
        return col
    o.forme(Bo('battant', None, V(l, H / 2, 0), V(l - 0.003, H / 2, 0.02), paint=planches, proxy='meuble', partie='meuble'))
    for i, s in enumerate((-1, 1)):
        o.forme(E(f'poignee{i}', None, V(2 * l - 0.07, 0.68, s * 0.03), V(0.02, 0.02, 0.02), couleur=K['laiton'], maille=0.3))
    return o
