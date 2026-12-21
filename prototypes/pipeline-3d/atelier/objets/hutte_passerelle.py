# La passerelle des castors (solution B du pont : elle apparaît « d'un coup » quand le barrage est fermé), un
# peu en aval du barrage : deux troncs jetés d'une rive à l'autre, des rondins en travers attachés de liane,
# une main courante de branche d'un côté, deux pieux au milieu. Plume la franchit à pied.
# Le long de x ; origine au milieu, au niveau du haut des berges.
import numpy as np

from fabrique.base import C, Cy, T, V, Rz
from fabrique.ouvrage import Objet
from objets._hutte import AVAL, EST, FOND, RIV

L = RIV + 0.9               # demi-longueur (elle mord sur les berges)


def decrire():
    o = Objet('hutte_passerelle', 'La passerelle des castors', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tronc='#7A5E40', tronc2='#5E4630', rondin='#B08C5E', rondin2='#9A7A50', liane='#6E8A3E', coupe='#E3D3A6')
    rng = np.random.default_rng(9)
    y0 = -0.02

    def Y(x):
        """La passerelle monte doucement de la rive ouest (0) à la rive est, plus haute (EST)."""
        return y0 + (x + L) / (2 * L) * EST
    for i, z in enumerate((-0.3, 0.3)):
        o.forme(Cy(f'tronc{i}', None, V(-L, Y(-L) - 0.08, z), V(L, Y(L) - 0.1, z + 0.02), 0.11, 0.09,
                   paint=lambda P: np.where((np.sin(P[:, 0] * 11 + P[:, 2] * 40) > 0.5)[:, None], K['tronc2'], K['tronc']), cotes=10))
    # Les rondins en travers, un peu irréguliers.
    x = -L + 0.1
    n = 0
    while x < L - 0.1:
        r = rng.uniform(0.045, 0.06)
        o.forme(Cy(f'rondin{n}', None, V(x, Y(x) + r * 0.6, -0.42 + rng.uniform(-0.03, 0.03)), V(x + rng.uniform(-0.02, 0.02), Y(x) + r * 0.6, 0.42 + rng.uniform(-0.03, 0.03)),
                   r, couleur=K['rondin'] if n % 2 else K['rondin2'], cotes=8))
        x += 2 * r + 0.012
        n += 1
    # Les liens de liane sur les troncs, tous les 60 cm.
    for i, xx in enumerate(np.arange(-L + 0.3, L, 0.6)):
        for z in (-0.3, 0.3):
            o.forme(T(f'liane{i}{z:+.1f}', None, V(xx, Y(xx) - 0.09, z), 0.105, 0.018, R=Rz(np.pi / 2), couleur=K['liane'], maille=0.25))
    # Deux pieux au milieu de l'eau, et la main courante (côté amont) sur trois poteaux.
    for i, xx in enumerate((-0.9, 0.9)):
        for z in (-0.34, 0.34):
            o.forme(Cy(f'pieu{i}{z:+.1f}', None, V(xx, FOND, z), V(xx, Y(xx) - 0.05, z), 0.06, couleur=K['tronc2'], cotes=8))
    poteaux = [V(xx, Y(xx) + 0.05, -0.46) for xx in (-L + 0.6, 0.0, L - 0.6)]
    for i, p in enumerate(poteaux):
        o.forme(Cy(f'poteau{i}', None, p, p + V(0, 0.55, 0), 0.03, couleur=K['tronc'], cotes=7))
    for i, (a, b) in enumerate(zip(poteaux, poteaux[1:])):
        o.forme(C(f'main{i}', None, a + V(0, 0.52, 0), b + V(0, 0.5, 0), 0.025, couleur=K['rondin2'], maille=0.35))
    assert AVAL > FOND
    return o
