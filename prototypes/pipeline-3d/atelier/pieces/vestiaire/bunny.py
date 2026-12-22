# Les oreilles de lapin : un serre-tête et deux longues oreilles douces, roses à l'intérieur.
import numpy as np

from fabrique.base import C, E, V, hexa, poil_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import coucher, nuance, serre_tete

COULEURS = ['blanc', 'rose', 'argent', 'marron']


def decrire(p, c):
    a = Piece('bunny', p, 'tete', 'Oreilles de lapin', image=512, tris=3600)
    en = serre_tete(a, p, nuance(c, -0.3), recul=0.01)
    h = 1.15 * p.info['ancres']['tete']['rayons'][1]
    rose = hexa('#F7A4C0')
    poil = lambda P: poil_sur(np.tile(nuance(c, -0.02), (len(P), 1)), P, force=0.14)
    for nom, s in (('L', 1), ('R', -1)):
        P0, n = en(s * 0.36)
        d = unit(V(s * 0.26, 1, -0.06))
        b = P0 + 0.5 * h * d
        F = np.stack([np.cross(d, V(0, 0, 1)), d, unit(np.cross(np.cross(d, V(0, 0, 1)), d))], axis=1)
        a.forme(E('oreille' + nom, 'head', b, V(0.2, 0.54, 0.085) * h, R=F, paint=poil, couleur=c, proxy='corps', partie='head'))
        a.forme(E('dedans' + nom, 'head', b + F @ V(0, -0.01, 0.045) * h, V(0.105, 0.4, 0.058) * h, R=F, couleur=rose))
        a.forme(C('pied' + nom, 'head', P0, P0 + 0.12 * h * d, 0.1 * h, couleur=c, paint=poil))
    coucher(a, p, 1.05)
    return a
