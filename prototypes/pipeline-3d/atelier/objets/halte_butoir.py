# La halte de la rive est (lot RE) : le butoir au bout des rails (la voie ne va pas plus loin, pour l'instant).
# Deux rails recourbés vers le haut, une traverse de bois rouge et blanc avec deux tampons. Origine : le bout de
# la voie, sur son axe, au sol ; la face des tampons regarde -x (le train qui arrive).
from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet
from objets.pont import DESSUS, RAIL_Z


def decrire():
    o = Objet('halte_butoir', 'Le butoir', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(rail='#5C6066', bois='#B8432F', blanc='#EFE9DC', tampon='#2A2C30', ballast='#9C968C')
    o.forme(Bo('ballast', None, V(0.1, 0.03, 0), V(0.45, 0.06, 0.6), couleur=K['ballast']))
    for z in (-RAIL_Z, RAIL_Z):
        o.forme(Bo(f'rail_monte{z}', None, V(0.12, DESSUS + 0.22, z), V(0.025, 0.24, 0.022), couleur=K['rail']))
        o.forme(Bo(f'jambe{z}', None, V(0.3, DESSUS + 0.16, z), V(0.2, 0.022, 0.022), couleur=K['rail']))
    def rayures(P):
        import numpy as np
        col = np.tile(K['bois'], (len(P), 1))
        col[(((P[:, 2] + P[:, 1]) / 0.16) % 1) < 0.5] = K['blanc']
        return col
    o.forme(Bo('traverse', None, V(0.06, DESSUS + 0.4, 0), V(0.07, 0.09, 0.5), paint=rayures))
    for z in (-0.3, 0.3):
        o.forme(Cy(f'tige{z}', None, V(0.0, DESSUS + 0.4, z), V(-0.14, DESSUS + 0.4, z), 0.03, couleur=K['rail'], cotes=10))
        o.forme(Cy(f'tampon{z}', None, V(-0.14, DESSUS + 0.4, z), V(-0.18, DESSUS + 0.4, z), 0.09, couleur=K['tampon'], cotes=14))
    return o
