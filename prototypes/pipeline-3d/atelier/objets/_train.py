# Ce que transportent les wagons où il ne fallait pas monter (page du petit train) : un gag quand le volet s'ouvre.
# Origine : le plancher du wagon, au milieu ; tout tient dans l'ouverture (0,9 m de large, 1 m de haut).
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet


def objet(nom, titre):
    o = Objet(nom, titre, image=256, mode='assemble', lisse=False)
    o.decor()
    return o


def caisse(o, n, c, d, K):
    o.forme(Bo(f'caisse{n}', None, V(*c), V(*d), couleur=K['bois']))
    for s in (-1, 1):
        o.forme(Bo(f'latte{n}{s}', None, V(c[0], c[1] + s * d[1] * 0.6, c[2] + d[2]), V(d[0] + 0.01, d[1] * 0.18, 0.012), couleur=K['bois_f']))


def grappe(o, nom, n, centre, r, cols, graine=3):
    """Un tas de n boules sur un disque."""
    g = np.random.default_rng(graine)
    for i in range(n):
        a, d = i * 2.4, 0.3 * np.sqrt(i / n)
        o.forme(E(f'{nom}{i}', None, V(centre[0] + d * np.cos(a), centre[1] + (0.3 - d) * 0.55 + g.random() * 0.02, centre[2] + 0.6 * d * np.sin(a)), V(r, r, r), couleur=cols[i % len(cols)], maille=0.4))
