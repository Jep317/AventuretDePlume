# Le bonnet de Noël : une bande de fourrure blanche, une pointe qui retombe et se balance, un pompon.
import numpy as np

from fabrique.base import C, E, T, V, bruit, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, assise, coucher, nuance

COULEURS = ['rouge', 'vert', 'bleu', 'rose', 'violet']


def decrire(p, c):
    a = Piece('santahat', p, 'tete', 'Bonnet de Noël', image=512, tris=3800)
    base, r, R = assise(p, 0.68, penche=-0.16)
    t = p.info['ancres']['tete']
    velours = lambda P: trame_sur(np.tile(nuance(c, 0), (len(P), 1)), P, pas=0.003, force=0.07)
    fourrure = lambda P: np.clip(BLANC * (0.86 + 0.22 * bruit(P, 0.008))[:, None], 0, 1)
    en = lambda x, y, z: base + R @ V(x, y, z)
    a.forme(T('bande', 'head', en(0, 0.05 * r, 0), 0.98 * r, 0.2 * r, R=R, paint=fourrure, couleur=BLANC))
    a.forme(E('bonnet', 'head', en(0, 0.1 * r, 0), V(0.98, 0.95, 0.98) * r, R=R, paint=velours, couleur=c, proxy='corps', partie='head'))
    pt, d0 = en(0.12 * r, 0.74 * r, -0.06 * r), unit(V(0.62, 0.62, -0.25))
    rayons = [0.62 * r, 0.43 * r, 0.27 * r, 0.15 * r]
    parent, chutes, noms = 'head', [0.0, 1.0, 2.6], []
    for i, chute in enumerate(chutes):
        dd = unit(d0 + V(0, -chute, 0))
        q = pt + 0.5 * r * dd
        a.os(f'noel{i + 1}', pt, q, parent)
        a.forme(C(f'pointe{i + 1}', f'noel{i + 1}', pt, q, rayons[i], rayons[i + 1], paint=velours, couleur=c, proxy='souple' if i else None, partie='souple'))
        parent, pt = f'noel{i + 1}', q
        noms.append(parent)
    a.forme(E('pompon', parent, pt + dd * 0.18 * r, V(1, 1, 1) * 0.27 * r, paint=fourrure, couleur=BLANC, proxy='souple', partie='souple'))
    a.souple('noel', noms, d0, chutes, [0.42 * r, 0.27 * r, 0.27 * r], evite=[t['evite'][0], 'bonnet'], parent='head', bout=0.18 * r)
    coucher(a, p, 1.0)
    return a
