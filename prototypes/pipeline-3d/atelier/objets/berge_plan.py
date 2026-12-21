# Le plan des écureuils (défi plan-du-radeau) : une grande feuille d'écorce de bouleau punaisée avec des épines
# sur un chevalet de trois bâtons. En haut, leur dessin farfelu, sans aucun mot : un radeau de quatre troncs
# avec deux grandes ailes de feuilles et un ballon de feuilles au-dessus (le « radeau volant »), des vagues, une
# flèche vers l'autre rive. En bas, une étiquette vierge (« texte ») où le jeu écrit le texte du défi (P1, P3, P5).
# Debout, face à +z ; origine au sol, entre les pieds du chevalet.
import numpy as np

from fabrique.base import Bo, C, E, V
from fabrique.ouvrage import Objet

LX, LY = 0.27, 0.3           # demi-largeur, demi-hauteur de la feuille
CY = 0.66                    # le milieu de la feuille (hauteur)
YT = CY - 0.02               # le dessin au-dessus, le texte dessous


def decrire():
    o = Objet('berge_plan', 'Le plan du radeau des écureuils', image=1024, mode='assemble', lisse=False)
    K = o.couleurs(ecorce='#F1ECE0', tache='#3A3530', dos='#C9B79A', trait='#4A3A2C', bois='#8A6A42', feuille='#6FA04A',
                   eau='#6E98B0', baton='#7A6248', epine='#5A4A38', ballon='#9CC06A')

    def ecorce(P):
        x, y = P[:, 0], P[:, 1]
        devant = P[:, 2] > 0.0
        col = np.where(devant[:, None], K['ecorce'], K['dos'])
        # les lenticelles noires du bouleau : de petits traits horizontaux, hors de la zone du dessin et du texte
        bord = (np.abs(x) > LX - 0.035) | (y > CY + LY - 0.03)
        col[devant & bord & (np.sin(y * 140) > 0.92) & (np.sin(x * 37 + y * 11) > 0.2)] = K['tache']
        d = devant & (y > YT) & ~bord
        u, v = x, y - (YT + CY + LY) / 2
        # l'eau : trois vagues en bas du dessin
        for k, vv in enumerate((-0.085, -0.105)):
            col[d & (np.abs(v - vv - 0.008 * np.sin(u * 60 + k)) < 0.004)] = K['eau']
        # le radeau : quatre troncs (des traits épais brun) vus de côté, empilés en dessin naïf
        rad = (np.abs(u) < 0.1) & (v > -0.075) & (v < -0.045)
        col[d & rad] = K['bois']
        col[d & rad & (np.abs(((u + 0.1) / 0.05) % 1 - 0.5) > 0.42)] = K['trait']
        # deux grandes ailes de feuilles, de chaque côté
        for s in (-1, 1):
            a = ((u - s * 0.15) / 0.07) ** 2 + ((v + 0.035 - (u * s - 0.1) * 0.5) / 0.03) ** 2 < 1
            col[d & a] = K['feuille']
            col[d & a & (np.abs(np.sin((u * s) * 90)) > 0.9)] = K['trait']
        # le ballon de feuilles au-dessus, et ses deux ficelles
        bal = (u / 0.07) ** 2 + ((v - 0.06) / 0.055) ** 2
        col[d & (bal < 1)] = K['ballon']
        col[d & (np.abs(bal - 1) < 0.08)] = K['trait']
        for s in (-1, 1):
            col[d & (np.abs(u - s * (0.03 + (0.01 - v) * 0.6)) < 0.003) & (v > -0.045) & (v < 0.01)] = K['trait']
        # une flèche vers la droite (l'autre rive)
        col[d & (np.abs(v + 0.02) < 0.003) & (u > 0.17) & (u < 0.23)] = K['trait']
        col[d & (np.abs(np.abs(v + 0.02) - (0.235 - u) * 0.7) < 0.003) & (u > 0.205) & (u < 0.235)] = K['trait']
        return col
    o.forme(Bo('feuille', None, V(0, CY, 0), V(LX, LY, 0.003), paint=ecorce, proxy='meuble'))
    # le chevalet : deux pieds devant, un derrière, une traverse sous la feuille
    for i, (p, q) in enumerate(((V(-0.34, 0, 0.05), V(-0.29, CY + LY + 0.05, -0.008)), (V(0.34, 0, 0.05), V(0.29, CY + LY + 0.05, -0.008)),
                                (V(0, 0, -0.3), V(0, CY + LY - 0.02, -0.02)))):
        o.forme(C(f'baton{i}', None, p, q, 0.014, 0.011, couleur=K['baton'], maille=0.3))
    o.forme(C('traverse', None, V(-0.33, CY - LY - 0.01, 0.012), V(0.33, CY - LY - 0.01, 0.012), 0.012, couleur=K['baton'], maille=0.3))
    for i, (x, y) in enumerate(((-LX + 0.02, CY + LY - 0.02), (LX - 0.02, CY + LY - 0.02), (-LX + 0.02, CY - LY + 0.02), (LX - 0.02, CY - LY + 0.02))):
        o.forme(E(f'epine{i}', None, V(x, y, 0.006), V(0.007, 0.007, 0.006), couleur=K['epine'], maille=0.4))
    o.etiquette('texte', [0, (YT + CY - LY) / 2, 0.0035], 2 * LX - 0.07, (YT - (CY - LY)) - 0.03)
    o.zone('plan', (0, CY, 0.02), (LX, LY, 0.03))
    return o
