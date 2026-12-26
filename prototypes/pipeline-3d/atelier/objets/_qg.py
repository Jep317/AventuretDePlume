# La poste devenue quartier général, la nuit de la tempête (lot TP, 21/12) : ce que les objets qg_* partagent.
# Le grand plan de l'île (qg_plan) reprend le schéma de travail de l'île (aventure/plan-ile, vue oblique, 1000 x 720) :
# mêmes formes, mêmes lieux, sans un mot peint (les noms des lieux sont des étiquettes que le jeu remplit).
# Repère du panneau : x vers la droite, y vers le haut, la face regarde +z ; posé contre le mur de gauche de la poste.
import re

import numpy as np

# Le panneau entier : le plan en haut à gauche, les appels à droite, la bande de liège (crochets des portraits et mots
# des aides) en bas, à la hauteur de Plume.
LARGE, BAS, HAUT = 0.625, 0.30, 1.40           # demi-largeur, bas et haut du panneau
FACE = 0.022                                    # épaisseur : la face est à z = FACE
CARTE = (-0.60, 0.34, 0.64, 1.37)               # le plan : x0, x1, y0, y1
APPELS = [(0.47, y) for y in (1.235, 1.005, 0.775)]   # trois petits mots d'appel (un par veille), centres
APPEL = (0.2, 0.19)                             # leur papier : largeur, hauteur
BANDE = (0.31, 0.60)                            # la bande de liège : y0, y1
CASES = 12                                      # 11 crochets à portrait + un dernier mot sans portrait
CROCHET_Y, MOT_Y = 0.535, 0.385                 # hauteur d'un portrait accroché, d'un mot épinglé dessous
MOT = (0.088, 0.078)


def case_x(k):
    """Le milieu de la case k (de 1 à CASES), de gauche à droite."""
    return -LARGE + 0.05 + (k - 0.5) * (2 * LARGE - 0.1) / CASES


# Les lieux de la nuit, en coordonnées du schéma (px) : ce sont les emplacements où l'on pose les portraits.
LIEUX = {
    'port': (330, 585), 'remise': (205, 560), 'boulangerie': (495, 470), 'riviere': (605, 195),
    'alpage': (770, 120), 'observatoire': (900, 75),
}
QG = (320, 392)                                  # la poste, d'où l'on regarde


def carte_xy(u, v):
    """Un point du schéma (px) sur le panneau (m)."""
    x0, x1, y0, y1 = CARTE
    return x0 + u / 1000 * (x1 - x0), y1 - v / 720 * (y1 - y0)


def bezier(chemin, n=24):
    """Un chemin SVG fait de M, C et L (coordonnées absolues) en une suite de points."""
    t = re.findall(r'[MCLZ]|-?[0-9.]+', chemin)
    pts, i, cour = [], 0, None
    while i < len(t):
        c = t[i]
        if c == 'M' or c == 'L':
            cour = np.array([float(t[i + 1]), float(t[i + 2])]); pts.append(cour); i += 3
        elif c == 'C':
            p1, p2, p3 = (np.array([float(t[i + 1 + 2 * k]), float(t[i + 2 + 2 * k])]) for k in range(3))
            for s in np.linspace(0, 1, n)[1:]:
                pts.append((1 - s) ** 3 * cour + 3 * (1 - s) ** 2 * s * p1 + 3 * (1 - s) * s ** 2 * p2 + s ** 3 * p3)
            cour = p3; i += 7
        elif c == 'Z':
            i += 1
        else:
            raise ValueError(c)
    return np.array(pts)


def dedans(u, v, poly):
    """Pair-impair : les points (u, v) dans le polygone."""
    x, y = poly[:, 0], poly[:, 1]
    xs, ys = np.roll(x, -1), np.roll(y, -1)
    r = np.zeros(len(u), bool)
    for a, b, c, d in zip(x, y, xs, ys):
        coupe = ((b > v) != (d > v)) & (u < (c - a) * (v - b) / np.where(d - b == 0, 1e-9, d - b) + a)
        r ^= coupe
    return r


def distance(u, v, ligne):
    """Distance des points à une ligne brisée (px)."""
    best = np.full(len(u), 1e9)
    for p, q in zip(ligne[:-1], ligne[1:]):
        d = q - p
        L = max(float(d @ d), 1e-9)
        s = np.clip(((u - p[0]) * d[0] + (v - p[1]) * d[1]) / L, 0, 1)
        best = np.minimum(best, np.hypot(u - p[0] - s * d[0], v - p[1] - s * d[1]))
    return best


ILE = bezier('M90 470 C60 380 160 250 260 200 C340 120 450 20 600 30 C760 40 900 120 950 260 C985 380 950 540 880 610 '
             'C800 670 640 660 520 655 C400 660 260 680 180 650 C110 625 105 540 90 470 Z')
