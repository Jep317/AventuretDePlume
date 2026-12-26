# La forêt des Murmures (lot MF) : ce qui montre que la cabane des écureuils est HABITÉE (état « habitee » ; sans
# lui, la cabane est vide). Accrochée à la plate-forme (murmures_cabane, accroche « vie », origine au centre du
# plancher) : une corde à linge entre la cabane et une branche, trois petits linges, un panier de noisettes, un
# pot de fleurs au bord, une lumière chaude à la fenêtre. Pas de violet.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('murmures_cabane_vie', 'La cabane habitée (linge, panier, lumière)', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(corde=hexton('planche', 2.6), rouge='#C2553E', jaune='#E2B64A', bleu='#7FA9C9', panier=hexton('planche', 1.6), noisette=hexton('bois', 2.0),
                   pot='#B5653F', fleur=hexton('fleur', 2.0), tige=hexton('herbe', 1.2), lumiere='#FFD98A')
    a, b = np.array([0.1, 1.15, 0.6]), np.array([1.5, 1.35, -0.2])
    o.forme(C('corde', None, V(*a), V(*b), 0.01, couleur=K['corde'], maille=0.5))
    for i, (t, c) in enumerate(((0.25, 'rouge'), (0.5, 'jaune'), (0.75, 'bleu'))):
        p = a + (b - a) * t
        o.forme(Bo(f'linge{i}', None, V(p[0], p[1] - 0.13, p[2]), V(0.1, 0.12, 0.01), couleur=K[c]))
    o.forme(Cy('panier', None, V(0.65, 0.0, 0.6), V(0.65, 0.16, 0.6), 0.14, 0.17, couleur=K['panier'], cotes=10))
    for i in range(5):
        o.forme(E(f'noisette{i}', None, V(0.6 + 0.05 * np.cos(i * 1.3), 0.17, 0.6 + 0.05 * np.sin(i * 1.3)), V(0.035, 0.03, 0.035), couleur=K['noisette'], maille=0.3))
    o.forme(Cy('pot', None, V(1.15, 0.0, 0.7), V(1.15, 0.15, 0.7), 0.08, 0.1, couleur=K['pot'], cotes=8))
    for i in range(4):
        x, z = 1.15 + 0.05 * np.cos(i * 1.6), 0.7 + 0.05 * np.sin(i * 1.6)
        o.forme(C(f'tige{i}', None, V(x, 0.15, z), V(x, 0.3, z), 0.008, couleur=K['tige'], maille=0.4))
        o.forme(E(f'fleur{i}', None, V(x, 0.31, z), V(0.035, 0.025, 0.035), couleur=K['fleur'], maille=0.3))
    # la lumière à la fenêtre de la cabane (posée juste devant la vitre)
    o.forme(E('lumiere', None, V(-1.33, 0.7, 0.15), V(0.02, 0.13, 0.13), couleur=K['lumiere'], maille=0.3))
    return o
