# La médaille : un ruban en V posé sur le buste, un disque doré, une étoile blanche.
import numpy as np

from fabrique.base import C, E, T, V, Zf
from fabrique.ouvrage import Piece
from pieces._outils import peau, sortir
from pieces.vestiaire._jeu import BLANC, OR, etoile, nuance, vers

COULEURS = ['bleu', 'rouge', 'vert', 'violet']


def decrire(p, c):
    a = Piece('medal', p, 'cou', 'Médaille', image=256, tris=3000, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    marge = 0.02                                                   # la place d'un pull dessous
    bas = o[1] - 0.5 * r

    def ruban(P):
        col = np.tile(nuance(c, 0), (len(P), 1))
        return col
    a.forme(T('tour', 'chest', o + V(0, -0.3 * ep, 0), r + 0.05 * ep, 0.32 * ep, couleur=c, paint=ruban))
    for s in (1, -1):
        pts = []
        for t in np.linspace(0, 1, 7):
            x, y = s * 0.52 * r * (1 - t), o[1] - 0.3 * ep + (bas - o[1] + 0.3 * ep) * t
            pts.append(sortir(corps, V(x, y, 0), Zf, marge) if t > 0 else V(x, y, ((r + 0.05 * ep) ** 2 - x * x) ** 0.5 + o[2]))
        for i in range(6):
            a.forme(C(f'ruban{i}{s}', 'chest', pts[i], pts[i + 1], 0.016, plat=0.4, face=Zf, couleur=c, paint=ruban))
    m = sortir(corps, V(0, bas - 0.05, 0), Zf, marge + 0.004)
    F = vers(V(0, 0.12, 1))
    R0 = 0.048

    def disque(P):
        q = (P - m) @ F
        d = np.hypot(q[:, 0], q[:, 1])
        col = np.tile(OR, (len(P), 1))
        col[(d > 0.8 * R0) | (q[:, 2] < 0)] = nuance('#E0A82E', 0)
        col[etoile(P, m, F, 0.68 * R0, creux=0.5) & (q[:, 2] > 0)] = BLANC
        return col
    a.forme(E('medaille', 'chest', m, V(R0, R0, 0.013), R=F, paint=disque, couleur=OR, proxy='corps', partie='chest'))
    a.forme(T('anneau', 'chest', m + F @ V(0, 0, 0.002), 0.92 * R0, 0.0085, R=F @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]]), couleur=nuance('#E0A82E', 0)))
    return a
