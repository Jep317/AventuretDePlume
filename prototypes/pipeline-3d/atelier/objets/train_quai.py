# Le quai du petit train, côté sud de la voie (+z), commun aux trois gares : pierre et bordure blanche, réverbères aux
# bouts, bacs de fleurs au bord arrière. Origine : le milieu du quai, sur l'axe du pont (z = 0 du monde), au sol.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rz
from fabrique.ouvrage import Objet

H, X, Z0, Z1 = 0.30, 4.6, 0.30, 2.10


def decrire():
    o = Objet('train_quai', 'Le quai du petit train', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(dalle='#CDBFA6', joint='#A89A82', mur='#9C968C', bord='#F4EEDF', fer='#2F4A44', lumiere='#FFE9A8', bac='#8A5A35',
                   feuille='#5B8F45', rouge='#D9503F', jaune='#F0C044', blanc='#FBF6EC')
    cz, lz = (Z0 + Z1) / 2, (Z1 - Z0) / 2

    def dalles(P):
        col = np.tile(K['dalle'], (len(P), 1))
        rang = np.floor(P[:, 2] / 0.45)
        col[(((P[:, 0] + rang * 0.3) / 0.62) % 1 < 0.04) | ((P[:, 2] / 0.45) % 1 < 0.05)] = K['joint']
        return col
    o.forme(Bo('dessus', None, V(0, H - 0.03, cz), V(X, 0.03, lz), paint=dalles, maille=0.05))
    o.forme(Bo('corps', None, V(0, H / 2 - 0.18, cz), V(X - 0.03, H / 2 + 0.12, lz - 0.03), couleur=K['mur']))
    o.forme(Bo('bordure', None, V(0, H - 0.02, Z0 + 0.06), V(X, 0.028, 0.06), couleur=K['bord']))
    for s in (-1, 1):
        a = np.arctan2(H, 1.2)
        o.forme(Bo(f'rampe{s}', None, V(s * (X + 0.6), H / 2 - 0.03, cz), V(0.6 / np.cos(a) + 0.02, 0.03, lz - 0.15), R=Rz(-s * a), couleur=K['dalle']))
        x, z = s * (X - 0.15), Z1 - 0.15
        o.forme(Cy(f'mat{s}', None, V(x, H, z), V(x, 1.95, z), 0.03, couleur=K['fer'], cotes=10))
        o.forme(Cy(f'pied{s}', None, V(x, H, z), V(x, H + 0.16, z), 0.075, 0.04, couleur=K['fer'], cotes=10))
        o.forme(E(f'lampe{s}', None, V(x, 2.06, z), V(0.12, 0.15, 0.12), couleur=K['lumiere'], maille=0.4))
        o.forme(Cy(f'chapeau{s}', None, V(x, 2.18, z), V(x, 2.28, z), 0.14, 0.02, couleur=K['fer'], cotes=12))
        for k, dx in enumerate((0.05, 0.75)):
            bx = s * (X - dx - 0.45)
            o.forme(Bo(f'bac{s}{k}', None, V(bx, H + 0.09, z + 0.05), V(0.28, 0.09, 0.1), couleur=K['bac']))
            for j in range(7):
                fx = bx + (j - 3) * 0.075
                o.forme(E(f'touffe{s}{k}{j}', None, V(fx, H + 0.2, z + 0.05), V(0.05, 0.06, 0.07), couleur=K['feuille'], maille=0.4))
                o.forme(E(f'fleur{s}{k}{j}', None, V(fx, H + 0.27 + 0.02 * (j % 2), z + 0.06), V(0.032, 0.028, 0.032), couleur=(K['rouge'], K['jaune'], K['blanc'])[(j + k) % 3], maille=0.4))
    o.appui('quai', H, 2 * X, 2 * lz, centre=(0, cz))
    return o
