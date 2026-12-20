# La sacoche en bandoulière : une sangle qui fait le tour du buste en travers, d'une épaule à la
# hanche opposée, et un sac qui pend au bas de la sangle et se balance (chaîne souple).
# Forme d'origine : makePlume (prototypes/personnages-libres/src/characters.ts, strapAround).
# Elle se taille sur l'ancre « corps » et sur la surface du personnage, lue sur ses formes.
import math

import numpy as np

from fabrique.base import C, E, V, Yu, unit
from fabrique.ouvrage import Piece
from pieces._outils import peau, repere, sortir

PENCHE = 0.72          # combien la sangle penche (radians) : haute sur l'épaule droite, basse à la hanche gauche
TOURNE = 1.0           # de combien son point bas vient vers l'avant


def decrire(p):
    a = Piece('sacoche', p, 'corps', 'Sacoche en bandoulière', image=256, tris=4000, plusieurs=True)
    K = a.couleurs(sac='#B7773F', fonce='#8E5A2E', or_='#F6C445', lettre='#FFFDF4', rouge='#F0655A')
    co = p.info['ancres']['corps']
    cc, (bx, by, bz) = co['centre'], co['rayons']
    tronc = peau(p, os_=('chest', 'hips', 'upperArmL', 'upperArmR', 'head'), genres=('corps', 'membre'))
    ep = 0.065 * bz                                                # demi-largeur de la sangle
    centre = cc + V(0, -0.25 * by, 0)
    N = 28
    pts, dirs = [], []
    for i in range(N):
        th = 2 * math.pi * i / N
        hx, dy, hz = math.cos(th) * math.cos(PENCHE), -math.cos(th) * math.sin(PENCHE), math.sin(th)
        d = unit(V(hx * math.cos(TOURNE) - hz * math.sin(TOURNE), dy, hx * math.sin(TOURNE) + hz * math.cos(TOURNE)))
        pts.append(sortir(tronc, centre, d, 1.3 * ep))
        dirs.append(d)
    W = p.WAIST
    for i in range(N):
        A, B = pts[i], pts[(i + 1) % N]
        os_ = 'chest' if (A[1] + B[1]) / 2 > W[1] else 'hips'
        a.forme(C(f'sangle{i}', os_, A, B, ep, plat=0.45, face=dirs[i], couleur=K['fonce'], epouse=True))
    # Le sac : il pend au point le plus bas de la sangle, sur un os à lui qui se balance.
    bas = int(np.argmin([q[1] for q in pts]))
    attache, dehors = pts[bas], dirs[bas]
    dehors = unit(V(dehors[0], 0, dehors[2]))
    rs = V(0.45 * bx, 0.38 * by, 0.2 * bz)
    F = repere(dehors, Yu)
    haut = attache + dehors * (0.8 * rs[2])                   # le haut du sac touche la sangle
    a.os('sac', haut, haut - Yu * 1.6 * rs[1], 'hips')
    c = haut - Yu * 0.75 * rs[1]
    a.forme(E('sac', 'sac', c, rs, R=F, couleur=K['sac'], proxy='souple', partie='souple'))
    a.forme(E('rabat', 'sac', c + F @ V(0, 0.4 * rs[1], 0.15 * rs[2]), V(1.03 * rs[0], 0.62 * rs[1], 1.05 * rs[2]), R=F, couleur=K['fonce']))
    a.forme(E('fermoir', 'sac', c + F @ V(0, -0.15 * rs[1], 1.1 * rs[2]), V(0.16 * rs[0], 0.16 * rs[0], 0.08 * rs[0]), R=F, couleur=K['or_']))
    a.forme(E('lettre', 'sac', c + F @ V(0.12 * rs[0], 0.95 * rs[1], -0.2 * rs[2]), V(0.55 * rs[0], 0.35 * rs[1], 0.07 * rs[2]), R=F, couleur=K['lettre']))
    a.forme(E('timbre', 'sac', c + F @ V(0.42 * rs[0], 1.0 * rs[1], -0.13 * rs[2]), V(0.1 * rs[0], 0.1 * rs[0], 0.05 * rs[2]), R=F, couleur=K['rouge']))
    evite = [q.nom for q in p.parts('corps') if q.proxy == 'corps' and q.os in ('chest', 'hips') and q.k == 'e']
    a.souple('sacoche', ['sac'], -Yu + 0.25 * dehors, [0.0], [0.6 * rs[2]], evite=evite, parent='hips', bout=0.0)
    return a
