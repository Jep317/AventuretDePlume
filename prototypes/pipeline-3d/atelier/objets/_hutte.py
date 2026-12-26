# Mesures et peintures communes au lieu de la hutte et du barrage des castors (hutte_*.py, lot PD du pont).
# Le « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
#
# Repère du lieu (scene/hutte.decor.json) : x vers la droite de l'image, z vers le spectateur, y = 0 le haut
# des berges. La rivière vient du fond (-z) et coule vers le spectateur (+z). Rive ouest à gauche (Plume,
# le tas de fagots, la souche du plan), rive est à droite (la forêt). Le barrage barre la rivière en z = BZ ;
# derrière lui, le lac des castors s'élargit vers la droite et la hutte y est posée. La passerelle est plus
# bas, en z = PZ. L'eau elle-même n'est pas fabriquée ici : la page la pose (src/eau.ts) à la hauteur que dit
# l'état du barrage.
import numpy as np

from fabrique.matieres import _doux, hexton, nappe, ton

RIV = 2.6                   # demi-largeur du lit de la rivière (au niveau de l'eau)
FOND = -0.95                # le fond du lit
AVAL = -0.6                 # l'eau sous le barrage, quand elle coule
BZ = -2.6                   # le barrage (son milieu, en z)
PZ = 2.5                    # la passerelle
LAC_X = 6.0                 # le lac s'élargit vers la droite jusque-là (derrière le barrage)
SEUIL = -0.55               # le haut des pierres du seuil (barrage ouvert)
CRAN = 0.16                 # l'épaisseur d'un cran de fagots
EST = 0.4                   # la rive est est plus haute que la rive ouest (y = 0)
PASSE = (-2.3, -1.3)        # la passe (x), côté ouest : elle remplace le bout gauche des crans


def haut_cran(n):
    """Le haut du barrage quand `n` crans sont posés (0 : le seuil de pierres)."""
    return SEUIL + n * CRAN


def _bruit(P, f):
    """Un bruit doux et déterministe (somme de sinus), pour casser les aplats."""
    x, y, z = P[:, 0] * f, P[:, 1] * f, P[:, 2] * f
    return (np.sin(x * 1.7 + np.sin(z * 1.3)) + np.sin(z * 2.1 + np.sin(y * 1.9 + x)) + np.sin(y * 2.7 - x * 0.8)) / 3


def branchages(fond, branche, sombre, pas=0.09):
    """Un amas de branches et de boue (hutte, bouts du barrage) : des traits de bois croisés sur la boue."""
    fond, branche, sombre = (np.asarray(c, float) for c in (fond, branche, sombre))

    def f(P):
        col = np.tile(fond, (len(P), 1))
        u = (P[:, 0] * 0.8 + P[:, 1] * 0.6 + np.sin(P[:, 2] * 7) * 0.05) / pas
        v = (P[:, 2] * 0.7 - P[:, 1] * 0.7 + np.sin(P[:, 0] * 6) * 0.05) / pas
        w = (P[:, 0] * 0.5 - P[:, 2] * 0.85 + np.sin(P[:, 1] * 5) * 0.05) / (pas * 1.3)
        n = _bruit(P, 6)
        col[((u % 1) < 0.2) & (n > -0.2)] = branche
        col[((v % 1) < 0.16) & (n < 0.3)] = branche * 0.85
        col[((w % 1) < 0.1) & (np.abs(n) < 0.35)] = sombre
        return col
    return f


def terre(eau_haut=-0.05):
    """Le sol des berges (charte, README § 9) : une nappe d'herbe sur le dessus, qui glisse vers la terre sur les
    pentes des berges (bord fondu), et la terre mouillée sous `eau_haut`. Ni deux verts tirés au hasard, ni grain."""
    h, t = nappe('herbe', 1.1, 2.3, 1.6), nappe('terre', 0.9, 1.9, 0.8, graine=3.0)
    mouille = ton('terre', 0.35)

    def f(P):
        y = P[:, 1]
        a = _doux((-0.02 - y) / 0.3)[:, None]
        col = h(P) * (1 - a) + t(P) * a
        m = _doux((eau_haut - 0.45 - y) / 0.2)[:, None]
        return col * (1 - m) + mouille * m
    return f


def boue_branchages():
    """Les trois tons d'un amas de branches et de boue (hutte, bouts du barrage, hutte éboulée) : (boue, branche, sombre)."""
    return hexton('terre', 0.6), hexton('bois', 1.7), hexton('bois', 0.4)


