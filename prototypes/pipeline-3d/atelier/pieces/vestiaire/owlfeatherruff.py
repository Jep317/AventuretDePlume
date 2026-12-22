# La collerette de plumes : deux rangs de plumes tout autour du cou, un bouton doré devant.
import numpy as np

from fabrique.base import E, T, V, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, nuance, vers

COULEURS = ['blanc', 'rose', 'ciel', 'dore', 'violet']


def decrire(p, c):
    a = Piece('owlfeatherruff', p, 'cou', 'Collerette de plumes', image=512, tris=5200, voxel=0.0032)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    n = 22
    for rang, (dr, y, long, large, k) in enumerate(((0.9, -0.75, 0.058, 0.036, -0.1), (0.75, -0.2, 0.046, 0.033, 0.0))):
        for i in range(n):
            t = 2 * np.pi * (i + 0.5 * rang) / n
            d = V(np.sin(t), 0, np.cos(t))
            bas = unit(d * 0.62 + V(0, -1, 0))                    # elle s'écarte du cou en tombant
            F = vers(np.cross(np.cross(V(0, 1, 0), d), bas) * -1, -bas)
            if F[:, 2] @ d < 0:
                F = F * V(-1, 1, -1)
            m = o + d * (r + dr * ep) + V(0, y * ep, 0)

            def barbes(P, m=m, F=F, fond=nuance(c, k - (0.07 if i % 2 else 0))):
                q = (P - m) @ F
                col = np.clip(fond * (0.93 + 0.08 * np.sin((q[:, 1] - 0.8 * np.abs(q[:, 0])) * 620))[:, None], 0, 1)
                col[np.abs(q[:, 0]) < 0.0024] = nuance(c, -0.22)
                return col
            a.forme(E(f'plume{rang}_{i}', 'chest', m, V(large, long, 0.009), R=F, paint=barbes, couleur=c))
    a.forme(T('tour', 'chest', o + V(0, 0.3 * ep, 0), r + 0.25 * ep, 0.5 * ep, couleur=nuance(c, -0.06), proxy='corps', partie='chest'))
    a.forme(E('bouton', 'chest', o + V(0, -0.35 * ep, r + 1.75 * ep), V(0.021, 0.021, 0.013), couleur=OR))
    return a
