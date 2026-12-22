# La doudoune : de gros boudins de duvet empilés autour du tronc, une fermeture à glissière devant, un col gonflé.
import numpy as np

from fabrique.base import C, T, V, bruit, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import coque, nuance, tombe

COULEURS = ['orange', 'bleu', 'rose', 'vert', 'noir']


def decrire(p, c):
    a = Piece('puffer', p, 'corps', 'Doudoune', image=512, tris=7000, voxel=0.004)
    cou, bas = p.info['ancres']['cou'], p.info['ancres']['tronc']['bas']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    fond, creux, zip_ = nuance(c, 0), nuance(c, -0.3), nuance(c, -0.45)
    haut, n = o[1] - 0.2 * ep, 4
    pas = (haut - bas) / n

    def duvet(P):
        """Plus sombre au creux des coutures, de petits plis en travers, un reflet sur le dessus."""
        k = np.abs(((P[:, 1] - bas) / pas) % 1.0 - 0.5) * 2         # 0 au milieu d'un boudin, 1 à la couture
        t = np.arctan2(P[:, 0], P[:, 2])
        plis = bruit(np.stack([t * 14, P[:, 1] * 30, 0 * t], axis=1), 1.0)
        col = fond + (creux - fond) * np.clip((k - 0.84 + 0.2 * (plis - 0.5)) / 0.16, 0, 1)[:, None]
        reflet = np.clip(1 - np.abs(((P[:, 1] - bas) / pas) % 1.0 - 0.66) / 0.16, 0, 1) * (plis > 0.45)
        col = col + (nuance(c, 0.4) - col) * (0.3 * reflet)[:, None]
        z = (np.abs(P[:, 0]) < 0.0075) & (P[:, 2] > 0)
        col[z] = zip_
        dents = z & (np.abs(P[:, 0]) < 0.0035) & (((P[:, 1] / 0.007) % 1.0) < 0.55)
        col[dents] = (0.86, 0.87, 0.9)
        return col
    coque(a, p, 0.006, bas, duvet, c)
    S = tombe(p, 0.003, bas - 0.002, haut)
    g = [p.part(q) for q in p.info['ancres']['tronc']['formes']]
    for i in range(n):
        y = bas + (i + 0.5) * pas
        # le tour du tronc à cette hauteur : sa peau, pas le tissu tendu
        tours = [q.r * max(1 - ((y - q.c[1]) / q.r[1]) ** 2, 0) ** 0.5 for q in g]
        rx, rz = max(q[0] for q in tours), max(q[2] for q in tours)
        pts = [V(rx * np.sin(t), y, rz * np.cos(t)) for t in np.linspace(0, 2 * np.pi, 33)]
        for k in range(32):                                          # un boudin plus haut que profond
            a.forme(C(f'boudin{i}_{k}', 'chest', pts[k], pts[k + 1], 0.56 * pas, plat=0.021 / (0.56 * pas), face=unit((pts[k] + pts[k + 1]) * V(1, 0, 1)), paint=duvet, couleur=c, epouse=True))
    tire = S(0, haut - 0.55 * pas) + V(0, 0, 0.02)
    a.forme(C('tirette', 'chest', tire, tire - V(0, 0.022, 0), 0.0055, plat=0.7, couleur='#DDDFE6', epouse=True))
    a.forme(T('col', 'chest', o - V(0, 0.05 * ep, 0), r + 0.02 * ep, 0.72 * ep, couleur=nuance(c, -0.1)))
    return a
