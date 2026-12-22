# Le médaillon lune : une chaînette en V sur le buste, un disque bombé, un croissant et une étoile blancs.
import numpy as np

from fabrique.base import C, E, T, V, Zf
from fabrique.ouvrage import Piece
from pieces._outils import peau, sortir
from pieces.vestiaire._jeu import BLANC, etoile, lune, nuance, vers

COULEURS = ['dore', 'argent', 'ciel', 'violet']


def decrire(p, c):
    a = Piece('owlmoonlocket', p, 'cou', 'Médaillon lune', image=256, tris=3200, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    marge, bas, fonce = 0.02, o[1] - 0.42 * r, nuance(c, -0.35)      # la place d'un habit dessous
    a.forme(T('tour', 'chest', o + V(0, -0.3 * ep, 0), r + 0.05 * ep, 0.2 * ep, couleur=fonce))
    for s in (1, -1):
        pts = []
        for t in np.linspace(0, 1, 11):
            x, y = s * 0.55 * r * (1 - t), o[1] - 0.3 * ep + (bas - o[1] + 0.3 * ep) * t
            pts.append(sortir(corps, V(x, y, 0), Zf, marge) if t > 0 else V(x, y, ((r + 0.05 * ep) ** 2 - x * x) ** 0.5 + o[2]))
        for i in range(10):
            a.forme(C(f'fil{i}{s}', 'chest', pts[i], pts[i + 1], 0.0055, couleur=fonce))
            a.forme(E(f'maille{i}{s}', 'chest', (pts[i] + pts[i + 1]) / 2, V(1, 1, 1) * 0.0085, couleur=fonce))
    R0 = 0.05
    m = sortir(corps, V(0, bas - 0.9 * R0, 0), Zf, marge + 0.004)
    F = vers(V(0, 0.12, 1))

    def disque(P):
        q = (P - m) @ F
        col = np.tile(nuance(c, 0), (len(P), 1))
        devant = q[:, 2] > 0
        col[lune(P, m + F @ V(-0.006, 0, 0), F, 0.62 * R0) & devant] = BLANC
        col[etoile(P, m + F @ V(0.4 * R0, 0.18 * R0, 0), F, 0.25 * R0) & devant] = BLANC
        return col
    a.forme(E('medaillon', 'chest', m, V(R0, R0, 0.015), R=F, paint=disque, couleur=c, proxy='corps', partie='chest'))
    a.forme(T('bord', 'chest', m, 0.96 * R0, 0.0085, R=F @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]]), couleur=nuance(c, -0.22)))
    return a
