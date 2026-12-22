# La hutte des castors, au milieu de leur lac (derrière le barrage) : un grand dôme de branches et de boue
# qui sort de l'eau, des branches qui dépassent, une cheminée d'aération au sommet, un perron de boue à
# fleur d'eau devant l'entrée (l'entrée elle-même est sous l'eau, comme chez les vrais castors : on n'en voit
# que l'arche sombre). Une petite réserve de branches à ronger flotte à côté. Origine : au pied du dôme, au
# niveau du haut des berges (y = 0) ; le dôme descend sous l'eau jusqu'au fond.
import numpy as np

from fabrique.base import C, Cy, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._hutte import FOND, boue_branchages, branchages

R = (1.55, 1.25, 1.3)       # le dôme (rayons x, y, z) ; son centre est sous l'eau
CY = -0.55


def decrire():
    o = Objet('hutte', 'La hutte des castors', image=1024, mode='assemble', lisse=False)
    o.decor()
    b, br_, sb = boue_branchages()
    K = o.couleurs(boue=b, branche=br_, sombre=sb, ecorce=hexton('bois', 1.6), clair=hexton('planche', 2.6),
                   noir='#1E1712', herbe=hexton('herbe', 1.2), fleur='#F2E27A')
    rng = np.random.default_rng(11)
    br = branchages(K['boue'], K['branche'], K['sombre'], pas=0.11)
    o.forme(E('dome', None, V(0, CY, 0), V(*R), paint=br, maille=0.55))
    o.forme(E('pied', None, V(0, FOND + 0.2, 0), V(R[0] * 1.15, 0.45, R[2] * 1.15), paint=br, maille=0.45))
    # Les branches posées sur le dôme, couchées dans le sens de la pente, et quelques-unes qui dépassent.
    for i in range(34):
        a = rng.uniform(0, 2 * np.pi)
        h = rng.uniform(0.15, 0.95)              # hauteur sur le dôme (part du rayon)
        def surf(a, h, plus=0.0):
            c = np.sqrt(max(1 - h * h, 0))
            return V(np.cos(a) * R[0] * c, CY + h * R[1], np.sin(a) * R[2] * c) * (1 + plus) + V(0, -CY * plus, 0)
        p = surf(a, h, 0.02)
        q = surf(a + rng.uniform(-0.25, 0.25), max(0.05, h - rng.uniform(0.25, 0.5)), 0.04 + (0.15 if i % 5 == 0 else 0))
        o.forme(C(f'branche{i}', None, p, q, rng.uniform(0.018, 0.03), couleur=K['ecorce'] if i % 3 else K['branche'], maille=0.3))
    # La cheminée d'aération : un petit fouillis de branches en l'air au sommet.
    for i in range(7):
        a = i / 7 * 2 * np.pi
        p = V(np.cos(a) * 0.12, CY + R[1] - 0.04, np.sin(a) * 0.12)
        o.forme(C(f'event{i}', None, p, p + V(np.cos(a) * 0.1, 0.22, np.sin(a) * 0.1), 0.016, couleur=K['branche'], maille=0.3))
    # Le perron de boue devant l'entrée (côté spectateur, un peu à gauche), et l'arche sombre de l'entrée.
    o.forme(E('perron', None, V(-0.55, -0.2, 1.05), V(0.55, 0.12, 0.35), paint=br, maille=0.4))
    o.forme(E('entree', None, V(-0.55, -0.12, 1.12), V(0.24, 0.2, 0.12), couleur=K['noir'], maille=0.35))
    # Un peu d'herbe et deux fleurs jaunes qui ont poussé sur le toit (une hutte habitée).
    for i in range(5):
        a = rng.uniform(-0.6, 2.4)
        c = 0.55
        p = V(np.cos(a) * R[0] * c, CY + 0.83 * R[1], np.sin(a) * R[2] * c)
        o.forme(E(f'touffe{i}', None, p, V(0.12, 0.05, 0.1), couleur=K['herbe'], maille=0.3))
        if i % 2 == 0:
            o.forme(E(f'fleur{i}', None, p + V(0.03, 0.07, 0.02), V(0.025, 0.02, 0.025), couleur=K['fleur'], maille=0.25))
    return o
