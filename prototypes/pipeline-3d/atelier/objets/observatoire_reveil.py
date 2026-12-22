# Le réveil du professeur (lot MO ; geste commun « tourner les aiguilles », src/aiguilles.ts, comme l'horloge du
# ponton) : un réveil rond à deux cloches, sur le rebord de la fenêtre de sa chambre. Le cadran ne porte que des traits ;
# les chiffres sont écrits par le jeu (étiquette « cadran »). Les deux aiguilles sont celles du ponton, plus petites
# (ponton_aiguille_heures / _minutes, « echelle » dans le décor), accrochées au centre (accroches « heures »,
# « minutes »). Origine au pied, le cadran regarde +z.
import numpy as np

from fabrique.base import Bo, Cy, E, T, V, Rx, Rz
from fabrique.ouvrage import Objet

CY = 0.1                   # le centre du cadran
RC = 0.055                 # le rayon du cadran
FACE = 0.032


def decrire():
    o = Objet('observatoire_reveil', 'Le réveil du professeur', image=256, mode='assemble', lisse=False)
    K = o.couleurs(boite='#B8432F', cadran='#FBF6E8', trait='#2A2A30', laiton='#C9A243')
    o.forme(Cy('boite', None, V(0, CY, -0.02), V(0, CY, FACE - 0.004), RC + 0.018, couleur=K['boite'], cotes=32))

    def cadran(P):
        col = np.tile(K['cadran'], (len(P), 1))
        devant = P[:, 2] > FACE - 0.002
        x, y = P[:, 0], P[:, 1] - CY
        r = np.hypot(x, y)
        a = np.arctan2(x, y) / (2 * np.pi) * 12
        d = np.abs(a - np.round(a))
        col[devant & (r > RC * 0.78) & (r < RC * 0.96) & (d < 0.08)] = K['trait']
        return col
    o.forme(Cy('cadran', None, V(0, CY, FACE - 0.004), V(0, CY, FACE), RC, paint=cadran, cotes=32))
    o.forme(T('cercle', None, V(0, CY, FACE), RC + 0.003, 0.005, R=Rx(np.pi / 2), couleur=K['laiton'], maille=0.6))
    for s in (-1, 1):
        o.forme(E(f'cloche{s}', None, V(s * 0.04, CY + RC + 0.022, -0.005), V(0.028, 0.02, 0.028), R=Rz(-s * 0.5), couleur=K['laiton'], maille=0.4))
        o.forme(Cy(f'pied{s}', None, V(s * 0.035, CY - RC - 0.01, 0), V(s * 0.05, 0.0, 0.0), 0.006, couleur=K['laiton'], cotes=6))
    o.forme(Cy('marteau', None, V(0, CY + RC + 0.012, -0.005), V(0, CY + RC + 0.04, -0.005), 0.004, couleur=K['laiton'], cotes=6))
    o.forme(T('anse', None, V(0, CY + RC + 0.03, -0.012), 0.03, 0.004, couleur=K['laiton'], maille=0.5))
    o.etiquette('cadran', [0, CY, FACE + 0.0005], 2 * RC * 0.72, 2 * RC * 0.72)
    o.accroche('heures', [0, CY, FACE + 0.002])
    o.accroche('minutes', [0, CY, FACE + 0.004])
    o.zone('cadran', [0, CY, FACE + 0.01], [RC + 0.03, RC + 0.03, 0.05])
    o.info['cadran'] = dict(centre=[0, CY, FACE], rayon=RC)
    return o
