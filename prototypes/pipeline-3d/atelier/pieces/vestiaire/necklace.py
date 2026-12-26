# Le collier de perles : un rang de perles nacrées, plus grosses devant, qui descend un peu sur le buste.
import numpy as np

from fabrique.base import E, V
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import TEINTES, nuance, tombe

COULEURS = ['blanc', 'rose', 'ciel', 'dore']


def decrire(p, c):
    a = Piece('necklace', p, 'cou', 'Collier de perles', image=512, tris=6000, voxel=0.0026, plusieurs=True)
    cou = p.info['ancres']['cou']
    o, ep = cou['centre'], cou['epais']
    fond = nuance('#F7F3EC', 0) if c == TEINTES['blanc'] else nuance(c, 0)
    ombre = nuance('#D9CDBE', 0) if c == TEINTES['blanc'] else nuance(c, -0.22)
    S = tombe(p, 0.022, o[1] - 0.14, o[1])
    y = lambda t: o[1] - 0.35 * ep - 0.07 * (0.5 + 0.5 * np.cos(t)) ** 1.5     # il pend devant
    gros = lambda t: 0.0145 + 0.0085 * (0.5 + 0.5 * np.cos(t)) ** 2
    # Les perles se touchent : chacune part d'où finit la précédente.
    ts, t = [0.0], 0.0
    while t < np.pi:
        u = t
        while np.linalg.norm(S(u, y(u)) - S(t, y(t))) < gros(u) + gros(t) + 0.0012:
            u += 0.002
        t = u
        ts.append(t)
    ts = [t * np.pi / ts[-1] for t in ts]
    centres = [(t, S(t, y(t))) for t in ts] + [(-t, S(-t, y(t))) for t in ts[1:-1]]

    def nacre(P):
        """Chaque perle : un reflet en haut, une ombre dessous."""
        K = np.array([q for _, q in centres])
        i = np.argmin(((P[:, None] - K[None]) ** 2).sum(-1), axis=1)
        q = P - K[i]
        n = q / np.maximum(np.linalg.norm(q, axis=1), 1e-9)[:, None]
        k = np.clip(0.55 + 0.6 * n[:, 1], 0, 1)[:, None]
        col = ombre + (fond - ombre) * k
        dehors = K[i] * V(1, 0, 1)
        dehors = dehors / np.linalg.norm(dehors, axis=1)[:, None]
        col[(n @ V(0, 0.75, 0) + (n * dehors).sum(1) * 0.66) > 0.93] = 1.0
        return col
    for i, (t, q) in enumerate(centres):
        g = gros(t)
        a.forme(E(f'perle{i}', 'chest', q, V(g, g, g), paint=nacre, couleur=c, epouse=True))
    return a
