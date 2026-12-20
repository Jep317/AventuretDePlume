# Une table basse : un meuble sur lequel on pose des choses.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('table', 'Table', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B9825A', veine='#A8734E')

    def bois(P):
        k = (np.sin(P[:, 0] * 46 + np.sin(P[:, 2] * 9) * 1.5) > 0.86).astype(float) * 0.7     # quelques veines le long du plateau
        return K['bois'] + (K['veine'] - K['bois']) * k[:, None]
    o.forme(Bo('plateau', None, V(0, 0.53, 0), V(0.475, 0.02, 0.25), paint=bois, proxy='meuble', partie='meuble'))
    for i, (x, z) in enumerate([(0.43, 0.2), (0.43, -0.2), (-0.43, 0.2), (-0.43, -0.2)]):
        o.forme(Bo(f'pied{i}', None, V(x, 0.255, z), V(0.02, 0.255, 0.02), couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.appui('dessus', hauteur=0.55, largeur=0.95, profondeur=0.5)
    return o
