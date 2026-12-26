# La forêt des Murmures (lot MF du chapitre « Là-haut ») : un grand arbre de la forêt, bien plus haut que Plume
# et que le chêne de la lisière (10 m) : un tronc droit et large, des racines qui serpentent, des branches qui
# partent haut, un houppier haut et large. Sous les houppiers, on voit loin entre les troncs (on ne marche pas
# dans un mur de feuilles). Bois et feuillage de la palette (charte des matières). Origine au pied du tronc.
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets.village_arbre import faire


def decrire():
    o = Objet('murmures_grand_arbre', 'Un grand arbre de la forêt des Murmures', image=512, mode='assemble', lisse=False)
    o.decor()
    faire(o, h=6.6, r=3.0, tronc=hexton('bois', 1.7), feuilles=(hexton('feuillage', 0.9), hexton('feuillage', 1.5), hexton('feuillage', 0.6)), graine=17,
          branches=((2.2, 6.4, 0.5), (-2.0, 6.9, -0.9), (0.5, 7.2, 2.1), (-0.7, 6.2, -2.2), (1.4, 5.6, -1.6)))
    K = o.couleurs(racine=hexton('bois', 1.2), mousse=hexton('herbe', 0.9))
    g = np.random.default_rng(5)
    for i in range(7):
        a = i * 2 * np.pi / 7 + g.uniform(-0.2, 0.2)
        L = g.uniform(1.0, 1.6)
        o.forme(C(f'racine{i}', None, V(0.12 * np.cos(a), 0.5, 0.12 * np.sin(a)), V(L * np.cos(a), -0.06, L * np.sin(a)), 0.2, 0.05, couleur=K['racine'], maille=0.4))
    for i, (x, z) in enumerate(((0.45, 0.3), (-0.4, 0.35), (0.1, -0.5))):
        o.forme(E(f'mousse{i}', None, V(x, 0.06, z), V(0.35, 0.07, 0.25), couleur=K['mousse'], maille=0.3))
    return o
