# La halte de la rive est (lot RE) : l'abri au bout ouest du quai (repère : _halte.py). Quatre poteaux, un mur
# de planches au fond (nord) et à mi-hauteur du côté ouest (l'est reste ouvert : on passe de la station au banc), un toit d'une seule pente qui descend vers le
# fond, un banc dedans (place_banc, posé par le décor). Au-dessus de l'entrée, une planche vierge : l'étiquette
# « nom » où le jeu écrira le nom de la halte (rien n'est peint ; le nom n'existe pas encore dans les fiches).
# Origine : le milieu du bas de l'entrée, sur le plancher du quai ; l'entrée regarde +z (la voie).
import numpy as np

from fabrique.base import Bo, Rx, V
from fabrique.ouvrage import Objet
from objets._quai import lattes

L, P = 1.1, 1.25                     # demi-largeur, profondeur
HAV, HAR = 1.95, 1.55               # hauteur du toit devant, au fond


def decrire():
    o = Objet('halte_abri', "L'abri de la halte", image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(poteau='#6B4A2E', planche='#B98A55', joint='#7A5634', toit='#B8432F', toit2='#8E3324', nom='#E9DCC0', vert='#5E8F45')
    for i, (x, z, h) in enumerate(((-L, 0, HAV), (L, 0, HAV), (-L, -P, HAR), (L, -P, HAR))):
        o.forme(Bo(f'poteau{i}', None, V(x, h / 2, z), V(0.05, h / 2, 0.05), couleur=K['poteau']))
    o.forme(Bo('fond', None, V(0, HAR / 2 - 0.05, -P + 0.02), V(L, HAR / 2 - 0.05, 0.02), paint=lattes(K['planche'], K['joint'], 0, 0.15, part=0.1)))
    o.forme(Bo('cote', None, V(-L, 0.5, -P / 2), V(0.02, 0.5, P / 2), paint=lattes(K['planche'], K['joint'], 2, 0.15, part=0.1)))
    o.forme(Bo('lisse', None, V(-L, 1.02, -P / 2), V(0.035, 0.035, P / 2 + 0.02), couleur=K['vert']))
    a = np.arctan2(HAV - HAR, P)
    def tuiles(Q):
        col = np.tile(K['toit'], (len(Q), 1))
        col[((Q[:, 2] / 0.16) % 1) < 0.18] = K['toit2']
        return col
    o.forme(Bo('toit', None, V(0, (HAV + HAR) / 2 + 0.06, -P / 2), V(L + 0.25, 0.04, P / 2 / np.cos(a) + 0.3), R=Rx(a), paint=tuiles))
    o.forme(Bo('poutre', None, V(0, HAV - 0.08, 0), V(L + 0.05, 0.06, 0.05), couleur=K['vert']))
    # la planche du nom, au-dessus de l'entrée
    o.forme(Bo('planche_nom', None, V(0, HAV - 0.27, 0.03), V(0.6, 0.12, 0.015), couleur=K['nom']))
    o.etiquette('nom', [0, HAV - 0.27, 0.046], 1.08, 0.19)
    return o
