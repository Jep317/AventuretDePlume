# Le grenier du moulin (lot T1 du pont en trois voies, 21/12) : le petit lieu où Lola a trouvé, coincée dans les
# poutres, une enveloppe violette (même encre brillante que les lettres mystérieuses) ; dedans, le VIEUX PLAN du
# moulin déchiré en six morceaux. Le puzzle : poser chaque morceau dans le cadre, en recollant des moitiés de mots
# (une moitié sur le bord d'un morceau, l'autre sur le morceau voisin ou sur la marge du cadre). Rien n'est écrit :
# des étiquettes vierges que le jeu remplit depuis les fiches. Le « _ » : pas un objet.
#
# Repère du lieu (scene/grenier.decor.json) : origine au milieu du plancher, y = 0 le plancher ; le faîtage va le
# long de z (on regarde vers -z, depuis le pignon +z) ; les deux pans du toit descendent vers ±x jusqu'aux petits
# murs. La lucarne (celle qu'on voit de dehors) est sur le pan -x (à gauche), l'œil-de-bœuf sur le pignon du fond.
import numpy as np

# la pièce
DX = 1.7                    # les petits murs (jambettes), en ±x
# 22/12 : tout le toit 30 cm plus haut (0,30 et 1,75 avant) : à côté de la table, l'aigrette de Plume entrait dans la charpente.
JAMBETTE = 0.6             # leur hauteur
FAITE = 2.05                 # le faîtage, en x = 0
DZ = 2.2                    # les pignons, en ±z
PENTE = (FAITE - JAMBETTE) / DX
# la lucarne, sur le pan -x
LUC_Z = (-0.95, -0.25)      # ses côtés
LUC_X = -1.35               # le nu de sa fenêtre
LUC_BAS, LUC_HAUT = 0.45, 0.95
LUC_TOIT = 1.05             # son plafond


def pan(y):
    """Le x (côté -x) où le pan du toit est à la hauteur y."""
    return -DX + (y - JAMBETTE) / PENTE


# le cadre du plan, posé à plat sur la table : x la largeur, z la profondeur (le haut du plan vers -z). Chaque case a,
# à sa gauche, une petite bande de bois où est écrit le DÉBUT d'un mot (étiquette « place.k », lot M : mou, ri, pas…) ;
# le morceau posé à sa droite porte la FIN du mot sur son bord gauche (étiquette « fin » : lin, viere, se…) : posé dans la
# bonne case, on lit le mot entier, d'un seul tenant.
COLS, RANGS = 3, 2
BANDE = 0.085               # la bande du début de mot, à gauche de chaque case
MORCEAU = (0.198, 0.208)    # un morceau
CASE = (BANDE + MORCEAU[0] + 0.007, 0.215)    # une case (x, z) : la bande, puis la place du morceau
MARGE_X, MARGE_Z = 0.05, 0.05
CADRE_H = 0.024             # hauteur du cadre ; le fond des cases est à FOND_H
FOND_H = 0.01
EP = 0.003                  # épaisseur d'un morceau


def case(k):
    """Le centre (x, z) de la case k (1 à 6 : de gauche à droite, rang du haut puis du bas), bande comprise."""
    i, j = (k - 1) % COLS, (k - 1) // COLS
    return ((i - (COLS - 1) / 2) * CASE[0], (j - (RANGS - 1) / 2) * CASE[1])


def place(k):
    """Le centre (x, z) de la place du morceau dans la case k (à droite de la bande)."""
    x, z = case(k)
    return (x - CASE[0] / 2 + BANDE + 0.0035 + MORCEAU[0] / 2, z)


def bande(k):
    """Le centre (x, z) de la bande du début de mot de la case k."""
    x, z = case(k)
    return (x - CASE[0] / 2 + BANDE / 2, z)


def dessin(k):
    """Le centre (x, z) du morceau k dans le dessin entier (les morceaux s'y touchent, sans les bandes)."""
    i, j = (k - 1) % COLS, (k - 1) // COLS
    return ((i - (COLS - 1) / 2) * MORCEAU[0], (j - (RANGS - 1) / 2) * MORCEAU[1])


