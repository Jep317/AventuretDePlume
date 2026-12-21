# Les bidons à lait de Gisèle (lot MA), près de la porte : trois bidons de fer-blanc (un couché sur le côté pour les
# laisser sécher), un seau de bois et une petite charrette à bras pour les descendre au village (son lait promis pour
# le gâteau de Rosalie). Couleurs propres aux objets de la ferme ; bois : charte des matières.
# Origine : au sol, au milieu du groupe.
import numpy as np

from fabrique.base import Bo, Cy, E, T, V, Rx, Rz
from fabrique.matieres import bois, planche
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('alpage_bidons', 'Les bidons à lait', image=256, mode='assemble', lisse=False)
    K = o.couleurs(fer='#B9BEC2', fer2='#8F959A', anneau='#6F767C', sombre='#3D4148')
    for k, (x, z, couche) in enumerate(((-0.35, 0.0, False), (0.0, -0.15, False), (0.45, 0.2, True))):
        if couche:
            o.forme(Cy(f'bidon{k}', None, V(x - 0.25, 0.17, z), V(x + 0.22, 0.17, z), 0.16, cotes=14, couleur=K['fer'], proxy='objet'))
            o.forme(Cy(f'col{k}', None, V(x + 0.22, 0.17, z), V(x + 0.34, 0.17, z), 0.09, cotes=12, couleur=K['fer2']))
        else:
            o.forme(Cy(f'bidon{k}', None, V(x, 0, z), V(x, 0.48, z), 0.16, cotes=14, couleur=K['fer'], proxy='objet'))
            o.forme(Cy(f'epaule{k}', None, V(x, 0.48, z), V(x, 0.58, z), 0.16, 0.09, cotes=14, couleur=K['fer']))
            o.forme(Cy(f'col{k}', None, V(x, 0.58, z), V(x, 0.66, z), 0.09, cotes=12, couleur=K['fer2']))
            o.forme(Cy(f'bouchon{k}', None, V(x, 0.66, z), V(x, 0.7, z), 0.1, cotes=12, couleur=K['anneau']))
            for y in (0.06, 0.42):
                o.forme(Cy(f'cercle{k}_{y}', None, V(x, y, z), V(x, y + 0.025, z), 0.165, cotes=14, couleur=K['anneau']))
    # le seau de bois
    o.forme(Cy('seau', None, V(0.1, 0, 0.42), V(0.1, 0.26, 0.42), 0.12, 0.15, cotes=12, paint=planche(axe=(0, 1, 0))))
    o.forme(Cy('seau_cercle', None, V(0.1, 0.18, 0.42), V(0.1, 0.2, 0.42), 0.145, cotes=12, couleur=K['sombre']))
    # la charrette à bras, derrière
    cx, cz = -0.1, -0.85
    o.forme(Bo('caisse', None, V(cx, 0.45, cz), V(0.55, 0.16, 0.3), paint=planche(axe=(1, 0, 0)), proxy='meuble'))
    for s in (-1, 1):
        o.forme(T(f'roue{s}', None, V(cx + 0.05, 0.3, cz + s * 0.36), 0.26, 0.035, R=Rx(np.pi / 2), paint=bois(), maille=0.5))
        o.forme(Bo(f'bras{s}', None, V(cx - 0.85, 0.5, cz + s * 0.24), V(0.4, 0.025, 0.025), R=Rz(-0.25), paint=bois(axe=(1, 0, 0))))
    o.forme(Cy('essieu', None, V(cx + 0.05, 0.3, cz - 0.38), V(cx + 0.05, 0.3, cz + 0.38), 0.025, cotes=6, couleur=K['sombre']))
    return o
