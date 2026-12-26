# Le chapeau de paille : un large bord tressé, une calotte ronde, un ruban de couleur noué sur le côté.
import numpy as np

from fabrique.base import C, E, T, V, hexa, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import assise, coucher, nuance, vers

COULEURS = ['rouge', 'bleu', 'rose', 'vert']


def decrire(p, c):
    a = Piece('straw', p, 'tete', 'Chapeau de paille', image=512, tris=4000)
    base, r, R = assise(p, 0.6, penche=-0.14)
    claire, brune = hexa('#F0D48E'), hexa('#C9A04E')

    def paille(P):
        """Des rangs de tresse en rond, chaque brin croisé avec le suivant."""
        q = (P - base) @ R
        rang = (np.hypot(q[:, 0], q[:, 2]) + np.maximum(q[:, 1], 0)) / 0.0105
        brin = np.arctan2(q[:, 0], q[:, 2]) * 34 + np.pi * np.floor(rang)
        k = np.clip(0.55 * np.abs((rang % 1) - 0.5) * 2 + 0.35 * (np.sin(brin + (rang % 1) * 2) > 0), 0, 1)
        return claire + (brune - claire) * (0.75 * k)[:, None]
    en = lambda x, y, z: base + R @ V(x, y, z)
    a.forme(E('calotte', 'head', base, V(1.0, 1.02, 1.0) * r, R=R, paint=paille, couleur=claire, proxy='corps', partie='head'))
    a.forme(E('bord', 'head', en(0, 0.02 * r, 0), V(2.0, 0.085, 1.9) * r, R=R, paint=paille, couleur=claire))
    a.forme(T('ourlet', 'head', en(0, 0.02 * r, 0), 1.86 * r, 0.05 * r, R=R, couleur=brune))
    for i, y in enumerate((0.14, 0.27)):
        a.forme(T(f'ruban{i}', 'head', en(0, y * r, 0), (0.985 - 0.06 * i) * r, 0.085 * r, R=R, couleur=nuance(c, 0)))
    # Le nœud, sur le côté devant.
    d = unit(V(0.72, 0, 0.7))
    n, x = R @ d, R @ V(d[2], 0, -d[0])
    k0 = en(0, 0.2 * r, 0) + 1.06 * r * n
    up = R[:, 1]
    for s in (1, -1):
        a.forme(C(f'coque{s}', 'head', k0 + s * 0.05 * r * x, k0 + s * 0.42 * r * x + 0.1 * r * up, 0.07 * r, 0.17 * r, plat=0.45, face=n, couleur=nuance(c, 0)))
        a.forme(C(f'pan{s}', 'head', k0, k0 + (s * 0.24 * x - 0.13 * up + 0.42 * n) * r, 0.07 * r, 0.12 * r, plat=0.4, face=up, couleur=nuance(c, -0.12)))
    a.forme(E('noeud', 'head', k0 + 0.03 * r * n, V(0.12, 0.13, 0.1) * r, R=vers(n, up), couleur=nuance(c, -0.18)))
    coucher(a, p, 1.0)
    return a
