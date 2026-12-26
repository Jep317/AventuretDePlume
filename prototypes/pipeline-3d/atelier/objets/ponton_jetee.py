# Le ponton du port (lieu port.ponton, lot RP) : un long ponton de planches sur pieux, qui part du quai de pierre
# vers le large. Le bateau des loutres s'amarre côté spectateur (z > 0 : on le voit, posé ou à flot) ; une échelle
# descend près du bout, côté spectateur, jusqu'au sable (mouillée et verte d'algues sous la laisse de haute mer : on
# le voit à marée basse) ; des pieux plus hauts le long du bateau pour les amarres ; au bout, un garde-corps de corde. On marche dessus (plancher non surveillé).
# Origine : le bord du quai (x = X0), au niveau du dessus (y = 0). Aucun texte.
import numpy as np

from fabrique.base import Bo, Cy, T, V
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet
from objets._ponton import COULEURS_MOUILLE, LARGE, PIED, X0, X1, mouille

EP = 0.11


def decrire():
    o = Objet('ponton_jetee', 'Le ponton', image=1024, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9) : les planches et les poutres du quai de bois (quai.py, quai_bout.py).
    K = o.couleurs(joint=hexton('planche', 1.0), clou=hexton('bois', 0.6), poutre=hexton('bois', 1.2), tete=hexton('bois', 1.6),
                   corde='#D8BE86', fer='#3D4148', **COULEURS_MOUILLE)
    long = X1 - X0

    def plancher(P):
        dessus = P[:, 1] > -0.002
        u = P[:, 0] / 0.16                                       # des planches en travers, de 16 cm
        col = ton('planche', k_nappe(P, 1.9, 2.6, 1.5) - np.where(np.floor(u) % 3 == 0, 0.25, 0.0) - ((u % 1) < 0.07) * 0.8)
        clou = dessus & (np.abs((u % 1) - 0.5) < 0.05) & (np.abs(np.abs(P[:, 2]) - (LARGE - 0.12)) < 0.012)
        col[clou] = K['clou']
        col[~dessus] = K['poutre']
        return col
    o.forme(Bo('plancher', None, V(long / 2, -EP / 2, 0), V(long / 2, EP / 2, LARGE), paint=plancher))
    for i, z in enumerate((-LARGE + 0.06, LARGE - 0.06)):
        o.forme(Bo(f'longeron{i}', None, V(long / 2, -EP - 0.05, z), V(long / 2, 0.05, 0.05), couleur=K['poutre']))

    def pieu(P):
        return mouille(np.tile(K['poutre'], (len(P), 1)), P, K)
    # Les pieux : une paire par travée de 1,35 m ; côté fond, ils dépassent (on y tourne les amarres du bateau).
    xs = [0.35 + k * 1.35 for k in range(5)] + [long - 0.05]
    for i, x in enumerate(xs):
        for j, (z, haut) in enumerate(((-LARGE - 0.03, 0.04), (LARGE + 0.03, 0.5 if i in (2, 3) else 0.04))):
            o.forme(Cy(f'pieu{i}_{j}', None, V(x, PIED, z), V(x, haut, z), 0.065, couleur=K['poutre'], paint=pieu, cotes=10))
            o.forme(Cy(f'pieu{i}_{j}_tete', None, V(x, haut, z), V(x, haut + 0.02, z), 0.068, 0.052, couleur=K['tete'], cotes=10))
        # une croix de Saint-André sous le plancher, entre les deux pieux (on la voit à marée basse)
        if i < len(xs) - 1:
            for k, s in enumerate((1, -1)):
                a, b = V(x, -0.25, s * (LARGE + 0.03)), V(x, -1.35, -s * (LARGE + 0.03))
                o.forme(Cy(f'croix{i}_{k}', None, a, b, 0.025, couleur=K['poutre'], paint=pieu, cotes=6))
    # L'échelle, côté spectateur, du plancher jusqu'au sable.
    ex = X1 - X0 - 0.75
    def fer(P):
        return mouille(np.tile(K['fer'], (len(P), 1)), P, K)
    for j, dx in enumerate((-0.14, 0.14)):
        o.forme(Cy(f'echelle{j}', None, V(ex + dx, PIED + 0.6, LARGE + 0.07), V(ex + dx, 0.32, LARGE + 0.07), 0.015, paint=fer, couleur=K['fer'], cotes=6))
        o.forme(Bo(f'echelle_patte{j}', None, V(ex + dx, -0.03, LARGE + 0.035), V(0.012, 0.012, 0.035), couleur=K['fer']))
    for k in range(13):
        y = 0.0 - 0.13 * k
        o.forme(Cy(f'barreau{k}', None, V(ex - 0.14, y, LARGE + 0.07), V(ex + 0.14, y, LARGE + 0.07), 0.01, paint=fer, couleur=K['fer'], cotes=6))
    # Le garde-corps de corde du bout, entre trois poteaux.
    bx = long - 0.06
    pts = [(bx, -LARGE + 0.05), (bx, 0.0), (bx, LARGE - 0.05)]
    for j, (x, z) in enumerate(pts):
        o.forme(Cy(f'poteau_bout{j}', None, V(x, -0.02, z), V(x, 0.55, z), 0.035, couleur=K['poutre'], cotes=8))
    n = 0
    for (xa, za), (xb, zb) in zip(pts, pts[1:]):
        for k in range(3):
            t0, t1 = k / 3, (k + 1) / 3
            a = V(xa, 0.5 - 0.07 * 4 * t0 * (1 - t0), za + (zb - za) * t0)
            b = V(xb, 0.5 - 0.07 * 4 * t1 * (1 - t1), za + (zb - za) * t1)
            o.forme(Cy(f'garde{n}', None, a, b, 0.011, couleur=K['corde'], cotes=6))
            n += 1
    # Deux anneaux d'amarrage sur le bord côté fond, et le seuil contre le quai.
    for i, x in enumerate((2.1, 3.9)):
        o.forme(T(f'anneau{i}', None, V(x, 0.01, LARGE - 0.09), 0.045, 0.008, couleur=K['fer'], maille=0.4))
    o.forme(Bo('seuil', None, V(0.04, 0.002, 0), V(0.04, 0.004, LARGE), couleur=K['joint']))
    return o