PLAGE = bezier('M150 560 C200 610 300 640 420 640 L470 655 C380 662 250 680 180 650 C130 630 120 590 150 560 Z')
COLLINE = bezier('M420 300 C450 230 520 200 600 230 L600 300 Z')
MONTAGNE = bezier('M690 170 L770 40 L810 80 L870 15 L960 170 Z')
NEIGE = [bezier('M752 68 L770 40 L790 66 Z'), bezier('M850 42 L870 15 L893 46 Z')]
RIVIERE = bezier('M712 130 C690 190 650 230 668 300 C690 380 650 450 680 540 C700 600 690 640 700 690')
RAIL = bezier('M145 330 C200 290 260 250 330 240 C420 230 480 320 560 345 C580 345 595 340 640 340 L745 340')
SAPINS = [(760, 230), (840, 235), (880, 250), (860, 330), (920, 370), (800, 330), (940, 300), (840, 420), (900, 470),
          (960, 240), (780, 450), (870, 500)]
MAISONS = [(300, 380), (360, 320), (455, 382), (500, 460), (285, 300), (245, 305), (130, 300), (160, 310), (120, 355)]
CHEMINS = [[(300, 560), (395, 450)], [(395, 450), (320, 392)], [(395, 450), (490, 470)], [(395, 450), (380, 330)],
           [(395, 450), (600, 370)], [(600, 370), (570, 180)], [(600, 370), (745, 370)], [(745, 370), (790, 280)],
           [(790, 280), (770, 120)], [(300, 560), (215, 628)]]


def peindre_carte(P, K):
    """La peinture du plan : la mer, l'île, la plage, la colline des grottes, la montagne, la forêt, la rivière, le train,
    le village, le pont, le phare sur son îlot, les chemins, et un rond à chaque lieu de la nuit (sans nom)."""
    x0, x1, y0, y1 = CARTE
    u = (P[:, 0] - x0) / (x1 - x0) * 1000
    v = (y1 - P[:, 1]) / (y1 - y0) * 720
    col = np.tile(K['mer'], (len(P), 1))
    col[np.sin(u * 0.05 + np.sin(v * 0.04) * 2) * np.sin(v * 0.11) > 0.86] = K['vague']
    ile = dedans(u, v, ILE)
    bord = (~ile) & (distance(u, v, ILE) < 7)
    col[bord] = K['ecume']
    col[ile] = K['herbe']
    col[ile & (np.sin(u * 0.13) * np.sin(v * 0.17) > 0.8)] = K['herbe2']
    col[dedans(u, v, PLAGE) & ile] = K['sable']
    col[dedans(u, v, COLLINE)] = K['colline']
    col[dedans(u, v, MONTAGNE)] = K['roche']
    for n in NEIGE:
        col[dedans(u, v, n)] = K['neige']
    for x, y in SAPINS:
        col[(v < y) & (v > y - 26) & (np.abs(u - x) < (v - (y - 26)) * 0.55)] = K['sapin']
    d = distance(u, v, RIVIERE)
    col[d < 13] = K['riviere']
    col[d < 6] = K['mer']
    for ch in CHEMINS:
        col[ile & (distance(u, v, np.array(ch, float)) < 3)] = K['chemin']
    dr = distance(u, v, RAIL)
    col[dr < 4] = K['rail']
    col[(dr < 2) & (np.sin(u * 0.6) > 0.3)] = K['sable']
    col[(np.abs(u - 672) < 22) & (np.abs(v - 354) < 20)] = K['bois']          # le pont du moulin
    for x, y in MAISONS:
        col[(np.abs(u - x) < 11) & (v < y) & (v > y - 13)] = K['maison']
        col[(v <= y - 13) & (v > y - 24 + np.abs(u - x) * 0.9)] = K['toit']
    # le phare sur son îlot, au large devant le port (src/ile-plan.ts), et la digue de marée basse
    ilot = ((u - 90) / 34) ** 2 + ((v - 698) / 12) ** 2 < 1
    col[ilot] = K['herbe']
    col[(np.abs(u - 90) < 5) & (v < 698) & (v > 664)] = K['phare']
    col[(np.abs(u - 90) < 5) & (v < 682) & (v > 674)] = K['toit']
    col[(distance(u, v, np.array([(118, 692), (165, 652)], float)) < 3.5) & (np.sin(u * 0.5) > -0.2)] = K['digue']
    # les lieux : un rond crème cerclé de brun (où l'on pose les portraits) ; la poste : un rond rouge
    for x, y in LIEUX.values():
        r = np.hypot(u - x, v - y)
        col[r < 17] = K['rond']
        col[(r < 17) & (r > 13)] = K['brun']
    r = np.hypot(u - QG[0], v - QG[1])
    col[r < 13] = K['qg']
    col[(r < 13) & (r > 10)] = K['brun']
    return col
