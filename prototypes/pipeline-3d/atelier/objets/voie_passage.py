# Un passage de planches à travers la voie, là où un sentier la coupe : des planches entre les rails et de chaque côté,
# au ras des rails, pour marcher dessus. Même repère que voie_ferree.py (la voie le long de x, axe en z = VOIE_Z).
from fabrique.base import Bo, V
from fabrique.matieres import planche, ton
from fabrique.ouvrage import Objet
from objets.pont import DESSUS, RAIL_H, RAIL_Z, VOIE_Z


def decrire():
    o = Objet('voie_passage', 'Un passage à travers la voie', image=256, mode='assemble', lisse=False)
    o.decor()
    h = DESSUS + RAIL_H - 0.012
    for k, z in enumerate((-0.68, -0.46, -0.16, 0.0, 0.16, 0.46, 0.68)):
        dz = 0.1 if abs(z) > RAIL_Z else 0.072
        o.forme(Bo(f'planche{k}', None, V(0.03 * (-1) ** k, h - 0.03, VOIE_Z + z), V(0.62, 0.03, dz), couleur=ton('planche', 1.4 + (k % 3) * 0.35)))
    for s in (-1, 1):                                   # le petit talus où l'on monte
        o.forme(Bo(f'marche{s}', None, V(0, h * 0.25, VOIE_Z + s * 0.9), V(0.58, h * 0.25, 0.13), couleur=ton('terre', 2.4)))
    return o
