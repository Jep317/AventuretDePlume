# Place vivante : la queue du chat roux (place_chat), accrochée par sa base ; elle s'enroule autour de lui
# et la page la fait battre (rotation autour de y).
from fabrique.base import C, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_chat_queue', 'Queue du chat', image=64, mode='assemble', lisse=True)
    K = o.couleurs(roux='#E0913F', bout='#F6D9AE')
    pts = (V(0, 0, 0), V(-0.06, -0.02, 0.08), V(-0.02, -0.03, 0.16), V(0.08, -0.035, 0.2), V(0.18, -0.035, 0.19))
    for i in range(4):
        o.forme(C(f'q{i}', None, pts[i], pts[i + 1], 0.03 - i * 0.004, 0.027 - i * 0.004, couleur=K['roux' if i < 3 else 'bout']))
    return o
