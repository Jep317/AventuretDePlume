# Décor du quai : un tonneau de bois cerclé de fer. Origine au sol, au centre.
from fabrique.base import Cy, T, V
from fabrique.ouvrage import Objet
from objets._quai import douelles

H, R0, R1 = 0.28, 0.085, 0.1        # hauteur, rayon aux fonds, rayon au ventre


def decrire():
    o = Objet('quai_tonneau', 'Tonneau', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B07A45', joint='#7A5230', fer='#4A4C52', fond='#C99560')
    p = douelles(K['bois'], K['joint'], (0, 0), n=16)
    o.forme(Cy('bas', None, V(0, 0, 0), V(0, H / 2, 0), R0, R1, paint=p, cotes=16))
    o.forme(Cy('haut', None, V(0, H / 2, 0), V(0, H, 0), R1, R0, paint=p, cotes=16))
    o.forme(Cy('fond', None, V(0, H - 0.004, 0), V(0, H + 0.002, 0), R0 - 0.006, couleur=K['fond'], cotes=16))
    for i, (h, r) in enumerate(((0.035, R0 + 0.006), (H / 2 - 0.04, R1 - 0.002), (H / 2 + 0.04, R1 - 0.002), (H - 0.035, R0 + 0.006))):
        o.forme(T(f'cercle{i}', None, V(0, h, 0), r, 0.006, couleur=K['fer'], maille=0.5))
    return o
