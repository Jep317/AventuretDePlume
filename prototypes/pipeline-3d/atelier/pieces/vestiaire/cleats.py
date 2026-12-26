# Les chaussures à crampons : basses, une semelle sombre, des crampons dessous, une bande claire et des lacets.
import numpy as np

from fabrique.base import SIDES, C, Cy, E, T, V
from fabrique.ouvrage import Piece
from pieces._outils import sortir
from pieces.vestiaire._jeu import BLANC, TEINTES, nuance, pied_leve

COULEURS = ['noir', 'rouge', 'bleu', 'orange', 'blanc']


def decrire(p, c):
    a = Piece('cleats', p, 'pieds', 'Chaussures à crampons', image=512, tris=5400, plusieurs=True)
    pd = p.info['ancres']['pieds']
    w, long, h = pd['largeur'], pd['longueur'], pd['hauteur']
    bande = nuance({TEINTES['noir']: '#F7D038', TEINTES['blanc']: '#E8505B'}.get(c, '#FFFFFF'), 0)
    lacet = nuance('#C9CBD2', 0) if c == TEINTES['blanc'] else BLANC
    semelle, crampon = nuance('#3A3D52', -0.15 if c == TEINTES['noir'] else 0), nuance('#5A5D72', 0.1)
    bas = 0.014
    for nom, s in SIDES:
        an = pd['cheville' + nom]

        def toile(P, an=an):
            q = P - an
            y = (P[:, 1] - bas) / (h - bas)
            z = q[:, 2] / long
            col = np.tile(nuance(c, 0), (len(P), 1))
            col[(np.abs(z - 0.28 - 0.3 * y) < 0.055) & (np.abs(q[:, 0]) > 0.5 * w)] = bande       # deux bandes penchées
            col[(np.abs(z - 0.5 - 0.3 * y) < 0.055) & (np.abs(q[:, 0]) > 0.5 * w)] = bande
            return col
        pied = pied_leve(a, p, nom, toile, c, bas)
        a.forme(E('semelle' + nom, 'foot' + nom, V(an[0], bas + 0.006, an[2] + 0.36 * long), V(1.02 * w, 0.0085, 0.72 * long), couleur=semelle))
        for i, (x, z) in enumerate(((0.45, -0.16), (-0.45, -0.16), (0.72, 0.36), (-0.72, 0.36), (0.6, 0.72), (-0.6, 0.72), (0, 0.95))):
            o = V(an[0] + x * w, 0, an[2] + z * long)
            a.forme(Cy(f'crampon{i}' + nom, 'foot' + nom, o + V(0, 0.0005, 0), o + V(0, bas + 0.006, 0), 0.0065, 0.009, couleur=crampon))
        dist = lambda P, pied=pied: np.min(np.stack([q.sdf(np.atleast_2d(P)) for q in pied]), axis=0)
        for i, z in enumerate((0.56, 0.7, 0.84)):
            pts = [sortir(dist, V(an[0] + x * w, 0.6 * h, an[2] + z * long), V(0.5 * x, 1, 0.12), 0.002) for x in (-0.4, -0.14, 0.14, 0.4)]
            for k in range(3):
                a.forme(C(f'lacet{i}_{k}' + nom, 'foot' + nom, pts[k], pts[k + 1], 0.0042, couleur=lacet))
        col_ = an + V(0, 0.8 * h - an[1], 0.02 * long)
        a.forme(C('col' + nom, 'shin' + nom, col_ - V(0, 0.2 * h, 0), col_, 0.66 * w, 0.62 * w, couleur=c, paint=toile))
        a.forme(T('bord' + nom, 'shin' + nom, col_ + V(0, 0.14 * h, 0), 0.56 * w, 0.0075, couleur=bande))
        a.tasser([q + nom for q in pd['tasse']], pied)
    return a
