# Le plâtre : une patte arrière (la droite, par défaut) prise dans un plâtre blanc, du bout du pied jusque
# sous le genou, avec deux bandes de gaze un peu grises. La semelle reste au niveau du pied (on grossit
# vers le haut et autour, pas sous le sol), comme les bottes. Il se taille sur l'ancre « pieds ».
import numpy as np

from fabrique.base import C, E, T, V, frame_y, unit
from fabrique.ouvrage import Piece

COTE = 'R'


def decrire(p):
    a = Piece('platre', p, 'pieds', 'Plâtre', image=256, tris=2500)
    K = a.couleurs(platre='#F6F3EC', gaze='#DCD6CA')
    pd = p.info['ancres']['pieds']
    nom = COTE
    c, r = pd['centre' + nom], pd['rayons' + nom]
    an, kn = pd['cheville' + nom], pd['genou' + nom]
    rg, rc = pd['jambe' + nom]
    e = 0.22 * rc                                              # l'épaisseur du plâtre
    jambe = unit(kn - an)
    k = 0.8                                                    # il monte jusque sous le genou
    top = an + k * (kn - an)
    rt = rc + (rg - rc) * k

    def bandes(P):
        col = np.tile(K['platre'], (len(P), 1))
        s = (P - an) @ jambe
        col[(np.abs(s - 0.05) < 0.008) | (np.abs(s - 0.11) < 0.008)] = K['gaze']
        return col
    a.forme(E('pied' + nom, 'foot' + nom, c + V(0, 0.6 * e, 0.4 * e), r + V(e, 0.6 * e, 1.2 * e), couleur=K['platre'], proxy='corps'))
    bas = an + jambe * max(0.0, (rc + e) - (an[1] - (c[1] - r[1])) + 0.003)
    a.forme(C('jambe' + nom, 'shin' + nom, bas, top, rc + e, rt + e, paint=bandes, couleur=K['platre'], proxy='membre'))
    a.forme(T('bord' + nom, 'shin' + nom, top - 0.3 * e * jambe, rt + e, 0.8 * e, R=frame_y(jambe, V(0, 0, 1)), couleur=K['platre']))
    return a
