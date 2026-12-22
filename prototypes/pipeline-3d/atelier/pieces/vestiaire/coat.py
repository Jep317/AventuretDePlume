# Le manteau : deux pans de drap ouverts sur le ventre, un col rabattu, des revers cousus, des boutons dorés, deux poches.
import numpy as np

from fabrique.base import C, E, T, V, Yu, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, ligne, manteau, nuance, vers

COULEURS = ['marron', 'rouge', 'bleu', 'vert', 'marine']


def decrire(p, c):
    a = Piece('coat', p, 'corps', 'Manteau', image=512, tris=6500, voxel=0.0038, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    fond, sombre = nuance(c, 0), nuance(c, -0.25)

    def drap(P):
        return trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.004, force=0.05, serge=True)
    S, g, d, bas = manteau(a, p, c, drap)
    for nom, pts in (('bordG', g), ('bordD', d), ('ourlet', bas)):
        ligne(a, nom, pts, 0.0095, couleur=sombre, epouse=nom != 'ourlet')
    # Le col : un tour, et deux pointes rabattues devant.
    a.forme(T('col', 'chest', o - V(0, 0.15 * ep, 0), r + 0.05 * ep, 0.55 * ep, couleur=sombre))
    for s in (1, -1):
        A, B = S(s * 0.46, o[1] - 0.7 * ep), S(s * 0.44, o[1] - 3.1 * ep)
        n = unit(A * V(1, 0, 1))
        a.forme(C(f'revers{s}', 'chest', A + 0.006 * n, B + 0.006 * n, 1.3 * ep, 0.3 * ep, plat=0.22, face=n, couleur=sombre, epouse=True))
    for i, y in enumerate((0.44, 0.365, 0.29)):                     # les boutons, d'un seul côté
        P = S(-0.55, y)
        n = unit(P * V(1, 0, 1))
        a.forme(E(f'bouton{i}', 'chest', P + 0.008 * n, V(0.0135, 0.0135, 0.007), R=vers(n), couleur=OR, epouse=True))
    for s in (1, -1):                                              # les poches
        A, B = S(s * 0.78, 0.285), S(s * 1.08, 0.285)
        n = unit((A + B) * V(1, 0, 1))
        a.forme(C(f'poche{s}', 'hips', A + 0.004 * n, B + 0.004 * n, 0.019, plat=0.5, face=n, couleur=nuance(c, -0.18)))
    return a
