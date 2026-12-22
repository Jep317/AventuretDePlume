# Une petite branche feuillue que la crue emporte (lot TH) : la page en fait descendre plusieurs au fil de l'eau, plus
# vite que le courant ordinaire. Origine au milieu, au niveau de l'eau.
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._tempete import feuillage


def decrire():
    o = Objet('tempete_debris', 'Une branche emportée par la crue', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(ecorce=hexton('bois', 1.4), feuille=hexton('feuillage', 1.2), feuille2=hexton('feuillage', 2.3))
    feu = feuillage(K['feuille2'], K['feuille'])
    o.forme(C('tige', None, V(-0.32, 0, 0), V(0.32, 0.02, 0.04), 0.022, 0.012, couleur=K['ecorce'], maille=0.35))
    o.forme(C('fourche', None, V(0.05, 0.01, 0.01), V(0.25, 0.04, -0.16), 0.012, couleur=K['ecorce'], maille=0.35))
    for i, p in enumerate((V(0.3, 0.03, 0.06), V(0.24, 0.04, -0.18), V(-0.1, 0.02, 0.08))):
        o.forme(E(f'touffe{i}', None, p, V(0.1, 0.05, 0.08), paint=feu, maille=0.4))
    return o
