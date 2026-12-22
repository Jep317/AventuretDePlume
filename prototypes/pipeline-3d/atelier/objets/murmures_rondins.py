# La forêt des Murmures (lot MF) : la passerelle de rondins où le sentier du haut passe le ruisseau, juste avant
# la sortie vers l'alpage. Deux gros rondins jetés d'une rive à l'autre (le long de x), des planches clouées en
# travers, une main courante faite d'une branche sur deux piquets (côté aval, +z). Origine au milieu, au niveau
# des rives ; le ruisseau coule le long de z, en dessous.
import numpy as np

from fabrique.base import Bo, C, Cy, V
from fabrique.matieres import bois, hexton, planche
from fabrique.ouvrage import Objet

L = 1.6                     # demi-longueur
Y = 0.12                    # haut des rondins


def decrire():
    o = Objet('murmures_rondins', 'La passerelle de rondins', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(ecorce=hexton('bois', 1.2))
    for i, z in enumerate((-0.32, 0.32)):
        o.forme(Cy(f'rondin{i}', None, V(-L, Y - 0.12, z), V(L, Y - 0.1, z), 0.12, paint=bois(axe=(1, 0, 0)), cotes=10))
    g = np.random.default_rng(3)
    for i in range(11):
        x = -L + 0.2 + i * (2 * L - 0.4) / 10
        o.forme(Bo(f'planche{i}', None, V(x, Y + 0.025, g.uniform(-0.03, 0.03)), V(0.12, 0.022, 0.5 + g.uniform(-0.04, 0.04)), paint=planche(axe=(0, 0, 1))))
    for i, x in enumerate((-L + 0.15, L - 0.15)):
        o.forme(Cy(f'piquet{i}', None, V(x, -0.3, 0.6), V(x, 0.85, 0.6), 0.045, couleur=K['ecorce'], cotes=7))
    o.forme(C('main', None, V(-L + 0.1, 0.82, 0.6), V(L - 0.1, 0.8, 0.6), 0.04, 0.035, paint=bois(axe=(1, 0, 0)), maille=0.4))
    o.appui('dessus', hauteur=Y + 0.05, largeur=2 * L, profondeur=1.0)
    return o
