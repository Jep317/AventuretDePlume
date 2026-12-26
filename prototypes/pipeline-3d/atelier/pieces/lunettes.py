# Les lunettes rondes : deux cerclages devant les yeux, un pont sur le museau (ou le bec), deux
# branches qui filent vers l'arrière de la tête. Elles se taillent sur l'ancre « yeux » (sommet,
# regard et rayon de chaque œil) et sur la surface de la tête, lue sur les formes du personnage.
import math

import numpy as np

from fabrique.base import SIDES, C, E, T, frame_y
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser


def decrire(p, ident='lunettes', monture='#3A2A22', epais=0.09, lacets=(0.95, 1.25, 1.55), verre=None, contour=None):
    """verre : None, une monture ronde vide ; une peinture, des verres pleins dans une monture presque carrée (soleil).
    contour : le tour d'une monture vide d'une autre forme (étoile, cœur), des points (x, y) en part du rayon."""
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
        if contour is not None:
            x, h = np.cross(y['haut' + nom], y['regard' + nom]), y['haut' + nom]
            tour = [c + R * (u * x + v * h) for u, v in contour]
            for i in range(len(tour)):
                a.forme(C(f'cerclage{i}{nom}', 'head', tour[i], tour[(i + 1) % len(tour)], fil, couleur=K['monture']))
        elif verre is None:
            a.forme(T('cerclage' + nom, 'head', c, R, fil, R=F, couleur=K['monture']))
        else:
            large, haut_ = 1.06 * R, 0.86 * R
            x, h = np.cross(y['haut' + nom], y['regard' + nom]), y['haut' + nom]
            tour = [c + large * np.sign(math.cos(t)) * abs(math.cos(t)) ** 0.6 * x + haut_ * np.sign(math.sin(t)) * abs(math.sin(t)) ** 0.6 * h for t in np.linspace(0, 2 * math.pi, 25)]
            for i in range(24):
                a.forme(C(f'cerclage{i}{nom}', 'head', tour[i], tour[i + 1], fil, couleur=K['monture']))
            G = np.stack([x, h, y['regard' + nom]], axis=1)
            for j, (kx, ky) in enumerate(((1.0, 0.8), (0.82, 0.98))):          # deux œufs plats en croix…
                a.forme(E(f'verre{j}{nom}', 'head', c, np.array([kx * large, ky * haut_, 0.75 * fil]), R=G, paint=verre(c, G, R)))
            for j, (kx, ky) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))):      # … et un petit dans chaque coin
                a.forme(E(f'coin{j}{nom}', 'head', c + 0.6 * kx * large * x + 0.6 * ky * haut_ * h, np.array([0.33 * large, 0.33 * haut_, 0.75 * fil]), R=G, paint=verre(c, G, R)))
        cote = np.cross(y['haut' + nom], y['regard' + nom])     # vers l'extérieur du visage
        cote = cote * (1 if cote[0] * s > 0 else -1)
        bords[nom] = dict(dedans=c - R * cote, dehors=c + R * cote, c=c)
        if contour is not None:                                    # les points du tour les plus près du nez et de la tempe
            bords[nom].update(dedans=min(tour, key=lambda q: q @ cote), dehors=max(tour, key=lambda q: q @ cote))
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
