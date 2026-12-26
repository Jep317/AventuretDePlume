# Le trou sous la planche de la poste (lot ED1) : un puits de terre creusé à la patte (les murs, des racines, des cailloux),
# des marches taillées dans la terre qui descendent, et le départ du tunnel de Mamie Bérénice, noir (la suite est le lot ED2).
# Même origine que la poste ; il commence juste sous le plancher.
import numpy as np

from fabrique.base import Bo, C, E, V, bruit
from fabrique.ouvrage import Objet
from objets.poste import TRAPPE

X0, X1, Z0, Z1 = TRAPPE
FOND_Y = -0.75


def decrire():
    o = Objet('qg_trou', 'Le trou sous la planche', image=512, mode='assemble', lisse=False)
    K = o.couleurs(terre='#7A5438', clair='#94694A', sombre='#4A3122', noir='#120C09', racine='#B08A60', caillou='#9A9088')
    o.decor()

    def terre(P):
        n = bruit(P, 0.05)
        col = np.where((n > 0.62)[:, None], K['clair'], K['terre'])
        col[n < 0.32] = K['sombre']
        # plus on descend, plus il fait noir
        k = np.clip(-P[:, 1] / 0.8, 0, 1)[:, None] ** 1.3
        col = col * (1 - 0.8 * k) + K['noir'] * 0.8 * k
        # le départ du tunnel, dans la paroi du mur
        t = (P[:, 0] < X0 + 0.004) & (((P[:, 2] - (Z0 + Z1) / 2) / 0.2) ** 2 + ((P[:, 1] - FOND_Y) / 0.42) ** 2 < 1)
        col[t] = K['noir']
        return col
    mx, mz, my, hy = (X0 + X1) / 2, (Z0 + Z1) / 2, (FOND_Y - 0.012) / 2, (-FOND_Y - 0.012) / 2
    e = 0.03
    for nom, c, r in (('paroi_mur', V(X0 - e, my, mz), V(e, hy, (Z1 - Z0) / 2 + 2 * e)), ('paroi_piece', V(X1 + e, my, mz), V(e, hy, (Z1 - Z0) / 2 + 2 * e)),
                      ('paroi_fond', V(mx, my, Z0 - e), V((X1 - X0) / 2, hy, e)), ('paroi_avant', V(mx, my, Z1 + e), V((X1 - X0) / 2, hy, e)),
                      ('sol', V(mx, FOND_Y - 0.02, mz), V((X1 - X0) / 2 + e, 0.02, (Z1 - Z0) / 2 + e))):
        o.forme(Bo(nom, None, c, r, paint=terre))
    # trois marches de terre, du côté de la pièce
    for i, y in enumerate((-0.2, -0.38, -0.56)):
        p = 0.1 + 0.07 * i
        o.forme(Bo(f'marche{i}', None, V(X1 - p / 2, (y + FOND_Y) / 2, mz), V(p / 2, (y - FOND_Y) / 2, (Z1 - Z0) / 2 - 0.002), paint=terre))
    for i, (xa, za, xb, yb, zb, r) in enumerate(((X0 + 0.0, Z0 + 0.1, X0 + 0.1, -0.24, Z0 + 0.14, 0.009), (X0 + 0.12, Z0, X0 + 0.16, -0.3, Z0 + 0.07, 0.007),
                                                  (X0 + 0.02, Z1 - 0.08, X0 + 0.07, -0.2, Z1 - 0.13, 0.008))):
        o.forme(C(f'racine{i}', None, V(xa, -0.06, za), V(xb, yb, zb), r, r * 0.4, couleur=K['racine'], maille=0.35))
    for i, (x, y, z, r) in enumerate(((X0 + 0.01, -0.16, mz + 0.05, 0.022), (X0 + 0.2, -0.26, Z0 + 0.004, 0.026), (X0 + 0.28, -0.12, Z0 + 0.004, 0.016))):
        o.forme(E(f'caillou{i}', None, V(x, y, z), V(r, r * 0.75, r), couleur=K['caillou'], maille=0.3))
    return o
