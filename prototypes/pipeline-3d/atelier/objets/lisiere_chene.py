# La lisière de la forêt (lot RE, lieu foret.lisiere) : un grand chêne, bien plus haut que les arbres du village
# (7 m), tronc large aux racines apparentes, branches basses, houppier en touffes (village_arbre.faire, repris).
# Origine au pied du tronc.
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet
from objets.village_arbre import faire


def decrire():
    o = Objet('lisiere_chene', 'Un grand chêne de la lisière', image=512, mode='assemble', lisse=False)
    o.decor()
    faire(o, h=4.6, r=2.6, tronc='#6B4E33', feuilles=('#3F7A36', '#4E8A3E', '#356B2E'), graine=11,
          branches=((1.9, 4.4, 0.6), (-1.7, 4.9, -0.8), (0.4, 5.0, 1.9), (-0.6, 4.3, -1.9)))
    K = o.couleurs(racine='#5E4430', mousse='#6E9A4A')
    for i in range(6):
        a = i * np.pi / 3 + 0.3
        o.forme(C(f'racine{i}', None, V(0.1 * np.cos(a), 0.35, 0.1 * np.sin(a)), V(0.85 * np.cos(a), -0.05, 0.85 * np.sin(a)), 0.16, 0.05, couleur=K['racine']))
    o.forme(E('mousse', None, V(0.3, 0.05, 0.35), V(0.4, 0.08, 0.3), couleur=K['mousse'], maille=0.3))
    return o
