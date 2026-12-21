# La porte de la poste, fermée (la nuit de la tempête, lot TP) : un battant de planches posé dans l'ouverture du mur de
# droite (poste.py, PORTE) ; le jour, elle est ouverte sur le village (dessinée dans poste.py). Origine au pied, au
# milieu ; la face regarde +z (posée tournée vers l'intérieur de la pièce).
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet

L, H = 0.58, 1.24


def decrire():
    o = Objet('qg_porte', 'Porte de la poste, fermée', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B07A4F', fonce='#5A3B25', laiton='#C9A040')
    def planches(P):
        col = np.tile(K['bois'], (len(P), 1))
        col[((P[:, 0] + L / 2) / (L / 4)) % 1 < 0.05] = K['fonce']
        col[np.abs(np.abs(P[:, 1] - H / 2) - H * 0.3) < 0.02] = K['fonce']
        return col
    o.forme(Bo('battant', None, V(0, H / 2, 0), V(L / 2, H / 2, 0.02), paint=planches))
    o.forme(E('poignee', None, V(L / 2 - 0.07, 0.62, 0.03), V(0.02, 0.02, 0.02), couleur=K['laiton'], maille=0.3))
    o.forme(Bo('verrou', None, V(L / 2 - 0.07, 0.75, 0.025), V(0.05, 0.012, 0.008), couleur=K['laiton']))
    return o
