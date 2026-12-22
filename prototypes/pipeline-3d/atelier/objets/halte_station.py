# La halte de la rive est (lot RE) : la station du professeur Anatole, sur le quai (défi « baromètre » du soir).
# Une petite armoire blanche à persiennes sur un poteau ; devant, le baromètre à aiguille : un cadran de laiton
# avec QUATRE étiquettes vierges en arc (« mot.tempete », « mot.pluie », « mot.variable », « mot.beau », de
# gauche à droite) où le jeu écrit les mots des fiches ; l'aiguille (halte_aiguille) s'accroche au centre
# (accroche « axe ») et la page la tourne sur l'un des quatre états. Sous le cadran, la boîte du mot : une boîte
# à lettres de bois dont le couvercle porte une carte (étiquette « mot » : le mot du professeur, des fiches).
# L'étiquette « cadran » n'est jamais écrite : c'est le cadre de la lecture de près (tout le cadran).
# Origine au pied, sur le plancher du quai ; le cadran regarde +z.
import numpy as np

from fabrique.base import Bo, Cy, E, Rx, V
from fabrique.ouvrage import Objet

CY, CR = 0.86, 0.24               # hauteur du centre du cadran, son rayon
# les mots : nom, angle de l'aiguille vu de face (degrés depuis la droite, sens trigonométrique), place de l'étiquette
# (22/12, lot CR1 : les mots un peu plus haut, l'aiguille s'arrête dessous ; avant, elle barrait le mot qu'elle montre)
MOTS = (('tempete', 160, (-0.15, 0.088)), ('pluie', 118, (-0.075, 0.172)), ('variable', 62, (0.075, 0.172)), ('beau', 20, (0.15, 0.088)))


def decrire():
    o = Objet('halte_station', 'La station du professeur', image=512, mode='assemble', lisse=False)
    K = o.couleurs(blanc='#EEEBE2', ombre='#C9C4B8', toit='#3E5B73', laiton='#C9A040', cadran='#F5EEDC', trait='#6E5A3A',
                   bois='#8E6A42', boite='#4F7F9E', carte='#F6EFDC', fonce='#3B2A1C', rouge='#B8432F')
    o.forme(Bo('poteau', None, V(0, 0.45, -0.12), V(0.04, 0.45, 0.04), couleur=K['bois']))
    def persiennes(P):
        col = np.tile(K['blanc'], (len(P), 1))
        col[((P[:, 1] / 0.035) % 1) < 0.3] = K['ombre']
        return col
    o.forme(Bo('armoire', None, V(0, CY + 0.02, -0.12), V(0.3, 0.33, 0.09), paint=persiennes))
    o.forme(Bo('toit', None, V(0, CY + 0.38, -0.12), V(0.35, 0.03, 0.14), couleur=K['toit']))
    o.forme(Cy('faitiere', None, V(-0.35, CY + 0.41, -0.12), V(0.35, CY + 0.41, -0.12), 0.02, couleur=K['toit'], cotes=6))
    # le baromètre : un disque de laiton, le cadran clair, des traits
    o.forme(Cy('anneau', None, V(0, CY, -0.03), V(0, CY, 0.0), CR + 0.025, couleur=K['laiton'], cotes=32))

    def cadran(P):
        col = np.tile(K['cadran'], (len(P), 1))
        x, y = P[:, 0], P[:, 1] - CY
        r, a = np.hypot(x, y), np.degrees(np.arctan2(y, x))
        arc = (r > CR * 0.5) & (r < CR * 0.54) & (a > 8) & (a < 172)
        traits = (r > CR * 0.54) & (r < CR * 0.62) & (a > 8) & (a < 172) & ((((a - 20) / 14) % 1) < 0.12)
        col[arc | traits] = K['trait']
        col[(r < CR * 0.54) & (r > CR * 0.5) & (a > 150) & (a < 172)] = K['rouge']
        return col
    o.forme(Cy('cadran', None, V(0, CY, 0.0), V(0, CY, 0.006), CR, paint=cadran, cotes=32))
    o.forme(Cy('vitre', None, V(0, CY, 0.006), V(0, CY, 0.008), CR - 0.005, couleur=K['cadran'], cotes=32))
    for nom, _, (x, y) in MOTS:
        o.etiquette(f'mot.{nom}', [x, CY + y, 0.0095], 0.15, 0.045)
    o.etiquette('cadran', [0, CY + 0.05, 0.0095], 2 * CR, CR * 1.3)
    o.accroche('axe', [0, CY, 0.012], normale=[0, 0, 1], haut=[0, 1, 0])
    o.zone('cadran', [0, CY, 0.0], [CR + 0.03, CR + 0.03, 0.04])
    # la boîte du mot : une boîte à lettres bleue sur le poteau, une carte glissée sous le couvercle
    o.forme(Bo('boite', None, V(0, 0.36, -0.06), V(0.16, 0.1, 0.07), couleur=K['boite']))
    o.forme(Bo('couvercle', None, V(0, 0.47, -0.05), V(0.17, 0.015, 0.085), R=Rx(0.12), couleur=K['boite']))
    o.forme(Bo('carte', None, V(0, 0.35, 0.013), V(0.14, 0.08, 0.002), couleur=K['carte']))
    o.forme(E('punaise', None, V(0, 0.425, 0.017), V(0.008, 0.008, 0.005), couleur=K['rouge'], maille=0.3))
    o.etiquette('mot', [0, 0.35, 0.0155], 0.26, 0.14)
    o.zone('mot', [0, 0.36, 0.0], [0.17, 0.11, 0.08])
    return o
