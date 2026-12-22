# L'écharpe : deux tours de laine autour du cou, un nœud de côté, deux pans souples à franges.
import numpy as np

from fabrique.base import C, E, T, V, Yu, Zf, Rx, Rz, rayures, tricot_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, nuance

COULEURS = ['rouge', 'bleu', 'vert', 'violet', 'rose']


def decrire(p, c):
    a = Piece('scarf', p, 'cou', 'Écharpe', image=512, tris=3800)
    cou = p.info['ancres']['cou']
    o, r, ep = cou['centre'], cou['rayon'], cou.get('epais', 0.3 * cou['rayon'])
    fond = nuance(c, 0)

    def laine(peinture):
        return lambda P: tricot_sur(peinture(P), P, pas=0.009, force=0.14)
    raye = laine(rayures(o, Yu, Zf, 15, fond, OR, part=0.13))
    for i, (y, m, R) in enumerate([(-0.35, 1.0, Rx(0.06)), (0.55, 0.88, Rx(0.02) @ Rz(0.05))]):
        a.forme(T(f'tour{i}', 'chest', o + V(0, y * ep, 0.2 * ep), r + (0.3 if i == 0 else 0.05) * ep, m * ep, R=R, paint=raye, couleur=c, proxy='corps', partie='chest'))
    cote = 0.5
    R0 = r + 0.75 * ep
    noeud = o + V(R0 * np.sin(cote), -0.55 * ep, R0 * np.cos(cote) + 0.2 * ep)
    a.forme(E('noeud', 'chest', noeud, V(1.05, 1.15, 0.8) * ep, paint=laine(lambda P: np.tile(nuance(c, -0.1), (len(P), 1))), couleur=c))
    evite = [q.nom for q in p.parts() if q.proxy == 'corps' and q.os in ('chest', 'hips', 'head', 'jaw') and q.k == 'e']
    larg = 1.15 * ep
    for nom, sx, long in (('panA', 1, 0.17), ('panB', -0.55, 0.125)):
        d0 = unit(V(0.22 * sx, -1, 0.3))
        pt = noeud + V(0.45 * sx * ep, -0.55 * ep, 0.25 * ep)
        debut, parent, noms = pt, 'chest', []

        def pan(P, debut=debut, d0=d0, long=long):
            t = ((P - debut) @ d0) / long
            col = np.tile(fond, (len(P), 1))
            for k in (0.66, 0.86):
                col[np.abs(t - k) < 0.05] = OR
            return col
        for i in range(3):
            q = pt + (long / 3) * d0
            os_ = f'{nom}{i + 1}'
            a.os(os_, pt, q, parent)
            a.forme(C(f'{nom}m{i + 1}', os_, pt, q, larg * (0.85 + 0.05 * i), larg * (0.9 + 0.05 * i), plat=0.36, face=Zf, paint=laine(pan), couleur=c, proxy='souple', partie='souple'))
            parent, pt = os_, q
            noms.append(os_)
        for j in (-0.72, -0.24, 0.24, 0.72):                      # les franges
            f0 = pt + V(j * larg, 0, 0) + 0.55 * larg * d0
            a.forme(C(f'{nom}frange{j}', noms[-1], f0, f0 + 0.6 * larg * d0, 0.17 * larg, 0.14 * larg, couleur=OR))
        a.souple(nom, noms, d0, [0.4, 1.2, 2.0], [larg * 0.75] * 3, evite=evite, parent='chest', bout=0.9 * larg)
    return a
