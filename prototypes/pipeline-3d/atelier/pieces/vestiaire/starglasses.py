# Les lunettes étoiles : la monture des lunettes, en étoile à cinq branches bien rondes, sans verre.
import numpy as np

from pieces import lunettes

COULEURS = ['rose', 'dore', 'ciel', 'violet']
TOUR = [((1.36 if i % 2 == 0 else 0.95) * np.sin(i * np.pi / 5), (1.36 if i % 2 == 0 else 0.95) * np.cos(i * np.pi / 5)) for i in range(10)]


def decrire(p, c):
    a = lunettes.decrire(p, ident='starglasses', monture=c, epais=0.15, lacets=(1.0, 1.2, 1.4), contour=TOUR)
    a.nom = 'Lunettes étoiles'
    return a
