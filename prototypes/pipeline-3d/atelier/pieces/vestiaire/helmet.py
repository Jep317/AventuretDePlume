# Le casque de chantier : une coque lisse, une arête au milieu et deux nervures, une visière courte tout autour.
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import assise, bord_large, coucher, nuance

COULEURS = ['jaune', 'orange', 'blanc', 'rouge']


def decrire(p, c):
    a = Piece('helmet', p, 'tete', 'Casque de chantier', image=256, tris=4000)
    base, r, R = assise(p, 0.7, penche=-0.12)
    H = V(1.03, 0.98, 1.08) * r
    en = lambda x, y, z: base + R @ V(x, y, z)
    a.forme(E('coque', 'head', base, H, R=R, couleur=nuance(c, 0), proxy='corps', partie='head'))
    for j, (x, m) in enumerate(((0.0, 0.14), (0.42, 0.075), (-0.42, 0.075))):          # l'arête et les nervures
        k = (1 - x * x) ** 0.5
        T_ = np.linspace(0.32, np.pi - 0.32, 15)
        pts = [en(x * H[0], k * H[1] * np.sin(t), k * H[2] * np.cos(t)) for t in T_]
        for i in range(14):
            a.forme(C(f'nervure{j}_{i}', 'head', pts[i], pts[i + 1], m * r, couleur=nuance(c, -0.12)))
    bord_large(a, base, R, 0.95 * r, 1.3 * r, lambda t: -0.06 * r, 0.05 * r, nuance(c, -0.2), k=1.12)
    coucher(a, p, 1.0)
    return a
