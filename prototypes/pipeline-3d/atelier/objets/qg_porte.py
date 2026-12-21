# La double porte de la poste, fermée (la nuit de la tempête, lot TP) : deux battants de planches posés dans l'ouverture
# du mur de droite (poste.py, PORTE) ; le jour, elle est grande ouverte sur le village (dessinée dans poste.py). Origine
# au pied, au milieu ; la face regarde +z (posée tournée vers l'intérieur de la pièce).
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet

L, H = 1.1, 1.39           # l'ouverture de poste.py (1,12 m × 1,4 m), un peu de jeu


def decrire():
    o = Objet('qg_porte', 'Double porte de la poste, fermée', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B07A4F', fonce='#5A3B25', laiton='#C9A040')
    l = L / 4
    for i, s in enumerate((-1, 1)):
        cx = s * L / 4
        def planches(P, cx=cx):
            col = np.tile(K['bois'], (len(P), 1))
            col[((P[:, 0] - cx + l) / (l / 2)) % 1 < 0.06] = K['fonce']
            col[np.abs(np.abs(P[:, 1] - H / 2) - H * 0.3) < 0.02] = K['fonce']
            col[np.abs(P[:, 0] - cx) > l - 0.012] = K['fonce']
            return col
        o.forme(Bo(f'battant{i}', None, V(cx, H / 2, 0), V(l - 0.003, H / 2, 0.02), paint=planches))
        o.forme(E(f'poignee{i}', None, V(s * 0.07, 0.68, 0.03), V(0.02, 0.02, 0.02), couleur=K['laiton'], maille=0.3))
    o.forme(Bo('verrou', None, V(0, 0.82, 0.025), V(0.09, 0.012, 0.008), couleur=K['laiton']))
    return o
