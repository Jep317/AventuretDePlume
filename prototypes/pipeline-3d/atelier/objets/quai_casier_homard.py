# Décor du quai : deux casiers à homards empilés (fond de planches, dos rond en filet) et un flotteur.
# Origine au sol, au centre du casier du bas ; leur long côté suit x.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets._quai import mailles

LX, LZ = 0.2, 0.12                  # demi-longueur, demi-largeur


def decrire():
    o = Objet('quai_casier_homard', 'Casiers à homards', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#9C7046', filet='#5F8C7A', fil='#2F4A40', flotteur='#E46A2E', corde='#D8BE86')
    filet = mailles(K['filet'], K['fil'], pas=0.025, axes=(0, 2))
    for i, (y, dx, lacet) in enumerate(((0.0, 0.0, 0.0), (0.135, 0.03, 0.25))):
        c, s = np.cos(lacet), np.sin(lacet)
        R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
        o.forme(Bo(f'fond{i}', None, V(dx, y + 0.012, 0), V(LX, 0.012, LZ), R=R, couleur=K['bois']))
        a = V(dx, y + 0.02, 0) + R @ V(-LX + 0.01, 0, 0)
        b = V(dx, y + 0.02, 0) + R @ V(LX - 0.01, 0, 0)
        o.forme(Cy(f'dos{i}', None, a, b, LZ - 0.01, paint=filet, cotes=12))
        for j, sx in enumerate((-1, 0, 1)):
            q = V(dx, y + 0.02, 0) + R @ V(sx * (LX - 0.02), 0, 0)
            o.forme(Cy(f'arceau{i}{j}', None, q - R @ V(0.006, 0, 0), q + R @ V(0.006, 0, 0), LZ - 0.004, couleur=K['bois'], cotes=12))
    # Les casiers coupés à mi-hauteur par le fond du dessus : le dos rond du bas passe sous le fond.
    o.forme(E('flotteur', None, V(LX + 0.1, 0.05, 0.06), V(0.05, 0.05, 0.05), couleur=K['flotteur'], maille=0.5))
    o.forme(Cy('flotteur_tige', None, V(LX + 0.1, 0.09, 0.06), V(LX + 0.1, 0.16, 0.06), 0.006, couleur=K['corde']))
    return o
