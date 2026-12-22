# Le bonnet de nuit : un revers clair, une calotte semée d'étoiles, une pointe souple qui retombe, un pompon.
import numpy as np

from fabrique.base import C, E, T, V, bruit, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, OR, assise, coucher, etoile, nuance, vers

COULEURS = ['ciel', 'marine', 'violet', 'rose']


def decrire(p, c):
    a = Piece('owlnightcap', p, 'tete', 'Bonnet de nuit', image=512, tris=3600)
    base, r, R = assise(p, 0.7)
    ry = p.info['ancres']['tete']['rayons'][1]
    fond = nuance(c, 0)
    semis = [(-0.45, 0.5, 0.026, BLANC), (0.4, 0.62, 0.022, OR), (1.25, 0.45, 0.025, BLANC), (2.2, 0.55, 0.026, OR), (3.2, 0.45, 0.025, BLANC), (-1.4, 0.55, 0.024, OR), (-2.3, 0.45, 0.024, BLANC)]

    def etoffe(P):
        col = trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.003, force=0.06)
        for t, k, q, teinte in semis:
            d = R @ V(np.sin(t) * np.cos(k), np.sin(k), np.cos(t) * np.cos(k))
            col[etoile(P, base + d * V(r, 0.62 * ry, r), vers(d, R[:, 1]), q, fond=0.05)] = teinte
        return col
    a.forme(E('calotte', 'head', base, V(r, 0.72 * ry, r), R=R, paint=etoffe, couleur=c, proxy='corps', partie='head'))
    a.forme(T('revers', 'head', base + R @ V(0, 0.03 * ry, 0), 0.98 * r, 0.16 * r, R=R, couleur=nuance(c, 0.55),
              paint=lambda P: trame_sur(np.tile(nuance(c, 0.55), (len(P), 1)), P, pas=0.004, force=0.08)))
    pt, d0 = base + R @ V(0.3 * r, 0.5 * ry, -0.12 * r), unit(V(0.8, 0.55, -0.35))
    ray, parent, noms, chutes = [0.62 * r, 0.46 * r, 0.32 * r, 0.2 * r], 'head', [], [0.0, 0.9, 2.2]
    for i, chute in enumerate(chutes):
        dd = unit(d0 + V(0, -chute, 0))
        q = pt + 0.55 * r * dd
        a.os(f'bout{i + 1}', pt, q, parent)
        a.forme(C(f'pointe{i + 1}', f'bout{i + 1}', pt, q, ray[i], ray[i + 1], paint=etoffe, couleur=c, proxy='souple' if i else None, partie='souple'))
        parent, pt = f'bout{i + 1}', q
        noms.append(parent)
    a.forme(E('pompon', parent, pt + dd * 0.16 * r, V(1, 1, 1) * 0.27 * r, couleur=BLANC, paint=lambda P: np.clip(BLANC * (0.86 + 0.22 * bruit(P, 0.007))[:, None], 0, 1), proxy='souple', partie='souple'))
    a.souple('pointe', noms, d0, chutes, [0.46 * r, 0.32 * r, 0.27 * r], evite=['tete', 'calotte'], parent='head', bout=0.16 * r)
    coucher(a, p, 0.8)
    return a
