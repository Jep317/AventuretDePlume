# La plume à écrire : passée en travers du ventre dans une ceinture, son encrier accroché en bas.
import numpy as np

from fabrique.base import C, Cy, E, V, hexa, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import ceinture, nuance, tour_tronc, vers

COULEURS = ['blanc', 'rose', 'ciel', 'jaune', 'violet']


def decrire(p, c):
    a = Piece('owlquill', p, 'corps', 'Plume à écrire', image=512, tris=3600, plusieurs=True)

    def sur(x, y, m):
        """Un point devant le ventre, à `m` de la peau."""
        t = x / 0.22
        return V(np.sin(t), 0, np.cos(t)) * (float(tour_tronc(p, t, y)) + m) + V(0, y, 0)
    A, B = V(-0.115, 0.255, 0), V(0.125, 0.475, 0)                 # du bec au bout
    n = 20
    k = np.linspace(0, 1, n + 1)
    axe = [sur(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, 0.017) for u in k]
    large = lambda u: 0.04 * np.clip(np.sin(np.pi * np.clip((u - 0.22) / 0.8, 0, 1)) ** 0.6, 0, 1)
    os_ = lambda q: 'chest' if q[1] > p.WAIST[1] else 'hips'
    Q = np.array(axe)

    def barbes(P):
        i = np.argmin(((P[:, None] - Q[None]) ** 2).sum(2), axis=1)
        T = np.gradient(Q, axis=0)
        T /= np.linalg.norm(T, axis=1)[:, None]
        v = P - Q[i]
        long = (v * T[i]).sum(1)
        loin = np.sqrt(np.maximum((v * v).sum(1) - long ** 2, 0))
        s = i * np.linalg.norm(Q[1] - Q[0]) + long
        col = np.clip(nuance(c, 0) * (0.92 + 0.08 * np.sin((s - 0.8 * loin) * 480))[:, None], 0, 1)
        return col
    for i in range(n):
        d = unit(V(axe[i][0], 0, axe[i][2]))
        w0, w1 = large(k[i]), large(k[i + 1])
        if max(w0, w1) > 0.006:
            r0, r1 = max(w0, 0.008), max(w1, 0.008)
            a.forme(C(f'barbe{i}', os_(axe[i]), axe[i], axe[i + 1], r0, r1, plat=0.0065 / max(r0, r1), face=d, paint=barbes, couleur=c, epouse=True))
        a.forme(C(f'tige{i}', os_(axe[i]), axe[i] + 0.004 * d, axe[i + 1] + 0.004 * d, 0.0052, couleur=nuance('#7A6A55', 0) if k[i] < 0.22 else nuance(c, -0.25), epouse=True))
    # L'encrier, pendu à la ceinture sous le bec de la plume.
    encre = hexa('#2B2B3A')
    m = sur(-0.135, 0.262, 0.034)
    a.forme(Cy('encrier', 'hips', m - V(0, 0.032, 0), m + V(0, 0.012, 0), 0.034, 0.029, couleur=encre, epouse=True))
    a.forme(Cy('goulot', 'hips', m + V(0, 0.01, 0), m + V(0, 0.028, 0), 0.018, couleur=hexa('#555A73'), epouse=True))
    d = unit(V(m[0], 0, m[2]))
    a.forme(E('etiquette', 'hips', m + d * 0.03 - V(0, 0.012, 0), V(0.017, 0.012, 0.004), R=vers(d), couleur=hexa('#FFF8E8'), epouse=True))
    ceinture(a, p, 'ceinture', 0.3, 0.0135, couleur=hexa('#7A4E2B'))
    return a
