# Les bagues de patte : un anneau large et brillant autour de chaque patte.
import numpy as np

from fabrique.base import SIDES, Cy, T, V, Zf, frame_y, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance

COULEURS = ['rouge', 'vert', 'bleu', 'jaune', 'dore']


def decrire(p, c):
    a = Piece('owllegrings', p, 'pieds', 'Bagues de patte', image=128, tris=1800, voxel=0.002, plusieurs=True)
    pd = p.info['ancres']['pieds']
    for nom, s in SIDES:
        an, kn = pd['cheville' + nom], pd['genou' + nom]
        d = unit(kn - an)
        m, r = an + 0.45 * (kn - an), pd['jambe' + nom][0]
        F = frame_y(d, Zf)

        def email(P, m=m, F=F):
            q = (P - m) @ F
            col = np.tile(nuance(c, 0), (len(P), 1))
            col[np.abs(np.arctan2(q[:, 0], q[:, 2]) - 0.5) < 0.16] = nuance(c, 0.6)      # un reflet
            return col
        a.forme(Cy('bague' + nom, 'shin' + nom, m - 0.013 * d, m + 0.013 * d, r + 0.0075, paint=email, couleur=c, proxy='membre'))
        for i, k in enumerate((-1, 1)):
            a.forme(T(f'bord{i}{nom}', 'shin' + nom, m + k * 0.013 * d, r + 0.005, 0.0048, R=F, couleur=nuance(c, -0.25)))
    return a
