# Le pull rayé : le tronc couvert d'une maille rayée de blanc, une encolure et un bas à côtes. Les ailes en sortent.
# Il se taille sur les œufs du tronc (ancre « tronc ») et tasse les plumes qui dépasseraient.
import numpy as np

from fabrique.base import E, T, V, tricot_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, anneau, nuance

COULEURS = ['rouge', 'bleu', 'vert', 'violet', 'jaune']


def decrire(p, c):
    a = Piece('sweater', p, 'corps', 'Pull rayé', image=512, tris=5200, voxel=0.004)
    e = 0.011                                                     # l'épaisseur de la maille
    tronc = p.info['ancres']['tronc']
    formes = [p.part(n) for n in tronc['formes']]
    bas = tronc['bas']                                            # la hauteur de l'ourlet
    cou = p.info['ancres']['cou']
    fond, sombre = nuance(c, 0), nuance(c, -0.2)

    def maille(P):
        col = np.tile(fond, (len(P), 1))
        t = ((P[:, 1] - bas) / 0.062) % 1.0
        col[(t > 0.52) & (P[:, 1] > bas + 0.02)] = BLANC
        return tricot_sur(col, P, pas=0.009, force=0.15)

    def cotes(P):
        k = 1 + 0.1 * np.cos(np.arctan2(P[:, 0], P[:, 2]) * 60)
        return np.clip(sombre * k[:, None], 0, 1)
    dessus = []
    for q in formes:
        n = E('laine' + q.nom, q.os, q.c + V(0, 0.4 * e, 0), q.r + V(e, 0.6 * e, e), paint=maille, couleur=c, epouse=True)
        n.coupe = bas
        dessus.append(a.forme(n))
    g = max(formes, key=lambda q: q.r[0])
    h = (1 - ((bas - g.c[1]) / g.r[1]) ** 2) ** 0.5               # le tour du ventre à la hauteur de l'ourlet
    anneau(a, 'ourlet', g.os, V(g.c[0], bas + 0.006, g.c[2]), g.r[0] * h + 0.5 * e, g.r[2] * h + 0.5 * e, 1.25 * e, paint=cotes, couleur=sombre)
    a.forme(T('encolure', 'chest', cou['centre'] - V(0, 0.2 * cou['epais'], 0), cou['rayon'] - 0.1 * cou['epais'], 0.55 * cou['epais'], paint=cotes, couleur=sombre))
    a.tasser(tronc['tasse'], dessus)
    return a
