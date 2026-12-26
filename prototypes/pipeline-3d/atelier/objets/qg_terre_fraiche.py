# La terre fraîche autour de la planche (lot ED1) : ce que découvre le vieux meuble quand on le pousse. Des mottes et des
# miettes brunes, humides, le long des trois côtés libres de la coupe, et une petite traînée. Origine au milieu de la planche (sol).
import numpy as np

from fabrique.base import E, V, bruit
from fabrique.ouvrage import Objet
from objets.poste import TRAPPE

LX, LZ = (TRAPPE[1] - TRAPPE[0]) / 2, (TRAPPE[3] - TRAPPE[2]) / 2


def decrire():
    o = Objet('qg_terre_fraiche', 'La terre fraîche', image=256, mode='assemble', lisse=True)
    K = o.couleurs(terre='#5E3F2A', clair='#7A5438', sombre='#432B1C')
    o.decor()

    def peint(P):
        n = bruit(P, 0.018)
        col = np.where((n > 0.6)[:, None], K['clair'], K['terre'])
        col[n < 0.3] = K['sombre']
        return col
    g = np.random.default_rng(7)
    k = 0

    def motte(x, z, r, h):
        nonlocal k
        o.forme(E(f'motte{k}', None, V(x, h * 0.25, z), V(r, h, r * g.uniform(0.65, 0.95)), paint=peint, maille=0.3))
        k += 1
    # un bourrelet bas et irrégulier, qui se fond (jamais un rang de boules) : plus épais côté pièce
    for z in np.linspace(-LZ * 1.05, LZ * 1.05, 13):
        motte(LX + 0.05 + g.uniform(-0.012, 0.03), z + g.uniform(-0.01, 0.01), g.uniform(0.04, 0.075), g.uniform(0.008, 0.022))
    for s in (-1, 1):
        for x in np.linspace(-LX * 0.8, LX * 0.95, 8):
            motte(x + g.uniform(-0.01, 0.01), s * (LZ + 0.05 + g.uniform(-0.008, 0.02)), g.uniform(0.034, 0.055), g.uniform(0.006, 0.017))
    # des miettes qui ont roulé plus loin
    for _ in range(16):
        a = g.uniform(-1.3, 1.3)
        d = g.uniform(0.09, 0.2)
        motte(LX + np.cos(a) * d, np.sin(a) * (LZ + d * 0.5), g.uniform(0.007, 0.014), g.uniform(0.006, 0.011))
    return o
