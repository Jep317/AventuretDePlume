# Le manteau de Noël : un drap de couleur bordé de fourrure blanche, un gros col, une ceinture noire à boucle dorée.
import numpy as np

from fabrique.base import C, T, V, poil_sur, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, OR, ligne, manteau, nuance

COULEURS = ['rouge', 'vert', 'bleu', 'violet']


def decrire(p, c):
    a = Piece('santacoat', p, 'corps', 'Manteau de Noël', image=512, tris=7000, voxel=0.0038, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']

    def drap(P):
        return trame_sur(np.tile(nuance(c, 0), (len(P), 1)), P, pas=0.0035, force=0.07)

    def fourrure(P):
        return poil_sur(np.tile(BLANC, (len(P), 1)), P, pas=0.005, long=2.0, force=0.13)
    S, g, d, bas = manteau(a, p, c, drap, ouvre=(0.2, 0.26, 0.2), evase=0.03)
    for nom, pts in (('bordG', g), ('bordD', d), ('ourlet', bas)):
        ligne(a, nom, pts, 0.0165, couleur=BLANC, paint=fourrure, epouse=nom != 'ourlet')
    a.forme(T('col', 'chest', o - V(0, 0.25 * ep, 0), r + 0.12 * ep, 0.75 * ep, couleur=BLANC, paint=fourrure))
    g_ = p.part(p.info['ancres']['tronc']['formes'][0]).c                 # le milieu du ventre
    # La ceinture fait tout le tour, par-dessus les bords.
    y = g_[1] - 0.012
    tour = [S(t, y) for t in np.linspace(0, 2 * np.pi, 41)]
    for i in range(40):
        n = unit((tour[i] + tour[i + 1]) * V(1, 0, 1))
        dev = 0.007 if 1 < i < 38 else 0.012
        a.forme(C(f'ceinture{i}', 'hips', tour[i] + dev * n, tour[i + 1] + dev * n, 0.02, plat=0.4, face=n, couleur='#3A3D52', epouse=True))
    m = S(0, y) + V(0, 0, 0.02)
    coins = [m + V(x * 0.034, z * 0.027, 0) for x, z in ((1, 1), (-1, 1), (-1, -1), (1, -1), (1, 1))]
    ligne(a, 'boucle', coins, 0.0065, couleur=OR, epouse=True)
    a.forme(C('ardillon', 'hips', m + V(-0.034, 0, 0.002), m + V(0.012, 0, 0.002), 0.0045, couleur=OR, epouse=True))
    return a
