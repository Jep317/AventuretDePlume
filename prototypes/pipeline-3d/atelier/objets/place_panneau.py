# Décor de la place : le panneau d'affichage (fiches : objet « panneau-d-affichage », vide ou avec la
# gazette). Un tableau de liège sous un petit toit, sur deux poteaux. Rien n'y est écrit : l'étiquette
# vierge « affiche » est la place où le jeu pose une page (la gazette, plus tard). Quelques punaises.
# Origine au sol, au milieu ; il regarde +z.
import numpy as np

from fabrique.base import Bo, E, Rx, V
from fabrique.ouvrage import Objet
from objets._village import tuiles

LX, BAS, HAUT = 0.55, 0.55, 1.45


def decrire():
    o = Objet('place_panneau', "Panneau d'affichage", image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#7A5230', liege='#C99A62', grain='#B5854F', toit='#8C4A3A', toit2='#6B3428', papier='#F7F1E1', punaise='#D9483B')

    def liege(P):
        col = np.tile(K['liege'], (len(P), 1))
        col[(np.sin(P[:, 0] * 211) * np.sin(P[:, 1] * 173)) > 0.6] = K['grain']
        return col
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'poteau{i}', None, V(s * (LX + 0.04), (HAUT + 0.12) / 2, 0), V(0.035, (HAUT + 0.12) / 2, 0.035), couleur=K['bois']))
    o.forme(Bo('cadre', None, V(0, (BAS + HAUT) / 2, 0), V(LX + 0.01, (HAUT - BAS) / 2 + 0.03, 0.025), couleur=K['bois']))
    o.forme(Bo('liege', None, V(0, (BAS + HAUT) / 2, 0.02), V(LX - 0.02, (HAUT - BAS) / 2 - 0.01, 0.008), paint=liege))
    d = 0.2
    o.forme(Bo('toit', None, V(0, HAUT + 0.13, 0), V(LX + 0.14, d / np.sqrt(2), d / np.sqrt(2)), R=Rx(np.pi / 4), paint=tuiles(K['toit'], K['toit2'])))
    # Deux vieux papiers sans texte, punaisés dans les coins (la place de l'affiche reste libre au milieu).
    for i, (x, y, r) in enumerate(((-0.38, 1.25, 0.06), (0.4, 0.72, -0.08))):
        o.forme(Bo(f'papier{i}', None, V(x, y, 0.031), V(0.1, 0.13, 0.002), R=np.array([[np.cos(r), -np.sin(r), 0], [np.sin(r), np.cos(r), 0], [0, 0, 1]]), couleur=K['papier']))
        o.forme(E(f'punaise{i}', None, V(x, y + 0.11, 0.038), V(0.012, 0.012, 0.008), couleur=K['punaise'], maille=0.3))
    o.etiquette('affiche', [0, (BAS + HAUT) / 2, 0.0335], 0.42, 0.56)
    o.zone('affiche', [0, (BAS + HAUT) / 2, 0.03], [LX, (HAUT - BAS) / 2, 0.06])
    return o
