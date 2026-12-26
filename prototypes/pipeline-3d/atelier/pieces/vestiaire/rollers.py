# Les patins à roulettes : une bottine à lacets blancs, une platine grise, quatre roues et un frein devant.
import numpy as np

from fabrique.base import SIDES, Bo, C, Cy, E, T, V, Zf
from fabrique.ouvrage import Piece
from pieces._outils import sortir
from pieces.vestiaire._jeu import BLANC, nuance, pied_leve, tige

COULEURS = ['rouge', 'bleu', 'rose', 'violet']
GRIS, NOIR = nuance('#9A9DAB', 0), nuance('#3A3D52', 0)


def decrire(p, c):
    a = Piece('rollers', p, 'pieds', 'Patins à roulettes', image=512, tris=6200, plusieurs=True)
    pd = p.info['ancres']['pieds']
    w, long = pd['largeur'], pd['longueur']
    bas = 0.032                                                    # le dessous de la bottine ; les roues sont dessous
    for nom, s in SIDES:
        an = pd['cheville' + nom]

        def cuir(P, an=an):
            col = np.tile(nuance(c, 0), (len(P), 1))
            z = P[:, 2] - an[2]
            col[(np.abs(z - 0.82 * long) < 0.0022) & (P[:, 1] > bas)] = nuance(c, -0.3)
            return col
        pied = pied_leve(a, p, nom, cuir, c, bas)
        t, haut, r, R = tige(a, p, nom, cuir, c, large=0.74, bas=bas - 0.004)
        a.forme(T('revers' + nom, 'shin' + nom, haut, r, 0.0105, R=R, couleur=BLANC))
        # Les lacets : trois sur le devant de la tige, un sur le cou-de-pied, posés sur le cuir.
        dist = lambda P, f=pied + [t]: np.min(np.stack([q.sdf(np.atleast_2d(P)) for q in f]), axis=0)
        for i, y in enumerate((0.084, 0.1, 0.116)):
            pts = [sortir(dist, V(an[0], y, haut[2]), V(np.sin(k), 0, np.cos(k)), 0.0015) for k in (-0.5, -0.17, 0.17, 0.5)]
            for k in range(3):
                a.forme(C(f'lacet{i}_{k}' + nom, 'shin' + nom, pts[k], pts[k + 1], 0.0048, couleur=BLANC))
        a.forme(Bo('platine' + nom, 'foot' + nom, V(an[0], bas - 0.001, an[2] + 0.4 * long), V(0.036, 0.006, 0.7 * long), couleur=GRIS))
        a.forme(Bo('chassis' + nom, 'foot' + nom, V(an[0], 0.022, an[2] + 0.4 * long), V(0.02, 0.009, 0.56 * long), couleur=GRIS))
        for i, z in enumerate((-0.012, 0.094)):
            for x in (1, -1):
                o = V(an[0] + x * 0.036, 0.0185, an[2] + z)

                def roue(P, o=o):
                    d = np.hypot(P[:, 1] - o[1], P[:, 2] - o[2])
                    return np.where((d < 0.0065)[:, None], BLANC, np.where((d < 0.0095)[:, None], GRIS, NOIR))
                a.forme(Cy(f'roue{i}{x}' + nom, 'foot' + nom, o - V(0.0105, 0, 0), o + V(0.0105, 0, 0), 0.018, paint=roue, couleur=NOIR))
        a.forme(E('frein' + nom, 'foot' + nom, V(an[0], 0.024, an[2] + 1.11 * long), V(0.014, 0.012, 0.011), couleur=NOIR))
        a.tasser([q + nom for q in pd['tasse']], pied + [t])
    return a
