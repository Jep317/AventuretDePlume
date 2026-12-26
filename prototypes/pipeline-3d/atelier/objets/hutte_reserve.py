# La réserve d'hiver des castors : un tas de branches écorcées attachées, qui flotte à côté de la hutte.
# Objet à part pour suivre le niveau du lac (src/barrage.ts). Origine au niveau de l'eau.
import numpy as np

from fabrique.base import Cy, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_reserve', 'La réserve de branches des castors', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(clair='#C9B386', ecorce='#7E6A48')
    g = np.random.default_rng(13)
    for i in range(7):
        p = V(-0.4 + g.uniform(-0.1, 0.1), 0.0 + (0.04 if i in (2, 4) else 0.0), -0.27 + i * 0.09)
        o.forme(Cy(f'branche{i}', None, p, p + V(0.85, g.uniform(-0.02, 0.02), g.uniform(-0.12, 0.12)), 0.03,
                   couleur=K['clair'] if i % 2 else K['ecorce'], cotes=7))
    return o
