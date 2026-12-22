# Wagon « Rivets » : des seaux de gros rivets de fer pour les rails.
import numpy as np
from fabrique.base import Cy, E, V
from objets._train import caisse, objet


def decrire():
    o = objet('train_rivets', 'Les rivets')
    K = o.couleurs(bois='#C99A5B', bois_f='#A4743C', fer='#8F989F', fer_c='#B9C2C8', cuivre='#C97B4A')
    caisse(o, 'a', (-0.18, 0.17, -0.02), (0.22, 0.17, 0.2), K)
    caisse(o, 'b', (0.28, 0.12, 0.05), (0.15, 0.12, 0.16), K)
    for i in range(20):
        a, d = i * 2.4, 0.19 * np.sqrt(i / 20)
        x, y, z = -0.18 + d * np.cos(a), 0.37 + (0.19 - d) * 0.7, -0.02 + d * np.sin(a)
        c = (K['fer'], K['fer_c'], K['cuivre'])[i % 3]
        o.forme(Cy(f'tige{i}', None, V(x, y - 0.05, z), V(x + 0.03 * np.cos(a), y + 0.03, z + 0.03 * np.sin(a)), 0.018, couleur=c, cotes=8))
        o.forme(E(f'tete{i}', None, V(x + 0.03 * np.cos(a), y + 0.035, z + 0.03 * np.sin(a)), V(0.042, 0.028, 0.042), couleur=c, maille=0.5))
    o.forme(Cy('grand', None, V(0.28, 0.24, 0.05), V(0.28, 0.62, 0.05), 0.06, couleur=K['fer_c'], cotes=14))
    o.forme(E('grand_tete', None, V(0.28, 0.63, 0.05), V(0.15, 0.1, 0.15), couleur=K['fer'], maille=0.6))
    return o
