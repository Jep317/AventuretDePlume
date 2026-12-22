# La fleur : cinq pétales ronds et un cœur doré, piquée sur le côté de la tête, au pied d'une aigrette.
import numpy as np

from fabrique.base import E, V, hexa, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, TEINTES, nuance, vers

COULEURS = ['rose', 'violet', 'jaune', 'blanc']


def decrire(p, c):
    a = Piece('flower', p, 'tete', 'Fleur', image=256, tris=2600)
    t = p.info['ancres']['tete']
    P0 = p.sur_tete(0.98, 0.72, 1.0)
    n = unit((P0 - t['centre']) / t['rayons'] ** 2)
    F = vers(unit(n + V(0, 0, 0.55)), (0, 1, 0))
    r = 0.13 * t['rayons'][0]
    c0 = P0 + 0.55 * r * n
    coeur = hexa('#E07A5F') if c == TEINTES['jaune'] else OR
    for i in range(5):
        an = 2 * np.pi * i / 5
        d = V(np.sin(an), np.cos(an), 0)

        def petale(P):
            q = np.linalg.norm((P - c0) @ F, axis=1)[:, None] / r
            return nuance(c, 0) * (0.8 + 0.2 * np.clip(q - 0.6, 0, 1))
        a.forme(E(f'petale{i}', 'head', c0 + F @ (1.22 * r * d + V(0, 0, 0.12 * r)), V(0.8, 1.0, 0.36) * r, R=F @ np.stack([V(d[1], -d[0], 0), d, V(0, 0, 1)], axis=1), paint=petale, couleur=c, sig=0.0015))
    a.forme(E('coeur', 'head', c0 + F @ V(0, 0, 0.25 * r), V(0.68, 0.68, 0.5) * r, R=F, couleur=coeur, proxy='corps', partie='head'))
    a.forme(E('tige', 'head', c0 - 0.4 * r * n, V(0.5, 0.5, 0.5) * r, couleur=nuance('#2FA36B', 0)))
    return a
