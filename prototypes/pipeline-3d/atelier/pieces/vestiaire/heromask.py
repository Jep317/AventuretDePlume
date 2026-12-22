# Le masque de super-héros : un loup de tissu posé sur la peau autour des yeux, qui file en pointe sur les tempes.
import numpy as np

from fabrique.base import C, E, V, unit
from fabrique.ouvrage import Piece
from pieces._outils import sortir
from pieces.vestiaire._jeu import nuance, vers

COULEURS = ['rouge', 'noir', 'bleu', 'vert', 'violet']


def decrire(p, c):
    a = Piece('heromask', p, 'yeux', 'Masque de super-héros', image=256, tris=5200, voxel=0.0032)
    t, y = p.info['ancres']['tete'], p.info['ancres']['yeux']
    formes = [q for q in p.parts('tete') if q.nom[:6] in ('tete', 'masque', 'menton') or q.nom == 'bec']
    visage = lambda P: np.min(np.stack([q.sdf(np.atleast_2d(P)) for q in formes]), axis=0)
    hc, hr = t['centre'], t['rayons']
    en = lambda lac, tan, m=0.004: sortir(visage, hc, p.sur_tete(lac, tan) - hc, m)
    trou = 1.26 * y['rayonL']                                      # la paupière et son tour restent libres

    def libre(P):
        return min(np.linalg.norm(np.cross(P - y['sommet' + n], y['regard' + n])) if (P - hc) @ y['regard' + n] > 0 else 9 for n in 'LR')
    pas = 0.062
    haut = lambda x: 0.44 - 0.16 * np.exp(-(x / 0.2) ** 2) - 0.12 * max(x - 0.75, 0)
    bas = lambda x: -0.28 + 0.4 * np.exp(-(x / 0.2) ** 2) + 0.9 * max(x - 0.75, 0)
    k = 0
    for lac in np.arange(-1.18, 1.181, pas):
        x = abs(lac)
        b, h = bas(x), haut(x)
        n = max(2, int(np.ceil((h - b) / pas)) + 1)
        for tan in np.linspace(b, h, n) if h > b else []:
            P = en(lac, tan)
            if libre(P) < trou:
                continue
            a.forme(E(f'tissu{k}', 'head', P, V(0.0125, 0.0125, 0.0052), R=vers((P - hc) / hr ** 2), couleur=nuance(c, 0)))
            k += 1
    X = np.linspace(-1.2, 1.2, 41)                                 # l'ourlet du haut et du bas : un bord net
    for j, f in enumerate((haut, bas)):
        bord = [en(x, f(abs(x))) for x in X]
        for i in range(40):
            a.forme(C(f'bord{j}_{i}', 'head', bord[i], bord[i + 1], 0.0095, couleur=nuance(c, -0.18)))
    for nom, s in (('L', 1), ('R', -1)):
        x, h = np.cross(y['haut' + nom], y['regard' + nom]), y['haut' + nom]
        T_ = np.linspace(0, 2 * np.pi, 33)
        pts = []
        for q in T_:                                               # l'ourlet du trou, posé sur la peau
            Q = y['sommet' + nom] + trou * (np.cos(q) * x + np.sin(q) * h)
            u = (Q - hc) / hr
            pts.append(en(np.arctan2(u[0], u[2]), np.arcsin(np.clip(u[1] / np.linalg.norm(u), -1, 1))))
        for i in range(32):
            a.forme(C(f'ourlet{i}{nom}', 'head', pts[i], pts[i + 1], 0.0085, couleur=nuance(c, -0.18)))
        A = en(s * 1.12, 0.2)
        a.forme(C('pointe' + nom, 'head', A, A + unit(V(s * 0.75, 0.62, -0.35)) * 0.075, 0.026, 0.005, plat=0.3, face=V(s * 0.4, 0, 1), couleur=nuance(c, 0)))
    return a
