# Ce que la crue a laissé au milieu du pont (lot PC) : les deux rails tordus, qui pendent d'une pile à l'autre
# jusqu'à l'eau, un bout de garde-corps arraché accroché à la pile ouest, une planche coincée de travers
# contre la pile est, des branches prises dans l'avant-bec. Visible tant que le pont n'est pas réparé.
# Repère du pont (pont.py).
import numpy as np

from fabrique.base import Bo, Cy, V, Rz
from fabrique.ouvrage import Objet
from objets.pont import DESSUS, PASSE1, PILE_X, RAIL_Z, VOIE0, VOIE_Z
from objets.riviere_berges import EAU


def decrire():
    o = Objet('pont_casse', 'Le milieu du pont emporté', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(rail='#5C6066', rouille='#8A5A3A', bois='#7E6044', vieux='#6B5139', branche='#6A5238', feuille='#5E8A45')
    # Les rails : une chaînette qui pend d'une pile à l'autre, l'une plus bas que l'autre, un peu tordue.
    for j, (z, creux, tors) in enumerate(((VOIE_Z - RAIL_Z, EAU + 0.12, 0.10), (VOIE_Z + RAIL_Z, EAU + 0.32, -0.14))):
        n = 14
        pts = []
        for k in range(n + 1):
            t = k / n
            x = -PILE_X + 2 * PILE_X * t
            y = DESSUS + 0.03 - (DESSUS + 0.03 - creux) * (1 - (2 * t - 1) ** 2)
            zz = z + tors * np.sin(t * np.pi) + 0.04 * np.sin(t * 9)
            pts.append(V(x, y, zz))
        for k in range(n):
            o.forme(Cy(f'rail{j}_{k}', None, pts[k], pts[k + 1], 0.026, couleur=K['rouille'] if k in (6, 7, 8) else K['rail'], cotes=6))
    # Un bout de garde-corps arraché, qui pend de la pile ouest vers l'eau.
    o.forme(Bo('garde_pend', None, V(-PILE_X + 0.35, DESSUS - 0.35, PASSE1 - 0.05), V(0.04, 0.42, 0.04), R=Rz(0.5), couleur=K['vieux']))
    o.forme(Bo('main_pend', None, V(-PILE_X + 0.55, DESSUS - 0.1, PASSE1 - 0.05), V(0.45, 0.03, 0.045), R=Rz(-0.75), couleur=K['vieux']))
    # Une vieille planche coincée de travers contre la pile est, un bout dans l'eau.
    o.forme(Bo('planche_coincee', None, V(PILE_X - 0.45, (DESSUS + EAU) / 2 - 0.05, -0.2), V(0.16, 0.03, 0.75), R=Rz(0.9) @ np.array([[1, 0, 0], [0, np.cos(0.4), -np.sin(0.4)], [0, np.sin(0.4), np.cos(0.4)]]), couleur=K['bois']))
    # Des branches prises dans l'avant-bec de la pile ouest (amont), apportées par la crue.
    for k, (a, b) in enumerate((((-PILE_X - 0.4, EAU + 0.05, VOIE0 - 0.6), (-PILE_X + 0.5, EAU + 0.12, VOIE0 - 0.25)),
                                ((-PILE_X - 0.2, EAU + 0.02, VOIE0 - 0.9), (-PILE_X + 0.2, EAU + 0.25, VOIE0 - 0.3)),
                                ((PILE_X - 0.5, EAU + 0.03, VOIE0 - 0.7), (PILE_X + 0.4, EAU + 0.1, VOIE0 - 0.35)))):
        o.forme(Cy(f'branche{k}', None, V(*a), V(*b), 0.035, 0.02, couleur=K['branche'], cotes=6))
    return o
