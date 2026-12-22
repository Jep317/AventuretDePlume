# Les éclats d'un miroir fêlé, dans l'herbe devant lui (lot MO, état « fêlés »). Une dizaine de morceaux plats qui
# brillent. Origine au sol, au milieu du semis.
import numpy as np

from fabrique.base import Bo, V, Ry, Rx
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('observatoire_eclats', 'Éclats de miroir', image=128, mode='assemble', lisse=False)
    K = o.couleurs(verre='#DCE7EC', reflet='#F4F8FA')
    g = np.random.default_rng(7)
    for i in range(11):
        a, r = g.uniform(0, 2 * np.pi), g.uniform(0.05, 0.45)
        s = g.uniform(0.03, 0.07)
        o.forme(Bo(f'eclat{i}', None, V(r * np.cos(a), 0.01, r * np.sin(a)), V(s, 0.004, s * 0.55), R=Ry(g.uniform(0, 3)) @ Rx(g.uniform(-0.2, 0.2)), couleur=K['reflet'] if i % 3 == 0 else K['verre']))
    return o
