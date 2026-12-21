# Le tas des grosses poutres du vieux pont (lot T1, voir _poutres.py) : ce qui reste au tas quand on a ôté les deux
# poutres qu'on tire (pont_poutre, « poutre.augustin » et « poutre.firmin » dans le décor) : deux poutres échouées
# sur la pente de la berge, une troisième en travers par-dessus, des branches et des cailloux que la crue a laissés.
# Origine : l'arête de la berge ouest au niveau de l'herbe ; +x vers la rivière (repère de _poutres.py).
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet
from objets._poutres import ARETE, BAS, DEMI, EAU, HAUT, axe, couleurs, poutre


def decrire():
    o = Objet('pont_poutres', 'Le tas des poutres du vieux pont', image=512, mode='assemble', lisse=False)
    o.decor()
    K = couleurs(o)
    K.update(o.couleurs(branche='#6A5238', feuille='#6E8F4A', galet='#9A9488', boue='#5E4A36'))
    # deux poutres couchées sur la pente, côte à côte
    for k, (dz, dh, db) in enumerate(((0.0, (0.1, -0.02), (-0.15, 0.0)), (0.62, (-0.05, 0.03), (0.1, -0.04)))):
        a, b = axe(dz, HAUT + np.array(dh), BAS + np.array(db))
        poutre(o, f'poutre{k}', a, b, K, roule=0.15 * (k - 0.5))
    # une troisième en travers, par-dessus les deux, son bout haut sur l'herbe
    poutre(o, 'travers', V(-0.35, 0.36, -0.15), V(1.75, -0.62, 0.95), K, roule=0.3)
    # des branches arrachées prises dans le tas, des galets et de la boue au pied
    rng = np.random.default_rng(11)
    for k in range(7):
        x = rng.uniform(0.6, 2.2)
        y = -(x - ARETE) + 0.08
        a = V(x, y, rng.uniform(-0.5, 1.1))
        b = a + V(rng.uniform(-0.6, 0.4), rng.uniform(0.0, 0.25), rng.uniform(-0.4, 0.4))
        o.forme(C(f'branche{k}', None, a, b, 0.025, 0.012, couleur=K['branche'], maille=0.3))
        if k % 2:
            o.forme(E(f'feuilles{k}', None, b, V(0.09, 0.05, 0.08), couleur=K['feuille'], maille=0.3))
    for k in range(6):
        x = rng.uniform(1.6, 2.3)
        o.forme(E(f'galet{k}', None, V(x, -(x - ARETE) + 0.03, rng.uniform(-0.4, 1.0)), V(0.1, 0.06, 0.08) * rng.uniform(0.8, 1.4), couleur=K['galet'], maille=0.35))
    o.forme(E('boue', None, V(2.05, EAU + 0.02, 0.3), V(0.45, 0.05, 0.75), couleur=K['boue'], maille=0.4))
    o.info['note'] = 'arête de la berge en x = %.2f ; poutres de %.0f × %.0f cm' % (ARETE, DEMI[0] * 200, DEMI[1] * 200)
    return o
