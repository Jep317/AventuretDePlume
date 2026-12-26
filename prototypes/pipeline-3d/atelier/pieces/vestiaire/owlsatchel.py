# Le cartable de savant : une sacoche rigide dans le dos, un rabat, un fermoir doré, deux rouleaux qui dépassent, une bandoulière.
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rz, V, bruit, hexa, piqure
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser
from pieces.sacoche import sangle
from pieces.vestiaire._jeu import OR, nuance

COULEURS = ['marron', 'rouge', 'vert', 'marine', 'violet']


def decrire(p, c):
    a = Piece('owlsatchel', p, 'dos', 'Cartable de savant', image=512, tris=4600, plusieurs=True)
    dos = p.info['ancres']['dos']
    n = dos['normale']
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    L, H, e = 0.115, 0.09, 0.036
    m = poser(corps, dos['centre'] + V(0.035, -0.09, 0), n, e + 0.012)
    F = np.stack([V(-1, 0, 0), V(0, 1, 0), n], axis=1) @ Rz(-0.08)
    en = lambda x, y, z=0.0: m + F @ V(x, y, z)

    def cuir(ton, bord):
        def f(P):
            q = (P - m) @ F
            col = np.clip(ton * (0.93 + 0.14 * bruit(P, 0.007))[:, None], 0, 1)
            if bord:
                d = np.maximum(np.abs(q[:, 0]) - L, np.abs(q[:, 1]) - H) + 0.012
                col[piqure(d, q[:, 0] + q[:, 1], 0.0013, 0.009)] = nuance(c, 0.5)
            return col
        return f
    a.forme(Bo('caisse', 'chest', m, V(L, H, e), R=F, couleur=c, paint=cuir(nuance(c, 0), True), proxy='corps', partie='chest'))
    a.forme(Bo('rabat', 'chest', en(0, 0.38 * H, e + 0.004), V(L + 0.006, 0.62 * H, 0.009), R=F, couleur=nuance(c, -0.18), paint=cuir(nuance(c, -0.18), False)))
    a.forme(E('pli', 'chest', en(0, -0.2 * H, e + 0.004), V(0.8 * L, 0.25 * H, 0.0095), R=F, couleur=nuance(c, -0.18), paint=cuir(nuance(c, -0.18), False)))
    a.forme(Bo('dessus', 'chest', en(0, H, 0), V(L + 0.006, 0.009, e + 0.008), R=F, couleur=nuance(c, -0.18), paint=cuir(nuance(c, -0.18), False)))
    a.forme(Bo('fermoir', 'chest', en(0, -0.34 * H, e + 0.014), V(0.017, 0.015, 0.007), R=F, couleur=OR))
    papier = hexa('#FFF8E8')
    for i, (x, t, long) in enumerate(((-0.05, 0.16, 0.085), (-0.012, -0.1, 0.07))):      # deux rouleaux de papier
        b, u = en(x, 0.9 * H, -0.004), F @ Rz(t) @ V(0, 1, 0)
        a.forme(Cy(f'rouleau{i}', 'chest', b, b + (long + 0.01) * u, 0.0165, couleur=papier))
        a.forme(Cy(f'ruban{i}', 'chest', b + 0.045 * u, b + 0.056 * u, 0.0185, couleur=nuance('#E8505B', 0)))
        a.forme(E(f'trou{i}', 'chest', b + (long + 0.01) * u, V(0.008, 0.008, 0.003), couleur=hexa('#CDBF9C')))
    sangle(p, a, 0.0145, nuance(c, -0.3), -0.55, 0.0, marge=0.004, tete=False)
    return a
