# Place vivante : les six filets d'eau qui débordent de la vasque de la fontaine et retombent en arc dans le
# bassin. Accrochés au bord de la vasque (accroche « jets » de place_fontaine) ; la page les rend
# translucides et les fait miroiter. Origine au centre de la vasque, au niveau de son bord.
import numpy as np

from fabrique.base import C, V
from fabrique.ouvrage import Objet

# Le profil d'un filet : (distance au centre, hauteur sous le bord), du bord de la vasque à l'eau du bassin.
ARC = ((0.29, 0.0), (0.34, 0.02), (0.39, -0.06), (0.43, -0.25), (0.46, -0.5), (0.47, -0.74))


def decrire():
    o = Objet('place_fontaine_jets', "Filets d'eau", image=64, mode='assemble', lisse=True)
    K = o.couleurs(eau='#DDF2FB')
    for i in range(6):
        a = i * np.pi / 3 + 0.3
        c, s = np.cos(a), np.sin(a)
        pts = [V(r * c, y, r * s) for r, y in ARC]
        for k in range(len(pts) - 1):
            o.forme(C(f'filet{i}_{k}', None, pts[k], pts[k + 1], 0.016 + 0.002 * k, 0.018 + 0.002 * k, couleur=K['eau']))
    return o
