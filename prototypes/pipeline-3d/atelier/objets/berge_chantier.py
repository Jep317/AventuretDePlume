# Le chantier du radeau (défi plan-du-radeau) : deux rondins posés sur des pierres, qui descendent de la grève
# vers l'eau ; les écureuils y couchent les troncs côte à côte, en travers. Cinq emplacements, un de plus
# que les troncs du radeau, de la berge (k = 0) vers l'eau (k = 4) : une prise « place.k » (genre place, comme le pont d'essai du lot PE),
# `long` = le sens du tronc posé. Rien n'est écrit. Places : plume (côté berge), noisette et moka (aux bouts).
# Repère : x vers l'eau, z le long de la berge, origine au sol sous le milieu du chantier.
import numpy as np

from objets._berge import N, PAS, RAIL, RAIL_H, TRONC_L, TRONC_R, x_tronc
from fabrique.base import Cy, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('berge_chantier', 'Le chantier du radeau', image=256, mode='assemble', lisse=False)
    K = o.couleurs(rondin='#8A7356', rondin2='#6E5B44', pierre='#9A948A', pierre2='#848076', coupe='#D9BF8E')
    g = np.random.default_rng(3)
    x0, x1 = x_tronc(1) - 0.35, x_tronc(N) + 0.55            # les rondins dépassent côté eau : on y fait glisser le radeau

    def rondin(P):
        col = np.tile(K['rondin'], (len(P), 1))
        col[np.sin(P[:, 0] * 23 + np.arctan2(P[:, 1], P[:, 2]) * 5) > 0.5] = K['rondin2']
        col[(P[:, 0] < x0 + 0.004) | (P[:, 0] > x1 - 0.004)] = K['coupe']
        return col
    for s in (-1, 1):
        z = s * 0.38
        o.forme(Cy(f'rail{s}', None, V(x0, RAIL_H - RAIL, z), V(x1, RAIL_H - RAIL, z), RAIL, paint=rondin, cotes=10, proxy='meuble'))
        for i, x in enumerate((x0 + 0.12, 0.0, x1 - 0.15)):
            o.forme(E(f'pierre{s}{i}', None, V(x, 0.015, z + g.uniform(-0.05, 0.05)), V(0.09, 0.045, 0.08), couleur=K['pierre' if i % 2 else 'pierre2'], maille=0.35))
    for k in range(0, N + 1):
        o.prise(f'place.{k}', 'place', centre=[x_tronc(k), RAIL_H, 0], long=[0, 0, 1], largeur=PAS)
    # où l'on touche le radeau pour le pousser (geste « maintenir ») : tout le dessus des troncs posés
    o.zone('radeau', (0, RAIL_H + TRONC_R, 0), (N * PAS / 2 + 0.02, TRONC_R + 0.02, TRONC_L / 2))
    o.place('plume', (x_tronc(1) - 0.53, 0.0), np.pi / 2)        # côté berge, tournée vers l'eau
    o.place('noisette', (0.0, -TRONC_L / 2 - 0.25), 0.0)
    o.place('moka', (0.0, TRONC_L / 2 + 0.25), np.pi)
    o.appui('troncs', RAIL_H, N * PAS, TRONC_L)
    return o
