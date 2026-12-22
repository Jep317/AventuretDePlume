# Le chapeau de savant : une calotte, un plateau carré posé en losange, un bouton et un gland doré qui pend.
import numpy as np

from fabrique.base import Bo, C, Cy, E, Ry, V, trame_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, assise, coucher, nuance

COULEURS = ['noir', 'marine', 'violet', 'rouge']


def decrire(p, c):
    a = Piece('owlmortarboard', p, 'tete', 'Chapeau de savant', image=512, tris=3400)
    base, r, R = assise(p, 0.7, penche=-0.1)
    fond = nuance(c, 0)

    def drap(couleur):
        return lambda P: trame_sur(np.tile(couleur, (len(P), 1)), P, pas=0.003, force=0.06)
    h = 0.6 * r
    a.forme(Cy('calotte', 'head', base - R @ V(0, 0.12 * r, 0), base + R @ V(0, h, 0), 1.02 * r, 0.9 * r, couleur=nuance(c, -0.15), paint=drap(nuance(c, -0.15)), proxy='corps', partie='head'))
    cote = 1.06 * r
    dessus = base + R @ V(0, h + 0.008, 0)
    a.forme(Bo('plateau', 'head', dessus, V(cote, 0.009, cote), R=R @ Ry(np.pi / 4), couleur=c, paint=drap(fond)))
    a.forme(E('bouton', 'head', dessus + R @ V(0, 0.012, 0), V(0.017, 0.01, 0.017), R=R, couleur=OR))
    # Le cordon file du bouton au bord du plateau, puis pend.
    t = 0.9                                                        # vers l'avant, du côté gauche
    bord = 1.38 * r / (np.sin(t) + np.cos(t)) + 0.012
    A, B = dessus + R @ V(0, 0.013, 0), dessus + R @ V(bord * np.sin(t), 0.013, bord * np.cos(t))
    a.forme(C('cordon', 'head', A, B, 0.0055, couleur=OR))
    pt, noms, parent, d0 = B, [], 'head', V(0, -1, 0)
    for i in range(2):
        q = pt + 0.042 * d0
        a.os(f'gland{i + 1}', pt, q, parent)
        a.forme(C(f'fil{i}', f'gland{i + 1}', pt, q, 0.0055, couleur=OR))
        parent, pt = f'gland{i + 1}', q
        noms.append(parent)
    a.forme(E('tete_gland', noms[-1], pt, V(0.011, 0.011, 0.011), couleur=OR))
    a.forme(Cy('franges', noms[-1], pt, pt + 0.036 * d0, 0.009, 0.016, couleur=nuance('#F7C948', -0.12)))
    a.souple('gland', noms, d0, [0.0, 0.3], [0.012, 0.016], evite=['tete'], parent='head', bout=0.036)
    coucher(a, p, 1.0)
    return a
