# Place vivante : la queue du chat roux (place_chat), accrochée par sa base ; elle s'enroule le long de son
# flanc vers l'avant, et la page la fait battre (rotation autour de y). Bout clair, anneaux tigrés.
import numpy as np

from fabrique.base import C, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_chat_queue', 'Queue du chat', image=64, mode='assemble', lisse=True)
    K = o.couleurs(roux='#E58E3C', rayure='#B9642A', bout='#F8E2C0')
    pts = (V(0, 0, 0), V(-0.05, -0.025, 0.07), V(0.0, -0.035, 0.13), V(0.1, -0.035, 0.15), V(0.2, -0.035, 0.14), V(0.27, -0.03, 0.12))
    for i in range(5):
        c = K['bout'] if i == 4 else (K['rayure'] if i % 2 else K['roux'])
        o.forme(C(f'q{i}', None, pts[i], pts[i + 1], 0.026 - i * 0.002, 0.024 - i * 0.002, couleur=c))
    return o
