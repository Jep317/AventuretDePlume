# La passe du barrage (état « avec-passe », la réconciliation : défi vieux-plan) : sur le côté ouest, un
# passage bordé de pierres où l'eau continue de couler vers le moulin, avec une planche-glissière au fond.
# Origine : celle du barrage. Remplace les bouts des crans (hutte_cran_bout).
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets._hutte import CRAN, PASSE, SEUIL


def decrire():
    return passe('hutte_passe', 'La passe du barrage', 3)


def passe(id, nom, crans):
    """La passe d'un barrage de `crans` crans (3 : le barrage fermé ; 1 : le barrage bas de la voie partagée)."""
    o = Objet(id, nom, image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#8C8A80', pierre2='#A3A094', mousse='#5E7A3C', planche='#A88458', joint='#6E4B2F')
    rng = np.random.default_rng(5)
    haut = SEUIL + crans * CRAN
    x0, x1 = PASSE
    # Les deux bords : des pierres empilées jusqu'en haut du barrage.
    for s, x in ((0, x0), (1, x1)):
        y = SEUIL + 0.06
        k = 0
        while y < haut + 0.02:
            for z in (-0.12, 0.12):
                o.forme(E(f'bord{s}_{k}_{z:+.1f}', None, V(x + rng.uniform(-0.03, 0.03), y, z), V(0.13, 0.08, 0.13),
                          couleur=K['pierre'] if (k + s) % 2 else K['pierre2'], maille=0.3))
            y += 0.13
            k += 1
        o.forme(E(f'mousse{s}', None, V(x, y - 0.06, 0), V(0.12, 0.03, 0.2), couleur=K['mousse'], maille=0.3))

    def glissiere(P):
        col = np.tile(K['planche'], (len(P), 1))
        col[((P[:, 0] - x0) / 0.12 % 1) < 0.08] = K['joint']
        return col
    # La planche-glissière, un peu plus haute que le seuil : l'eau y passe en nappe.
    o.forme(Bo('glissiere', None, V((x0 + x1) / 2, SEUIL + 0.05, 0.05), V((x1 - x0) / 2 - 0.1, 0.02, 0.32), paint=glissiere))
    for i, x in enumerate((x0 + 0.15, x1 - 0.15)):
        o.forme(Cy(f'cale{i}', None, V(x, SEUIL - 0.2, 0.3), V(x, SEUIL + 0.04, 0.3), 0.03, couleur=K['joint'], cotes=6))
    return o
