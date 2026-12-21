# La lentille du vieux phare (lot TQ, nuit de tempête) : rangée dans la vieille remise du port, sous une bâche. Une
# lentille à échelons comme celles des phares : un tambour de verre en anneaux de prismes, cerclé de laiton, sur un
# petit socle de fonte. Elle peut rendre sa lumière blanche à la Grande Lanterne (accroche de l'histoire). Origine au
# sol, au milieu du socle. Aucun texte.
import numpy as np

from fabrique.base import Cy, E, T, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('port_lentille', 'La lentille du vieux phare', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(verre='#CFE6EC', prisme='#9CC4D0', reflet='#F4FBFC', laiton='#C9A04A', laiton2='#9C7A32', fonte='#3D4148')
    o.forme(Cy('socle', None, V(0, 0, 0), V(0, 0.06, 0), 0.13, 0.11, couleur=K['fonte'], cotes=12))
    o.forme(Cy('pied', None, V(0, 0.06, 0), V(0, 0.1, 0), 0.07, couleur=K['fonte'], cotes=10))
    y0, h, r = 0.1, 0.34, 0.15

    def verre(P):
        col = np.tile(K['verre'], (len(P), 1))
        b = ((P[:, 1] - y0) / 0.028) % 1
        col[b < 0.3] = K['prisme']
        col[(b > 0.62) & (b < 0.72)] = K['reflet']
        return col
    # le tambour : un peu bombé au milieu (deux troncs de cône)
    o.forme(Cy('bas', None, V(0, y0, 0), V(0, y0 + h / 2, 0), r * 0.86, r, cotes=16, paint=verre))
    o.forme(Cy('haut', None, V(0, y0 + h / 2, 0), V(0, y0 + h, 0), r, r * 0.86, cotes=16, paint=verre))
    # les cercles de laiton, les montants
    for i, (y, rr) in enumerate(((y0, r * 0.88), (y0 + h / 2, r * 1.02), (y0 + h, r * 0.88))):
        o.forme(T(f'cercle{i}', None, V(0, y, 0), rr, 0.012, couleur=K['laiton'], maille=0.4))
    for i in range(6):
        a = i * np.pi / 3
        x, z = np.cos(a), np.sin(a)
        o.forme(Cy(f'montant{i}', None, V(x * r * 0.88, y0, z * r * 0.88), V(x * r * 1.01, y0 + h / 2, z * r * 1.01), 0.007, couleur=K['laiton2'], cotes=5))
        o.forme(Cy(f'montant_h{i}', None, V(x * r * 1.01, y0 + h / 2, z * r * 1.01), V(x * r * 0.88, y0 + h, z * r * 0.88), 0.007, couleur=K['laiton2'], cotes=5))
    o.forme(Cy('chapeau', None, V(0, y0 + h, 0), V(0, y0 + h + 0.04, 0), r * 0.75, r * 0.3, couleur=K['laiton'], cotes=12))
    o.forme(E('bouton', None, V(0, y0 + h + 0.05, 0), V(0.02, 0.02, 0.02), couleur=K['laiton2']))
    return o
