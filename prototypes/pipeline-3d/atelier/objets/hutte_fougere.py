# Une fougère : des frondes arquées qui partent du pied, chacune faite de folioles de plus en plus petites
# vers la pointe. Pour les sous-bois et le pied des arbres. Origine au pied.
import numpy as np

from fabrique.base import Cy, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_fougere', 'Une fougère', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tige=hexton('herbe', 0.6), f1=hexton('herbe', 1.3), f2=hexton('herbe', 1.9))
    for i in range(7):
        a = i / 7 * 2 * np.pi + 0.3
        d = V(np.cos(a), 0, np.sin(a))
        pts = [V(0, 0.02, 0) + d * (0.5 * t) + V(0, 0.55 * t - 0.45 * t * t, 0) for t in np.linspace(0, 1, 6)]
        for k, (p, q) in enumerate(zip(pts, pts[1:])):
            o.forme(Cy(f'tige{i}_{k}', None, p, q, 0.007, 0.005, couleur=K['tige'], cotes=4))
            s = 0.09 * (1 - k / 5) + 0.02
            m = (p + q) / 2
            o.forme(E(f'foliole{i}_{k}', None, m, V(s * abs(d[2]) + 0.02, 0.008, s * abs(d[0]) + 0.02), couleur=(K['f1'], K['f2'])[k % 2], maille=0.15))
    return o
