# L'observatoire du professeur Anatole (lot MO) : la tour ronde, son dôme bleu et sa porte. Comme vu de la halte
# (halte_observatoire) : tour blanche, dôme bleu à côtes, fente ; au pied, un soubassement de pierre de l'île. La fente
# du dôme est fermée par un volet de lattes (observatoire_volet, accroche « volet » au centre du dôme) que la page
# ouvre le soir. La porte regarde +z (la terrasse) ; un papier y est punaisé : l'étiquette « porte.mot » (le mot de la
# porte, écrit par le jeu depuis les fiches ; rien n'est peint ici). Zones « porte » et « mot ».
# Origine : au pied de la tour, en son centre.
import numpy as np

from fabrique.base import Bo, Cy, E, T, V, Rx
from fabrique.matieres import pierre, planche, ton
from fabrique.ouvrage import Objet
from objets._observatoire import DOME_R, DOME_Y, FENTE, TOUR_H, TOUR_R

PORTE = (0.42, 0.78)       # demi-largeur, demi-hauteur
MOT_Y = 0.86               # le milieu du papier (à hauteur des yeux de Plume, 0,7 m, un peu au-dessus)


def decrire():
    o = Objet('observatoire_tour', "L'observatoire", image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(blanc='#ECE8DE', joint='#D2CBBC', dome='#3E6F9E', dome2='#345E87', fente='#1E2530', laiton='#C9A040',
                   vitre='#3F5466', papier='#F7F1E1', punaise='#B8432F', fer='#3D4148')
    # Le soubassement de pierre, puis le mur blanc (de larges taches à peine plus grises : un enduit, pas un grain).
    o.forme(Cy('socle', None, V(0, -0.2, 0), V(0, 0.55, 0), TOUR_R + 0.12, TOUR_R + 0.08, paint=pierre(0.35), cotes=28))

    def enduit(P):
        from fabrique.base import bruit
        b = bruit(P, 0.8)
        col = np.tile(K['blanc'], (len(P), 1)) * (0.97 + 0.04 * b[:, None])
        return col
    o.forme(Cy('tour', None, V(0, 0.55, 0), V(0, TOUR_H, 0), TOUR_R, TOUR_R, paint=enduit, cotes=28))
    o.forme(Cy('corniche', None, V(0, TOUR_H - 0.25, 0), V(0, DOME_Y, 0), TOUR_R + 0.13, paint=pierre(0.3), cotes=28))

    def dome(P):
        col = np.tile(K['dome'], (len(P), 1))
        a = np.arctan2(P[:, 2], P[:, 0])
        col[((a / (2 * np.pi) * 16) % 1) < 0.07] = K['dome2']
        col[(np.abs(P[:, 0]) < FENTE) & (P[:, 2] > -0.2) & (P[:, 1] > DOME_Y - 0.05)] = K['fente']
        return col
    o.forme(E('dome', None, V(0, DOME_Y, 0), V(DOME_R, DOME_R * 0.92, DOME_R), paint=dome, maille=0.9))
    # Le dedans noir, sous la fente (on voit du noir quand le volet s'ouvre, pas le ciel à travers).
    o.forme(E('dedans', None, V(0, DOME_Y + 0.1, 0), V(DOME_R - 0.12, DOME_R * 0.8, DOME_R - 0.12), couleur=K['fente'], maille=0.6))
    o.forme(Cy('mat', None, V(0, DOME_Y + DOME_R * 0.9, 0), V(0, DOME_Y + DOME_R * 0.9 + 0.8, 0), 0.03, couleur=K['laiton'], cotes=6))
    o.forme(Bo('girouette', None, V(0.22, DOME_Y + DOME_R * 0.9 + 0.7, 0), V(0.26, 0.07, 0.015), couleur=K['laiton']))
    o.accroche('volet', [0, DOME_Y, 0], normale=(0, 1, 0), haut=(0, 0, -1))

    # La porte : deux vantaux de planches dans un encadrement de pierre, un seuil, une poignée ; elle regarde +z.
    zp = TOUR_R - 0.02
    o.forme(Bo('encadrement', None, V(0, PORTE[1] + 0.55, zp - 0.04), V(PORTE[0] + 0.12, PORTE[1] + 0.12, 0.1), paint=pierre(0.25)))
    o.forme(Bo('porte', None, V(0, PORTE[1] + 0.55, zp + 0.07), V(PORTE[0], PORTE[1], 0.03), paint=planche((0, 1, 0))))
    o.forme(Bo('joint_porte', None, V(0, PORTE[1] + 0.55, zp + 0.1), V(0.01, PORTE[1], 0.004), couleur=ton('bois', 0.4)))
    o.forme(Bo('seuil', None, V(0, 0.5, zp + 0.25), V(PORTE[0] + 0.2, 0.05, 0.25), paint=pierre(0.2)))
    for k, y in enumerate((0.55 + 0.14, 0.55 + PORTE[1] * 2 - 0.2)):
        o.forme(Bo(f'penture{k}', None, V(-PORTE[0] * 0.5, y, zp + 0.105), V(PORTE[0] * 0.45, 0.025, 0.006), couleur=K['fer']))
    o.forme(T('poignee', None, V(0.3, 0.55 + PORTE[1], zp + 0.12), 0.04, 0.01, R=Rx(np.pi / 2), couleur=K['laiton'], maille=0.5))
    # Le papier punaisé (le mot de la porte) : un peu de travers, quatre punaises rouges.
    zm = zp + 0.106
    o.forme(Bo('papier', None, V(-0.05, MOT_Y, zm), V(0.17, 0.13, 0.003), couleur=K['papier']))
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.forme(E(f'punaise{sx}{sy}', None, V(-0.05 + sx * 0.15, MOT_Y + sy * 0.11, zm + 0.006), V(0.01, 0.01, 0.006), couleur=K['punaise'], maille=0.3))
    o.etiquette('porte.mot', [-0.05, MOT_Y, zm + 0.0035], 0.3, 0.22)
    o.zone('mot', [-0.05, MOT_Y, zm + 0.02], [0.2, 0.16, 0.06])
    o.zone('porte', [0, 0.55 + PORTE[1], zp + 0.1], [PORTE[0] + 0.05, PORTE[1], 0.12])
    # Deux fenêtres étroites, l'une au-dessus de l'autre, sur le côté est ; une petite à l'ouest.
    for k, (a, y) in enumerate(((0.9, 1.9), (0.9, 3.2), (2.6, 2.6))):
        x, z = TOUR_R * np.cos(a), TOUR_R * np.sin(a)
        o.forme(Bo(f'fenetre{k}', None, V(x * 0.99, y, z * 0.99), V(0.04, 0.32, 0.17), R=np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]), couleur=K['vitre']))
        o.forme(Bo(f'appui{k}', None, V(x * 1.02, y - 0.34, z * 1.02), V(0.07, 0.03, 0.21), R=np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]), paint=pierre(0.2)))
    return o
