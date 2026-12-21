# Décor du bout du quai : une grosse corde de marin enroulée en spirale sur les planches, son bout qui
# file vers le bord, et une petite gaffe posée à côté. Trop basse pour être surveillée (on l'enjambe).
# Origine au sol, au centre de la spirale.
import numpy as np

from fabrique.base import Cy, E, T, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('quai_corde', 'Corde enroulée', image=256, mode='assemble', lisse=False)
    K = o.couleurs(corde='#D8BE86', ombre='#B89A62', bout='#C0533A', bois='#8E6A42', fer='#3D4148')
    r = 0.022
    # Trois tours à plat, puis deux tours posés dessus, un peu plus petits.
    for i, (R, y) in enumerate(((0.2, r), (0.155, r), (0.11, r), (0.17, 3 * r), (0.125, 3 * r))):
        o.forme(T(f'tour{i}', None, V(0, y, 0), R, r, couleur=K['corde'] if i % 2 == 0 else K['ombre'], maille=0.45))
    # Le bout qui part vers le bord, avec sa surliure rouge.
    pts = [(0.2, 0.0), (0.32, 0.08), (0.46, 0.05), (0.58, 0.14)]
    for i, ((xa, za), (xb, zb)) in enumerate(zip(pts, pts[1:])):
        o.forme(Cy(f'bout{i}', None, V(xa, r, za), V(xb, r, zb), r, couleur=K['corde'], cotes=8))
    o.forme(Cy('surliure', None, V(0.58, r, 0.14), V(0.62, r, 0.16), r * 1.05, couleur=K['bout'], cotes=8))
    # La gaffe couchée à côté.
    o.forme(Cy('gaffe', None, V(-0.35, 0.015, 0.3), V(0.5, 0.015, 0.4), 0.013, couleur=K['bois'], cotes=6))
    o.forme(Cy('croc', None, V(-0.35, 0.015, 0.3), V(-0.42, 0.015, 0.29), 0.01, couleur=K['fer'], cotes=6))
    o.forme(Cy('croc2', None, V(-0.42, 0.015, 0.29), V(-0.43, 0.015, 0.34), 0.008, couleur=K['fer'], cotes=6))
    return o
