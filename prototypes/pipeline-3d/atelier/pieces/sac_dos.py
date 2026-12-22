# Le petit sac à dos : un sac arrondi, un rabat, une poche, une poignée, et deux bretelles qui
# passent par-dessus les épaules et redescendent sur le devant du buste.
# Il se taille sur l'ancre « dos » (point du milieu du dos, sa normale, les rayons du buste) et sur
# la surface du personnage, lue sur ses formes : les bretelles épousent la peau.
import math

import numpy as np

from fabrique.base import SIDES, C, E, T, V, Yu, unit
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser, repere, sortir


def decrire(p, ident='sac_dos', nom='Petit sac à dos', taille=1.0, marge=0.0, large=1.0, jusque=0.85, boucle=False, teintes=None):
    """taille : le sac par rapport au dos ; marge : la place laissée sous le sac et les bretelles pour un habit ;
    large : la largeur des bretelles ; jusque : où elles s'arrêtent devant (1 : à l'horizontale, au-delà : vers le ventre) ;
    boucle : elles repassent sous le bras et rejoignent le bas du sac."""
    a = Piece(ident, p, 'dos', nom, image=256, tris=3500)
    K = a.couleurs(sac='#4FA36B', fonce='#3A7F52', sangle='#2F5E3E', boucle='#F6C445')
    K.update(teintes or {})
    dos = p.info['ancres']['dos']
    n, (bx, by, bz) = unit(dos['normale']), dos['rayons']
    F = repere(n, Yu)                                               # z : vers l'arrière, y : vers le haut
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    tout = peau(p, os_=('chest', 'hips', 'upperArmL', 'upperArmR'), genres=('corps', 'membre'))   # pas la tête : la bretelle ne passe pas dessus
    rs = V(0.5 * bx, 0.55 * by, 0.3 * bz) * taille                         # le sac
    c = poser(corps, dos['centre'] + V(0, -0.3 * by, 0), n, 0.85 * rs[2] + marge)
    a.forme(E('sac', 'chest', c, rs, R=F, couleur=K['sac'], proxy='corps', partie='chest'))
    a.forme(E('rabat', 'chest', c + F @ V(0, 0.55 * rs[1], 0.35 * rs[2]), V(1.02 * rs[0], 0.5 * rs[1], 0.75 * rs[2]), R=F, couleur=K['fonce']))
    a.forme(E('poche', 'chest', c + F @ V(0, -0.35 * rs[1], 0.8 * rs[2]), V(0.6 * rs[0], 0.4 * rs[1], 0.35 * rs[2]), R=F, couleur=K['fonce']))
    a.forme(E('boucle', 'chest', c + F @ V(0, 0.15 * rs[1], 1.08 * rs[2]), V(0.12 * rs[0], 0.12 * rs[0], 0.05 * rs[0]), R=F, couleur=K['boucle']))
    haut = c + F @ V(0, 0.95 * rs[1], 0)
    a.forme(T('poignee', 'chest', haut + F @ V(0, 0.12 * rs[1], 0), 0.22 * rs[0], 0.05 * rs[0], R=F @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]]), couleur=K['sangle']))
    # Les bretelles : dans un plan vertical de chaque côté, du haut du sac, par-dessus l'épaule,
    # jusqu'au devant du buste. Chaque point est posé sur la peau ; elles suivent la peau (epouse).
    ep = 0.06 * bz * large
    centre = dos['centre'] - n * bz                                # à peu près le milieu du buste
    for nom, s in SIDES:
        x = s * 0.72 * bx                                          # entre le cou et l'épaule
        pts = []
        for k in np.linspace(0.12, jusque, 9 if jusque <= 0.85 else 14):
            ang = k * math.pi                                      # 0 : dans le dos ; pi : devant
            d = unit(n * math.cos(ang) + Yu * math.sin(ang))
            pts.append(sortir(tout, centre + V(x, 0.2 * by, 0), d, 1.2 * ep / large + 0.6 * marge))
        epaule = len(pts)                                          # au-delà, sous le bras, elles tiennent au buste : l'aile levée ne les emporte pas
        if boucle:
            y0, y1 = pts[-1][1], c[1] - 0.45 * rs[1]
            a0, a1 = math.atan2(s * pts[-1][0], pts[-1][2] - centre[2]), math.pi - 0.45
            for k in np.linspace(0, 1, 10)[1:]:
                t = a0 + (a1 - a0) * k
                pts.append(sortir(corps, V(centre[0], y0 + (y1 - y0) * k, centre[2]), V(s * math.sin(t), 0, math.cos(t)), 1.2 * ep / large + 0.6 * marge))
        pts.insert(0, c + V(s * 0.55 * rs[0], 0, 0) + F @ V(0, 0.6 * rs[1], -0.4 * rs[2]))
        for i in range(len(pts) - 1):
            a.forme(C(f'bretelle{i}{nom}', 'chest', pts[i], pts[i + 1], ep, plat=0.5, face=unit(pts[i] - centre), couleur=K['sangle'], epouse=i < epaule))
    return a
