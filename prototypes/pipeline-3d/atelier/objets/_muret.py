# Un muret de pierres sèches (lot MA, la terrasse de l'enclos de l'alpage) : des pierres plates empilées en assises
# décalées, un peu de travers, de la mousse en haut, une couronne de pierres posées de chant. Commun aux deux murets
# de la terrasse (devant et côté) : seule la longueur change. Origine : au pied, au milieu ; le muret court le long
# de x, sa face visible tournée vers +z ; le dessus à H (le niveau de la terrasse, plus la couronne).
import numpy as np

from fabrique.base import Bo, V, Ry, Rz
from fabrique.matieres import pierre
from fabrique.ouvrage import Objet

H = 0.85


def muret(nom, titre, long, graine=1):
    o = Objet(nom, titre, image=256, mode='assemble', lisse=False)
    o.decor()
    g = np.random.default_rng(graine)
    P = pierre(taille=0.25, mousse=0.5, haut=H - 0.12, graine=graine)
    n_assises = 4
    k = 0
    for a in range(n_assises):
        y = 0.1 + a * (H - 0.1) / n_assises
        x = -long / 2 + (0.18 if a % 2 else 0.0)
        while x < long / 2 - 0.05:
            w = 0.18 + 0.14 * g.random()
            hh = 0.075 + 0.03 * g.random()
            o.forme(Bo(f'p{k}', None, V(x + w, y, -0.02 * g.random()), V(w - 0.005, hh, 0.2), R=Ry(0.08 * g.standard_normal()) @ Rz(0.06 * g.standard_normal()),
                       paint=P, proxy='meuble' if k % 9 == 0 else None))
            x += 2 * w + 0.01
            k += 1
    # la couronne : des pierres de chant
    x = -long / 2 + 0.08
    while x < long / 2 - 0.08:
        o.forme(Bo(f'c{k}', None, V(x, H + 0.02, -0.05), V(0.06 + 0.03 * g.random(), 0.1, 0.16), R=Rz(0.25 * g.standard_normal()), paint=P))
        x += 0.17 + 0.05 * g.random()
        k += 1
    return o
