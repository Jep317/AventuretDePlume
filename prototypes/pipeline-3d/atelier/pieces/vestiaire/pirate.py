# Le chapeau de pirate : une calotte basse, deux grands pans relevés devant et derrière, un galon doré, une tête de mort.
import numpy as np

from fabrique.base import C, E, T, V, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, OR, assise, coucher, nuance, vers

COULEURS = ['noir', 'marron', 'rouge', 'marine']


def decrire(p, c):
    a = Piece('pirate', p, 'tete', 'Chapeau de pirate', image=512, tris=4600)
    base, r, R = assise(p, 0.66, penche=-0.1)
    ry = p.info['ancres']['tete']['rayons'][1]
    fond = nuance(c, 0.04)
    a.forme(E('calotte', 'head', base, V(1.0 * r, 0.62 * ry, 1.0 * r), R=R, couleur=fond, proxy='corps', partie='head'))
    # Un pan : des lames debout, rangées sur un arc d'une pointe à l'autre, hautes au milieu.
    haut = lambda x: 0.2 * ry + 0.82 * ry * np.cos(x * np.pi / 2) ** 1.3
    n = 26

    def pt(sens, x, y):
        z = 0.98 * r * np.cos(x * np.pi / 2) ** 0.8 + 0.22 * r * y / ry
        return base + R @ V(1.62 * r * x, y + 0.16 * ry * abs(x) ** 2, sens * z)
    centre = pt(1, 0, 0.56 * ry)
    F = vers(pt(1, 0.1, 0.5 * ry) * 0 + np.cross(pt(1, 0.1, 0.5 * ry) - pt(1, -0.1, 0.5 * ry), pt(1, 0, 0.9 * ry) - pt(1, 0, 0.1 * ry)), R[:, 1])

    def feutre(P):
        col = trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.003, force=0.06)
        q = (P - centre) @ F / (0.3 * ry)
        x, y = q[:, 0], q[:, 1]
        devant = np.abs(q[:, 2]) < 0.6
        os_ = np.zeros(len(P), bool)
        for s in (1, -1):                                          # deux os croisés, un nœud à chaque bout
            u, v = (x + s * (y + 0.85)) / 2 ** 0.5, (y + 0.85 - s * x) / 2 ** 0.5
            os_ |= (np.abs(v) < 0.13) & (np.abs(u) < 0.95)
            os_ |= np.minimum(np.hypot(np.abs(u) - 0.98, v - 0.12), np.hypot(np.abs(u) - 0.98, v + 0.12)) < 0.17
        crane = (np.hypot(x, y - 0.25) < 0.72) | ((np.abs(x) < 0.4) & (np.abs(y + 0.45) < 0.28))
        trous = (np.hypot(np.abs(x) - 0.28, y - 0.18) < 0.19) | (np.hypot(x, y + 0.14) < 0.08) | ((np.abs(np.abs(x) - 0.13) < 0.035) & (np.abs(y + 0.55) < 0.14))
        col[devant & (os_ | crane)] = BLANC
        col[devant & trous] = fond
        return col
    X = np.linspace(-1, 1, n + 1)
    for sens, nom in ((1, 'devant'), (-1, 'derriere')):
        for i, x in enumerate(X):
            A, B = pt(sens, x, 0.0), pt(sens, x, haut(x))
            travers = pt(sens, min(x + 0.04, 1), 0) - pt(sens, max(x - 0.04, -1), 0)
            a.forme(C(f'{nom}{i}', 'head', A, B, 0.105 * r, plat=0.55 if abs(x) > 0.97 else 0.45, face=unit(np.cross(travers, B - A)), paint=feutre, couleur=fond))
        for i in range(n):
            a.forme(C(f'galon{nom}{i}', 'head', pt(sens, X[i], haut(X[i]) + 0.03 * ry), pt(sens, X[i + 1], haut(X[i + 1]) + 0.03 * ry), 0.075 * r, couleur=OR))
    coucher(a, p, 1.0)
    return a
