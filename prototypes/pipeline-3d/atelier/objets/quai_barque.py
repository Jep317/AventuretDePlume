# Décor du quai : une barque à rames amarrée, ouverte (on voit ses bancs). Repère des choses sur
# l'eau : origine à la hauteur du dessus du quai, la ligne de flottaison au niveau de l'eau (EAU) ;
# l'axe suit x, la pointe vers +x.
import numpy as np

from fabrique.base import Bo, C, V, Ry
from fabrique.ouvrage import Objet
from objets.quai import EAU

LX, LZ, H = 0.34, 0.15, 0.13        # demi-longueur (sans la pointe), demi-largeur, hauteur du bordé


def decrire():
    o = Objet('quai_barque', 'Barque amarrée', image=256, mode='assemble', lisse=False)
    K = o.couleurs(coque='#E9E2CC', liseret='#3E7DB8', dedans='#B98F62', banc='#8E6A42', rame='#C9A06A', corde='#D8BE86')
    fond = EAU - 0.04

    def borde(P):
        col = np.tile(K['coque'], (len(P), 1))
        col[P[:, 1] > fond + H - 0.025] = K['liseret']
        return col
    e = 0.012
    o.forme(Bo('fond', None, V(0, fond + 0.01, 0), V(LX, 0.01, LZ), couleur=K['dedans']))
    for i, s in enumerate((1, -1)):
        o.forme(Bo(f'flanc{i}', None, V(0, fond + H / 2, s * (LZ - e)), V(LX, H / 2, e), paint=borde))
        # la pointe : deux planches qui se rejoignent à l'avant
        a = np.arctan2(LZ, 0.2)
        R = Ry(-s * a)
        lp = np.hypot(LZ, 0.2) / 2
        o.forme(Bo(f'pointe{i}', None, V(LX + 0.1, fond + H / 2, s * LZ / 2), V(lp, H / 2, e), R=R, paint=borde))
    o.forme(Bo('arriere', None, V(-LX + e, fond + H / 2, 0), V(e, H / 2, LZ), paint=borde))
    o.forme(Bo('dedans_pointe', None, V(LX + 0.04, fond + 0.01, 0), V(0.07, 0.01, 0.06), couleur=K['dedans']))
    for i, x in enumerate((-0.18, 0.1)):
        o.forme(Bo(f'banc{i}', None, V(x, fond + H - 0.04, 0), V(0.045, 0.01, LZ - 0.02), couleur=K['banc']))
    # Les rames, rentrées dans la barque.
    for i, s in enumerate((1, -1)):
        a, b = V(-0.3, fond + H - 0.02, s * 0.07), V(0.28, fond + H - 0.025, s * 0.05)
        o.forme(C(f'rame{i}', None, a, b, 0.008, couleur=K['rame'], maille=0.4))
        o.forme(Bo(f'pale{i}', None, b + V(0.05, 0, 0), V(0.05, 0.004, 0.022), couleur=K['rame']))
    # L'amarre, de la pointe vers le quai (vers +z).
    o.forme(C('amarre', None, V(LX + 0.18, fond + H - 0.02, 0), V(LX + 0.3, 0.02, 0.4), 0.007, couleur=K['corde'], maille=0.4))
    return o
