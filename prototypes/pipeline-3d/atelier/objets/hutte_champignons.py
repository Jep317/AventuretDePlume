# Farce de la hutte (lot F3) : trois champignons rouges à pois blancs dans l'herbe ; quand on les touche, ils
# s'écrasent un peu et font « pouf » (un nuage de spores). Origine au sol.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_champignons', 'Des champignons', image=128, mode='assemble', lisse=True)
    K = o.couleurs(pied='#F2EAD8', chapeau='#D8402E', pois='#FAF6EE', herbe='#6E9E44')
    for i, (x, z, h, r) in enumerate(((0, 0, 0.13, 0.075), (0.1, 0.05, 0.08, 0.05), (-0.07, 0.07, 0.06, 0.04))):
        o.forme(C(f'pied{i}', None, V(x, 0, z), V(x, h, z), r * 0.35, r * 0.28, couleur=K['pied'], maille=0.3))
        o.forme(E(f'chapeau{i}', None, V(x, h, z), V(r, r * 0.6, r), couleur=K['chapeau'], maille=0.4))
        for k, (dx, dy, dz) in enumerate(((0.4, 0.45, 0.2), (-0.35, 0.5, 0.3), (0.0, 0.55, -0.4), (0.1, 0.3, 0.75), (-0.6, 0.25, -0.35))):
            o.forme(E(f'pois{i}_{k}', None, V(x + dx * r, h + dy * r, z + dz * r), V(r * 0.18, r * 0.08, r * 0.18), couleur=K['pois'], maille=0.25))
    for k in range(5):
        o.forme(C(f'herbe{k}', None, V(-0.1 + k * 0.05, 0, 0.12 - (k % 2) * 0.2), V(-0.11 + k * 0.05, 0.07, 0.13 - (k % 2) * 0.2), 0.006, 0.002, couleur=K['herbe'], maille=0.25))
    return o
