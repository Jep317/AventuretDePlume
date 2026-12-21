# Décor du quai : un seau de pêcheur et une canne à pêche appuyée dessus. Origine au sol, sous le seau.
import numpy as np

from fabrique.base import C, Cy, T, V, Rz
from fabrique.ouvrage import Objet
from objets._quai import douelles


def decrire():
    o = Objet('quai_seau_canne', 'Seau et canne à pêche', image=256, mode='assemble', lisse=False)
    K = o.couleurs(seau='#3E7DB8', bande='#2D5E8C', eau='#4E9CC2', anse='#8A8D94', canne='#A8763C', bout='#D9443A', fil='#EDEDED', moulinet='#55585F')
    o.forme(Cy('seau', None, V(0, 0, 0), V(0, 0.13, 0), 0.065, 0.085, paint=douelles(K['seau'], K['seau'], (0, 0), n=1, cercles=(0.02, 0.115), cerclage=K['bande'], epais=0.008), cotes=16))
    o.forme(Cy('eau', None, V(0, 0.105, 0), V(0, 0.11, 0), 0.08, couleur=K['eau'], cotes=16))
    o.forme(T('anse', None, V(0, 0.13, 0), 0.085, 0.004, R=Rz(np.pi / 2) @ np.eye(3), couleur=K['anse'], maille=0.5))
    # La canne : du sol, appuyée sur le bord du seau, elle monte vers l'arrière.
    a, b = V(0.22, 0.006, 0.12), V(-0.25, 0.62, -0.18)
    o.forme(C('canne', None, a, b, 0.009, 0.004, couleur=K['canne'], maille=0.5))
    o.forme(C('poignee', None, a, a + (b - a) * 0.15, 0.013, couleur=K['moulinet'], maille=0.5))
    o.forme(Cy('moulinet', None, a + (b - a) * 0.17 + V(0, -0.015, 0.02), a + (b - a) * 0.17 + V(0, -0.015, -0.02), 0.022, couleur=K['moulinet'], cotes=10))
    o.forme(C('bout', None, b - (b - a) * 0.04, b, 0.005, couleur=K['bout'], maille=0.4))
    return o
