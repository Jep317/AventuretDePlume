# Wagon « Le Matin » : les piles du journal du matin (aucun mot peint : des lignes grises), ficelées.
import numpy as np
from fabrique.base import Bo, V
from objets._train import objet


def decrire():
    o = objet('train_journaux', 'Les piles de journaux')
    K = o.couleurs(papier='#F4EEDD', tranche='#D8CFB8', encre='#8C8878', ficelle='#A9763C')

    def une(P):
        col = np.tile(K['papier'], (len(P), 1))
        col[(P[:, 1] % 0.03) < 0.01] = K['tranche']
        return col
    for i, (x, z, h) in enumerate(((-0.27, -0.12, 0.62), (0.02, 0.02, 0.44), (0.3, -0.08, 0.74), (0.02, -0.26, 0.86))):
        o.forme(Bo(f'pile{i}', None, V(x, h / 2, z), V(0.14, h / 2, 0.11), paint=une, maille=0.02))
        for k in range(3):
            o.forme(Bo(f'ligne{i}{k}', None, V(x, h + 0.003, z - 0.05 + 0.045 * k), V(0.1, 0.002, 0.012), couleur=K['encre']))
        o.forme(Bo(f'fil{i}', None, V(x, h / 2, z), V(0.144, h / 2 + 0.006, 0.008), couleur=K['ficelle']))
        o.forme(Bo(f'filb{i}', None, V(x, h / 2, z), V(0.008, h / 2 + 0.006, 0.114), couleur=K['ficelle']))
    return o
