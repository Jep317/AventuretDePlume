# L'horloge à aiguilles du ponton (lot RP ; geste commun « tourner les aiguilles », src/aiguilles.ts) : un cadran
# rond sur un poteau, cerclé de laiton, sous un petit toit. Le cadran ne porte que des traits peints (60 petits,
# 12 gros) ; les chiffres sont écrits par le jeu sur l'étiquette « cadran » (aiguilles.ts), comme tout écrit.
# Les deux aiguilles sont des objets à part (ponton_aiguille_heures, ponton_aiguille_minutes), accrochées au
# centre (accroches « heures » et « minutes ») : le jeu les tourne. Origine au pied, le cadran regarde +z.
# Resservira : l'horloge détraquée, l'horloge de la gare (même cadran, autre taille par « echelle »).
import numpy as np

from fabrique.base import Bo, Cy, E, T, V, Rx
from fabrique.ouvrage import Objet

CY = 0.86                 # le centre du cadran
RC = 0.17                 # le rayon du cadran
FACE = 0.032              # le z de la face


def decrire():
    o = Objet('ponton_horloge', 'Horloge du ponton', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#6E4B2F', boite='#2F6B5E', cadran='#FBF6E8', trait='#2A2A30', laiton='#C9A243', toit='#C0533A')
    o.forme(Cy('poteau', None, V(0, 0, -0.03), V(0, CY - RC + 0.02, -0.03), 0.035, couleur=K['bois'], cotes=8))
    o.forme(Bo('boite', None, V(0, CY, -0.0), V(RC + 0.04, RC + 0.04, 0.03), couleur=K['boite']))

    def cadran(P):
        col = np.tile(K['cadran'], (len(P), 1))
        devant = P[:, 2] > FACE - 0.003
        x, y = P[:, 0], P[:, 1] - CY
        r = np.hypot(x, y)
        a = np.arctan2(x, y) / (2 * np.pi) * 60            # en minutes, de 0 (en haut) dans le sens des aiguilles
        d = np.abs(a - np.round(a))
        gros = (np.round(a) % 5) == 0
        col[devant & (r > RC * 0.86) & (r < RC * 0.97) & (d < 0.09) & ~gros] = K['trait']
        col[devant & (r > RC * 0.8) & (r < RC * 0.97) & (d < 0.18) & gros] = K['trait']
        return col
    o.forme(Cy('cadran', None, V(0, CY, 0.0), V(0, CY, FACE), RC, paint=cadran, cotes=48))
    o.forme(T('cercle', None, V(0, CY, FACE), RC + 0.004, 0.009, R=Rx(np.pi / 2), couleur=K['laiton'], maille=0.6))
    o.forme(E('axe', None, V(0, CY, FACE + 0.016), V(0.008, 0.008, 0.005), couleur=K['laiton'], maille=0.3))
    # Le petit toit, au-dessus de la boîte.
    for i, s in enumerate((1, -1)):
        R = np.array([[1, 0, 0], [0, np.cos(s * 0.55), -np.sin(s * 0.55)], [0, np.sin(s * 0.55), np.cos(s * 0.55)]])
        o.forme(Bo(f'toit{i}', None, V(0, CY + RC + 0.07, s * 0.035), V(RC + 0.08, 0.01, 0.07), R=R, couleur=K['toit']))
    o.etiquette('cadran', [0, CY, FACE + 0.0005], 2 * RC * 0.78, 2 * RC * 0.78)
    o.accroche('heures', [0, CY, FACE + 0.004])
    o.accroche('minutes', [0, CY, FACE + 0.009])
    o.zone('cadran', [0, CY, FACE + 0.01], [RC + 0.02, RC + 0.02, 0.04])
    o.info['cadran'] = dict(centre=[0, CY, FACE], rayon=RC)
    return o
