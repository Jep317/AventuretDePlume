# La cape de super-héros : un drap qui part du cou, s'évase dans le dos en faisant des plis et pend tout seul (une
# chaîne souple) ; un col et une agrafe dorée devant.
import numpy as np

from fabrique.base import C, E, T, V, Yu, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, etoile, nuance, vers

COULEURS = ['rouge', 'bleu', 'violet', 'vert', 'noir']


def decrire(p, c):
    a = Piece('cape', p, 'dos', 'Cape de super-héros', image=512, tris=5200, voxel=0.0036)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    haut, bas = o[1] - 0.1 * ep, 0.095
    fond, doublure = nuance(c, 0), nuance(c, -0.22)

    def drap(P):
        """Le dehors et la doublure, plus sombre ; un ourlet."""
        q = P - o
        d = np.hypot(q[:, 0], q[:, 2])
        y = np.clip((haut - P[:, 1]) / (haut - bas), 0, 1)
        dedans = d < tour(np.arctan2(q[:, 0], -q[:, 2]), y)
        col = np.where(dedans[:, None], doublure, fond)
        return trame_sur(col, P, pas=0.0035, force=0.05)

    def tour(t, y):
        """Le rayon du drap à l'azimut t (0 : le milieu du dos) et à la hauteur y (0 : le cou, 1 : l'ourlet)."""
        ventre = np.sin(np.clip(y * 1.25, 0, 1) * np.pi / 2)
        return r + 0.35 * ep + 0.075 * ventre + 0.085 * y + 0.017 * y * np.cos(t * 9)
    lignes, colonnes = 7, 30
    P_ = np.zeros((lignes + 1, colonnes + 1, 3))
    for i in range(lignes + 1):
        y = i / lignes
        for j in range(colonnes + 1):
            t = (2 * j / colonnes - 1) * (0.98 + 0.1 * y)
            d = tour(t, y)
            P_[i, j] = V(o[0] + d * np.sin(t), haut - (haut - bas) * y, o[2] - d * np.cos(t))
    # Quatre os au milieu du drap : le haut tient au buste, le reste pend.
    noms, parent, coupes = [], 'chest', [1, 3, 5, 7]
    for k in range(3):
        A, B = P_[coupes[k], colonnes // 2], P_[coupes[k + 1], colonnes // 2]
        a.os(f'cape{k + 1}', A, B, parent)
        parent = f'cape{k + 1}'
        noms.append(parent)
    # Le drap est fait de lés : des boudins plats, plus larges que l'écart qui les sépare, à plat dans la surface.
    for i in range(lignes):
        os_ = 'chest' if i < 1 else noms[min((i - 1) // 2, 2)]
        for j in range(colonnes + 1):
            A, B = P_[i, j], P_[i + 1, j]
            travers = P_[i + 1, min(j + 1, colonnes)] - P_[i + 1, max(j - 1, 0)]
            face = unit(np.cross(travers, B - A))
            large = 0.4 * np.linalg.norm(travers) / (1 if 0 < j < colonnes else 0.5)
            a.forme(C(f'drap{i}_{j}', os_, A, B, large, plat=0.0075 / large, face=face, paint=drap, couleur=c))
    a.forme(T('col', 'chest', o + V(0, -0.1 * ep, 0), r + 0.25 * ep, 0.5 * ep, couleur=c, proxy='corps', partie='chest'))
    m = o + V(0, -0.25 * ep, r + 0.75 * ep)
    F = vers(V(0, 0, 1))

    def agrafe(P):
        col = np.tile(OR, (len(P), 1))
        col[etoile(P, m, F, 0.017)] = nuance('#F7C948', 0.75)
        return col
    a.forme(E('agrafe', 'chest', m, V(0.027, 0.027, 0.012), paint=agrafe, couleur=OR))
    d0 = P_[lignes, colonnes // 2] - P_[1, colonnes // 2]
    evite = [q.nom for q in p.parts('corps') if q.proxy == 'corps' and q.os in ('chest', 'hips') and q.k == 'e']
    a.souple('cape', noms, d0, [0.0, 0.5, 0.9], [0.012] * 3, evite=evite, parent='chest', bout=0.0)
    return a
