# Le petit nid : des brindilles tressées en rond autour de chaque patte. Debout, les deux se touchent et ne font qu'un nid ;
# en marchant, chacun suit sa patte.
import numpy as np

from fabrique.base import SIDES, C, E, V, bruit, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance

COULEURS = ['marron', 'dore', 'orange', 'vert']


def decrire(p, c):
    a = Piece('owlnest', p, 'pieds', 'Petit nid', image=512, tris=6000, voxel=0.0034, plusieurs=True)
    pd = p.info['ancres']['pieds']
    tons = [nuance(c, 0), nuance(c, -0.3), nuance(c, 0.35), nuance(c, -0.12)]
    for nom, s in SIDES:
        an, os_ = pd['cheville' + nom], 'foot' + nom
        m = V(an[0] + s * 0.009, 0, an[2] + 0.028)
        rng = np.random.default_rng(5 if s > 0 else 9)
        rx, rz = 0.082, 0.1

        def paille(ton):
            return lambda P: np.clip(ton * (0.86 + 0.28 * bruit(P, 0.006))[:, None], 0, 1)
        a.forme(E('fond' + nom, os_, m + V(0, 0.009, 0), V(rx, 0.0085, rz), couleur=tons[1], paint=paille(tons[1])))
        for j in range(5):                                         # cinq tours de brindilles, évasés, qui montent et descendent un peu
            y, k, ph = 0.012 + 0.0115 * j, 0.88 + 0.045 * j, rng.uniform(0, 6)
            n = 16
            pts = [m + V(k * rx * np.sin(t), y + 0.0045 * np.sin(3 * t + ph), k * rz * np.cos(t)) for t in np.linspace(0, 2 * np.pi, n + 1)]
            for i in range(n):
                a.forme(C(f'tour{j}_{i}{nom}', os_, pts[i], pts[i + 1], 0.0095, couleur=tons[(j + i // 5) % 4], paint=paille(tons[(j + i // 5) % 4])))
        for i in range(13):                                        # des brins qui dépassent, en travers
            t = 2 * np.pi * (i + rng.uniform(-0.3, 0.3)) / 13
            if s * np.sin(t) < -0.75:                              # pas du côté de l'autre patte
                continue
            d, q = V(np.sin(t), 0, np.cos(t)), V(np.cos(t), 0, -np.sin(t))
            b = m + V(1.03 * rx * d[0], rng.uniform(0.02, 0.052), 1.03 * rz * d[2])
            u = unit(q * rng.choice((-1, 1)) + 0.28 * d + V(0, rng.uniform(0.1, 0.6), 0))
            a.forme(C(f'brin{i}{nom}', os_, b - 0.032 * u, b + 0.045 * u, 0.0062, 0.0042, couleur=tons[i % 3], paint=paille(tons[i % 3])))
    return a
