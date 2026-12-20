# Une chaise : un meuble où l'on s'assoit. `faire` en taille d'autres (la hauteur d'assise suit le
# personnage, comme la table basse). Origine au sol, au milieu ; l'assise regarde +z (le dossier est en -z).
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet


def faire(ident, nom, assise, largeur=None, profondeur=None, dossier=None):
    largeur = largeur or assise * 1.2
    profondeur = profondeur or assise * 1.1
    dossier = dossier or assise * 0.95
    o = Objet(ident, nom, image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B9825A', veine='#A8734E', coussin='#D96B5F')

    def bois(P):
        k = (np.sin(P[:, 0] * 46 + np.sin(P[:, 2] * 9) * 1.5) > 0.86).astype(float) * 0.7
        return K['bois'] + (K['veine'] - K['bois']) * k[:, None]
    lx, lz, ep, pied = largeur / 2, profondeur / 2, 0.022, 0.018
    haut = assise - ep
    o.forme(Bo('assise', None, V(0, assise - ep / 2, 0), V(lx, ep / 2, lz), paint=bois, proxy='meuble', partie='meuble'))
    for i, (x, z) in enumerate([(1, 1), (1, -1), (-1, 1), (-1, -1)]):
        o.forme(Bo(f'pied{i}', None, V(x * (lx - pied), haut / 2, z * (lz - pied)), V(pied, haut / 2, pied), couleur=K['bois'], proxy='meuble', partie='meuble'))
    for i, x in enumerate((1, -1)):                                     # les montants du dossier prolongent les pieds arrière
        o.forme(Bo(f'montant{i}', None, V(x * (lx - pied), assise + dossier / 2, -(lz - pied)), V(pied, dossier / 2, pied), couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.forme(Bo('traverse', None, V(0, assise + dossier - 0.04, -(lz - pied)), V(lx - 2 * pied, 0.035, pied * 0.8), paint=bois, proxy='meuble', partie='meuble'))
    o.forme(Bo('barreau', None, V(0, assise + dossier * 0.4, -(lz - pied)), V(lx - 2 * pied, 0.012, pied * 0.6), couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.appui('assise', hauteur=assise, largeur=largeur - 2 * pied, profondeur=profondeur - 2 * pied)
    return o


def decrire():
    return faire('chaise', 'Chaise', 0.28)
