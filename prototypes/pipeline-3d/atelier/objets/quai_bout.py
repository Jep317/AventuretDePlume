# Décor du quai : le bout du quai, une jetée de planches qui prolonge le quai vers la gauche, au-dessus
# de l'eau (lieu du filet, du banc du capitaine et de la corde : tableau T5 de la tournée). Pieux dans
# l'eau, garde-corps de corde côté large et au bout, une échelle qui descend à l'eau, un anneau d'amarrage.
# Origine au bord gauche du quai (x = -2,6 du quai), au niveau du dessus (y = 0) ; la jetée va vers -x.
# On marche dessus comme sur le quai (plancher non surveillé). Aucun texte.
import numpy as np

from fabrique.base import Bo, C, Cy, E, T, V, Rx, Rz
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet
from objets.quai import EAU

LONG = 4.2                          # longueur de la jetée
Z0, Z1 = -0.85, 0.95                # ses deux bords (côté large, côté spectateur)
EP = 0.12                           # épaisseur du plancher


def decrire():
    o = Objet('quai_bout', 'Le bout du quai', image=1024, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9, lot V) : planches et poutres de la palette, comme le quai.
    K = o.couleurs(joint=hexton('planche', 1.0), clou=hexton('bois', 0.6), poutre=hexton('bois', 1.2), tete=hexton('bois', 1.6),
                   corde='#D8BE86', fer='#3D4148', algue=hexton('sapin', 1.5), mouille=hexton('bois', 0.5))

    def plancher(P):
        dessus = P[:, 1] > -0.002
        # planches posées en travers (le long de z), de 16 cm, à la façon d'un ponton
        u = -P[:, 0] / 0.16
        k = k_nappe(P, 1.9, 2.6, 1.5) - np.where(np.floor(u) % 3 == 0, 0.25, 0.0) - ((u % 1) < 0.07) * 0.8
        col = ton('planche', k)
        clou = dessus & (np.abs((u % 1) - 0.5) < 0.05) & (np.abs(np.abs(P[:, 2] - (Z0 + Z1) / 2) - 0.6) < 0.012)
        col[clou] = K['clou']
        col[~dessus] = K['poutre']
        col[P[:, 1] < -EP + 0.03] = K['mouille']
        return col
    o.forme(Bo('plancher', None, V(-LONG / 2, -EP / 2, (Z0 + Z1) / 2), V(LONG / 2, EP / 2, (Z1 - Z0) / 2), paint=plancher))
    # Les longerons sous le plancher (on les voit de côté, au-dessus de l'eau).
    for i, z in enumerate((Z0 + 0.06, Z1 - 0.06)):
        o.forme(Bo(f'longeron{i}', None, V(-LONG / 2, -EP - 0.05, z), V(LONG / 2, 0.05, 0.05), couleur=K['poutre']))
    # Les pieux, deux par travée ; leurs têtes dépassent un peu côté large (on y noue la corde).
    xs = [-0.5 - k * 1.2 for k in range(4)]
    for i, x in enumerate(xs):
        for j, (z, haut) in enumerate(((Z0 - 0.02, 0.55), (Z1 + 0.02, 0.06))):
            o.forme(Cy(f'pieu{i}_{j}', None, V(x, EAU - 0.25, z), V(x, haut, z), 0.06, couleur=K['poutre'], cotes=10))
            o.forme(Cy(f'pieu{i}_{j}_tete', None, V(x, haut, z), V(x, haut + 0.02, z), 0.064, 0.05, couleur=K['tete'], cotes=10))
            o.forme(Cy(f'pieu{i}_{j}_algue', None, V(x, EAU - 0.02, z), V(x, EAU + 0.07, z), 0.063, couleur=K['algue'], cotes=10))
    # Au bout, deux poteaux de plus pour le garde-corps du bout.
    bout = -LONG + 0.04
    for j, z in enumerate((-0.25, 0.35)):
        o.forme(Cy(f'poteau_bout{j}', None, V(bout, -0.02, z), V(bout, 0.55, z), 0.035, couleur=K['poutre'], cotes=8))
    # Le garde-corps de corde, qui pend un peu entre les poteaux (côté large puis au bout).
    pts = [(x, Z0 - 0.02) for x in xs] + [(bout, Z0 + 0.02), (bout, -0.25), (bout, 0.35)]
    n = 0
    for (xa, za), (xb, zb) in zip(pts, pts[1:]):
        for k in range(3):
            t0, t1 = k / 3, (k + 1) / 3
            ya = 0.5 - 0.08 * 4 * t0 * (1 - t0)
            yb = 0.5 - 0.08 * 4 * t1 * (1 - t1)
            a = V(xa + (xb - xa) * t0, ya, za + (zb - za) * t0)
            b = V(xa + (xb - xa) * t1, yb, za + (zb - za) * t1)
            o.forme(Cy(f'garde{n}', None, a, b, 0.011, couleur=K['corde'], cotes=6))
            n += 1
    # L'échelle qui descend à l'eau, au bout, côté spectateur.
    ez = 0.68
    for j, dz in enumerate((-0.13, 0.13)):
        o.forme(Cy(f'echelle{j}', None, V(bout - 0.05, EAU - 0.2, ez + dz), V(bout - 0.05, 0.28, ez + dz), 0.014, couleur=K['fer'], cotes=6))
    for k in range(4):
        y = EAU + 0.02 + k * 0.1
        o.forme(Cy(f'barreau{k}', None, V(bout - 0.05, y, ez - 0.13), V(bout - 0.05, y, ez + 0.13), 0.009, couleur=K['fer'], cotes=6))
    # Un anneau d'amarrage sur le bord, côté spectateur.
    o.forme(T('anneau', None, V(-1.7, 0.01, Z1 - 0.1), 0.045, 0.008, couleur=K['fer'], maille=0.4))
    # Le raccord avec le quai : une planche de seuil un peu plus sombre.
    o.forme(Bo('seuil', None, V(-0.04, 0.002, (Z0 + Z1) / 2), V(0.04, 0.004, (Z1 - Z0) / 2), couleur=K['joint']))
    return o
