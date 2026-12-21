# La halte de la rive est (lot RE) : le poteau indicateur à quatre bras, au carrefour des chemins à l'est du
# butoir (défi « poteau de l'est » : lire l'adresse d'une lettre de la sacoche, toucher le bon bras). Comme le
# poteau de la place (place_poteau.py), chaque bras est une flèche qui pointe VRAIMENT vers son lieu (repère de la
# halte, src/halte-relief.ts : la forêt à l'est, l'alpage au nord-est, la montagne au nord, l'observatoire au
# nord-nord-ouest) et porte une étiquette vierge des deux côtés : le nom vient des fiches. PAS de pictogramme :
# le défi est de lire, un dessin donnerait la réponse. Les bras ont des couleurs voisines (bois clair), pour la
# même raison. Chaque bras est une zone qu'on touche (« bras.<nom> »).
# Origine au pied ; « lacet » d'un bras : 0 = la flèche pointe vers +x, sens trigonométrique vu d'en haut (vers -z).
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet

H = 1.95
# nom, direction (rad), hauteur du bras
BRAS = (('foret', -0.05, 1.18), ('alpage', 0.75, 1.38), ('montagne', 1.38, 1.6), ('observatoire', 1.72, 1.8))
LB, HB = 0.5, 0.085              # demi-longueur et demi-hauteur d'un bras


def decrire():
    o = Objet('halte_poteau', 'Poteau indicateur à quatre bras', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#7E5A36', clair='#EFE2C2', bord='#9C7A50', fonce='#4E3A2A', pierre='#A79F90', mousse='#6E9A4A')
    o.forme(E('tas', None, V(0, 0.02, 0), V(0.32, 0.12, 0.3), couleur=K['pierre'], maille=0.3))
    o.forme(E('mousse', None, V(0.08, 0.07, 0.1), V(0.14, 0.06, 0.12), couleur=K['mousse'], maille=0.3))
    o.forme(Bo('poteau', None, V(0, H / 2, 0), V(0.045, H / 2, 0.045), couleur=K['bois']))
    o.forme(Cy('chapeau', None, V(0, H, 0), V(0, H + 0.09, 0), 0.075, 0.0, couleur=K['fonce'], cotes=4))
    for nom, a, y in BRAS:
        c, s = np.cos(a), -np.sin(a)
        R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
        mil = V(0.045 * c + LB * c, y, 0.045 * s + LB * s)

        def peint(P, mil=mil, R=R):
            q = (P - mil) @ R
            col = np.tile(K['clair'], (len(P), 1))
            col[np.abs(q[:, 1]) > HB - 0.012] = K['bord']
            return col
        o.forme(Bo(f'bras_{nom}', None, mil, V(LB * 0.85, HB, 0.015), R=R, paint=peint))
        Rz = np.array([[np.cos(np.pi / 4), -np.sin(np.pi / 4), 0], [np.sin(np.pi / 4), np.cos(np.pi / 4), 0], [0, 0, 1]])
        o.forme(Bo(f'pointe_{nom}', None, mil + R @ V(LB * 0.85, 0, 0), V(HB * 0.7, HB * 0.7, 0.014), R=R @ Rz, couleur=K['bord']))
        o.forme(E(f'clou_{nom}', None, V(0.05 * c, y, 0.05 * s), V(0.012, 0.012, 0.012), couleur=K['fonce'], maille=0.3))
        for face, k in (('avant', 1), ('arriere', -1)):
            n = R @ V(0, 0, k)
            o.etiquette(f'{nom}.{face}', list(mil + R @ V(0.02 * k, 0, 0.0155 * k)), LB * 1.45, HB * 1.55, normale=list(n), haut=[0, 1, 0])
        o.zone(f'bras.{nom}', list(mil + R @ V(LB * 0.1, 0, 0)), [0.38, 0.11, 0.38])
    return o
