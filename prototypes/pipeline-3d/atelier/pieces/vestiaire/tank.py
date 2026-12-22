# La bouteille de plongée : la bouteille, sa bague et son robinet, un harnais noir, et le tuyau du détendeur qui passe
# par-dessus l'épaule et repose sur le devant.
import numpy as np

from fabrique.base import C, Cy, E, T, V, Zf, unit
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser
from pieces.vestiaire._jeu import bretelle, dossier, harnais, nuance

COULEURS = ['jaune', 'orange', 'argent', 'rouge', 'bleu']


def decrire(p, c):
    a = Piece('tank', p, 'dos', 'Bouteille de plongée', image=512, tris=5200)
    dos, tete = p.info['ancres']['dos'], p.info['ancres']['tete']
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    r = 0.064
    o = poser(corps, dos['centre'] + V(0, -0.06, 0), dos['normale'], r + 0.012)
    o[2] = min(o[2], tete['centre'][2] - tete['rayons'][2] - r - 0.002)
    noir, acier = nuance('#3A3D52', 0), nuance('#5A5D72', 0)
    y0, y1 = o[1] - 0.075, o[1] + 0.085
    q = lambda y, x=0.0, z=0.0: V(x, y, o[2] + z)

    def metal(P):
        col = np.tile(nuance(c, 0), (len(P), 1))
        t = np.arctan2(P[:, 0], -(P[:, 2] - o[2]))
        col[(np.abs(t - 0.6) < 0.12) & (P[:, 1] > y0) & (P[:, 1] < y1)] = nuance(c, 0.5)
        return col
    a.forme(C('bouteille', 'chest', q(y0), q(y1), r, paint=metal, couleur=c, proxy='corps', partie='chest'))
    a.forme(C('culot', 'chest', q(y0 - 0.004), q(y0 + 0.006), r * 0.99, r * 1.05, couleur=noir))
    for i, y in enumerate((o[1] + 0.055, o[1] - 0.03)):
        a.forme(T(f'bague{i}', 'chest', q(y), r, 0.0075, couleur=nuance(c, -0.3)))
    haut = y1 + r
    a.forme(Cy('col', 'chest', q(haut - 0.012), q(haut + 0.022), 0.017, couleur=acier))
    a.forme(C('robinet', 'chest', q(haut + 0.026, -0.034), q(haut + 0.026, 0.034), 0.0145, couleur=noir))
    a.forme(E('molette', 'chest', q(haut + 0.026, 0.046), V(0.009, 0.019, 0.019), couleur=acier))
    dossier(a, p, o, 0.075, 0.08, noir)
    harnais(a, p, lambda s: V(s * 0.05, o[1] + 0.05, o[2] + 0.05), 0.0125, noir)
    # Le tuyau : du robinet, par-dessus l'épaule droite, au devant ; il suit la peau, posé à côté de la bretelle.
    pts = [q(haut + 0.026, -0.034)] + bretelle(p, -0.88 * dos['rayons'][0], 0.2, 1.1, 0.024, n=14)
    for i in range(len(pts) - 1):
        a.forme(C(f'tuyau{i}', 'chest', pts[i], pts[i + 1], 0.0085, couleur=acier, epouse=True))
    m = pts[-1]
    d = unit(V(m[0], 0, m[2]))
    a.forme(E('detendeur', 'chest', m + 0.004 * d, V(0.03, 0.03, 0.019), R=np.stack([np.cross(V(0, 1, 0), d), V(0, 1, 0), d], axis=1), couleur=noir, epouse=True))
    a.forme(E('pastille', 'chest', m + 0.019 * d, V(0.013, 0.013, 0.006), R=np.stack([np.cross(V(0, 1, 0), d), V(0, 1, 0), d], axis=1), couleur=c, epouse=True))
    return a
