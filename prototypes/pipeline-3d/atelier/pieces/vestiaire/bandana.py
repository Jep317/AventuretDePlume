# Le foulard : un triangle à pois blancs sur le buste, roulé autour du cou, noué dans le dos avec deux petits bouts.
import numpy as np

from fabrique.base import C, E, T, V, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import les, ligne, nuance, tombe

COULEURS = ['rouge', 'bleu', 'jaune', 'vert']


def decrire(p, c):
    a = Piece('bandana', p, 'cou', 'Foulard', image=512, tris=4200, voxel=0.003, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    fond, sombre = nuance(c, 0), nuance(c, -0.2)
    haut, L, W = o[1] - 0.35 * ep, 0.165, 1.0                          # la longueur de la pointe, le demi-angle du triangle

    def pois(P):
        """Des pois en quinconce, comptés sur la surface (l'angle, la hauteur)."""
        t = np.arctan2(P[:, 0], P[:, 2]) * r
        v = (o[1] - 0.012 - P[:, 1]) / 0.034
        rang = np.round(v)
        u = t / 0.05 + 0.5 * (rang % 2)
        d = np.hypot((u - np.round(u)) * 0.05, (v - rang) * 0.034)
        col = trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.003, force=0.06)
        col[d < 0.0095] = 1.0
        return col
    S = tombe(p, 0.0205, haut - L - 0.02, o[1])                         # la place d'un pull ou d'un manteau dessous
    G = les(a, 'pan', S, lambda y: (-W, W), lambda t: haut, lambda t: haut - L * (1 - abs(t) / W) - 0.003, c, pois, lignes=6, colonnes=26, epais=0.0055)
    ligne(a, 'ourlet', G[-1], 0.0055, os_='chest', couleur=sombre, epouse=True)
    a.forme(T('roule', 'chest', o - V(0, 0.2 * ep, 0), r + 0.2 * ep, 0.44 * ep, paint=pois, couleur=c))
    m = V(0, o[1] - 0.3 * ep, o[2] - r - 0.65 * ep)
    a.forme(E('noeud', 'chest', m, V(0.022, 0.019, 0.014), couleur=sombre))
    for s in (1, -1):
        b = m + V(s * 0.045, -0.05, -0.004)
        a.forme(C(f'bout{s}', 'chest', m, b, 0.009, 0.0175, plat=0.4, face=unit(V(0, 0.1, 1)), paint=pois, couleur=c))
    return a
