# Les lunettes rondes : deux cerclages devant les yeux, un pont sur le museau (ou le bec), deux
# branches qui filent vers l'arrière de la tête. Elles se taillent sur l'ancre « yeux » (sommet,
# regard et rayon de chaque œil) et sur la surface de la tête, lue sur les formes du personnage.
import math

import numpy as np

from fabrique.base import SIDES, C, T, frame_y
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser


def decrire(p, ident='lunettes', monture='#3A2A22', epais=0.09, lacets=(0.95, 1.25, 1.55)):
    a = Piece(ident, p, 'yeux', 'Lunettes rondes', image=128, tris=2500, plusieurs=True)
    K = a.couleurs(monture=monture)
    y = p.info['ancres']['yeux']
    t = p.info['ancres']['tete']
    tete = peau(p, os_=('head', 'jaw'))
    fil = epais * y['rayonL']                                      # épaisseur de la monture
    ecart = 2.2 * fil                                             # entre la paupière et le verre
    bords = {}
    for nom, s in SIDES:
        c = y['sommet' + nom] + ecart * y['regard' + nom]
        R = 1.18 * y['rayon' + nom]
        F = frame_y(y['regard' + nom], y['haut' + nom])          # l'axe de l'anneau suit le regard
        a.forme(T('cerclage' + nom, 'head', c, R, fil, R=F, couleur=K['monture']))
        cote = np.cross(y['haut' + nom], y['regard' + nom])     # vers l'extérieur du visage
        cote = cote * (1 if cote[0] * s > 0 else -1)
        bords[nom] = dict(dedans=c - R * cote, dehors=c + R * cote, c=c)
    # Le pont : il passe au-dessus de ce qui est entre les deux yeux, posé sur la surface.
    milieu = (bords['L']['dedans'] + bords['R']['dedans']) / 2
    devant = (y['regardL'] + y['regardR']) / 2
    pont = poser(tete, milieu, devant + 0.6 * (y['hautL'] + y['hautR']) / 2, 1.5 * fil)
    for nom, s in SIDES:
        a.forme(C('pont' + nom, 'head', bords[nom]['dedans'], pont, fil, couleur=K['monture']))
    # Les branches : du bord extérieur, le long de la tête, jusqu'au-dessus de l'oreille.
    hc, hr = t['centre'], t['rayons']
    for nom, s in SIDES:
        d = bords[nom]['dehors']
        haut = math.asin(np.clip((d[1] - hc[1]) / hr[1], -1, 1))
        pts = [d]
        for lacet in lacets:
            q = p.sur_tete(s * lacet, haut, 1.0)
            pts.append(poser(tete, q, q - hc, 1.6 * fil))
        for i in range(len(pts) - 1):
            a.forme(C(f'branche{i}{nom}', 'head', pts[i], pts[i + 1], fil, couleur=K['monture']))
    return a
