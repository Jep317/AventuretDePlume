# Le grand livre : ouvert contre le ventre, les pages vers nous, un signet doré, une sangle autour de la taille pour le porter.
import numpy as np

from fabrique.base import Bo, C, E, Ry, V, Zf, hexa
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, ceinture, nuance, tour_tronc

COULEURS = ['rouge', 'bleu', 'vert', 'violet', 'marron']


def decrire(p, c):
    a = Piece('owlbigbook', p, 'corps', 'Grand livre', image=512, tris=3600, voxel=0.0036)
    y, H, L = 0.33, 0.088, 0.066                                   # la hauteur du milieu, la demi-hauteur, la demi-largeur d'une page
    z = float(tour_tronc(p, 0.0, y)) + 0.012
    page, trait = hexa('#FFF8E8'), hexa('#B9AD90')
    for s in (1, -1):
        R = Ry(s * 0.2)                                            # les deux moitiés s'ouvrent autour du ventre
        dos = V(0, y, z)
        m = dos + R @ V(s * L, 0, 0)
        a.forme(Bo(f'plat{s}', 'hips', m, V(L + 0.012, H + 0.01, 0.007), R=R, couleur=c))
        f = m + R @ V(-s * 0.002, 0, 0.014)

        def lignes(P, f=f, R=R, s=s):
            q = (P - f) @ R
            col = np.tile(page, (len(P), 1))
            u, v = q[:, 0] * s, q[:, 1]
            devant = q[:, 2] > 0.004
            for i in range(5):
                h = 0.056 - 0.026 * i
                fin = 0.045 if i < 4 else 0.01
                col[devant & (np.abs(v - h - 0.004 * np.cos(u * 40)) < 0.0032) & (u > -0.045) & (u < fin)] = trait
            col[~devant & ((np.abs(q[:, 2] * 1e3) % 4) < 1.3)] = hexa('#E2D8BE')
            return col
        a.forme(Bo(f'pages{s}', 'hips', f, V(L - 0.002, H, 0.011), R=R, paint=lignes, couleur=page))
        a.forme(C(f'bombe{s}', 'hips', f + R @ V(-s * 0.6 * L, -H + 0.012, 0.003), f + R @ V(-s * 0.6 * L, H - 0.012, 0.003), 0.012, plat=0.9, face=R[:, 2], paint=lignes, couleur=page))
    a.forme(C('tranche', 'hips', V(0, y - H, z), V(0, y + H, z), 0.011, couleur=nuance(c, -0.25), proxy='corps', partie='hips'))
    a.forme(C('signet', 'hips', V(0.028, y + H + 0.006, z + 0.022), V(0.032, y + 0.02, z + 0.0265), 0.0085, plat=0.4, face=Zf, couleur=OR))
    ceinture(a, p, 'sangle', y, 0.014, couleur=nuance(c, -0.3))
    return a
