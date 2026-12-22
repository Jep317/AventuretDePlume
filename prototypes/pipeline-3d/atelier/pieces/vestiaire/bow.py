# Le gros nœud : deux coques bombées et un cœur, posé entre les aigrettes, un peu sur le devant.
import numpy as np

from fabrique.base import C, E, V, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance, vers

COULEURS = ['rose', 'rouge', 'bleu', 'jaune', 'violet']


def decrire(p, c):
    a = Piece('bow', p, 'tete', 'Gros nœud', image=256, tris=3000)
    t = p.info['ancres']['tete']
    large = min(t.get('large', 0.4 * t['rayons'][0]), 0.5 * t['rayons'][0])
    P0 = p.sur_tete(0, 1.12, 1.0)
    n = unit((P0 - t['centre']) / t['rayons'] ** 2)
    F = vers(unit(n + V(0, -0.35, 0.75)), (0, 1, 0))                 # il regarde devant, un peu vers le haut
    c0 = P0 + 0.36 * large * n + 0.05 * large * F[:, 1]
    en = lambda x, y, z=0.0: c0 + F @ V(x, y, z) * large

    def ruban(P):
        q = (P - c0) @ F / large
        plis = 1 - 0.16 * np.clip(1.1 - np.abs(q[:, 0]) * 1.1, 0, 1) * (np.cos(np.arctan2(q[:, 1], np.abs(q[:, 0]) + 1e-6) * 16) > 0.35)
        return trame_sur(np.clip(nuance(c, 0) * plis[:, None], 0, 1), P, pas=0.003, force=0.05)
    for s in (1, -1):
        for j, y in enumerate((0.36, 0.0, -0.3)):                   # une coque : trois lobes qui s'ouvrent
            a.forme(C(f'coque{j}{s}', 'head', en(s * 0.1, 0), en(s * (0.86 if j != 1 else 0.92), y), 0.16 * large, 0.33 * large, plat=0.62, face=F[:, 2], paint=ruban, couleur=c))
    a.forme(E('coeur', 'head', en(0, 0, 0.12), V(0.22, 0.27, 0.2) * large, R=F, couleur=nuance(c, -0.15), proxy='corps', partie='head'))
    return a
