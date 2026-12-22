# Le bout ouest du barrage dans la crue (lot TH) : l'eau ronge la berge là où le barrage s'y appuie ; trois creux de
# terre mouillée où l'on cale des pierres (prises « place », comme au pont et au chantier : `poser.ts`). Rien ne
# désigne une place d'avance : ce sont des creux de boue, pareils, que la souris éclaire seulement au survol.
# Origine : le bord de la berge (CALAGE de _tempete.py), +x vers l'eau, z vers l'aval.
import numpy as np

from fabrique.base import E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._tempete import BOUE, PLACES_PIERRES


def decrire():
    o = Objet('tempete_calage', 'La berge rongée au bout du barrage (trois creux à caler)', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(boue=BOUE[0], boue2=BOUE[1], sombre=BOUE[2], cailloux=hexton('pierre', 1.5))

    def boue(P):
        n = np.sin(P[:, 0] * 23 + np.sin(P[:, 2] * 17)) + np.sin(P[:, 2] * 29 - P[:, 1] * 13)
        return np.where((n > 0.6)[:, None], K['boue2'], K['boue'])
    # l'entaille de boue : la berge croulante, de l'herbe jusqu'à l'eau
    o.forme(E('entaille', None, V(0.25, -0.12, 0.0), V(0.42, 0.14, 0.78), paint=boue, maille=0.5))
    o.forme(E('coulee', None, V(0.5, -0.32, 0.1), V(0.3, 0.12, 0.6), paint=boue, maille=0.5))
    g = np.random.default_rng(5)
    for i, (x, z) in enumerate(PLACES_PIERRES):
        o.forme(E(f'creux{i}', None, V(x, 0.008, z), V(0.2, 0.012, 0.16), couleur=K['sombre'], maille=0.4))
        o.prise(f'pierre.{i + 1}', 'place', centre=[x, 0.02, z], long=[1, 0, 0], largeur=0.32)
    for i in range(7):
        o.forme(E(f'caillou{i}', None, V(g.uniform(0.2, 0.6), g.uniform(-0.3, -0.05), g.uniform(-0.7, 0.7)), V(0.05, 0.035, 0.04), couleur=K['cailloux'], maille=0.4))
    return o
