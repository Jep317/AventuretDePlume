# Place vivante : la girouette en forme de coq sur le toit de l'auberge ; la page la fait tourner au vent,
# et d'un tour complet quand on la touche. Origine au pied de la tige ; elle tourne autour de y.
import numpy as np

from fabrique.base import Bo, C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_girouette', 'Girouette', image=64, mode='assemble', lisse=False)
    K = o.couleurs(fer='#2B2F36', coq='#3D4148', or_='#D9B44A')
    o.forme(C('tige', None, V(0, 0, 0), V(0, 0.55, 0), 0.008, couleur=K['fer']))
    for i, (dx, dz) in enumerate(((1, 0), (0, 1))):
        o.forme(Bo(f'croix{i}', None, V(0, 0.3, 0), V(0.12 * dx + 0.004, 0.004, 0.12 * dz + 0.004), couleur=K['fer']))
    o.forme(E('boule', None, V(0, 0.42, 0), V(0.02, 0.02, 0.02), couleur=K['or_'], maille=0.3))
    o.forme(E('coq', None, V(0.0, 0.6, 0), V(0.08, 0.05, 0.008), couleur=K['coq'], maille=0.4))
    o.forme(E('cou', None, V(0.06, 0.65, 0), V(0.03, 0.04, 0.008), couleur=K['coq'], maille=0.3))
    o.forme(E('crete', None, V(0.075, 0.695, 0), V(0.02, 0.012, 0.006), couleur=K['or_'], maille=0.3))
    o.forme(Bo('queue', None, V(-0.1, 0.64, 0), V(0.04, 0.06, 0.005), R=np.array([[np.cos(0.5), -np.sin(0.5), 0], [np.sin(0.5), np.cos(0.5), 0], [0, 0, 1]]), couleur=K['coq']))
    o.zone('girouette', [0, 0.55, 0], [0.18, 0.2, 0.18])
    return o