# ─── Le dessin du vieux plan : une fonction (u, v) de [0, 1]² (u vers la droite, v vers le bas) ───────────────
SEPIA, ENCRE, EAU, TACHE = np.array([0.89, 0.81, 0.64]), np.array([0.36, 0.25, 0.16]), np.array([0.55, 0.66, 0.70]), np.array([0.74, 0.62, 0.43])


def riviere_u(v):
    return 0.6 + 0.06 * np.sin(v * 7.0) + 0.03 * np.sin(v * 17.0)


def plan(u, v):
    """La couleur du vieux plan en (u, v) : la rivière, le barrage et sa passe, le moulin et sa roue, le pont, les
    vieux passages en pointillés sous le moulin jusqu'à la bouche des grottes, une rose des vents. Aucun mot."""
    col = np.tile(SEPIA, (len(u), 1)) * (0.97 + 0.04 * np.sin(u * 40 + np.sin(v * 30) * 2)[:, None])
    # taches d'humidité
    for cu, cv, r in ((0.15, 0.2, 0.09), (0.82, 0.75, 0.12), (0.4, 0.92, 0.07)):
        col[np.hypot(u - cu, (v - cv) * 1.3) < r] = TACHE
    ru = riviere_u(v)
    d = np.abs(u - ru)
    col[d < 0.07] = EAU
    col[np.abs(d - 0.07) < 0.006] = ENCRE                                           # les berges
    col[(d < 0.06) & (np.abs(((v * 18 + u * 3) % 1) - 0.5) < 0.04) & (np.abs(u - ru) < 0.035)] = ENCRE * 1.4   # les traits du courant
    # le barrage, avec la passe (un trou côté gauche)
    bv = 0.2
    bar = (np.abs(v - bv) < 0.014) & (d < 0.075)
    passe = (u < ru - 0.01) & (u > ru - 0.05)
    col[bar & ~passe] = ENCRE
    col[(np.abs(v - bv + 0.03) < 0.006) & passe & (d < 0.075)] = ENCRE                # la flèche de l'eau qui passe
    # le moulin (un carré hachuré) et sa roue contre la rivière
    mu, mv = 0.38, 0.48
    car = (np.abs(u - mu) < 0.08) & (np.abs(v - mv) < 0.07)
    col[car & ((np.abs(np.abs(u - mu) - 0.08) < 0.006) | (np.abs(np.abs(v - mv) - 0.07) < 0.006) | (((u + v) * 60) % 1 < 0.12))] = ENCRE
    rr = np.hypot(u - (ru - 0.08), v - mv)
    col[(np.abs(rr - 0.035) < 0.005) | ((rr < 0.035) & (np.abs(((np.arctan2(v - mv, u - ru + 0.08) / np.pi * 4) % 1) - 0.5) < 0.12))] = ENCRE
    # le pont, en travers de la rivière
    pv = 0.64
    col[(np.abs(v - pv) < 0.02) & (d < 0.1) & ((np.abs(np.abs(v - pv) - 0.02) < 0.005) | (((u * 50) % 1) < 0.15))] = ENCRE
    # les vieux passages sous le moulin : pointillés jusqu'à la bouche des grottes (un arc noir, en bas à gauche)
    t = np.clip((v - mv) / (0.86 - mv), 0, 1)
    cu = mu + (0.13 - mu) * t + 0.05 * np.sin(t * 6)
    chemin = (v > mv + 0.07) & (v < 0.86) & (np.abs(u - cu) < 0.008) & (((v * 45) % 1) < 0.5)
    col[chemin] = ENCRE * 0.7
    g = np.hypot((u - 0.13) / 1.2, v - 0.9)
    col[(g < 0.055) & (v < 0.9)] = ENCRE * 0.5
    col[(np.abs(g - 0.06) < 0.006) & (v < 0.9)] = ENCRE
    # la rose des vents, en haut à droite
    ru2, rv2 = 0.88, 0.14
    rr = np.hypot(u - ru2, v - rv2)
    ang = np.arctan2(v - rv2, u - ru2)
    col[(rr < 0.07) & (np.abs(np.cos(ang * 2)) > 0.97 - rr * 4)] = ENCRE
    col[np.abs(rr - 0.03) < 0.004] = ENCRE
    return col
