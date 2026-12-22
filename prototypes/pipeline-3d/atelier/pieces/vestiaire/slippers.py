# Les chaussons : bas, ronds et tout doux, un col de laine blanche et un gros pompon.
import numpy as np

from fabrique.base import SIDES, E, V, Zf, poil_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, cercle, nuance, pied_chausse

COULEURS = ['rose', 'ciel', 'violet', 'blanc']


def decrire(p, c):
    a = Piece('slippers', p, 'pieds', 'Chaussons', image=512, tris=4200, plusieurs=True)
    pd = p.info['ancres']['pieds']
    w, long, h = pd['largeur'], pd['longueur'], pd['hauteur']
    laine = lambda P: poil_sur(np.tile(BLANC, (len(P), 1)), P, pas=0.003, long=1.5, force=0.16)

    def doux(P):
        return poil_sur(np.tile(nuance(c, 0), (len(P), 1)), P, pas=0.0032, long=1.6, force=0.2)
    for nom, s in SIDES:
        an = pd['cheville' + nom]
        pied = pied_chausse(a, p, nom, doux, c, nuance(c, -0.3))
        cercle(a, 'col' + nom, 'shin' + nom, an + V(0, 0.9 * h - an[1], 0.06 * long), 0.62 * w, 0.62 * w, 0.0135, n=14, paint=laine, couleur=BLANC)
        a.forme(E('pompon' + nom, 'foot' + nom, V(an[0], 0.8 * h, an[2] + 0.9 * long), V(0.023, 0.022, 0.023), paint=laine, couleur=BLANC))
        a.tasser([q + nom for q in pd['tasse']], pied)
    return a
