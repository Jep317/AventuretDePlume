# Au matin après la crue (lot TH) : la laisse de crue le long de la berge ouest (un cordon de brindilles, de feuilles et
# d'herbes couchées, là où l'eau est montée), de la boue déposée au bord, des flaques dans l'herbe. Origine : le repère
# du lieu (la page la pose en (0, 0)).
import numpy as np

from fabrique.base import Cy, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._hutte import RIV
from objets._tempete import BOUE


def decrire():
    o = Objet('tempete_laisse', 'La laisse de crue et les flaques du matin', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(brin=hexton('bois', 2.0), brin2=hexton('planche', 2.5), feuille=hexton('feuillage', 1.8), boue=BOUE[1], flaque=hexton('eau', 2.2), herbe=hexton('herbe', 1.6))
    g = np.random.default_rng(31)
    x0 = -RIV - 0.3
    for i in range(46):
        z = -1.9 + i * 0.22 + g.uniform(-0.05, 0.05)
        x = x0 - 0.15 + 0.06 * np.sin(z * 1.7) + g.uniform(-0.04, 0.04)
        a = g.uniform(0, np.pi)
        d = V(np.cos(a), 0, np.sin(a)) * g.uniform(0.08, 0.16)
        o.forme(Cy(f'brin{i}', None, V(x, 0.015, z) - d, V(x, 0.02, z) + d, 0.009, couleur=K['brin'] if i % 3 else K['brin2'], cotes=4))
        if i % 4 == 0:
            o.forme(E(f'feuille{i}', None, V(x + 0.05, 0.012, z + 0.05), V(0.05, 0.008, 0.035), couleur=K['feuille'], maille=0.5))
    # la boue déposée en bas du talus (bande sombre entre la laisse et l'eau)
    for i in range(6):
        o.forme(E(f'boue{i}', None, V(x0 + 0.12, -0.02, -1.4 + i * 1.75), V(0.22, 0.03, 0.85), couleur=K['boue'], maille=0.5))
    # des flaques dans l'herbe : la pluie de la nuit
    for i, (x, z, r) in enumerate(((-3.6, 1.6, 0.35), (-5.0, -0.4, 0.28), (-4.2, 2.6, 0.22), (-5.9, 1.2, 0.4), (-3.4, -1.0, 0.2))):
        o.forme(E(f'flaque{i}', None, V(x, 0.006, z), V(r, 0.006, r * 0.7), couleur=K['flaque'], maille=0.4))
    return o
