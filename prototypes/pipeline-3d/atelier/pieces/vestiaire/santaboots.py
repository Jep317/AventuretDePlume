# Les bottes de Noël : les bottes du Père Noël, un gros revers de fourrure blanche, une semelle noire.
import numpy as np

from fabrique.base import SIDES, V, poil_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, cercle, nuance, pied_chausse, tige

COULEURS = ['rouge', 'vert', 'bleu', 'noir']


def decrire(p, c):
    a = Piece('santaboots', p, 'pieds', 'Bottes de Noël', image=512, tris=4600, plusieurs=True)
    pd = p.info['ancres']['pieds']
    w, long = pd['largeur'], pd['longueur']
    noir = nuance('#3A3D52', -0.35)
    fourrure = lambda P: poil_sur(np.tile(BLANC, (len(P), 1)), P, pas=0.0034, long=1.5, force=0.18)
    for nom, s in SIDES:
        an = pd['cheville' + nom]

        def cuir(P, an=an):
            col = np.tile(nuance(c, 0), (len(P), 1))
            q = P - an
            col[(((q[:, 0] - 0.4 * w) / 0.011) ** 2 + ((q[:, 2] - 0.62 * long) / 0.019) ** 2 < 1) & (q[:, 1] > 0) & (P[:, 1] < 0.069)] = nuance(c, 0.5)
            col[P[:, 1] < 0.017] = noir
            return col
        pied = pied_chausse(a, p, nom, cuir, c, noir, epais=0.0105)
        t, haut, r, R = tige(a, p, nom, cuir, c)
        cercle(a, 'fourrure' + nom, 'shin' + nom, haut - V(0, 0.006, 0), 0.96 * r, 0.96 * r, 0.0185, n=14, paint=fourrure, couleur=BLANC)
        a.tasser([q + nom for q in pd['tasse']], pied + [t])
    return a
