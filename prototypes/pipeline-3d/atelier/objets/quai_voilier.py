# Décor lointain : un petit voilier (coque blanche, grand-voile et foc). Repère des choses sur l'eau ;
# la proue vers +x. Les voiles sont des triangles minces posés tels quels (deux faces).
import numpy as np

from fabrique.base import Bo, Cy, V, Ry
from fabrique.ouvrage import Objet
from objets.quai import EAU


def triangle(o, nom, a, b, c, couleur):
    """Une voile : un triangle à deux faces (chaque face a ses propres points, pour rester nette)."""
    v = np.array([a, b, c, a, c, b], float)
    f = np.array([[0, 1, 2], [3, 4, 5]])
    o.coque(nom, None, v, f, paint=lambda P: np.tile(couleur, (len(P), 1)))


def decrire():
    o = Objet('quai_voilier', 'Voilier', image=128, mode='assemble', lisse=False)
    K = o.couleurs(coque='#F4F0E6', liseret='#2D5E8C', voile='#FBF7EC', foc='#E07A4A', mat='#8E6A42', pont='#C79B68')
    L, l, h = 0.7, 0.24, 0.22
    o.forme(Bo('coque', None, V(0, EAU + h / 2 - 0.05, 0), V(L, h / 2, l), couleur=K['coque']))
    d = l / np.sqrt(2)
    o.forme(Bo('proue', None, V(L, EAU + h / 2 - 0.05, 0), V(d, h / 2, d), R=Ry(np.pi / 4), couleur=K['coque']))
    o.forme(Bo('liseret', None, V(0.05, EAU + h - 0.07, 0), V(L + 0.02, 0.02, l + 0.004), couleur=K['liseret']))
    o.forme(Bo('pont', None, V(0, EAU + h - 0.05, 0), V(L - 0.02, 0.005, l - 0.02), couleur=K['pont']))
    y0 = EAU + h - 0.05
    o.forme(Cy('mat', None, V(0.1, y0, 0), V(0.1, y0 + 1.7, 0), 0.025, couleur=K['mat'], cotes=6))
    triangle(o, 'grand_voile', V(0.08, y0 + 0.15, 0), V(0.08, y0 + 1.65, 0), V(-0.7, y0 + 0.18, 0), K['voile'])
    triangle(o, 'foc', V(0.12, y0 + 1.5, 0), V(0.12, y0 + 0.15, 0), V(0.95, y0 + 0.1, 0), K['foc'])
    return o
