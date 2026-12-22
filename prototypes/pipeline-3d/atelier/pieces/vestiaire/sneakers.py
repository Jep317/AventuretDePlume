# Les baskets : la chaussure basse, une grosse semelle blanche, un bout blanc, des lacets, une vague sur le côté.
import numpy as np

from fabrique.base import SIDES, C, T, V, Zf
from fabrique.ouvrage import Piece
from pieces._outils import sortir
from pieces.vestiaire._jeu import BLANC, nuance, pied_chausse

COULEURS = ['rouge', 'bleu', 'vert', 'violet', 'noir']


def decrire(p, c):
    a = Piece('sneakers', p, 'pieds', 'Baskets', image=512, tris=4200, plusieurs=True)
    pd = p.info['ancres']['pieds']
    w, long, h = pd['largeur'], pd['longueur'], pd['hauteur']
    for nom, s in SIDES:
        an = pd['cheville' + nom]

        def toile(P, an=an):
            q = (P - an) / V(w, h, long)
            y = P[:, 1] / h
            col = np.tile(nuance(c, 0), (len(P), 1))
            vague = np.abs(y - (0.42 + 0.22 * np.sin((q[:, 2] + 0.1) * 5.0))) < 0.07
            col[vague & (np.abs(q[:, 0]) > 0.55) & (q[:, 2] < 0.75)] = BLANC
            col[(q[:, 2] > 0.8) & (y < 0.72)] = BLANC
            col[(q[:, 2] > 0.8) & (q[:, 2] < 0.835)] = nuance(c, -0.3)
            return col
        pied = pied_chausse(a, p, nom, toile, c, BLANC, epais=0.0125)
        dist = lambda P, pied=pied: np.min(np.stack([q.sdf(np.atleast_2d(P)) for q in pied]), axis=0)
        for i, z in enumerate((0.5, 0.62, 0.74)):                  # les lacets, posés sur le dessus
            pts = [sortir(dist, V(an[0] + x * w, 0.5 * h, an[2] + z * long), V(0.5 * x, 1, 0.12), 0.002) for x in (-0.42, -0.15, 0.15, 0.42)]
            for k in range(3):
                a.forme(C(f'lacet{i}_{k}{nom}', 'foot' + nom, pts[k], pts[k + 1], 0.0052, couleur=BLANC))
        col_ = an + V(0, 0.9 * h - an[1], 0.02 * long)
        a.forme(C('col' + nom, 'shin' + nom, col_ - V(0, 0.2 * h, 0), col_, 0.66 * w, 0.62 * w, couleur=c, paint=toile))
        a.forme(T('bord' + nom, 'shin' + nom, col_ + V(0, 0.18 * h, 0), 0.56 * w, 0.0085, couleur=nuance(c, -0.25)))
        a.tasser([q + nom for q in pd['tasse']], pied)
    return a
