# Les palmes : un chausson de caoutchouc, sa bride derrière le talon, et une grande voilure en éventail, nervurée.
import numpy as np

from fabrique.base import SIDES, C, T, V, Yu
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance, pied_chausse

COULEURS = ['jaune', 'bleu', 'vert', 'orange', 'rose', 'noir']


def decrire(p, c):
    a = Piece('flippers', p, 'pieds', 'Palmes', image=512, tris=4600, plusieurs=True)
    pd = p.info['ancres']['pieds']
    w, long, h = pd['largeur'], pd['longueur'], pd['hauteur']
    fonce = nuance(c, -0.25) if sum(nuance(c, 0)) > 1.0 else nuance(c, 0.25)
    for nom, s in SIDES:
        an = pd['cheville' + nom]

        def gomme(P, an=an):
            col = np.tile(nuance(c, 0), (len(P), 1))
            z = P[:, 2] - an[2]
            col[(np.abs(z - 0.62 * long) < 0.006) | (P[:, 1] < 0.01)] = fonce
            return col
        pied = pied_chausse(a, p, nom, gomme, c, fonce)
        # La voilure part de sous le chausson, un peu tournée vers le dehors (les deux palmes ne se touchent pas) et relevée.
        en = lambda x, z, y=0.0, an=an, s=s: V(an[0] + x + s * 0.16 * (z - 0.05), 0.012 + 0.09 * max(z - 0.1, 0) + y, an[2] + z)
        for x in (-1, -0.5, 0, 0.5, 1):                           # cinq lés en éventail : le bout est festonné
            z = 0.262 - 0.022 * abs(x)
            a.forme(C(f'voile{x}' + nom, 'foot' + nom, en(0.036 * x, 0.06), en(0.056 * x, z), 0.018, 0.0205, plat=0.3, face=Yu, couleur=c))
        for x in (-1, -0.34, 0.34, 1):
            a.forme(C(f'nervure{x}' + nom, 'foot' + nom, en(0.042 * x, 0.08, 0.004), en(0.064 * x, 0.235 - 0.012 * abs(x), 0.004), 0.0075, 0.0045, couleur=fonce))
        col_ = an + V(0, 0.95 * h - an[1], 0.05 * long)
        a.forme(C('manchon' + nom, 'shin' + nom, col_ - V(0, 0.25 * h, 0), col_, 0.68 * w, 0.62 * w, paint=gomme, couleur=c))
        a.forme(T('bord' + nom, 'shin' + nom, col_ + V(0, 0.14 * h, 0), 0.56 * w, 0.0095, couleur=fonce))
        a.tasser([q + nom for q in pd['tasse']], pied)
    return a
