# Les bottes : un pied de botte un peu plus gros que le pied, une tige qui monte sur la jambe, un
# revers. La semelle reste au niveau du pied (on grossit vers le haut, pas sous le sol).
# Elles se taillent sur l'ancre « pieds » (l'œuf du pied, la cheville, le genou, la jambe).
import numpy as np

from fabrique.base import SIDES, C, E, T, V, frame_y, unit
from fabrique.ouvrage import Piece


def decrire(p):
    a = Piece('bottes', p, 'pieds', 'Bottes', image=256, tris=3000, plusieurs=True)
    K = a.couleurs(botte='#C8463D', semelle='#3A2A22', revers='#FBF6EC')
    pd = p.info['ancres']['pieds']
    for nom, s in SIDES:
        c, r = pd['centre' + nom], pd['rayons' + nom]
        an, kn = pd['cheville' + nom], pd['genou' + nom]
        rg, rc = pd['jambe' + nom]
        e = 0.16 * rc                                              # l'épaisseur du cuir
        sol = c[1] - r[1] + 0.35 * r[1]                            # sous cette hauteur, c'est la semelle

        def peint(P, sol=sol):
            col = np.tile(K['botte'], (len(P), 1))
            col[P[:, 1] < sol] = K['semelle']
            return col
        a.forme(E('pied' + nom, 'foot' + nom, c + V(0, e, 0.3 * e), r + V(e, e, 1.3 * e), paint=peint, couleur=K['botte'], proxy='corps'))
        jambe = unit(kn - an)
        k = 0.5                                                    # la tige monte à mi-jambe
        top = an + k * (kn - an)
        rt = rc + (rg - rc) * k
        # le bas de la tige est arrondi : on le monte pour que son arrondi reste au-dessus du sol
        bas = an + jambe * max(0.0, (rc + e) - (an[1] - (c[1] - r[1])) + 0.003)
        a.forme(C('tige' + nom, 'shin' + nom, bas, top, rc + e, rt + e, couleur=K['botte'], proxy='membre'))
        a.forme(T('revers' + nom, 'shin' + nom, top - 0.3 * e * jambe, rt + e, 1.1 * e, R=frame_y(jambe, V(0, 0, 1)), couleur=K['revers']))
    return a
