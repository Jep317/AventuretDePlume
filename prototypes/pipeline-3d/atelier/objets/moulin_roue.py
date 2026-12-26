# La roue à aubes du moulin (lot PC) : elle tourne autour de x (la page la fait tourner, vite ou lentement
# selon l'eau : état de la roue, normale ou lente). Origine au moyeu.
import numpy as np

from fabrique.base import Bo, Cy, V, Rx
from fabrique.ouvrage import Objet

R, L = 1.25, 0.42                    # rayon, largeur (le long de x)


def decrire():
    o = Objet('moulin_roue', 'La roue du moulin', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#7A5A3A', aube='#8E6A44', fer='#3D4148', mouille='#5C4330')
    o.forme(Cy('moyeu', None, V(-L / 2 - 0.05, 0, 0), V(L / 2 + 0.05, 0, 0), 0.14, couleur=K['fer'], cotes=12))
    n = 12
    for s in (-1, 1):
        x = s * L / 2
        for k in range(n):                                # la jante : des segments droits
            a0, a1 = 2 * np.pi * k / n, 2 * np.pi * (k + 1) / n
            o.forme(Cy(f'jante{s}_{k}', None, V(x, R * np.cos(a0), R * np.sin(a0)), V(x, R * np.cos(a1), R * np.sin(a1)), 0.045, couleur=K['bois'], cotes=6))
        for k in range(6):                                # les rayons
            a = np.pi * k / 6
            o.forme(Bo(f'rayon{s}_{k}', None, V(x, 0, 0), V(0.03, R, 0.035), R=Rx(a), couleur=K['bois']))
    for k in range(n):                                    # les aubes, entre les deux jantes
        a = 2 * np.pi * (k + 0.5) / n
        c = V(0, (R - 0.12) * np.cos(a), (R - 0.12) * np.sin(a))
        o.forme(Bo(f'aube{k}', None, c, V(L / 2 + 0.02, 0.2, 0.02), R=Rx(a), couleur=K["aube"]))
    return o
