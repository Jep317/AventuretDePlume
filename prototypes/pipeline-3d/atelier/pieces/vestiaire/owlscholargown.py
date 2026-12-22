# La toge de savant : un long habit ouvert, ample dans le bas, bordé d'or, une étoile sur chaque pan.
import numpy as np

from fabrique.base import C, V, trame_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, etoile, habit_ouvert, nuance, sous_habit, tour_tronc, vers

COULEURS = ['noir', 'marine', 'violet', 'rouge']


def decrire(p, c):
    a = Piece('owlscholargown', p, 'corps', 'Toge de savant', image=512, tris=6000, voxel=0.004)
    cou = p.info['ancres']['cou']
    haut, bas, e = cou['centre'][1] + 0.5 * cou['epais'], 0.135, 0.012

    def ample(t, k):
        return 0.028 * k ** 2 + 0.007 * k * np.cos(t * 14)          # des plis qui s'ouvrent vers le bas
    etoiles = []
    for s in (1, -1):
        d = V(np.sin(s * 0.72), 0, np.cos(s * 0.72))
        etoiles.append((d * (float(tour_tronc(p, 0.72, 0.22)) + 0.035) + V(0, 0.22, 0), vers(d)))

    def drap(P):
        t = np.arctan2(P[:, 0], P[:, 2])
        k = np.clip((haut - P[:, 1]) / (haut - bas), 0, 1)
        col = nuance(c, 0) * (1 + 0.16 * k * np.cos(t * 14))[:, None]
        col = trame_sur(np.clip(col, 0, 1), P, pas=0.0035, force=0.06)
        for m, F in etoiles:
            col[etoile(P, m, F, 0.034, fond=0.05)] = OR
        return col
    bords = habit_ouvert(a, p, 'toge', haut, bas, lambda k: 0.46 - 0.2 * k ** 0.6, e, ample=ample, tombe=1.0, lignes=32, colonnes=96, paint=drap, couleur=c)
    for s, B in zip((1, -1), bords):
        for i in range(len(B) - 1):
            a.forme(C(f'galon{i}{s}', 'chest', B[i], B[i + 1], 0.0115, couleur=OR, epouse=True))
    n = 40                                                         # le col, doré lui aussi, d'un bord à l'autre par la nuque
    r = cou['rayon'] + 0.012
    t = np.linspace(0.46, 2 * np.pi - 0.46, n + 1)
    pts = [bords[0][0]] + [cou['centre'] + V(r * np.sin(x), 0.5 * cou['epais'], r * np.cos(x)) for x in t] + [bords[1][0]]
    for i in range(len(pts) - 1):
        a.forme(C(f'col{i}', 'chest', pts[i], pts[i + 1], 0.0125, couleur=OR, epouse=True))
    sous_habit(a, p, 0.008)
    return a
