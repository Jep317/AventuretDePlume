# Place vivante : la queue du chat roux (place_chat), accrochée par sa base ; elle s'enroule le long de son flanc vers l'avant,
# et la page la fait battre (rotation autour de y). Une seule courbe fondue, anneaux tigrés, bout crème.
import numpy as np

from fabrique.base import C, V, bruit, hexa, poil_sur
from fabrique.ouvrage import Objet
from objets.place_chat import CREME, RAYURE, ROUX, doux, meler

PTS = np.array([(0.03, 0.005, -0.02), (-0.035, -0.012, 0.03), (-0.045, -0.024, 0.085), (0.0, -0.028, 0.128), (0.075, -0.029, 0.14), (0.15, -0.029, 0.138), (0.215, -0.027, 0.15), (0.255, -0.021, 0.178)])


def courbe(n):
    """Une courbe lisse (Catmull-Rom) qui passe par PTS."""
    Q = np.vstack([2 * PTS[0] - PTS[1], PTS, 2 * PTS[-1] - PTS[-2]])
    r = []
    for u in np.linspace(0, len(PTS) - 1 - 1e-6, n):
        i, t = int(u), u % 1
        a, b, c, d = Q[i:i + 4]
        r.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(r)


def decrire():
    o = Objet('place_chat_queue', 'Queue du chat', image=256, voxel=0.003, tris=900, mode='fondu', lisse=True)
    L = courbe(40)

    def peinture(P):
        u = np.argmin(((P[:, None, :] - L[None]) ** 2).sum(axis=2), axis=1)
        T = np.gradient(L, axis=0)
        T /= np.linalg.norm(T, axis=1)[:, None]
        pas = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))])
        s = pas[u] + ((P - L[u]) * T[u]).sum(axis=1) + (bruit(P, 0.02) - 0.5) * 0.008       # la distance le long de la queue
        col = np.tile(hexa(ROUX), (len(P), 1))
        col = meler(col, RAYURE, doux(np.cos(s * 2 * np.pi / 0.062), 0.2, 0.45))
        col = poil_sur(col, P, pas=0.0035, force=0.13, axe=(1, 0, 0))
        return meler(col, CREME, doux(s, pas[-1] - 0.052, pas[-1] - 0.044) * 0.94)
    r = 0.0225 - 0.004 * np.linspace(0, 1, 40) ** 2
    for i in range(39):
        o.forme(C(f'q{i}', None, V(*L[i]), V(*L[i + 1]), r[i], r[i + 1], paint=peinture))
    return o
