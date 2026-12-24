# La pancarte « Prochain départ » du ponton (Jérémie, 23/12 : « en quoi bouger les aiguilles change le temps ? ») : un
# cadran EN CARTON, comme ceux qu'on accroche à la porte d'un magasin, punaisé sur un tableau de bois. Ce n'est pas une
# horloge : elle ne dit pas l'heure qu'il est, elle annonce l'heure du départ. Rien n'est écrit ici : l'étiquette
# « titre » reçoit le texte des fiches, l'étiquette « cadran » les chiffres (src/aiguilles.ts). Mêmes accroches que
# ponton_horloge (« heures », « minutes ») : les mêmes aiguilles s'y posent. L'étiquette « pancarte » est le tableau
# entier : la vue de près le cadre, titre compris. Origine au pied, le tableau regarde +z.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet

CY = 0.77                 # le centre du cadran
RC = 0.17                 # le rayon du cadran (celui de l'horloge : les mêmes aiguilles)
FACE = 0.03               # le z de la face du carton
YT, HT, LT = 1.035, 0.05, 0.225     # le titre : son milieu, sa demi-hauteur, sa demi-largeur
BAS, HAUT, L = 0.565, 1.11, 0.25    # le tableau


def decrire():
    o = Objet('ponton_pancarte', 'Pancarte « Prochain départ »', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#6E4B2F', planche='#B98A55', joint='#8F6638', carton='#EFDDB8', tranche='#B08A58', trait='#4A3826',
                   titre='#FBF6E8', punaise='#C9463A', toit='#C0533A')
    o.forme(Cy('poteau', None, V(0, 0, -0.035), V(0, HAUT, -0.035), 0.035, couleur=K['bois'], cotes=8))

    def planches(P):
        col = np.tile(K['planche'], (len(P), 1))
        u = (P[:, 1] - BAS) / (HAUT - BAS) * 4
        col[np.abs(u - np.round(u)) < 0.035] = K['joint']
        return col
    o.forme(Bo('tableau', None, V(0, (BAS + HAUT) / 2, 0), V(L, (HAUT - BAS) / 2, 0.016), paint=planches))
    o.forme(Bo('titre', None, V(0, YT, 0.0175), V(LT, HT, 0.002), couleur=K['titre']))

    # Le carton : un disque découpé, la tranche plus sombre, douze gros traits au feutre.
    def carton(P):
        x, y = P[:, 0], P[:, 1] - CY
        r = np.hypot(x, y)
        col = np.tile(K['carton'], (len(P), 1))
        col[(P[:, 2] < FACE - 0.003) | (r > RC * 0.975)] = K['tranche']
        a = np.arctan2(x, y) / (2 * np.pi) * 12
        d = np.abs(a - np.round(a))
        col[(P[:, 2] > FACE - 0.003) & (r > RC * 0.84) & (r < RC * 0.94) & (d < 0.045)] = K['trait']
        return col
    o.forme(Cy('carton', None, V(0, CY, 0.014), V(0, CY, FACE), RC, paint=carton, cotes=40))
    # Une attache de papetier au milieu, quatre punaises au titre.
    o.forme(E('attache', None, V(0, CY, FACE + 0.016), V(0.011, 0.011, 0.005), couleur=K['punaise'], maille=0.3))
    for i, (x, y) in enumerate(((-1, 1), (1, 1), (-1, -1), (1, -1))):
        o.forme(E(f'punaise{i}', None, V(x * (LT - 0.012), YT + y * (HT - 0.012), 0.021), V(0.007, 0.007, 0.004), couleur=K['punaise'], maille=0.3))
    for i, s in enumerate((1, -1)):
        R = np.array([[1, 0, 0], [0, np.cos(s * 0.55), -np.sin(s * 0.55)], [0, np.sin(s * 0.55), np.cos(s * 0.55)]])
        o.forme(Bo(f'toit{i}', None, V(0, HAUT + 0.035, s * 0.035), V(L + 0.04, 0.01, 0.07), R=R, couleur=K['toit']))
    o.etiquette('titre', [0, YT, 0.0202], 2 * LT - 0.05, 2 * HT - 0.012)
    o.etiquette('cadran', [0, CY, FACE + 0.0005], 2 * RC * 0.78, 2 * RC * 0.78)
    o.etiquette('pancarte', [0, (BAS + HAUT) / 2, FACE], 2 * L, HAUT - BAS)
    o.accroche('heures', [0, CY, FACE + 0.004])
    o.accroche('minutes', [0, CY, FACE + 0.009])
    o.zone('cadran', [0, CY, FACE + 0.01], [RC + 0.02, RC + 0.02, 0.04])
    o.info['cadran'] = dict(centre=[0, CY, FACE], rayon=RC)
    return o
