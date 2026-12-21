# Les attaches du radeau : deux fois deux tours serrés autour des quatre troncs, avec un nœud et un bout qui
# pend. Deux versions, la même forme : la corde du Capitaine (berge_attache, ficelle de chanvre) ou des lianes
# tressées par les écureuils (berge_attache_lianes, vertes, avec des feuilles). Repère : celui du radeau, origine
# sous son milieu, en bas des troncs ; x en travers des troncs, z le long.
import numpy as np

from fabrique.base import Cy, E, V
from fabrique.ouvrage import Objet
from objets._berge import LIENS, N, PAS, TRONC_R


def decrire():
    return attache('berge_attache', 'Les attaches de corde du radeau', '#D8BE86', '#B89A62', feuilles=False)


def attache(id, nom, c1, c2, feuilles):
    o = Objet(id, nom, image=128, mode='assemble', lisse=False)
    K = o.couleurs(a=c1, b=c2, feuille='#6FA04A')
    rr = 0.011 if not feuilles else 0.013
    ax, ay = N * PAS / 2 + rr, TRONC_R + rr        # le tour fait le tour du paquet de troncs (un ovale aplati)
    g = np.random.default_rng(5)
    for j, zl in enumerate(LIENS):
        for t in range(2):
            z = zl + (t - 0.5) * 0.03
            pts = []
            for i in range(17):
                a = i / 16 * 2 * np.pi
                # « superellipse » : le tour colle aux troncs dessus et dessous, arrondi aux bords
                cx, cy = np.cos(a), np.sin(a)
                x = ax * np.sign(cx) * abs(cx) ** 0.5
                y = TRONC_R + ay * np.sign(cy) * abs(cy) ** 0.5
                if abs(cy) > 0.2:                             # il s'enfonce un peu entre deux troncs
                    y -= np.sign(cy) * 0.012 * abs(np.cos(x / PAS * np.pi))
                pts.append(V(x, y, z))
            for i, (p, q) in enumerate(zip(pts, pts[1:])):
                o.forme(Cy(f'tour{j}{t}_{i}', None, p, q, rr, couleur=K['a' if (i + t) % 2 else 'b'], cotes=5))
        # le nœud, sur le dessus côté berge, et le bout qui pend
        n = V(-ax + 0.03, 2 * TRONC_R + rr, zl)
        o.forme(E(f'noeud{j}', None, n, V(0.022, 0.018, 0.03), couleur=K['b'], maille=0.5))
        o.forme(Cy(f'bout{j}', None, n, n + V(-0.06, -0.05, 0.03), rr * 0.9, couleur=K['a'], cotes=5))
        if feuilles:
            for i in range(5):
                x = g.uniform(-ax, ax)
                o.forme(E(f'feuille{j}{i}', None, V(x, 2 * TRONC_R + rr * 2, zl + g.uniform(-0.03, 0.03)), V(0.025, 0.005, 0.012), couleur=K['feuille'], maille=0.35))
    return o
