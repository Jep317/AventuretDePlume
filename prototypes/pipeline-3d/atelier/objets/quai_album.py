# L'album du Capitaine, ouvert sur son lutrin (tableau 5 du mystère, « la page des gardiens » ; jeu annexe 17).
# À gauche, une vieille photo dans ses coins de carton (peinte : la Grande Lanterne en haut de sa montagne) et sa légende ;
# à droite, la page à lire. Étiquettes vierges : « photo » (le jeu peut y poser une autre image), « legende », « texte ».
# Zones pour tourner les pages : « page.gauche », « page.droite ».
import numpy as np

from fabrique.base import Bo, V
from objets._album import LX, LZ, R, livre, lutrin, page, vieux

PH = (-0.128, -0.03, 0.078, 0.072)               # la photo : milieu x, z ; demi-largeur, demi-hauteur


def decrire():
    o, K = livre('quai_album', "L'album du Capitaine, ouvert")
    lutrin(o, K)
    o.forme(Bo('couverture', None, page(0, -0.010, 0), V(LX + 0.008, 0.004, LZ + 0.007), R=R, couleur=K['cuir']))
    for nom, s in (('gauche', -1), ('droite', 1)):
        x0, x1 = (-LX, 0) if s < 0 else (0, LX)
        # Trois feuilles en escalier : l'épaisseur des pages, puis la page du dessus.
        for i in range(3):
            o.forme(Bo(f'feuilles{i}.{nom}', None, page(s * (LX / 2 - 0.002 * (2 - i)), -0.0045 + 0.003 * i, 0), V(LX / 2 - 0.001 * i, 0.0015, LZ - 0.001 * i), R=R,
                       **(dict(paint=vieux(K, x0, x1)) if i == 2 else dict(couleur=K['tranche'])), proxy='objet', partie='objet'))
    o.forme(Bo('pli', None, page(0, 0.0032, 0), V(0.0016, 0.0006, LZ - 0.003), R=R, couleur=K['papier2']))
    o.forme(Bo('ruban', None, page(0.012, 0.0036, 0.045), V(0.004, 0.0006, LZ - 0.03), R=R, couleur=K['ruban']))

    cx, cz, lx, lz = PH

    def photo(P):
        from objets._album import BASE
        q = (P - BASE) @ R
        u, v = (q[:, 0] - cx) / lx, -(q[:, 2] - cz) / lz          # -1 à 1, v vers le haut
        col = np.tile(K['photo'], (len(P), 1))
        col = col + (K['blanc'] - col) * (np.clip(1 - np.hypot(u, v - 0.42) / 0.75, 0, 1) ** 1.5)[:, None] * 0.9      # la lueur
        col[v < 0.12 - 0.75 * np.abs(u) + 0.05 * np.sin(u * 17)] = K['photo2']                    # la montagne
        col[v < -0.52 + 0.06 * np.sin(u * 7)] = K['photo3']                                       # les sapins, en bas
        # la Lanterne : un pied, une cage de verre, un toit pointu
        col[(np.abs(u) < 0.045) & (v > 0.05) & (v < 0.24)] = K['photo3']
        cage = (np.abs(u) < 0.14) & (v > 0.24) & (v < 0.58)
        col[cage] = K['blanc']
        col[cage & ((np.abs(np.abs(u) - 0.125) < 0.018) | (np.abs(u) < 0.012) | (v < 0.27) | (v > 0.55))] = K['photo3']
        col[(v >= 0.58) & (np.abs(u) < 0.2 * (0.82 - v) / 0.24) & (v < 0.82)] = K['photo3']
        # le gardien, tout petit, de dos, au pied
        col[(np.hypot((u - 0.3) / 0.06, (v + 0.02) / 0.12) < 1) | (np.hypot((u - 0.3) / 0.045, (v - 0.13) / 0.055) < 1)] = K['photo3']
        col[(np.abs(u) > 0.93) | (np.abs(v) > 0.92)] = K['blanc']                                  # la marge blanche
        return col
    o.forme(Bo('photo', None, page(cx, 0.0037, cz), V(lx, 0.0007, lz), R=R, paint=photo))
    for i, (a, b) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        o.forme(Bo(f'coin{i}', None, page(cx + a * (lx - 0.006), 0.0046, cz + b * (lz - 0.006)), V(0.009, 0.0006, 0.009), R=R, couleur=K['carton']))

    n, h = R @ V(0, 1, 0), R @ V(0, 0, -1)
    o.etiquette('photo', page(cx, 0.0050, cz), 2 * lx, 2 * lz, normale=n, haut=h)
    o.etiquette('legende', page(cx, 0.0036, 0.094), 0.2, 0.056, normale=n, haut=h)
    o.etiquette('texte', page(0.131, 0.0040, 0.0), 0.222, 0.276, normale=n, haut=h)
    for nom, s in (('gauche', -1), ('droite', 1)):
        c = page(s * LX / 2, 0.01, 0)
        o.zone(f'page.{nom}', c, (LX / 2, 0.10, 0.14))
    return o
