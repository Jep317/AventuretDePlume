# Le ciré : un manteau lisse et brillant, une capuche rabattue dans le dos, des brandebourgs sombres, deux poches à rabat.
import numpy as np

from fabrique.base import C, E, T, V, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import ligne, manteau, nuance

COULEURS = ['jaune', 'rouge', 'bleu', 'vert']


def decrire(p, c):
    a = Piece('raincoat', p, 'corps', 'Ciré', image=512, tris=6500, voxel=0.0038, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    fond, sombre, clair = nuance(c, 0), nuance(c, -0.25), nuance(c, 0.55)

    def cire(P):
        """Une toile lisse : de longs reflets clairs, qui suivent les plis."""
        t = np.arctan2(P[:, 0], P[:, 2])
        k = np.clip(np.cos(t * 9 + 0.8) - 0.8, 0, 1) / 0.2 * np.clip(np.sin((P[:, 1] - 0.2) / 0.3 * np.pi), 0, 1)
        return fond + (clair - fond) * (0.4 * k)[:, None]
    S, g, d, bas = manteau(a, p, c, cire, ouvre=(0.22, 0.32, 0.26), evase=0.08)
    for nom, pts in (('bordG', g), ('bordD', d), ('ourlet', bas)):
        ligne(a, nom, pts, 0.009, couleur=sombre, epouse=nom != 'ourlet')
    # La capuche rabattue : un gros pli autour de la nuque, qui retombe en poche au milieu du dos.
    a.forme(T('col', 'chest', o - V(0, 0.1 * ep, 0), r + 0.05 * ep, 0.5 * ep, couleur=nuance(c, -0.15)))
    ts = np.linspace(1.5, 2 * np.pi - 1.5, 15)
    pts = [S(t, o[1] - 0.2 * ep - 0.035 * np.sin((t - 1.5) / (2 * np.pi - 3) * np.pi)) * V(1.03, 1, 1.03) for t in ts]
    for i in range(14):
        k = [0.35 + 0.65 * np.sin((x - 1.5) / (2 * np.pi - 3) * np.pi) for x in (ts[i], ts[i + 1])]
        a.forme(C(f'capuche{i}', 'chest', pts[i], pts[i + 1], 1.25 * ep * k[0], 1.25 * ep * k[1], plat=0.7, face=unit(pts[i] * V(1, 0, 1)), couleur=nuance(c, -0.15), paint=None))
    for i, y in enumerate((0.45, 0.375, 0.3)):                      # les brandebourgs : une patte sombre qui traverse
        P, Q = S(-0.42, y), S(-0.62, y + 0.006)
        n = unit(P * V(1, 0, 1))
        a.forme(C(f'patte{i}', 'chest', P + 0.009 * n, Q + 0.009 * n, 0.0085, plat=0.7, face=n, couleur='#3A3D52', epouse=True))
    for s in (1, -1):
        for j, (y, m, k) in enumerate(((0.268, 0.021, -0.15), (0.29, 0.012, -0.3))):
            A, B = S(s * 0.74, y), S(s * 1.04, y)
            n = unit((A + B) * V(1, 0, 1))
            a.forme(C(f'poche{j}{s}', 'hips', A + (0.003 + 0.004 * j) * n, B + (0.003 + 0.004 * j) * n, m, plat=0.5, face=n, couleur=nuance(c, k)))
    return a
