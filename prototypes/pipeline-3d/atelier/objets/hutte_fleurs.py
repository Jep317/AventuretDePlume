# Un massif de fleurs des champs dans l'herbe (lieu de la hutte, toute la rivière) : marguerites, boutons
# d'or, coquelicots, campanules, sur une touffe d'herbe. Origine au sol, au milieu du massif.
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_fleurs', 'Des fleurs des champs', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tige=hexton('herbe', 0.8), herbe=hexton('herbe', 1.5), blanc=hexton('fleur', 2), jaune=hexton('fleur', 1), rouge=hexton('fleur', 0), bleu='#7FA6D0', coeur=hexton('fleur', 1), noir='#2A2420')
    g = np.random.default_rng(21)
    o.forme(E('touffe', None, V(0, 0.0, 0), V(0.32, 0.06, 0.28), couleur=K['herbe'], maille=0.25))
    sortes = [(K['blanc'], K['coeur'], 0.028), (K['jaune'], K['jaune'], 0.018), (K['rouge'], K['noir'], 0.026), (K['bleu'], K['bleu'], 0.018)]
    for i in range(13):
        a, d = g.uniform(0, 2 * np.pi), g.uniform(0, 0.27)
        p = V(np.cos(a) * d, 0.0, np.sin(a) * d)
        h = g.uniform(0.14, 0.32)
        q = p + V(g.uniform(-0.03, 0.03), h, g.uniform(-0.03, 0.03))
        o.forme(C(f'tige{i}', None, p, q, 0.004, couleur=K['tige'], maille=0.12))
        fleur, coeur, r = sortes[i % 4]
        o.forme(E(f'fleur{i}', None, q, V(r, r * 0.35, r), couleur=fleur, maille=0.15))
        o.forme(E(f'coeur{i}', None, q + V(0, r * 0.3, 0), V(r * 0.35, r * 0.25, r * 0.35), couleur=coeur, maille=0.12))
    return o
