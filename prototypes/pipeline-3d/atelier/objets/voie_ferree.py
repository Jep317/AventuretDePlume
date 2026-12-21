# La voie du petit train sur la terre ferme (lot PC) : un tronçon droit de 6 m le long de x, ballast, traverses,
# deux rails de 60 cm d'écartement, au niveau des rails du pont (pont.py) : le même train y roule. On en met
# autant que voulu bout à bout. Origine au milieu du tronçon, au sol, sur l'axe du pont (la voie est en VOIE_Z).
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets.pont import DESSUS, RAIL_H, RAIL_Z, VOIE_Z

LONG = 6.0


def decrire():
    o = Objet('voie_ferree', 'Un tronçon de voie', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(ballast='#9C968C', caillou='#7E786F', traverse='#6B4E33', rail='#5C6066', patin='#3E4146')
    hb = DESSUS - 0.045                                  # dessus du ballast : les traverses dessus, les rails au niveau du pont

    def ballast(P):
        col = np.tile(K['ballast'], (len(P), 1))
        col[np.sin(P[:, 0] * 41) * np.sin(P[:, 2] * 37) > 0.4] = K['caillou']
        return col
    o.forme(Bo('ballast', None, V(0, (hb - 0.06) / 2, VOIE_Z), V(LONG / 2, (hb + 0.06) / 2, 0.55), paint=ballast))
    o.forme(Bo('talus', None, V(0, (hb - 0.12) / 2, VOIE_Z), V(LONG / 2, (hb + 0.0) / 2, 0.72), paint=ballast))
    n = int(LONG / 0.45)
    for k in range(n):
        x = -LONG / 2 + 0.225 + k * 0.45
        o.forme(Bo(f'traverse{k}', None, V(x, hb + 0.0225, VOIE_Z), V(0.07, 0.0225, 0.5), couleur=K['traverse']))
    for z in (VOIE_Z - RAIL_Z, VOIE_Z + RAIL_Z):
        o.forme(Bo(f'rail{z}', None, V(0, DESSUS + RAIL_H / 2, z), V(LONG / 2, RAIL_H / 2, 0.022), couleur=K['rail']))
        o.forme(Bo(f'patin{z}', None, V(0, DESSUS + 0.008, z), V(LONG / 2, 0.008, 0.04), couleur=K['patin']))
    return o
