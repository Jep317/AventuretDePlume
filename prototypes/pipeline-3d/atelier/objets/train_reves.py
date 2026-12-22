# Wagon « Rêves » : un lit de nuages, un gros oreiller, une lune et des étoiles qui pendent.
from fabrique.base import Cy, E, V
from objets._train import objet


def decrire():
    o = objet('train_reves', 'Le wagon des rêves')
    K = o.couleurs(nuage='#EAF2FF', nuage_f='#CFDFF7', oreiller='#F7C9D4', lune='#F8DE7E', etoile='#FFE9A8', fil='#C9C3D6', nuit='#8E9BD0')
    for i in range(16):
        x = -0.36 + (i % 8) * 0.103
        o.forme(E(f'nuage{i}', None, V(x, 0.1 + 0.05 * (i % 3), 0.08 - 0.22 * (i // 8)), V(0.13, 0.11, 0.13), couleur=K['nuage'] if i % 2 else K['nuage_f'], maille=0.4))
    o.forme(E('oreiller', None, V(-0.12, 0.33, 0.0), V(0.24, 0.1, 0.15), couleur=K['oreiller'], maille=0.5))
    o.forme(E('couette', None, V(0.2, 0.27, 0.0), V(0.2, 0.09, 0.2), couleur=K['nuit'], maille=0.5))
    for k in range(7):                                             # le croissant : des boules le long d'un arc
        import numpy as np
        a = -1.1 + k * 0.37
        r = 0.045 * np.cos(a * 0.8) + 0.012
        o.forme(E(f'lune{k}', None, V(0.12 - 0.13 * np.cos(a), 0.72 + 0.13 * np.sin(a), 0.02), V(r, r, r * 0.7), couleur=K['lune'], maille=0.4))
    for k, (x, y) in enumerate(((-0.3, 0.72), (-0.16, 0.84), (0.3, 0.8), (0.36, 0.6))):
        o.forme(Cy(f'fil{k}', None, V(x, y, 0.05), V(x, 1.0, 0.05), 0.004, couleur=K['fil'], cotes=5))
        o.forme(E(f'etoile{k}', None, V(x, y, 0.05), V(0.05, 0.018, 0.018), couleur=K['etoile'], maille=0.5))
        o.forme(E(f'etoileb{k}', None, V(x, y, 0.05), V(0.018, 0.05, 0.018), couleur=K['etoile'], maille=0.5))
    return o
