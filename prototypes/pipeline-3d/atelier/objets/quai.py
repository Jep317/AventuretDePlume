# Le décor du quai du port (lieu port.quai) : le plancher du quai, son bord de pierre au-dessus de
# l'eau, des pieux, une bitte d'amarrage et un rouleau de corde. Un décor est un objet comme un autre.
# Repère : x vers la droite de l'image, z vers le spectateur ; le dessus du quai est à y = 0 (les
# personnages s'y tiennent comme sur un sol), l'eau est derrière (z < BORD), à y = EAU.
# Aucun nom ni texte n'est peint.
import numpy as np

from fabrique.base import Bo, C, E, T, V
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet

EAU = -0.32                 # le niveau de l'eau sous le quai (le bateau s'y pose : objets/bateau_loutres.py)
BORD = -1.0                 # le bord du quai, côté eau
DEVANT = 1.8                # le quai s'arrête hors de l'image, côté spectateur
LARGE = 2.6                 # demi-largeur du quai


def decrire():
    o = Objet('quai', 'Quai du port', image=1024, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9, lot V) : planches et poutres de la palette, face de pierre de l'île.
    K = o.couleurs(clou=hexton('bois', 0.6), joint=hexton('planche', 1.0),
                   eau='#4E9CC2', vague='#7FBEDB', fonce='#3B7FA3', poutre=hexton('bois', 1.2), fer='#3D4148', corde='#D8BE86')

    def plancher(P):
        dessus = P[:, 1] > -0.002
        z = P[:, 2] - BORD
        # des planches de 14 cm, posées le long du quai, coupées en longueurs de 1,3 m décalées d'une rangée à l'autre
        rang = np.floor(z / 0.14)
        bout = ((P[:, 0] + rang * 0.47) / 1.3) % 1
        k = k_nappe(P, 1.9, 2.6, 1.5) - np.where((rang + np.floor((P[:, 0] + rang * 0.47) / 1.3)) % 3 == 0, 0.25, 0.0)
        k = k - (((z / 0.14) % 1 < 0.06) | (bout < 0.006)) * 0.8
        col = ton('planche', k)
        clou = dessus & (np.abs(bout - 0.02) < 0.004) & (np.abs((z / 0.14) % 1 - 0.5) < 0.12)
        col[clou] = K['clou']
        # la face du quai au-dessus de l'eau : des pierres taillées
        face = P[:, 2] < BORD + 0.002
        u, v = (P[:, 0] / 0.32), (P[:, 1] - EAU) / 0.16
        decale = np.floor(v) % 2 * 0.5
        kf = k_nappe(P, 1.6, 2.3, 0.9, 1.0) - ((((u + decale) % 1) < 0.04) | ((v % 1) < 0.08)) * 0.8
        col[face] = ton('pierre', kf)[face]
        return col
    # Le plancher n'est pas surveillé : les pieds s'y posent comme sur le sol.
    o.forme(Bo('plancher', None, V(0, -0.3, (BORD + DEVANT) / 2), V(LARGE, 0.3, (DEVANT - BORD) / 2), paint=plancher))

    def eau(P):
        col = np.tile(K['eau'], (len(P), 1))
        x, z = P[:, 0], P[:, 2]
        ride = np.abs(((x * 1.7 + np.sin(z * 3.1) * 0.6) % 1) - 0.5) < 0.035
        col[ride & (((z * 2.3) % 1) < 0.45)] = K['vague']
        col[z > BORD - 0.06] = K['fonce']           # l'ombre au pied du quai
        return col
    o.forme(Bo('eau', None, V(0, EAU - 0.05, BORD - 3.5), V(7.0, 0.05, 3.5), paint=eau))

    # Le bord du quai : une poutre où l'on bute (surveillée : un personnage ne la traverse pas).
    o.forme(Bo('poutre', None, V(0, 0.03, BORD + 0.06), V(LARGE, 0.03, 0.06), couleur=K['poutre'], proxy='meuble', partie='meuble'))
    # Les pieux, dans l'eau contre le quai.
    for i, x in enumerate((-2.1, -0.25, 1.75)):
        o.forme(C(f'pieu{i}', None, V(x, EAU - 0.1, BORD - 0.07), V(x, 0.2, BORD - 0.07), 0.065, couleur=K['poutre'], proxy='meuble', partie='meuble'))
        o.forme(E(f'pieu{i}_tete', None, V(x, 0.2, BORD - 0.07), V(0.065, 0.02, 0.065), couleur=K['joint']))
    # La bitte d'amarrage, en fonte : un fût et un chapeau.
    bx, bz = -0.95, BORD + 0.28
    o.forme(C('bitte', None, V(bx, 0.0, bz), V(bx, 0.17, bz), 0.055, couleur=K['fer'], proxy='meuble', partie='meuble'))
    o.forme(E('bitte_chapeau', None, V(bx, 0.18, bz), V(0.085, 0.035, 0.085), couleur=K['fer'], proxy='meuble', partie='meuble'))
    # Un rouleau de corde posé à côté (trop bas pour être surveillé : on l'enjambe).
    for i, (r, h) in enumerate(((0.13, 0.016), (0.1, 0.044))):
        o.forme(T(f'corde{i}', None, V(bx - 0.36, h, bz + 0.12), r, 0.017, couleur=K['corde']))
    return o
