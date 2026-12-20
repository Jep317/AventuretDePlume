# Une table : un meuble sur lequel on pose des choses. `faire` en taille d'autres (table basse).
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet


def faire(ident, nom, hauteur, largeur, profondeur):
    o = Objet(ident, nom, image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B9825A', veine='#A8734E')

    def bois(P):
        k = (np.sin(P[:, 0] * 46 + np.sin(P[:, 2] * 9) * 1.5) > 0.86).astype(float) * 0.7     # quelques veines le long du plateau
        return K['bois'] + (K['veine'] - K['bois']) * k[:, None]
    lx, lz, bas = largeur / 2, profondeur / 2, hauteur - 0.04
    o.forme(Bo('plateau', None, V(0, hauteur - 0.02, 0), V(lx, 0.02, lz), paint=bois, proxy='meuble', partie='meuble'))
    for i, (x, z) in enumerate([(1, 1), (1, -1), (-1, 1), (-1, -1)]):
        o.forme(Bo(f'pied{i}', None, V(x * (lx - 0.045), bas / 2, z * (lz - 0.05)), V(0.02, bas / 2, 0.02), couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.appui('dessus', hauteur=hauteur, largeur=largeur, profondeur=profondeur)
    return o


def decrire():
    return faire('table', 'Table', 0.55, 0.95, 0.5)
