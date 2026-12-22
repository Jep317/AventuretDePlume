# Le tutu : trois volants de tulle froncés qui s'ouvrent autour du ventre, bord festonné, une ceinture de satin et son nœud dans le dos.
import numpy as np

from fabrique.base import C, E, V, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import TEINTES, anneau, nuance

COULEURS = ['rose', 'violet', 'ciel', 'blanc']


def decrire(p, c):
    a = Piece('tutu', p, 'corps', 'Tutu', image=512, tris=8000, voxel=0.0034, plusieurs=True)
    g = p.part(p.info['ancres']['tronc']['formes'][0])                 # le ventre
    ceinture = g.c[1] - 0.012
    if c == TEINTES['blanc']:
        vif, pale, satin = nuance('#F3F1F6', 0), nuance('#FFFFFF', 0), nuance('#D9D6E4', 0)
    else:
        vif, pale, satin = nuance(c, 0.08), nuance(c, 0.45), nuance(c, -0.15)

    def volant(nom, y0, dy, sort, teinte):
        """Un volant : des lés qui partent du ventre, s'écartent en descendant et ondulent."""
        h = (1 - ((y0 - g.c[1]) / g.r[1]) ** 2) ** 0.5
        plis = 16

        def pt(t, k):
            onde = np.cos(t * plis)
            d = 0.004 + sort * k ** 0.85 + 0.007 * k * onde
            y = y0 - dy * k * (1 + 0.1 * onde)
            return V(g.c[0] + (g.r[0] * h + d) * np.sin(t), y, g.c[2] + (g.r[2] * h + d) * np.cos(t))

        def tulle(P):
            """Des fronces : plus clair sur le dessus des plis et vers le bord."""
            t = np.arctan2((P[:, 0] - g.c[0]) / g.r[0], (P[:, 2] - g.c[2]) / g.r[2])
            k = np.clip((y0 - P[:, 1]) / dy, 0, 1)
            m = 0.55 + 0.25 * np.cos(t * plis) + 0.12 * np.cos(t * plis * 5) + 0.25 * (k - 0.5)
            col = nuance(teinte, -0.16) + (nuance(teinte, 0.35) - nuance(teinte, -0.16)) * np.clip(m, 0, 1)[:, None]
            return col
        N = 96
        for j in range(N):
            t, u = 2 * np.pi * j / N, 2 * np.pi / N
            for i in range(3):
                A, B = pt(t, i / 3), pt(t, (i + 1) / 3)
                tr = pt(t + u, (i + 1) / 3) - pt(t - u, (i + 1) / 3)
                large = 0.42 * np.linalg.norm(tr)
                a.forme(C(f'{nom}{i}_{j}', 'hips', A, B, large, plat=0.0048 / large, face=unit(np.cross(tr, B - A)), paint=tulle, couleur=teinte))
    volant('dessous', ceinture - 0.042, 0.046, 0.04, pale)
    volant('dessus', ceinture - 0.008, 0.048, 0.042, vif)
    anneau(a, 'ceinture', 'hips', V(g.c[0], ceinture, g.c[2]), g.r[0] + 0.004, g.r[2] + 0.004, 0.0125, couleur=satin)
    m = V(0, ceinture + 0.004, g.c[2] - g.r[2] - 0.016)                  # le nœud, dans le dos
    a.forme(E('noeud', 'hips', m, V(0.014, 0.016, 0.012), couleur=nuance(satin, -0.12)))
    for s in (1, -1):
        for d in (0.012, -0.012):
            a.forme(C(f'coque{s}{d}', 'hips', m + V(s * 0.006, 0, 0), m + V(s * 0.052, d + 0.006, 0.002), 0.008, 0.015, plat=0.55, face=V(0, 0, 1), couleur=satin))
    return a
