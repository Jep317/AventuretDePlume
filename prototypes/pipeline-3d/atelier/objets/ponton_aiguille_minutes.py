# L'aiguille des minutes de l'horloge du ponton (lot RP) : une lame plate, la pointe vers -z, tournant sur son
# origine autour de y. Accrochée au centre du cadran (ponton_horloge, accroche « minutes ») : son dessus regarde
# hors du cadran, sa pointe vers midi ; le jeu la tourne (src/aiguilles.ts).
import numpy as np

from fabrique.base import Bo, Cy, V, Ry
from fabrique.ouvrage import Objet

LONG, LARGE, QUEUE = 0.135, 0.007, 0.035


def decrire():
    o = Objet('ponton_aiguille_minutes', 'Aiguille des minutes', image=64, mode='assemble', lisse=False)
    K = o.couleurs(lame='#23232B', laiton='#C9A243')
    o.forme(Bo('lame', None, V(0, 0.0015, -(LONG - QUEUE) / 2 + 0.0), V(LARGE / 2, 0.0015, (LONG + QUEUE) / 2 - 0.012), couleur=K['lame']))
    d = LARGE * 0.9
    o.forme(Bo('pointe', None, V(0, 0.0015, -LONG + 0.012), V(d, 0.0015, d), R=Ry(np.pi / 4), couleur=K['lame']))
    o.forme(Cy('moyeu', None, V(0, 0, 0), V(0, 0.004, 0), LARGE * 0.9, couleur=K['lame'], cotes=12))
    return o
