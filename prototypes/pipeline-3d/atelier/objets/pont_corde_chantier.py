# La longue corde du chantier à trois (23/12) : étalée en vagues sur l'eau, un nœud à chaque bout. Le long de x, origine au
# milieu. La courte corde est le même dessin, une seule vague (pont_corde_courte.py).
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def corde(id, nom, longueur, vagues):
    o = Objet(id, nom, image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(corde='#C9AE72', noeud='#A98A4E')
    n = 14 * vagues
    pts = [V(longueur * (t / n - 0.5), 0.03, 0.13 * np.sin(2 * np.pi * vagues * t / n)) for t in range(n + 1)]
    for j in range(n):
        o.forme(C(f'corde{j}', None, pts[j], pts[j + 1], 0.035, couleur=K['corde'], maille=0.3))
    for j, p in enumerate((pts[0], pts[-1])):
        o.forme(E(f'noeud{j}', None, p, V(0.065, 0.06, 0.065), couleur=K['noeud'], maille=0.3))
    return o


def decrire():
    return corde('pont_corde_chantier', 'Une longue corde', 2.4, 3)
