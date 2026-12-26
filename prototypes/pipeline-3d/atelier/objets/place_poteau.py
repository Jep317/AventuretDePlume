# Décor de la place : le poteau indicateur du carrefour. Des bras en flèche, un par chemin qui part de la
# place (vers le port, la rue de Mirabou et sa gare, le moulin) : chacun porte une étiquette vierge où le jeu écrit
# le nom du lieu (jamais peint), et au bout un pictogramme (ancre, maison, locomotive, roue de moulin) lisible sans
# savoir lire. Chaque bras est une zone qu'on touche pour y aller (navigation, lot N).
# Chaque bras montre le vrai côté de son chemin (place_sol.py) : le port devant à gauche, le moulin à droite.
# Celui de la gare est juste sous celui de la rue, du même côté et de la même couleur : le même chemin y mène (Jérémie, 26/12).
# Le bras de la rue est le plus haut, celui du port le plus bas : vus de la caméra, ils sont l'un devant l'autre.
# Origine au pied ; « lacet » des bras : 0 = la flèche pointe vers +x (droite de l'image), sens trigonométrique vu d'en haut.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets._village import picto

H = 1.9
# nom, direction (rad, autour de y), hauteur, pictogramme, couleur du bras
BRAS = (('port', np.pi, 1.22, 'ancre', '#3E7DB8'), ('rue', 2.2, 1.62, 'maison', '#C0533A'), ('gare', 2.2, 1.42, 'train', '#C0533A'), ('moulin', 0.12, 1.42, 'roue', '#5E8F45'))
LB, HB = 0.55, 0.095              # demi-longueur et demi-hauteur d'un bras


def decrire():
    o = Objet('place_poteau', 'Poteau indicateur', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#8E6A42', clair='#F3E6C8', fonce='#5A4636', pierre='#B5AC9C')
    o.forme(Cy('socle', None, V(0, 0, 0), V(0, 0.12, 0), 0.13, 0.11, couleur=K['pierre'], cotes=10))
    o.forme(Bo('poteau', None, V(0, H / 2, 0), V(0.04, H / 2, 0.04), couleur=K['bois']))
    o.forme(Cy('chapeau', None, V(0, H, 0), V(0, H + 0.08, 0), 0.07, 0.0, couleur=K['fonce'], cotes=4))
    for nom, a, y, pic, couleur in BRAS:
        c, s = np.cos(a), -np.sin(a)               # direction du bras dans le plan (x, z) ; z vers le spectateur
        R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])          # x local = le long du bras, z local = sa face
        mil = V(0.04 * c + LB * c, y, 0.04 * s + LB * s)
        bout = mil + R @ V(LB * 0.78, 0, 0)
        o.couleurs(**{f'c_{pic}': couleur})
        # La planche : fond clair, le bout en couleur avec le pictogramme dessus des deux côtés.
        def peint(P, mil=mil, R=R, pic=pic, couleur=couleur):
            q = (P - mil) @ R
            col = np.tile(K['clair'], (len(P), 1))
            pointe = q[:, 0] > LB * 0.55
            col[pointe] = K[f'c_{pic}']
            u, v = (q[:, 0] - LB * 0.78) / 0.07, q[:, 1] / 0.07
            col[pointe & (np.abs(u) < 1) & (np.abs(v) < 1) & picto(pic, u, v)] = K['clair']
            bord = (np.abs(q[:, 1]) > HB - 0.01) & ~pointe
            col[bord] = K['bois']
            return col
        o.forme(Bo(f'bras_{nom}', None, mil, V(LB * 0.85, HB, 0.015), R=R, paint=peint))
        # la pointe de la flèche : une boîte tournée d'un huitième de tour au bout du bras
        Rz = np.array([[np.cos(np.pi / 4), -np.sin(np.pi / 4), 0], [np.sin(np.pi / 4), np.cos(np.pi / 4), 0], [0, 0, 1]])
        o.forme(Bo(f'pointe_{nom}', None, mil + R @ V(LB * 0.85, 0, 0), V(HB * 0.7, HB * 0.7, 0.014), R=R @ Rz, couleur=couleur))
        o.forme(E(f'clou_{nom}', None, V(0.045 * c, y, 0.045 * s), V(0.012, 0.012, 0.012), couleur=K['fonce'], maille=0.3))
        # L'étiquette du nom, des deux côtés de la planche (le jeu écrit le même nom sur les deux).
        for face, k in (('avant', 1), ('arriere', -1)):
            n = R @ V(0, 0, k)
            o.etiquette(f'{nom}.{face}', list(mil + R @ V(-LB * 0.12, 0, 0.0155 * k)), LB * 1.15, HB * 1.5, normale=list(n), haut=[0, 1, 0])
        o.zone(f'bras.{nom}', list(mil + R @ V(LB * 0.1, 0, 0)), [0.4, 0.12, 0.4])
    return o
