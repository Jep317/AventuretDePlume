# Le gilet de savant : deux pans ouverts sur le ventre, un liseré, trois boutons dorés, une montre à gousset et sa chaîne.
import numpy as np

from fabrique.base import C, E, V, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, OR, habit_ouvert, nuance, sous_habit, tour_tronc, vers

COULEURS = ['vert', 'rouge', 'marine', 'marron', 'violet']


def decrire(p, c):
    a = Piece('owlvest', p, 'corps', 'Gilet de savant', image=512, tris=5200, voxel=0.004, plusieurs=True)
    e, bas = 0.012, p.info['ancres']['tronc']['bas']
    cou = p.info['ancres']['cou']
    haut = cou['centre'][1] + 0.4 * cou['epais']

    def drap(P):
        col = trame_sur(np.tile(nuance(c, 0), (len(P), 1)), P, pas=0.0035, force=0.08, serge=True)
        for s in (1, -1):                                          # deux petites poches
            col[(np.abs(P[:, 1] - 0.3) < 0.005) & (np.abs(np.arctan2(P[:, 0], P[:, 2]) - s * 0.85) < 0.16)] = nuance(c, -0.3)
        return col
    bords = habit_ouvert(a, p, 'pans', haut, bas, lambda k: 0.62 - 0.3 * k ** 0.8, e, paint=drap, couleur=c)
    for s, B in zip((1, -1), bords):
        for i in range(len(B) - 1):
            a.forme(C(f'lisere{i}{s}', 'chest', B[i], B[i + 1], 0.0105, couleur=nuance(c, -0.22), epouse=True))
    B = bords[1]                                                   # les boutons, sur le pan droit
    for i, k in enumerate((0.42, 0.6, 0.78)):
        q = B[int(k * (len(B) - 1))]
        t = np.arctan2(q[0], q[2]) - 0.11
        d = V(np.sin(t), 0, np.cos(t))
        a.forme(E(f'bouton{i}', 'chest', d * (np.hypot(q[0], q[2]) + 0.007) + V(0, q[1], 0), V(0.0125, 0.0125, 0.008), R=vers(d), couleur=OR, epouse=True))

    def sur(t, y, m):
        return V(np.sin(t), 0, np.cos(t)) * (float(tour_tronc(p, t, y)) + e + 0.006 + m) + V(0, y, 0)
    A, W = sur(0.5, 0.36, 0.002), sur(0.88, 0.335, 0.006)
    pts = [A + (W - A) * k + V(0, -0.03 * np.sin(np.pi * k), 0) for k in np.linspace(0, 1, 9)]
    pts = [sur(np.arctan2(q[0], q[2]), q[1], 0.003) for q in pts]
    for i in range(8):
        a.forme(C(f'chaine{i}', 'chest', pts[i], pts[i + 1], 0.0042, couleur=OR, epouse=True))
        a.forme(E(f'maille{i}', 'chest', pts[i], V(1, 1, 1) * 0.0066, couleur=OR, epouse=True))
    F = vers(unit(V(np.sin(0.88), 0, np.cos(0.88))))

    def cadran(P):
        q = (P - W) @ F
        r = np.hypot(q[:, 0], q[:, 1])
        col = np.tile(OR, (len(P), 1))
        col[(r < 0.02) & (q[:, 2] > 0)] = BLANC
        brun = (np.abs(q[:, 0]) < 0.0018) & (q[:, 1] > 0) & (q[:, 1] < 0.015) | (np.abs(q[:, 1]) < 0.0018) & (q[:, 0] > 0) & (q[:, 0] < 0.011)
        col[brun & (q[:, 2] > 0)] = nuance('#8A5426', 0)
        return col
    a.forme(E('montre', 'chest', W, V(0.027, 0.027, 0.011), R=F, paint=cadran, couleur=OR, epouse=True))
    sous_habit(a, p, 0.008)
    return a
