# Le chapeau de magicien : un large bord, un cône dont le bout se plie, un ruban doré, des étoiles.
import numpy as np

from fabrique.base import C, Cy, E, T, V, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, assise, coucher, etoile, nuance, vers

COULEURS = ['violet', 'bleu', 'rouge', 'noir']


def decrire(p, c):
    a = Piece('hat', p, 'tete', 'Chapeau de magicien', image=512, tris=3600)
    base, r, R = assise(p, 0.6, penche=-0.16)
    ry = p.info['ancres']['tete']['rayons'][1]
    fond, sombre = nuance(c, 0), nuance(c, -0.15)
    h = 1.75 * ry
    # Les étoiles : une grande devant, de petites semées autour (angle, hauteur, taille).
    semis = [(0.1, 0.36, 0.034), (-0.85, 0.3, 0.017), (1.05, 0.42, 0.019), (2.1, 0.3, 0.02), (-2.0, 0.42, 0.02), (3.1, 0.3, 0.024), (-0.55, 0.6, 0.013), (0.75, 0.66, 0.012)]

    def etoffe(P):
        col = trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.003, force=0.06)
        for lacet, y, t in semis:
            d = R @ V(np.sin(lacet), 0, np.cos(lacet))
            col[etoile(P, base + R @ V(0, y * h, 0) + d * r * 0.75, vers(d, R[:, 1]), t)] = OR
        return col
    a.forme(E('bord', 'head', base + R @ V(0, 0.03 * ry, 0), V(1.62 * r, 0.075 * ry, 1.62 * r), R=R, couleur=sombre))
    a.forme(T('ourlet', 'head', base + R @ V(0, 0.03 * ry, 0), 1.55 * r, 0.055 * r, R=R, couleur=sombre))
    # Le cône : trois tronçons qui se plient vers le côté et l'arrière.
    pts = [base, base + R @ V(0, 0.46 * h, 0), base + R @ V(0.03 * h, 0.76 * h, -0.03 * h), base + R @ V(0.15 * h, 0.97 * h, -0.08 * h)]
    ray = [1.02 * r, 0.6 * r, 0.33 * r, 0.09 * r]
    a.forme(Cy('cone0', 'head', pts[0], pts[1], ray[0], ray[1], paint=etoffe, couleur=fond, proxy='corps', partie='head'))
    for i in (1, 2):
        a.forme(C(f'cone{i}', 'head', pts[i], pts[i + 1], ray[i] * 0.98, ray[i + 1], paint=etoffe, couleur=fond))
    a.forme(T('ruban0', 'head', base + R @ V(0, 0.1 * ry, 0), 0.98 * r, 0.085 * r, R=R, couleur=OR))
    a.forme(T('ruban1', 'head', base + R @ V(0, 0.2 * ry, 0), 0.94 * r, 0.085 * r, R=R, couleur=OR))
    coucher(a, p, 0.8)
    return a
