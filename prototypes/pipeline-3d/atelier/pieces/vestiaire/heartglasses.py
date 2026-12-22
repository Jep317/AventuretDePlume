# Les lunettes cœurs : la monture des lunettes, en cœur, sans verre.
import numpy as np

from pieces import lunettes

COULEURS = ['rouge', 'rose', 'violet']


def coeur(t):
    """Le cœur classique, ramené autour de l'œil (x, y en part du rayon de la monture)."""
    return 1.16 * np.sin(t) ** 3, (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 13.2 - 0.02


TOUR = [coeur(t) for t in np.linspace(0, 2 * np.pi, 28, endpoint=False)]


def decrire(p, c):
    a = lunettes.decrire(p, ident='heartglasses', monture=c, epais=0.12, lacets=(1.0, 1.2, 1.4), contour=TOUR)
    a.nom = 'Lunettes cœurs'
    return a
