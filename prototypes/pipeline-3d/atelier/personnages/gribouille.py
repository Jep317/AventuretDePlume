# Gribouille, le petit tricératops du vestiaire (src/components/Dino.tsx), en 3D : violet, grande collerette
# pêche festonnée à pois, deux cornes au-dessus des yeux et une sur le nez, gros pieds, queue à SA droite
# (à gauche de l'image ; celle du dragon est de l'autre côté).
import math

import numpy as np

from fabrique.base import SIDES, C, E, Rx, V, unit
from personnages.mascotte import bras, finir, gabarit, museau, pattes, queue, tete, ventre_clair, yeux


def decrire(vrai=True, jeu=None):
    g = gabarit('gribouille', 'Gribouille', vrai, jeu, body='#9C8BE0', dark='#7A68C7', frill='#F6B183', edge='#EE9A68', dot='#FBE29A', snout='#B9ADEE', belly='#D9D0F7', horn='#FFF1CC',
                blanc='#FFFDF6', iris='#3E9A47', irisLight='#79C96F', pupil='#1C2A16', cheek='#F4A6C0', bouche='#8A3B2A')
    p, K, on = g.p, g.K, g.on
    corps = lambda P: np.tile(K['body'], (len(P), 1))
    ventre_clair(g, corps, K['belly'], largeur=0.15, haut=0.19, y=0.0)
    bras(g, K['body'], K['dark'])
    pattes(g, cuisse=K['body'], pied=K['dark'], griffe=K['horn'])
    queue(g, [(0, 0, 0), (-0.07, -0.07, -0.08), (-0.18, -0.08, -0.1)], [0.085, 0.06, 0.026], K['body'])
    tete(g, K['body'], K['body'], K['dark'], K['cheek'])

    # La collerette : un grand disque derrière la tête, des festons tout autour, cinq pois devant.
    p.morceau('collerette', tris=3600, planche=0)
    FC, R = g.HEADC + V(0, 0.115, -0.075), Rx(-0.22)
    rx, ry = 0.285, 0.225

    def peau(P):
        q = (P - FC) @ R
        col = np.tile(K['frill'], (len(P), 1))
        for a in (0.12, 0.27, 0.5, 0.73, 0.88):
            c = (0.84 * rx * math.cos(a * math.pi), 0.84 * ry * math.sin(a * math.pi))
            col[np.hypot(q[:, 0] - c[0], q[:, 1] - c[1]) < 0.023] = K['dot']
        return col
    p.forme(E('collerette', 'head', FC, V(rx, ry, 0.032), R=R, paint=peau, proxy='corps', partie='head'), 'collerette')
    for i in range(9):
        a = math.pi * (-0.03 + 1.06 * i / 8)
        p.forme(E(f'feston{i}', 'head', FC + R @ V(rx * math.cos(a), ry * math.sin(a), 0), V(0.05, 0.05, 0.022), R=R, couleur=K['edge']), 'collerette')

    p.morceau('cornes', tris=1500, planche=0, plusieurs=True)
    for nom, s in SIDES:
        a = on(s * 0.5, 0.86, 0.96)
        b = a + V(s * 0.012, 0.075, 0.03)
        p.forme(C('corne0' + nom, 'head', a, b, 0.032, 0.021, couleur=K['horn'], proxy='corps', partie='head'), 'cornes')
        p.forme(C('corne1' + nom, 'head', b, b + V(-s * 0.004, 0.07, 0.012), 0.021, 0.006, couleur=K['horn']), 'cornes')
    yeux(g, sourcil=K['dark'], paupiere=K['body'], joue=K['body'], tour=K['dark'])
    MU = museau(g, K['snout'], K['bouche'], r=(0.096, 0.056, 0.074))
    n = MU + V(0, 0.034, 0.05)
    p.forme(C('corneNez', 'head', n, n + unit(V(0, 1, 0.35)) * 0.055, 0.021, 0.006, couleur=K['horn']), 'cornes')
    p.parole['rythme'] = 0.95
    return finir(g)
