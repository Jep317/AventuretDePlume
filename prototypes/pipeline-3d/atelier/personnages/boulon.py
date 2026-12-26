# Boulon, le petit robot du vestiaire (src/components/Robot.tsx), en 3D : gris bleu, écran du visage, antenne à
# boule corail, boulons d'oreilles, bras en tuyau annelé, écran-ventre avec un cœur et trois boutons.
import numpy as np

from fabrique.base import SIDES, C, Cy, E, V, Yu
from personnages.mascotte import bras, chaussons, finir, gabarit, museau, tete, tronc, yeux


def decrire(vrai=True, jeu=None):
    g = gabarit('boulon', 'Boulon', vrai, jeu, body='#9FB8CF', light='#B7CBDD', dark='#6F8BA6', deep='#58728C', visor='#E6EFF6', coral='#F28482', yellow='#F7C948', green='#8BCF4E',
                blanc='#FFFDF6', iris='#2E86DE', irisLight='#6DB4F5', pupil='#1A2333', trait='#3D4E63', cheek='#F4B3AE', bouche='#3D4E63')
    p, K, on = g.p, g.K, g.on

    def tole(P):
        """La carrosserie : une couture à la taille, l'écran arrondi, le cœur et les trois boutons."""
        col = np.tile(K['body'], (len(P), 1))
        x, y = P[:, 0], P[:, 1] - g.HIPS[1]
        col[np.abs(y - 0.135) < 0.005] = K['dark']
        q = np.stack([np.maximum(np.abs(x) - 0.085, 0), np.maximum(np.abs(y - 0.01) - 0.055, 0)], axis=1)
        bord = np.linalg.norm(q, axis=1)
        devant = P[:, 2] > 0.03
        col[devant & (bord < 0.046)] = K['dark']
        col[devant & (bord < 0.039)] = K['visor']
        u, v = np.abs(x) / 0.036, (y - 0.042) / 0.036
        col[devant & ((u ** 2 + v ** 2 - 0.62) ** 3 - 1.1 * u ** 2 * v ** 3 < 0)] = K['coral']
        for bx, k in ((-0.052, 'yellow'), (0, 'coral'), (0.052, 'green')):
            col[devant & (np.hypot(x - bx, y + 0.047) < 0.0165)] = K[k]
        return col
    tronc(g, tole, tole)

    def tuyau(sh, d):
        def f(P):
            col = np.tile(K['dark'], (len(P), 1))
            col[(((P - sh) @ d) / 0.034) % 1.0 < 0.3] = K['deep']
            return col
        return f
    bras(g, K['dark'], K['dark'], bout=K['body'], plat=1.0, paint=tuyau)
    chaussons(g, K['dark'], K['dark'], r=(0.058, 0.031, 0.074))
    tete(g, K['body'], K['visor'], K['dark'], K['cheek'], comble=True)
    p.morceau('cornes', tris=1800, planche=0, plusieurs=True)
    for nom, s in SIDES:                                          # les boulons d'oreilles
        c = g.HEADC + V(s * 0.225, -0.005, -0.015)
        p.forme(Cy('boulon' + nom, 'head', c, c + V(s * 0.036, 0, 0), 0.054, 0.048, couleur=K['dark'], proxy='corps', partie='head'), 'cornes')
        p.forme(E('vis' + nom, 'head', c + V(s * 0.036, 0, 0), V(0.011, 0.028, 0.028), couleur=K['body']), 'cornes')
    h = g.HEADC + V(0, g.HEADR[1] - 0.012, 0)
    p.forme(Cy('socle', 'head', h, h + Yu * 0.022, 0.04, 0.03, couleur=K['dark']), 'cornes')
    tige = 'head'
    if g.jeu:                                                     # au jeu, l'antenne se balance
        tige = 'antenne'
        p.os(tige, h, h + Yu * 0.15, 'head')
    p.forme(C('antenne', tige, h, h + Yu * 0.1, 0.011, couleur=K['dark']), 'cornes')
    p.forme(E('boule', tige, h + Yu * 0.125, V(0.034, 0.034, 0.034), couleur=K['coral']), 'cornes')
    yeux(g, sourcil=K['dark'], paupiere=K['body'], joue=K['visor'], tour=K['dark'])
    museau(g, K['visor'], K['trait'], r=(0.085, 0.052, 0.07),     # visage refait : pas de langue, un haut-parleur sombre et sa lumière
           bouche=dict(langue=dict(large=0.62, recul=0.014, hauteur=0.009), couleurs=dict(bouche=K['pupil'], levre=K['trait'], langue=K['irisLight'])))
    p.parole['rythme'] = 1.0
    finir(g)
    p.aisance['etirer_haut'] = 0.45                               # plus haut, ses bras entrent dans les boulons d'oreilles
    return p
