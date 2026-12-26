# Le masque de plongée : un cadre de caoutchouc qui fait le tour des deux yeux et passe au-dessus du bec, une sangle
# derrière la tête, un tuba sur le côté. Pas de vitre : on voit ses yeux.
import numpy as np

from fabrique.base import C, E, T, V, frame_y, hexa, unit
from fabrique.ouvrage import Piece
from pieces._outils import sortir
from pieces.vestiaire._jeu import nuance

COULEURS = ['jaune', 'orange', 'bleu', 'rose']


def decrire(p, c):
    a = Piece('diving', p, 'yeux', 'Masque de plongée', image=256, tris=4600)
    t = p.info['ancres']['tete']
    formes = [q for q in p.parts('tete') if q.nom[:6] in ('tete', 'masque', 'menton') or q.nom[:3] == 'bec']
    visage = lambda P: np.min(np.stack([q.sdf(np.atleast_2d(P)) for q in formes]), axis=0)
    hc = t['centre']
    en = lambda lac, tan, m: sortir(visage, hc, p.sur_tete(lac, tan) - hc, m)
    noir = hexa('#3A3D52')
    # Le tour, vu de face : un rectangle rond (x : vers le côté, y : vers le haut), avec l'encoche du bec.
    n = 48
    tour = []
    for q in np.linspace(0, 2 * np.pi, n, endpoint=False):
        x, y = np.sign(np.cos(q)) * abs(np.cos(q)) ** 0.55, np.sign(np.sin(q)) * abs(np.sin(q)) ** 0.55
        lac, tan = 0.86 * x, 0.08 + 0.36 * y
        if y < 0:
            tan += 0.36 * np.exp(-(lac / 0.21) ** 2)
        tour.append((lac, tan))
    for j, (m, ep, coul) in enumerate(((0.006, 0.0125, noir), (0.024, 0.0135, nuance(c, 0)))):   # la jupe noire, puis le cadre
        pts = [en(lac, tan, m) for lac, tan in tour]
        for i in range(n):
            a.forme(C(f'cadre{j}_{i}', 'head', pts[i], pts[(i + 1) % n], ep, couleur=coul))
    # La sangle : d'un bord à l'autre par-derrière.
    L_ = np.linspace(0.86, 2 * np.pi - 0.86, 27)
    pts = [en(lac, 0.08, 0.005) for lac in L_]
    for i in range(26):
        a.forme(C(f'sangle{i}', 'head', pts[i], pts[i + 1], 0.0145, plat=0.42, face=pts[i] - hc, couleur=noir))
    for s in (1, -1):
        P = en(s * 0.95, 0.08, 0.008)
        a.forme(E(f'attache{s}', 'head', P, V(0.02, 0.018, 0.014), couleur=nuance(c, -0.2)))
    # Le tuba, de son côté gauche : il monte droit et se courbe au bout.
    B = en(1.2, 0.0, 0.022)
    H = B + V(0.012, 1.02 * t['rayons'][1], -0.012)
    courbe = [H + V(0.032 * (1 - np.cos(q)), 0.032 * np.sin(q), 0) for q in np.linspace(0, 1.9, 7)]
    a.forme(C('tuba', 'head', B + V(0, -0.045, 0.004), H, 0.0165, couleur=nuance(c, 0), proxy='corps', partie='head'))
    for i in range(6):
        a.forme(C(f'courbe{i}', 'head', courbe[i], courbe[i + 1], 0.0165, couleur=nuance(c, 0) if i < 3 else noir))
    a.forme(T('bague', 'head', B + 0.35 * (H - B), 0.0165, 0.0055, R=frame_y(H - B, V(0, 0, 1)), couleur=noir))
    return a
