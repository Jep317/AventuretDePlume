# Le serre-tête de renne : deux bois à trois branches, deux petites oreilles brunes, un serre-tête de couleur.
import numpy as np

from fabrique.base import C, E, V, bruit, hexa, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import coucher, nuance, serre_tete

COULEURS = ['rouge', 'vert', 'dore', 'rose', 'bleu']


def decrire(p, c):
    a = Piece('antlers', p, 'tete', 'Serre-tête de renne', image=256, tris=3600)
    en = serre_tete(a, p, nuance(c, 0), recul=0.01)
    h = p.info['ancres']['tete']['rayons'][1]
    brun = hexa('#9A5B2E')
    bois = lambda P: np.clip(brun * (0.85 + 0.3 * bruit(P, (0.006, 0.03, 0.006)))[:, None], 0, 1)
    for nom, s in (('L', 1), ('R', -1)):
        P0, n = en(s * 0.42)
        q = lambda x, y, z=0.0: P0 + V(s * x, y, z) * h
        tronc = [q(0, -0.02), q(0.1, 0.36), q(0.3, 0.68), q(0.42, 1.02, 0.03)]
        ray = [0.085, 0.075, 0.066, 0.045]
        for i in range(3):
            a.forme(C(f'bois{i}{nom}', 'head', tronc[i], tronc[i + 1], ray[i] * h, ray[i + 1] * h, paint=bois, couleur=brun, **(dict(proxy='corps', partie='head') if i == 0 else {})))
        a.forme(C('andouiller0' + nom, 'head', tronc[1], q(0.46, 0.42, 0.05), 0.064 * h, 0.042 * h, paint=bois, couleur=brun))
        a.forme(C('andouiller1' + nom, 'head', tronc[2], q(0.12, 0.98, 0.04), 0.06 * h, 0.042 * h, paint=bois, couleur=brun))
        P1, n1 = en(s * 0.78)
        d = unit(V(s, 0.35, 0.1))
        F = np.stack([unit(np.cross(d, V(0, 0, 1))), d, V(0, 0, 1)], axis=1)
        a.forme(E('oreille' + nom, 'head', P1 + 0.13 * h * d + V(0, 0, 0.02), V(0.1, 0.2, 0.06) * h, R=F, couleur=hexa('#B87A4B')))
        a.forme(E('creux' + nom, 'head', P1 + 0.14 * h * d + V(0, 0, 0.02 + 0.035 * h), V(0.055, 0.13, 0.04) * h, R=F, couleur=hexa('#E3B08A')))
    coucher(a, p, 1.05)
    return a
