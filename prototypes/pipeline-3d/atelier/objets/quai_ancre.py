# Décor du quai : une vieille ancre couchée sur le quai. Origine au sol, au milieu de la verge ;
# la verge suit x (l'anneau vers -x).
from fabrique.base import Bo, C, Cy, T, V
from fabrique.ouvrage import Objet
import numpy as np


def decrire():
    o = Objet('quai_ancre', 'Ancre', image=256, mode='assemble', lisse=False)
    K = o.couleurs(fer='#4B4F57', rouille='#8A5A3C', bois='#8E6A42')
    y = 0.022
    o.forme(Cy('verge', None, V(-0.22, y, 0), V(0.2, y, 0), 0.02, couleur=K['fer'], cotes=10))
    o.forme(T('anneau', None, V(-0.27, y, 0), 0.045, 0.01, couleur=K['rouille'], maille=0.5))
    o.forme(Cy('jas', None, V(-0.17, y + 0.005, -0.16), V(-0.17, y + 0.005, 0.16), 0.016, couleur=K['bois'], cotes=8))
    # Les deux bras, en arc, et leurs pattes.
    for i, s in enumerate((1, -1)):
        a, b = V(0.2, y, 0), V(0.12, y, s * 0.17)
        o.forme(C(f'bras{i}', None, a, b, 0.018, 0.014, couleur=K['fer'], maille=0.5))
        o.forme(Bo(f'patte{i}', None, b + V(0.02, 0, s * 0.01), V(0.045, 0.008, 0.03), R=np.array([[np.cos(s * 0.6), 0, np.sin(s * 0.6)], [0, 1, 0], [-np.sin(s * 0.6), 0, np.cos(s * 0.6)]]), couleur=K['rouille']))
    o.forme(Bo('diamant', None, V(0.21, y, 0), V(0.025, 0.012, 0.025), R=np.array([[np.cos(0.785), 0, np.sin(0.785)], [0, 1, 0], [-np.sin(0.785), 0, np.cos(0.785)]]), couleur=K['fer']))
    return o
