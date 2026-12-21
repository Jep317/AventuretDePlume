# Un morceau du vieux plan déchiré (lot T1, voir _grenier.py) : un carré de vieux papier qui porte sa part du dessin
# (celle de la case k), des bords déchirés (peints), et deux étiquettes vierges le long de ses bords gauche et
# droit, à mi-hauteur : « bord.g » et « bord.d » (une moitié de mot chacune ; posée à côté de la moitié du voisin ou
# de la marge du cadre, elle fait un mot entier). Deux pinces : « haut » et « bas » (milieu des bords avant et arrière).
# À plat : x la largeur, z la profondeur (le haut du dessin vers -z), y l'épaisseur ; origine au milieu, en bas.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._grenier import CASE, COLS, EP, MORCEAU, RANGS, SEPIA, case, plan

ETQ = (0.082, 0.038)


def morceau(k):
    o = Objet(f'grenier_morceau{k}', f'Le morceau {k} du vieux plan', image=512, mode='assemble', lisse=False)
    lx, lz, e = MORCEAU[0] / 2, MORCEAU[1] / 2, EP / 2
    cx, cz = case(k)
    W, D = COLS * CASE[0], RANGS * CASE[1]
    rng = np.random.default_rng(k)
    dents = rng.uniform(0.6, 1.4, 4)

    def papier(P):
        u = (P[:, 0] + cx + W / 2) / W
        v = (P[:, 2] + cz + D / 2) / D
        col = plan(u, v)
        # les bords déchirés : une frange plus claire, en dents irrégulières
        bx, bz = lx - np.abs(P[:, 0]), lz - np.abs(P[:, 2])
        fx = 0.006 + 0.004 * np.sin(P[:, 2] * 180 * dents[0]) * np.sin(P[:, 2] * 63 * dents[1])
        fz = 0.006 + 0.004 * np.sin(P[:, 0] * 170 * dents[2]) * np.sin(P[:, 0] * 71 * dents[3])
        col[(bx < fx) | (bz < fz)] = SEPIA * 1.1
        # là où sont écrites les moitiés de mots, le dessin s'efface (le papier reste lisible)
        for s in (-1, 1):
            m = (np.abs(P[:, 0] - s * (lx - ETQ[0] / 2 - 0.008)) < ETQ[0] / 2 + 0.004) & (np.abs(P[:, 2]) < ETQ[1] / 2 + 0.004)
            col[m] = col[m] * 0.25 + SEPIA * 0.75
        dessous = P[:, 1] < e * 0.5
        col[dessous] = SEPIA * 0.92
        return np.clip(col, 0, 1)
    o.forme(Bo('papier', None, V(0, e, 0), V(lx, e, lz), paint=papier, proxy='objet', partie='objet'))
    for nom, s in (('bord.g', -1), ('bord.d', 1)):
        o.etiquette(nom, [s * (lx - ETQ[0] / 2 - 0.008), EP + 0.0004, 0], ETQ[0], ETQ[1], normale=(0, 1, 0), haut=(0, 0, -1))
    for nom, s in (('haut', -1), ('bas', 1)):
        o.prise(nom, 'pince', centre=[0, e, s * (lz - 0.015)], axe=[0, 1, 0], epaisseur=EP, profondeur=0.015, approche=[0, 0, s],
                largeur=MORCEAU[0], hauteur=MORCEAU[1])
    o.info['pose'] = dict(hauteur=0.0)
    o.info['case'] = k
    return o
