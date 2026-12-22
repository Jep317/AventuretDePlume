# Wagon « Le Mouton » : un mouton tout rond qui passe la tête dehors.
from fabrique.base import Cy, E, V
from objets._train import objet
import numpy as np


def decrire():
    o = objet('train_mouton', 'Le mouton du wagon')
    K = o.couleurs(laine='#FBF4E6', laine_f='#E9DDC6', tete='#4A3B36', nez='#E79C93', blanc='#FFFFFF', noir='#1E1A1A', herbe='#7DAA4B', patte='#3B2F2B')
    for i in range(34):
        a, h = i * 2.39996, 1 - 2 * (i + 0.5) / 34
        r = np.sqrt(1 - h * h)
        o.forme(E(f'laine{i}', None, V(0.3 * r * np.cos(a), 0.42 + 0.25 * h, -0.08 + 0.22 * r * np.sin(a)), V(0.12, 0.11, 0.12), couleur=K['laine'] if i % 3 else K['laine_f'], maille=0.4))
    o.forme(E('corps', None, V(0, 0.42, -0.08), V(0.31, 0.26, 0.23), couleur=K['laine'], maille=0.4))
    for x in (-0.17, 0.17):
        for z in (-0.2, 0.06):
            o.forme(Cy(f'patte{x}{z}', None, V(x, 0, z), V(x, 0.25, z), 0.035, couleur=K['patte'], cotes=8))
    o.forme(E('tete', None, V(0, 0.66, 0.26), V(0.14, 0.17, 0.14), couleur=K['tete'], maille=0.6))
    for k, (x, y) in enumerate(((-0.08, 0.83), (0, 0.86), (0.08, 0.83), (-0.04, 0.8), (0.05, 0.8))):
        o.forme(E(f'toupet{k}', None, V(x, y, 0.22), V(0.07, 0.06, 0.07), couleur=K['laine'], maille=0.4))
    for s in (-1, 1):
        o.forme(E(f'oreille{s}', None, V(s * 0.19, 0.7, 0.22), V(0.09, 0.035, 0.05), couleur=K['tete'], maille=0.5))
        o.forme(E(f'oeil{s}', None, V(s * 0.06, 0.70, 0.375), V(0.036, 0.042, 0.02), couleur=K['blanc'], maille=0.5))
        o.forme(E(f'pupille{s}', None, V(s * 0.055, 0.70, 0.394), V(0.016, 0.02, 0.008), couleur=K['noir'], maille=0.5))
    o.forme(E('museau', None, V(0, 0.585, 0.37), V(0.075, 0.055, 0.05), couleur=K['nez'], maille=0.5))
    for k in range(4):
        o.forme(Cy(f'brin{k}', None, V(-0.02 + 0.02 * k, 0.56, 0.41), V(0.05 + 0.035 * k, 0.53 + 0.02 * k, 0.47), 0.006, couleur=K['herbe'], cotes=5))
    return o
