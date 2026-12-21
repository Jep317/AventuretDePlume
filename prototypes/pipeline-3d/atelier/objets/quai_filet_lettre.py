# Décor du bout du quai : le grand filet de pêche qui sèche sur son chevalet, avec ses lièges, et un tas
# de filet au pied. Une lettre s'y est prise (tableau T5) : le filet ne la peint pas, il déclare où elle
# est accrochée (`o.accroche`, `accroches` de la fiche : centre, normale, haut, repère de l'objet), et la page y pose
# l'objet `lettre` du jeu. Origine au sol, entre les montants ; le filet fait face à +z.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx, Rz
from fabrique.ouvrage import Objet
from objets._quai import mailles

DEMI, HAUT = 0.62, 1.05             # demi-écart des montants, hauteur de la traverse


def decrire():
    o = Objet('quai_filet_lettre', 'Grand filet qui sèche (une lettre prise dedans)', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#8E6A42', fonce='#6E4B2F', filet='#C0533A', fil='#7E2F22', liege='#E6B24A', corde='#D8BE86',
                   filet2='#4F8FA0', fil2='#2E5966')
    # Le chevalet : deux montants en V renversé de chaque côté, la traverse en haut.
    for i, s in enumerate((-1, 1)):
        for j, dz in enumerate((-0.16, 0.16)):
            o.forme(Cy(f'montant{i}{j}', None, V(s * DEMI, 0, dz), V(s * DEMI, HAUT + 0.02, 0), 0.018, couleur=K['bois'], cotes=8))
    o.forme(Cy('traverse', None, V(-DEMI - 0.08, HAUT, 0), V(DEMI + 0.08, HAUT, 0), 0.02, couleur=K['fonce'], cotes=8))
    # Le filet pend en quatre pans, plus bas au milieu, qui se gondolent un peu.
    filet = mailles(K['filet'], K['fil'], pas=0.035)
    n = 4
    for i in range(n):
        x = -DEMI + (i + 0.5) * 2 * DEMI / n
        h = 0.36 + 0.06 * (1 - abs(x) / DEMI)
        y = HAUT - 0.02 - h
        o.forme(Bo(f'pan{i}', None, V(x, y, 0.012 * (i % 2)), V(DEMI / n + 0.012, h, 0.004), R=Rx(0.05 * (1 if i % 2 else -1)) @ Rz(0.03 * (i - 1.5)), paint=filet))
    # Les lièges le long de la traverse.
    for i in range(9):
        t = -1 + 2 * i / 8
        o.forme(E(f'liege{i}', None, V(t * (DEMI - 0.04), HAUT - 0.035, 0.022), V(0.022, 0.014, 0.014), couleur=K['liege'], maille=0.35))
    # Un pan relevé, noué à un montant (la corde qui le tient).
    o.forme(Cy('noeud', None, V(DEMI, 0.62, 0.02), V(DEMI - 0.12, 0.55, 0.03), 0.008, couleur=K['corde'], cotes=6))
    # Le tas de filet au pied, d'une autre couleur, et deux lièges tombés.
    tas = mailles(K['filet2'], K['fil2'], pas=0.03, axes=(0, 2))
    o.forme(E('tas', None, V(-0.25, 0.04, 0.3), V(0.3, 0.07, 0.18), paint=tas, maille=0.35))
    o.forme(E('tas2', None, V(-0.05, 0.03, 0.4), V(0.18, 0.05, 0.12), paint=tas, maille=0.35))
    for i, (x, z) in enumerate(((0.12, 0.45), (-0.5, 0.42))):
        o.forme(E(f'liege_sol{i}', None, V(x, 0.014, z), V(0.022, 0.014, 0.014), couleur=K['liege'], maille=0.35))
    # La lettre prise dans les mailles : un peu à droite du milieu, à hauteur des yeux de Plume, penchée.
    a = 0.22
    o.accroche('lettre', (0.18, 0.72, 0.03), normale=(0, 0, 1), haut=(np.sin(a), np.cos(a), 0))
    return o
