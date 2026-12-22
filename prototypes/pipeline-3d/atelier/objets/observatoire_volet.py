# Le volet du dôme de l'observatoire (lot MO) : une bande de lattes qui ferme la fente, posée sur le dôme. Accroché
# au centre du dôme (observatoire_tour, accroche « volet ») : son origine est ce centre ; la page le fait tourner
# autour de x pour ouvrir la fente (le soir), il glisse sur le dôme vers l'arrière.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._observatoire import DOME_R, FENTE


def decrire():
    o = Objet('observatoire_volet', 'Volet du dôme', image=256, mode='assemble', lisse=False)
    K = o.couleurs(volet='#4A7BA8', latte='#3B6890')
    r = DOME_R + 0.03
    n = 11
    for i in range(n):
        a = (i + 0.5) / n * (np.pi / 2 + 0.15) - 0.08          # de l'avant (horizontal) au sommet
        y, z = np.sin(a) * r * 0.92, np.cos(a) * r
        R = np.array([[1, 0, 0], [0, np.cos(a), np.sin(a)], [0, -np.sin(a), np.cos(a)]])
        o.forme(Bo(f'latte{i}', None, V(0, y, z), V(FENTE + 0.06, (np.pi / 2) / n * r * 0.5, 0.025), R=R, couleur=K['volet'] if i % 2 else K['latte']))
    return o
