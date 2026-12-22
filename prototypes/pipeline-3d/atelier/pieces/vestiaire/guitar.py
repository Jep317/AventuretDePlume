# La guitare, portée dans le dos en travers : deux rondeurs, une rosace, un manche à frettes, une tête à chevilles,
# des cordes, et sa sangle autour du buste.
import numpy as np

from fabrique.base import Bo, C, E, V, Rz, bruit, hexa
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser
from pieces.sacoche import sangle
from pieces.vestiaire._jeu import BLANC, nuance

COULEURS = ['marron', 'rouge', 'bleu', 'noir']


def decrire(p, c):
    a = Piece('guitar', p, 'dos', 'Guitare', image=512, tris=5200, plusieurs=True)
    dos, tete = p.info['ancres']['dos'], p.info['ancres']['tete']
    n = dos['normale']
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    e = 0.026                                                      # la demi-épaisseur de la caisse
    c0 = poser(corps, dos['centre'] + V(-0.05, -0.1, 0), n, e + 0.016)
    c0[2] = min(c0[2], tete['centre'][2] - tete['rayons'][2] - 0.035)   # le manche passe derrière la tête
    F = np.stack([V(-1, 0, 0), V(0, 1, 0), n], axis=1) @ Rz(-0.5)      # x, y dans la table ; z vers l'arrière
    en = lambda x, y, z=0.0: c0 + F @ V(x, y, z)
    fonce, bois = hexa('#6B4A2E'), hexa('#4A3220')
    table = nuance(c, 0.12)

    def caisse(P):
        q = (P - c0) @ F
        col = np.tile(nuance(c, -0.18), (len(P), 1))
        d = q[:, 2] > 0.45 * e
        veine = 0.93 + 0.14 * bruit(q * V(1, 0.12, 1), 0.006)
        col[d] = np.clip(table * veine[d][:, None], 0, 1)
        t = np.hypot(q[:, 0], q[:, 1] - 0.035)
        col[d & (t < 0.032)] = BLANC
        col[d & (t < 0.027)] = hexa('#2D3047')
        return col
    a.forme(E('bas', 'chest', en(0, -0.03), V(0.098, 0.088, e), R=F, paint=caisse, couleur=c, proxy='corps', partie='chest'))
    a.forme(E('haut', 'chest', en(0, 0.075), V(0.073, 0.07, 0.96 * e), R=F, paint=caisse, couleur=c))
    fin = 0.44
    a.forme(Bo('manche', 'chest', en(0, (0.1 + fin) / 2, 0.8 * e), V(0.0165, (fin - 0.1) / 2, 0.01), R=F, couleur=fonce,
               paint=lambda P: np.where((np.abs(((((P - c0) @ F)[:, 1] / 0.034) % 1.0) - 0.5) < 0.07)[:, None], nuance('#C9CBD2', 0), fonce)))
    a.forme(Bo('tete', 'chest', en(0, fin + 0.03, 0.7 * e), V(0.027, 0.037, 0.01), R=F, couleur=bois))
    for i, y in enumerate((0.012, 0.045)):
        for s in (1, -1):
            a.forme(E(f'cheville{i}{s}', 'chest', en(s * 0.034, fin + y, 0.7 * e), V(0.011, 0.007, 0.007), R=F, couleur=nuance('#C9CBD2', 0)))
    a.forme(Bo('chevalet', 'chest', en(0, -0.055, 0.98 * e), V(0.034, 0.008, 0.007), R=F, couleur=bois))
    for i, x in enumerate((-0.009, 0, 0.009)):
        a.forme(C(f'corde{i}', 'chest', en(x, -0.055, e + 0.007), en(x, fin, 0.8 * e + 0.0115), 0.0024, couleur=nuance('#C9CBD2', 0.3)))
    sangle(p, a, 0.0135, fonce, -0.55, 0.0, marge=0.004, tete=False)
    return a