def couche(o, morceaux, graine, boue=True, y0=0.0):
    """Une couche de fagots de saule couchés le long de x, sur deux rangs, entre les pieux, coiffée de boue.
    `morceaux` : les intervalles de x qu'elle couvre (y de 0 à CRAN, z autour de 0)."""
    from fabrique.base import C, E, V
    K = o.couleurs(saule='#8E8A55', saule2='#A49C62', coupe='#E3D3A6', boue=hexton('terre', 0.5), boue2=hexton('terre', 0.9), lien='#C9AE72')
    rng = np.random.default_rng(graine)
    r = 0.045
    n = 0
    for x0, x1 in morceaux:
        for rang, z in enumerate((-0.11, 0.11)):
            for k, y in enumerate((r, CRAN - r - 0.01)):
                x = x0
                while x < x1 - 0.1:
                    long_ = min(rng.uniform(0.7, 1.0), x1 - x)
                    dz = z + rng.uniform(-0.025, 0.025) + (0.04 if k else 0)
                    col = K['saule'] if (n % 3) else K['saule2']
                    o.forme(C(f'fagot{n}', None, V(x, y0 + y, dz), V(x + long_, y0 + y + rng.uniform(-0.01, 0.01), dz + rng.uniform(-0.03, 0.03)),
                              r + rng.uniform(-0.006, 0.008), couleur=col, maille=0.3))
                    x += long_ * rng.uniform(0.75, 0.9)
                    n += 1
        # la boue tassée sur le dessus et dans les creux, côté amont surtout (sans elle : le rang de fagots du chantier,
        # la boue y vient à part, « entre »)
        if not boue:
            continue
        m = (x0 + x1) / 2
        o.forme(E(f'boue{n}', None, V(m, y0 + CRAN - 0.035, -0.06), V((x1 - x0) / 2 + 0.02, 0.04, 0.16),
                  paint=lambda P: np.where((np.sin(P[:, 0] * 17 + P[:, 2] * 9) > 0.4)[:, None], K['boue2'], K['boue']), maille=0.4))


# Le relief autour du lieu (demande de Jérémie, 21/12 : « pas de grandes plaines plates », on est sur une île) :
# des bosses de terre et d'herbe derrière la zone de jeu, la rive est qui monte vers la forêt, des collines
# proches autour du lac. Chaque bosse : (x, y du centre, z, rayon x, rayon y, rayon z). Le sol plat ne reste
# que là où l'on joue (rive ouest, x de -5,6 à -3,2 pour z de -2 à 2,5) et au bord de l'eau.
BOSSES = [
    # rive ouest, derrière Plume : ça monte vers un coteau
    (-10.5, -0.6, -1.0, 4.6, 2.4, 5.5), (-12.0, -1.0, -10.0, 5.5, 3.6, 5.0), (-9.5, -0.5, 7.5, 3.8, 1.8, 4.0),
    (-15.5, -1.5, 2.5, 6.0, 4.5, 7.0), (-7.2, -0.4, -6.5, 2.4, 1.1, 2.6),
    # rive est : la forêt monte en gradins
    (8.6, -0.7, 0.5, 4.2, 1.9, 4.0), (11.5, -1.2, 6.5, 5.0, 3.0, 4.5), (12.5, -1.0, -6.0, 5.0, 3.2, 5.5),
    (6.8, -0.3, 6.8, 2.2, 0.8, 2.2),
    # autour du lac, en amont : des collines proches
    (-6.5, -1.0, -15.0, 5.0, 3.4, 4.0), (9.5, -1.0, -14.5, 5.0, 3.8, 4.5),
]


def hauteur(x, z):
    """La hauteur du sol (bosses comprises) en (x, z) ; 0 sur le plat."""
    h = EST if (x > RIV + 0.5 and z > BZ) or x > LAC_X + 0.5 else 0.0
    for cx, cy, cz, rx, ry, rz in BOSSES:
        d = 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2
        if d > 0:
            h = max(h, cy + ry * d ** 0.5)
    return h


# Les rochers qui sortent de l'eau en aval (l'eau se brise dessus : la page y met de l'écume).
ROCHERS = [(-1.1, 1.0, 0.32), (1.4, 5.6, 0.38), (-0.4, 8.4, 0.3)]
RAPIDE = 6.8                # en aval, l'eau descend d'une petite marche (z)


# Le chantier du barrage d'après le plan de Firmin (lot T2 du pont, voie B) : « grosse poutre en bas, fagots dessus,
# boue entre, pierres devant ». Le barrage crevé (état ouvert : le seuil de pierres) est remonté en quatre couches,
# chacune un objet posé par la page au même repère que le barrage (barrage_rang_*), dans cet ordre de hauteur.
POUTRE_H, POUTRE_L = 0.26, 0.22             # la grosse poutre du vieux pont : section (hauteur, largeur)
POUTRE_LONG = 2 * RIV + 0.5                 # elle va d'une berge à l'autre (elle enjambait la rivière, au pont)
RANG_H = CRAN                               # le rang de fagots, posé sur la poutre
DESSUS_POUTRE = SEUIL + POUTRE_H            # le haut de la poutre posée
DESSUS_FAGOTS = DESSUS_POUTRE + RANG_H      # le haut du rang de fagots
DESSUS_BOUE = DESSUS_FAGOTS + 0.08          # la boue tassée entre les fagots les coiffe (le barrage monte encore d'un cran)
DEVANT_Z = 0.34                             # les pierres plates, devant (côté aval), appuyées contre le barrage
# Les quatre emplacements du chantier, dans l'ordre du plan : (nom, centre de la chose posée, direction de sa longueur).
PLACES_CHANTIER = [
    ('en-bas', (0.0, SEUIL, 0.0), (1, 0, 0)),
    ('dessus', (0.0, DESSUS_POUTRE, 0.0), (1, 0, 0)),
    ('entre', (0.0, DESSUS_FAGOTS - RANG_H / 2, 0.0), (1, 0, 0)),
    ('devant', (0.0, SEUIL - 0.04, DEVANT_Z), (1, 0, 0)),
]
