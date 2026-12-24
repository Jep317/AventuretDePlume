# Le portique de la cloche du sentier du sommet (lot FD2) : deux piles de pierres sèches et une poutre sous un petit toit de
# lauzes ; le chemin des gardiens passe dessous. La cloche est celle des grottes (grottes_cloche_bronze), accrochée sur le
# côté (accroche « cloche ») : sa corde pend contre la pile, à hauteur d'aile, sans gêner le passage de la charrette.
# Origine : au sol, au milieu du passage ; on arrive par +z.
import numpy as np

from fabrique.base import Bo, E, V, Rx, Ry, Rz
from fabrique.matieres import bois, nappe, pierre
from fabrique.ouvrage import Objet

ECART, HAUT = 1.42, 2.12


def decrire():
    o = Objet('sentier_portique', 'Le portique de la cloche', image=512, mode='assemble', lisse=False)
    o.decor()
    g = np.random.default_rng(8)
    for i, s in enumerate((-1, 1)):
        y = -0.3
        k = 0
        while y < HAUT - 0.02:                                   # des assises de pierres plates, un peu décalées
            h = min(g.uniform(0.15, 0.24), HAUT - y)
            f = 1 - 0.12 * max(0, y) / HAUT
            o.forme(Bo(f'assise{i}{k}', None, V(s * ECART + g.uniform(-0.02, 0.02), y + h / 2, g.uniform(-0.02, 0.02)), V(0.28 * f, h / 2, 0.32 * f), R=Ry(g.uniform(-0.09, 0.09)),
                       paint=pierre(taille=0.25, graine=10 * i + k)))
            y += h
            k += 1
        o.forme(E(f'pied{i}', None, V(s * (ECART + 0.2), 0.05, 0.25), V(0.26, 0.17, 0.22), paint=pierre(taille=0.2, graine=40 + i), maille=0.45))
        o.forme(Bo(f'jambe{i}', None, V(s * (ECART - 0.4), HAUT - 0.17, 0), V(0.03, 0.24, 0.04), R=Rz(s * 0.75), paint=bois()))
    o.forme(Bo('poutre', None, V(0, HAUT + 0.07, 0), V(ECART + 0.42, 0.08, 0.09), paint=bois(axe=(1, 0, 0)), proxy='meuble'))
    for s in (-1, 1):
        for k in range(7):                                        # le toit : des lauzes, posées en écailles
            x = -1.62 + k * 0.54
            o.forme(Bo(f'lauze{s}{k}', None, V(x, HAUT + 0.3 + 0.012 * (k % 2), s * 0.2), V(0.29, 0.022, 0.27), R=Rx(s * 0.62), paint=pierre(taille=0.3, graine=60 + 7 * s + k)))
    o.forme(Bo('faite', None, V(0, HAUT + 0.47, 0), V(1.9, 0.035, 0.07), paint=nappe('pierre', 1.8, 2.5)))
    o.accroche('cloche', (0.98, HAUT, 0), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('cloche', (0.98, HAUT - 0.6, 0), (0.2, 0.6, 0.2))
    o.place('sonneur', (0.75, 0.45), np.pi)
    return o
