# Les chaussettes à étoiles : un pied de laine qui contient toute la patte, une tige, un revers blanc, des étoiles.
import numpy as np

from fabrique.base import SIDES, C, T, V, Zf, frame_y, tricot_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, etoile, nuance, pied_chausse, vers

COULEURS = ['rose', 'ciel', 'jaune', 'violet']


def decrire(p, c):
    a = Piece('owlstarsocks', p, 'pieds', 'Chaussettes à étoiles', image=512, tris=4000, plusieurs=True)
    pd = p.info['ancres']['pieds']
    w, long, h = pd['largeur'], pd['longueur'], pd['hauteur']
    for nom, s in SIDES:
        an, kn = pd['cheville' + nom], pd['genou' + nom]
        semis = [(an + V(0, 0.95 * h - an[1], 0.62 * long), vers(V(0, 1, 0.25), V(0, 0, -1)), 0.024),
                 (an + V(s * w, 0.5 * h - an[1], 0.35 * long), vers(V(s, 0.1, 0)), 0.02),
                 (an + V(0, 0.095 - an[1], 0.045), vers(V(0, 0, 1)), 0.017),
                 (an + V(s * 0.04, 0.095 - an[1], 0.0), vers(V(s, 0, 0)), 0.017),
                 (an + V(0, 0.08 - an[1], -0.04), vers(V(0, 0, -1)), 0.019)]

        def laine(P, semis=semis):
            col = np.tile(nuance(c, 0), (len(P), 1))
            for m, F, t in semis:
                col[etoile(P, m, F, t, fond=0.022)] = BLANC
            return tricot_sur(col, P, pas=0.006, force=0.12)
        pied = pied_chausse(a, p, nom, laine, c, nuance(c, -0.18))
        a.morceaux['piece']['parts'].remove(a.part('semelle' + nom))         # une chaussette n'a pas de semelle
        r = pd['jambe' + nom][0] + 0.013
        bas, haut = an + V(0, 0.055 - an[1], 0.004), an + 0.78 * (kn - an)
        tige = a.forme(C('tige' + nom, 'shin' + nom, bas, haut, 1.1 * r, r, paint=laine, couleur=c, proxy='membre'))
        a.forme(T('revers' + nom, 'shin' + nom, haut, 0.92 * r, 0.0105, R=frame_y(kn - an, Zf), couleur=BLANC))
        a.tasser([q + nom for q in pd['tasse']], pied + [tige])
    return a
