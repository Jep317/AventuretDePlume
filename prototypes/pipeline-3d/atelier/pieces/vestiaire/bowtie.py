# Le nœud papillon : un fin ruban autour du cou, deux ailes de tissu plissé, un nœud au milieu.
import numpy as np

from fabrique.base import C, E, T, V, Yu, trame_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance

COULEURS = ['rouge', 'noir', 'violet', 'jaune', 'bleu']


def decrire(p, c):
    a = Piece('bowtie', p, 'cou', 'Nœud papillon', image=256, tris=2600, voxel=0.0026, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou.get('epais', 0.3 * cou['rayon'])
    a.forme(T('ruban', 'chest', o + V(0, -0.35 * ep, 0), r - 0.15 * ep, 0.24 * ep, couleur=nuance(c, -0.2)))
    m = o + V(0, -0.55 * ep, r + 1.0 * ep)
    L = 0.52 * r                                                  # la longueur d'une aile

    def plis(P):
        q = P - m
        k = np.arctan2(q[:, 1], np.abs(q[:, 0]) + 1e-6)          # des plis qui partent du nœud
        t = np.clip(1 - np.abs(q[:, 0]) / L, 0, 1)
        col = nuance(c, 0) * (1 - 0.2 * t * (0.5 + 0.5 * np.cos(k * 14)))[:, None]
        return trame_sur(np.clip(col, 0, 1), P, pas=0.003, force=0.05)
    for s in (1, -1):
        for j, dy in enumerate((0.42, 0.14, -0.14, -0.42)):       # une aile : quatre boudins en éventail, le bord droit
            b = m + V(s * 0.86 * L, dy * L, -0.3 * ep)
            a.forme(C(f'aile{j}{s}', 'chest', m + V(s * 0.12 * L, 0, 0), b, 0.13 * L, 0.16 * L, plat=0.75, face=V(s * 0.3, 0, 1), paint=plis, couleur=c))
    a.forme(E('noeud', 'chest', m + V(0, 0, 0.12 * ep), V(0.19 * L, 0.24 * L, 0.6 * ep), couleur=nuance(c, -0.2), proxy='corps', partie='chest'))
    return a
