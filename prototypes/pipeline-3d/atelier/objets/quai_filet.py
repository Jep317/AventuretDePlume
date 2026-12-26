# Décor du quai : un filet de pêche qui sèche entre deux perches, avec ses flotteurs de liège.
# Origine au sol, entre les perches ; le filet est tendu le long de x, il fait face à +z.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx, Rz
from fabrique.ouvrage import Objet
from objets._quai import mailles

DEMI, HAUT = 0.42, 0.62             # demi-écart des perches, hauteur des perches


def decrire():
    o = Objet('quai_filet', 'Filet qui sèche', image=256, mode='assemble', lisse=False)
    K = o.couleurs(perche='#8E6A42', filet='#4F8FA0', fil='#2E5966', liege='#E6B24A', corde='#D8BE86')
    for i, s in enumerate((-1, 1)):
        o.forme(Cy(f'perche{i}', None, V(s * DEMI, 0, 0), V(s * DEMI, HAUT, 0), 0.014, couleur=K['perche'], cotes=10))
    # Le filet pend en trois pans (il fait le ventre au milieu), et il plie un peu sur lui-même.
    filet = mailles(K['filet'], K['fil'], pas=0.03)
    pans = ((-DEMI * 2 / 3, 0.12, 0.0), (0.0, 0.0, 0.03), (DEMI * 2 / 3, -0.12, 0.0))
    for i, (x, pente, dz) in enumerate(pans):
        h = 0.2
        y = HAUT - 0.04 - h - (0.05 if i == 1 else 0.02)
        o.forme(Bo(f'pan{i}', None, V(x, y, dz), V(DEMI / 3 + 0.01, h, 0.004), R=Rz(pente * 0.4) @ Rx(0.08 * (i - 1)), paint=filet))
    # La ralingue du haut et ses lièges.
    for i in range(7):
        t = -1 + 2 * i / 6
        y = HAUT - 0.03 - 0.05 * (1 - t * t)
        o.forme(E(f'liege{i}', None, V(t * (DEMI - 0.03), y, 0.006), V(0.018, 0.012, 0.012), couleur=K['liege'], maille=0.35))
    for i, (a, b) in enumerate(((-DEMI, -DEMI / 2), (-DEMI / 2, DEMI / 2), (DEMI / 2, DEMI))):
        ya = HAUT - 0.03 - 0.05 * (1 - (a / DEMI) ** 2)
        yb = HAUT - 0.03 - 0.05 * (1 - (b / DEMI) ** 2)
        o.forme(Cy(f'ralingue{i}', None, V(a, ya, 0), V(b, yb, 0), 0.004, couleur=K['corde'], cotes=6))
    return o
