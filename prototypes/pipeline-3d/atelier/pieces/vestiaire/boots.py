# Les bottes de pluie : un pied rond qui contient toute la patte (doigts compris), une tige courte et large, un
# revers, une semelle. Le pied du personnage est tassé dedans tant que la botte est portée.
import numpy as np

from fabrique.base import SIDES, C, T, V, Zf, frame_y
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance, pied_chausse

COULEURS = ['jaune', 'rouge', 'vert', 'bleu', 'rose']


def decrire(p, c):
    a = Piece('boots', p, 'pieds', 'Bottes de pluie', image=512, tris=4200, plusieurs=True)
    pd = p.info['ancres']['pieds']
    for nom, s in SIDES:
        an, kn = pd['cheville' + nom], pd['genou' + nom]
        w, long, h = pd['largeur'], pd['longueur'], pd['hauteur']   # la place que prend la patte entière

        def cuir(P, an=an):
            col = np.tile(nuance(c, 0), (len(P), 1))
            q = P - an
            col[(((q[:, 0] - 0.4 * w) / 0.012) ** 2 + ((q[:, 2] - 0.62 * long) / 0.02) ** 2 < 1) & (q[:, 1] > 0)] = nuance(c, 0.6)   # un reflet
            col[P[:, 1] < 0.016] = nuance(c, -0.4)
            return col
        pied = pied_chausse(a, p, nom, cuir, c, nuance(c, -0.4))
        rt = 0.8 * w
        bas, haut = an + V(0, 0.92 * rt + 0.005 - an[1], 0.1 * long), an + V(0, pd['tige'] - an[1], 0.1 * long)
        tige = a.forme(C('tige' + nom, 'shin' + nom, bas, haut, 0.92 * rt, rt, paint=cuir, couleur=c, proxy='membre'))
        a.forme(T('revers' + nom, 'shin' + nom, haut, rt, 0.2 * rt, R=frame_y(kn - an, Zf), couleur=nuance(c, -0.2)))
        a.tasser([q + nom for q in pd['tasse']], pied + [tige])
    return a
